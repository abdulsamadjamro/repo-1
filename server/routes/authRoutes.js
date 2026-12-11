import crypto from 'node:crypto'
import { INITIAL_AUTOMATION_RULES } from '../../src/shared/data/mockMarketplace.js'
import { mapSeller, mapUser } from '../mappers.js'
import {
  cleanEmail,
  cleanEnum,
  cleanString,
  hashPassword,
  signToken,
  ValidationError,
  verifyPassword,
} from '../security.js'

function getCustomerExtras(db, userId) {
  const addresses = db
    .prepare('SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC')
    .all(userId)
    .map((a) => ({
      id: a.id,
      label: a.label,
      sector: a.sector,
      details: a.details,
      isDefault: Boolean(a.is_default),
    }))

  const wishlistIds = db
    .prepare('SELECT product_id FROM wishlists WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId)
    .map((r) => r.product_id)

  const favoriteSellerIds = db
    .prepare('SELECT seller_id FROM favorite_sellers WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId)
    .map((r) => r.seller_id)

  return { addresses, wishlistIds, favoriteSellerIds }
}

export function registerAuthRoutes(router) {
  router.post('/api/auth/register', ({ body, db, sendJson }) => {
    const name = cleanString(body.name, 'Full name', { required: true, min: 2, max: 100 })
    const email = cleanEmail(body.email)
    const password = cleanString(body.password, 'Password', { required: true, min: 6, max: 128 })
    const role = cleanEnum(body.role, 'Account role', ['customer', 'seller'], 'customer')
    const phone = cleanString(body.phone, 'Phone', { max: 30 })
    const sector = cleanString(body.sector, 'Sector', { max: 80 }) || 'F-7 Jinnah Super'

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email)
    if (existing) {
      throw new ValidationError('An account with this email already exists', 409)
    }

    const now = new Date().toISOString()
    const userId = `user-${crypto.randomUUID().slice(0, 8)}`
    let sellerId = null

    if (role === 'seller') {
      const shopName = cleanString(body.shopName || `${name}'s Kitchen`, 'Shop name', {
        required: true,
        min: 2,
        max: 120,
      })
      const businessType =
        cleanString(body.businessType, 'Business type', { max: 60 }) || 'Restaurant'
      const category =
        cleanString(body.category, 'Primary category', { max: 50 }) || 'food'
      const address =
        cleanString(body.address, 'Shop address', { max: 200 }) || `${sector}, Islamabad`

      sellerId = `seller-${crypto.randomUUID().slice(0, 8)}`
      db.prepare(
        `INSERT INTO sellers (
          id, owner_user_id, name, business_type, category, categories_json,
          sector, address, operating_hours, rating, review_count,
          delivery_time_min, pickup_time_min, delivery_fee,
          supports_delivery, supports_pickup, is_verified, ai_highlight, image, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 4.7, 0, 28, 15, 120, 1, 1, 0, ?, ?, ?)`
      ).run(
        sellerId,
        userId,
        shopName,
        businessType,
        category,
        JSON.stringify([category]),
        sector,
        address,
        '10:00 AM – 11:00 PM',
        `New KhanaIQ partner in ${sector}`,
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
        now
      )

      const insertRule = db.prepare(
        `INSERT INTO automation_rules (id, seller_id, name, description, enabled, impact)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      INITIAL_AUTOMATION_RULES.forEach((r) => {
        insertRule.run(
          `${r.id}-${sellerId}`,
          sellerId,
          r.name,
          r.description,
          r.enabled ? 1 : 0,
          r.impact || ''
        )
      })
    }

    const passwordHash = hashPassword(password)
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, phone, sector, preferred_fulfillment, seller_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'delivery', ?, ?)`
    ).run(userId, name, email, passwordHash, role, phone, sector, sellerId, now)

    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId)
    const sellerRow = sellerId
      ? db.prepare('SELECT * FROM sellers WHERE id = ?').get(sellerId)
      : null

    const token = signToken({ sub: userId, role, email })
    sendJson(201, {
      token,
      user: mapUser(userRow),
      seller: mapSeller(sellerRow),
      ...getCustomerExtras(db, userId),
    })
  })

  router.post('/api/auth/login', ({ body, db, sendJson }) => {
    const email = cleanEmail(body.email)
    const password = cleanString(body.password, 'Password', { required: true })

    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      throw new ValidationError('Invalid email or password', 401)
    }

    const sellerRow = userRow.seller_id
      ? db.prepare('SELECT * FROM sellers WHERE id = ?').get(userRow.seller_id)
      : null

    const token = signToken({
      sub: userRow.id,
      role: userRow.role,
      email: userRow.email,
    })

    sendJson(200, {
      token,
      user: mapUser(userRow),
      seller: mapSeller(sellerRow),
      ...getCustomerExtras(db, userRow.id),
    })
  })

  router.post('/api/auth/admin/login', ({ body, db, sendJson }) => {
    const email = cleanEmail(body.email)
    const password = cleanString(body.password, 'Password', { required: true })

    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      throw new ValidationError('Invalid email or password', 401)
    }
    if (userRow.role !== 'admin') {
      throw new ValidationError('Access denied: administrator role required', 403)
    }

    const token = signToken({
      sub: userRow.id,
      role: userRow.role,
      email: userRow.email,
    })

    sendJson(200, {
      token,
      user: mapUser(userRow),
      seller: null,
      ...getCustomerExtras(db, userRow.id),
    })
  })

  router.get('/api/auth/me', ({ requireAuth, db, sendJson }) => {
    const userRow = requireAuth()
    const sellerRow = userRow.seller_id
      ? db.prepare('SELECT * FROM sellers WHERE id = ?').get(userRow.seller_id)
      : null

    sendJson(200, {
      user: mapUser(userRow),
      seller: mapSeller(sellerRow),
      ...getCustomerExtras(db, userRow.id),
    })
  })

  router.patch('/api/customer/profile', ({ requireAuth, body, db, sendJson }) => {
    const user = requireAuth()
    const name = body.name
      ? cleanString(body.name, 'Name', { required: true, min: 2, max: 100 })
      : user.name
    const phone =
      body.phone !== undefined
        ? cleanString(body.phone, 'Phone', { max: 30 })
        : user.phone
    const sector =
      body.sector !== undefined
        ? cleanString(body.sector, 'Sector', { required: true, max: 80 })
        : user.sector
    const preferredFulfillment =
      body.preferredFulfillment !== undefined
        ? cleanEnum(body.preferredFulfillment, 'Fulfillment', ['delivery', 'pickup'])
        : user.preferred_fulfillment

    db.prepare(
      `UPDATE users SET name = ?, phone = ?, sector = ?, preferred_fulfillment = ? WHERE id = ?`
    ).run(name, phone, sector, preferredFulfillment, user.id)

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id)
    sendJson(200, { user: mapUser(updated) })
  })

  router.post('/api/customer/addresses', ({ requireAuth, body, db, sendJson }) => {
    const user = requireAuth()
    const label = cleanString(body.label, 'Label', { required: true, max: 40 })
    const sector = cleanString(body.sector, 'Sector', { required: true, max: 80 })
    const details = cleanString(body.details, 'Address details', { required: true, min: 4, max: 240 })
    const isDefault = Boolean(body.isDefault)
    const id = `addr-${crypto.randomUUID().slice(0, 8)}`
    const now = new Date().toISOString()

    if (isDefault) {
      db.prepare('UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?').run(user.id)
    }

    db.prepare(
      `INSERT INTO customer_addresses (id, user_id, label, sector, details, is_default, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, user.id, label, sector, details, isDefault ? 1 : 0, now)

    const { addresses } = getCustomerExtras(db, user.id)
    sendJson(201, { addresses })
  })

  router.patch('/api/customer/addresses/:id/default', ({ requireAuth, params, db, sendJson }) => {
    const user = requireAuth()
    const addr = db
      .prepare('SELECT * FROM customer_addresses WHERE id = ? AND user_id = ?')
      .get(params.id, user.id)
    if (!addr) throw new ValidationError('Address not found', 404)

    db.prepare('UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?').run(user.id)
    db.prepare('UPDATE customer_addresses SET is_default = 1 WHERE id = ?').run(params.id)

    const { addresses } = getCustomerExtras(db, user.id)
    sendJson(200, { addresses })
  })

  router.delete('/api/customer/addresses/:id', ({ requireAuth, params, db, sendJson }) => {
    const user = requireAuth()
    db.prepare('DELETE FROM customer_addresses WHERE id = ? AND user_id = ?').run(params.id, user.id)
    const { addresses } = getCustomerExtras(db, user.id)
    sendJson(200, { addresses })
  })

  router.post('/api/customer/wishlist/:productId', ({ requireAuth, params, db, sendJson }) => {
    const user = requireAuth()
    const product = db.prepare('SELECT id FROM products WHERE id = ?').get(params.productId)
    if (!product) throw new ValidationError('Product not found', 404)

    const existing = db
      .prepare('SELECT 1 FROM wishlists WHERE user_id = ? AND product_id = ?')
      .get(user.id, params.productId)

    if (existing) {
      db.prepare('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?').run(
        user.id,
        params.productId
      )
    } else {
      db.prepare('INSERT INTO wishlists (user_id, product_id, created_at) VALUES (?, ?, ?)').run(
        user.id,
        params.productId,
        new Date().toISOString()
      )
    }

    const { wishlistIds } = getCustomerExtras(db, user.id)
    sendJson(200, { wishlistIds })
  })

  router.post('/api/customer/favorite-sellers/:sellerId', ({ requireAuth, params, db, sendJson }) => {
    const user = requireAuth()
    const seller = db.prepare('SELECT id FROM sellers WHERE id = ?').get(params.sellerId)
    if (!seller) throw new ValidationError('Seller not found', 404)

    const existing = db
      .prepare('SELECT 1 FROM favorite_sellers WHERE user_id = ? AND seller_id = ?')
      .get(user.id, params.sellerId)

    if (existing) {
      db.prepare('DELETE FROM favorite_sellers WHERE user_id = ? AND seller_id = ?').run(
        user.id,
        params.sellerId
      )
    } else {
      db.prepare(
        'INSERT INTO favorite_sellers (user_id, seller_id, created_at) VALUES (?, ?, ?)'
      ).run(user.id, params.sellerId, new Date().toISOString())
    }

    const { favoriteSellerIds } = getCustomerExtras(db, user.id)
    sendJson(200, { favoriteSellerIds })
  })
}
