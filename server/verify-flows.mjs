import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import { calculatePayableBreakdown, evaluateOfferEligibility } from '../src/shared/lib/pricing.js'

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

// --- PART 2 PRICING & OFFER ENGINE UNIT TESTS ---
// 1. Unknown delivery fee is NOT treated as zero
const unknownDelivery = calculatePayableBreakdown({
  product: { pricePKR: 500 },
  seller: { deliveryFee: null },
  fulfillmentMode: 'delivery',
})
assert.equal(unknownDelivery.hasDeliveryFeeData, false)
assert.equal(unknownDelivery.finalPayablePKR, null)

// 2. Delivery fee included when available
const withDelivery = calculatePayableBreakdown({
  product: { pricePKR: 500 },
  seller: { deliveryFee: 120 },
  fulfillmentMode: 'delivery',
})
assert.equal(withDelivery.finalPayablePKR, 620)

// 3. Expired offer rejected
const expiredEval = evaluateOfferEligibility({
  offer: {
    isActive: true,
    discountType: 'percentage',
    discountValue: 20,
    validUntil: new Date(Date.now() - 86400000).toISOString(),
  },
  basePricePKR: 1500,
})
assert.equal(expiredEval.eligible, false)
assert.match(expiredEval.reason, /expired/i)

// 4. Minimum order enforced
const minOrderEval = evaluateOfferEligibility({
  offer: {
    isActive: true,
    discountType: 'fixed',
    discountValue: 350,
    minOrderPKR: 1500,
    paymentMethodRule: 'bank_hbl',
  },
  basePricePKR: 1200,
  paymentMethod: 'HBL',
})
assert.equal(minOrderEval.eligible, false)
assert.match(minOrderEval.reason, /Minimum order/i)

// 5. Card/Bank eligibility & discount cap enforced
const visaOffer = {
  isActive: true,
  discountType: 'percentage',
  discountValue: 20,
  minOrderPKR: 1000,
  maxDiscountPKR: 300,
  paymentMethodRule: 'visa',
  bankOrNetwork: 'Visa',
}
const visaFail = evaluateOfferEligibility({
  offer: visaOffer,
  basePricePKR: 2000,
  paymentMethod: 'Cash on Delivery',
})
assert.equal(visaFail.eligible, false)

const visaPassCapped = evaluateOfferEligibility({
  offer: visaOffer,
  basePricePKR: 2000,
  paymentMethod: 'Visa',
})
assert.equal(visaPassCapped.eligible, true)
assert.equal(visaPassCapped.discountPKR, 300)
assert.equal(visaPassCapped.capped, true)

// 6. Future-valid offer rejected before validFrom
const futureOffer = evaluateOfferEligibility({
  offer: {
    isActive: true,
    discountType: 'percentage',
    discountValue: 15,
    validFrom: new Date(Date.now() + 86400000).toISOString(),
  },
  basePricePKR: 1000,
})
assert.equal(futureOffer.eligible, false)

// 7. Free delivery offer waives delivery fee
const freeDelBreakdown = calculatePayableBreakdown({
  product: { pricePKR: 680 },
  seller: { deliveryFee: 120 },
  fulfillmentMode: 'delivery',
  activeDeal: {
    isActive: true,
    discountType: 'free_delivery',
    discountValue: 120,
    minOrderPKR: 500,
    paymentMethodRule: 'any',
  },
})
assert.equal(freeDelBreakdown.discountPKR, 120)
assert.equal(freeDelBreakdown.finalPayablePKR, 680)

// 8. BOGO offer returns eligible on valid item
const bogoEval = evaluateOfferEligibility({
  offer: {
    isActive: true,
    discountType: 'bogo',
    discountValue: 0,
    paymentMethodRule: 'any',
  },
  basePricePKR: 790,
})
assert.equal(bogoEval.eligible, true)
assert.equal(bogoEval.discountPKR, 0)

// --- API & RBAC FLOW TESTS ---
const activeDealsRes = await invokeApi('GET', '/api/deals?activeOnly=true')
assert.equal(activeDealsRes.status, 200)
assert.ok(activeDealsRes.data.deals.every((d) => d.id !== 'deal-sample-expired'))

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
const custToken = custReg.data.token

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
const sellerToken = sellerReg.data.token

const adminLogin = await invokeApi('POST', '/api/auth/admin/login', {
  body: { email: 'admin@khanaiq.pk', password: 'Admin@123' },
})
assert.equal(adminLogin.status, 200)
const adminToken = adminLogin.data.token

// Industry Reports RBAC Tests
const custReportFail = await invokeApi('GET', '/api/reports/industry', { token: custToken })
assert.equal(custReportFail.status, 403)

const sellerCrossTenantFail = await invokeApi(
  'GET',
  '/api/reports/industry?sellerId=savour-blue-area',
  { token: sellerToken }
)
assert.equal(sellerCrossTenantFail.status, 403)

const sellerOwnReport = await invokeApi('GET', '/api/reports/industry', { token: sellerToken })
assert.equal(sellerOwnReport.status, 200)
assert.equal(sellerOwnReport.data.actualVsForecast.hasSufficientData, false)
assert.match(
  sellerOwnReport.data.actualVsForecast.statusMessage,
  /Insufficient data for reliable forecast/i
)

const adminReport = await invokeApi('GET', '/api/reports/industry?granularity=daily', {
  token: adminToken,
})
assert.equal(adminReport.status, 200)
assert.ok(adminReport.data.overview.totalOrders >= 3)
assert.ok(adminReport.data.areaDemand.length >= 1)

// Cleanup test DB
db.close()
for (const ext of ['', '-wal', '-shm']) {
  if (fs.existsSync(testDbPath + ext)) fs.unlinkSync(testDbPath + ext)
}

console.log('ALL PART 1 & PART 2 BACKEND, PRICING & RBAC TESTS PASSED!')
