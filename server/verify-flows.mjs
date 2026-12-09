import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import path from 'node:path'

// Use an isolated test DB so verification never pollutes dev data
const testDbPath = path.resolve(process.cwd(), 'server/data/test-verify.db')
for (const ext of ['', '-wal', '-shm']) {
  if (fs.existsSync(testDbPath + ext)) fs.unlinkSync(testDbPath + ext)
}
process.env.DB_PATH = testDbPath

const { createApp } = await import('./index.js')
const { router, db } = createApp()

async function invokeApi(method, urlPath, { body, token } = {}) {
  const req = new EventEmitter()
  req.method = method
  req.url = urlPath
  req.headers = { host: 'localhost:5000' }
  if (token) req.headers.authorization = `Bearer ${token}`

  let statusCode = 200
  let rawBody = ''
  const headers = {}

  const res = {
    setHeader(k, v) {
      headers[k] = v
    },
    writeHead(code, hdrs = {}) {
      statusCode = code
      Object.assign(headers, hdrs)
    },
    end(chunk = '') {
      rawBody += chunk
    },
  }

  const handlePromise = router.handle(req, res)
  if (body !== undefined) {
    req.emit('data', Buffer.from(JSON.stringify(body)))
  }
  req.emit('end')
  await handlePromise

  return {
    status: statusCode,
    data: rawBody ? JSON.parse(rawBody) : {},
  }
}

// 1. Health & Seeded Catalog
const health = await invokeApi('GET', '/api/health')
assert.equal(health.status, 200)
assert.equal(health.data.status, 'ok')

const cats = await invokeApi('GET', '/api/categories')
assert.equal(cats.status, 200)
assert.ok(cats.data.categories.length >= 8)

const prods = await invokeApi('GET', '/api/products')
assert.equal(prods.status, 200)
assert.ok(prods.data.products.length >= 20)

// 2. Customer Registration & Login
const custReg = await invokeApi('POST', '/api/auth/register', {
  body: {
    name: 'Test Customer',
    email: 'testcust@khanaiq.pk',
    password: 'Password123',
    role: 'customer',
    phone: '+92 300 1112233',
    sector: 'F-7 Jinnah Super',
  },
})
assert.equal(custReg.status, 201)
assert.equal(custReg.data.user.role, 'customer')
assert.ok(custReg.data.token)

const custLogin = await invokeApi('POST', '/api/auth/login', {
  body: { email: 'testcust@khanaiq.pk', password: 'Password123' },
})
assert.equal(custLogin.status, 200)
const custToken = custLogin.data.token

// 3. Seller Registration & Login
const sellerReg = await invokeApi('POST', '/api/auth/register', {
  body: {
    name: 'Chef Bilal',
    email: 'chefbilal@khanaiq.pk',
    password: 'Password123',
    role: 'seller',
    sector: 'F-6 Markaz',
    shopName: 'Margalla Karahi House',
    businessType: 'Restaurant',
    category: 'food',
    address: 'Super Market, F-6',
  },
})
assert.equal(sellerReg.status, 201)
assert.equal(sellerReg.data.user.role, 'seller')
assert.ok(sellerReg.data.seller.id)
const sellerToken = sellerReg.data.token

// 4. Admin Login & RBAC Enforcement
const rbacFail = await invokeApi('GET', '/api/admin/dashboard', { token: custToken })
assert.equal(rbacFail.status, 403)

const adminLogin = await invokeApi('POST', '/api/auth/login', {
  body: { email: 'admin@khanaiq.pk', password: 'Admin@123' },
})
assert.equal(adminLogin.status, 200)
const adminToken = adminLogin.data.token

// 5. Seller Product Creation & Update
const newProd = await invokeApi('POST', '/api/products', {
  token: sellerToken,
  body: {
    name: 'Special Shinwari Mutton Karahi',
    category: 'food',
    subcategory: 'pakistani-food',
    productType: 'Karahi',
    pricePKR: 2200,
    quantityLabel: '1 kg Full',
    stockCount: 10,
    dietary: 'Halal',
    description: 'Freshly cooked in animal fat with tomatoes and green chilies.',
  },
})
assert.equal(newProd.status, 201)
const createdProdId = newProd.data.product.id

const updatedProd = await invokeApi('PATCH', `/api/products/${createdProdId}`, {
  token: sellerToken,
  body: { pricePKR: 2100 },
})
assert.equal(updatedProd.status, 200)
assert.equal(updatedProd.data.product.pricePKR, 2100)

// 6. Seller Deal Creation
const newDeal = await invokeApi('POST', '/api/deals', {
  token: sellerToken,
  body: {
    productId: createdProdId,
    title: 'Shinwari Weekend Offer',
    discountedPricePKR: 1850,
    expiresAt: 'Tonight 11 PM',
  },
})
assert.equal(newDeal.status, 201)
assert.equal(newDeal.data.deal.discountPercent, 12)

// 7. Customer Checkout / Order Creation & Seller Status Updates
const orderRes = await invokeApi('POST', '/api/orders', {
  token: custToken,
  body: {
    fulfillment: 'delivery',
    sector: 'F-7 Jinnah Super',
    addressDetails: 'Street 10, House 4',
    paymentMethod: 'Cash on Delivery',
    items: [{ productId: createdProdId, quantity: 2, applyDeal: true }],
  },
})
assert.equal(orderRes.status, 201)
const orderId = orderRes.data.order.id
assert.equal(orderRes.data.order.subtotalPKR, 3700)
assert.equal(orderRes.data.order.status, 'New')

// Verify stock decremented from 10 to 8
const prodAfterOrder = await invokeApi('GET', `/api/products/${createdProdId}`)
assert.equal(prodAfterOrder.data.product.stockCount, 8)

// Seller advances order status
const prepRes = await invokeApi('PATCH', `/api/orders/${orderId}/status`, {
  token: sellerToken,
  body: { status: 'Preparing' },
})
assert.equal(prepRes.status, 200)
assert.equal(prepRes.data.order.status, 'Preparing')

const compRes = await invokeApi('PATCH', `/api/orders/${orderId}/status`, {
  token: sellerToken,
  body: { status: 'Completed' },
})
assert.equal(compRes.status, 200)
assert.equal(compRes.data.order.status, 'Completed')

// 8. Customer Wishlist, Address, Profile, and Review
const wishRes = await invokeApi('POST', `/api/customer/wishlist/${createdProdId}`, {
  token: custToken,
})
assert.equal(wishRes.status, 200)
assert.ok(wishRes.data.wishlistIds.includes(createdProdId))

const addrRes = await invokeApi('POST', '/api/customer/addresses', {
  token: custToken,
  body: { label: 'Office', sector: 'Blue Area', details: 'Suite 302, Ufone Tower', isDefault: true },
})
assert.equal(addrRes.status, 201)
assert.equal(addrRes.data.addresses.length, 1)

const revRes = await invokeApi('POST', '/api/reviews', {
  token: custToken,
  body: {
    sellerId: sellerReg.data.seller.id,
    productId: createdProdId,
    rating: 5,
    comment: 'Super tender mutton karahi, delivered piping hot!',
  },
})
assert.equal(revRes.status, 201)

// 9. Seller & Admin Dashboards
const sellerDash = await invokeApi('GET', '/api/seller/dashboard', { token: sellerToken })
assert.equal(sellerDash.status, 200)
assert.equal(sellerDash.data.orders.length, 1)
assert.ok(sellerDash.data.automationRules.length >= 4)

const adminDash = await invokeApi('GET', '/api/admin/dashboard', { token: adminToken })
assert.equal(adminDash.status, 200)
assert.ok(adminDash.data.stats.totalOrders >= 4)
assert.ok(adminDash.data.stats.totalSellers >= 13)

// Cleanup test DB
db.close()
for (const ext of ['', '-wal', '-shm']) {
  if (fs.existsSync(testDbPath + ext)) fs.unlinkSync(testDbPath + ext)
}

console.log('ALL BACKEND & E2E FLOW TESTS PASSED!')
