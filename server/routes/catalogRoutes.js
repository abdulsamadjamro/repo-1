import crypto from 'node:crypto'
import { mapDeal, mapProduct, mapReview, mapSeller, safeJsonParse } from '../mappers.js'
import { cleanNumber, cleanString, ValidationError } from '../security.js'

export function registerCatalogRoutes(router) {
  // Categories & Subcategories
  router.get('/api/categories', ({ query, db, sendJson }) => {
    const includeInactive = query.includeInactive === 'true'
    const cats = db
      .prepare(
        includeInactive
          ? 'SELECT * FROM categories ORDER BY sort_order ASC'
          : 'SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC'
      )
      .all()

    const subs = db
      .prepare(
        includeInactive
          ? 'SELECT * FROM subcategories'
          : 'SELECT * FROM subcategories WHERE is_active = 1'
      )
      .all()

    const result = cats.map((c) => ({
      id: c.id,
      label: c.label,
      shortLabel: c.short_label,
      description: c.description,
      accent: c.accent,
      isActive: Boolean(c.is_active),
      subcategories: subs
        .filter((s) => s.category_id === c.id)
        .map((s) => ({
          id: s.id,
          categoryId: s.category_id,
          label: s.label,
          types: safeJsonParse(s.types_json, []),
          seasonal: Boolean(s.seasonal),
          isActive: Boolean(s.is_active),
        })),
    }))

    sendJson(200, { categories: result })
  })

  router.post('/api/categories', ({ requireRoles, body, db, sendJson }) => {
    requireRoles('admin')
    const label = cleanString(body.label, 'Category label', { required: true, min: 2, max: 80 })
    const shortLabel = cleanString(body.shortLabel || label, 'Short label', { max: 30 })
    const id =
      cleanString(body.id, 'Category ID', { max: 60 }) ||
      label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const description = cleanString(body.description, 'Description', { max: 240 })

    const exists = db.prepare('SELECT id FROM categories WHERE id = ?').get(id)
    if (exists) throw new ValidationError('Category ID already exists', 409)

    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM categories').get().m
    db.prepare(
      `INSERT INTO categories (id, label, short_label, description, accent, sort_order, is_active)
       VALUES (?, ?, ?, ?, 'bg-emerald-50 text-emerald-700 border-emerald-200', ?, 1)`
    ).run(id, label, shortLabel, description, maxOrder + 1)

    sendJson(201, { id, label, shortLabel, description, isActive: true, subcategories: [] })
  })

  router.patch('/api/categories/:categoryId', ({ requireRoles, params, body, db, sendJson }) => {
    requireRoles('admin')
    const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(params.categoryId)
    if (!cat) throw new ValidationError('Category not found', 404)

    const isActive = body.isActive !== undefined ? (body.isActive ? 1 : 0) : cat.is_active
    const label = body.label ? cleanString(body.label, 'Label', { min: 2, max: 80 }) : cat.label
    db.prepare('UPDATE categories SET label = ?, is_active = ? WHERE id = ?').run(
      label,
      isActive,
      params.categoryId
    )
    sendJson(200, { id: params.categoryId, label, isActive: Boolean(isActive) })
  })

  router.post('/api/categories/:categoryId/subcategories', ({ requireRoles, params, body, db, sendJson }) => {
    requireRoles('admin')
    const cat = db.prepare('SELECT id FROM categories WHERE id = ?').get(params.categoryId)
    if (!cat) throw new ValidationError('Category not found', 404)

    const label = cleanString(body.label, 'Subcategory label', { required: true, min: 2, max: 80 })
    const id =
      cleanString(body.id, 'Subcategory ID', { max: 60 }) ||
      `${params.categoryId}-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
    const types = Array.isArray(body.types)
      ? body.types.map((t) => String(t).trim()).filter(Boolean)
      : []

    const exists = db.prepare('SELECT id FROM subcategories WHERE id = ?').get(id)
    if (exists) throw new ValidationError('Subcategory already exists', 409)

    db.prepare(
      `INSERT INTO subcategories (id, category_id, label, types_json, seasonal, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`
    ).run(id, params.categoryId, label, JSON.stringify(types), body.seasonal ? 1 : 0)

    sendJson(201, {
      id,
      categoryId: params.categoryId,
      label,
      types,
      seasonal: Boolean(body.seasonal),
      isActive: true,
    })
  })

  // Sellers
  router.get('/api/sellers', ({ db, sendJson }) => {
    const rows = db.prepare('SELECT * FROM sellers ORDER BY is_verified DESC, rating DESC').all()
    sendJson(200, { sellers: rows.map(mapSeller) })
  })

  router.get('/api/sellers/:id', ({ params, db, sendJson }) => {
    const row = db.prepare('SELECT * FROM sellers WHERE id = ?').get(params.id)
    if (!row) throw new ValidationError('Seller not found', 404)

    const products = db
      .prepare('SELECT * FROM products WHERE seller_id = ? ORDER BY ai_score DESC')
      .all(params.id)
      .map(mapProduct)

    const reviews = db
      .prepare('SELECT * FROM reviews WHERE seller_id = ? ORDER BY created_at DESC')
      .all(params.id)
      .map(mapReview)

    sendJson(200, { seller: mapSeller(row), products, reviews })
  })

  router.patch('/api/sellers/:id', ({ requireRoles, params, body, db, sendJson }) => {
    const user = requireRoles('seller', 'admin')
    const seller = db.prepare('SELECT * FROM sellers WHERE id = ?').get(params.id)
    if (!seller) throw new ValidationError('Seller not found', 404)

    if (user.role === 'seller' && user.seller_id !== seller.id) {
      throw new ValidationError('You can only update your own shop', 403)
    }

    const name = body.name ? cleanString(body.name, 'Shop name', { min: 2, max: 120 }) : seller.name
    const sector = body.sector ? cleanString(body.sector, 'Sector', { max: 80 }) : seller.sector
    const address = body.address !== undefined ? cleanString(body.address, 'Address', { max: 200 }) : seller.address
    const operatingHours =
      body.operatingHours !== undefined
        ? cleanString(body.operatingHours, 'Operating hours', { max: 80 })
        : seller.operating_hours
    const deliveryFee =
      body.deliveryFee !== undefined
        ? cleanNumber(body.deliveryFee, 'Delivery fee', { min: 0, max: 2000 })
        : seller.delivery_fee
    const deliveryTimeMin =
      body.deliveryTimeMin !== undefined
        ? cleanNumber(body.deliveryTimeMin, 'Delivery time', { min: 5, max: 180 })
        : seller.delivery_time_min
    const pickupTimeMin =
      body.pickupTimeMin !== undefined
        ? cleanNumber(body.pickupTimeMin, 'Pickup time', { min: 5, max: 120 })
        : seller.pickup_time_min
    const supportsDelivery =
      body.supportsDelivery !== undefined ? (body.supportsDelivery ? 1 : 0) : seller.supports_delivery
    const supportsPickup =
      body.supportsPickup !== undefined ? (body.supportsPickup ? 1 : 0) : seller.supports_pickup
    const aiHighlight =
      body.aiHighlight !== undefined
        ? cleanString(body.aiHighlight, 'Highlight', { max: 160 })
        : seller.ai_highlight

    db.prepare(
      `UPDATE sellers SET
        name = ?, sector = ?, address = ?, operating_hours = ?,
        delivery_fee = ?, delivery_time_min = ?, pickup_time_min = ?,
        supports_delivery = ?, supports_pickup = ?, ai_highlight = ?
       WHERE id = ?`
    ).run(
      name,
      sector,
      address,
      operatingHours,
      deliveryFee,
      deliveryTimeMin,
      pickupTimeMin,
      supportsDelivery,
      supportsPickup,
      aiHighlight,
      seller.id
    )

    const updated = db.prepare('SELECT * FROM sellers WHERE id = ?').get(seller.id)
    sendJson(200, { seller: mapSeller(updated) })
  })

  router.patch('/api/sellers/:id/verify', ({ requireRoles, params, db, sendJson }) => {
    requireRoles('admin')
    const seller = db.prepare('SELECT * FROM sellers WHERE id = ?').get(params.id)
    if (!seller) throw new ValidationError('Seller not found', 404)

    const next = seller.is_verified ? 0 : 1
    db.prepare('UPDATE sellers SET is_verified = ? WHERE id = ?').run(next, seller.id)
    const updated = db.prepare('SELECT * FROM sellers WHERE id = ?').get(seller.id)
    sendJson(200, { seller: mapSeller(updated) })
  })

  // Products
  router.get('/api/products', ({ query, db, sendJson }) => {
    let sql = 'SELECT * FROM products WHERE 1=1'
    const args = []

    if (query.category && query.category !== 'all') {
      sql += ' AND category = ?'
      args.push(query.category)
    }
    if (query.subcategory && query.subcategory !== 'all') {
      sql += ' AND subcategory = ?'
      args.push(query.subcategory)
    }
    if (query.sellerId) {
      sql += ' AND seller_id = ?'
      args.push(query.sellerId)
    }
    if (query.inStockOnly === 'true') {
      sql += ' AND in_stock = 1'
    }
    if (query.maxPrice) {
      sql += ' AND price_pkr <= ?'
      args.push(Number(query.maxPrice))
    }
    if (query.minRating) {
      sql += ' AND rating >= ?'
      args.push(Number(query.minRating))
    }

    sql += ' ORDER BY ai_score DESC, created_at DESC'
    const rows = db.prepare(sql).all(...args)
    sendJson(200, { products: rows.map(mapProduct) })
  })

  router.get('/api/products/:id', ({ params, db, sendJson }) => {
    const row = db.prepare('SELECT * FROM products WHERE id = ?').get(params.id)
    if (!row) throw new ValidationError('Product not found', 404)

    const seller = db.prepare('SELECT * FROM sellers WHERE id = ?').get(row.seller_id)
    const reviews = db
      .prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC')
      .all(params.id)
      .map(mapReview)

    sendJson(200, {
      product: mapProduct(row),
      seller: mapSeller(seller),
      reviews,
    })
  })

  router.post('/api/products', ({ requireRoles, body, db, sendJson }) => {
    const user = requireRoles('seller', 'admin')
    const sellerId =
      user.role === 'admin' && body.sellerId ? String(body.sellerId) : user.seller_id

    if (!sellerId) {
      throw new ValidationError('No seller shop associated with this account', 400)
    }

    const seller = db.prepare('SELECT id FROM sellers WHERE id = ?').get(sellerId)
    if (!seller) throw new ValidationError('Seller shop not found', 404)

    const name = cleanString(body.name, 'Product name', { required: true, min: 2, max: 140 })
    const category = cleanString(body.category, 'Category', { required: true, max: 60 })
    const subcategory = cleanString(body.subcategory || 'general', 'Subcategory', { max: 60 })
    const productType = cleanString(body.productType || '', 'Product type', { max: 60 })
    const pricePKR = cleanNumber(body.pricePKR, 'Price (PKR)', { required: true, min: 10, max: 500000 })
    const quantityLabel = cleanString(body.quantityLabel, 'Quantity / Portion', { required: true, max: 80 })
    const unitValue =
      cleanString(body.unitValue, 'Unit value', { max: 60 }) || `Rs. ${pricePKR} / unit`
    const prepTimeMin = cleanNumber(body.prepTimeMin ?? 15, 'Prep time', { min: 1, max: 180 })
    const stockCount = cleanNumber(body.stockCount ?? 25, 'Stock count', { min: 0, max: 10000 })
    const dietary = cleanString(body.dietary || 'Halal', 'Dietary tag', { max: 40 })
    const description = cleanString(body.description || '', 'Description', { max: 600 })
    const image =
      cleanString(body.image, 'Image URL', { max: 500 }) ||
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80'
    const attributes =
      body.attributes && typeof body.attributes === 'object' ? body.attributes : {}

    const id = `prod-${crypto.randomUUID().slice(0, 8)}`
    const now = new Date().toISOString()

    db.prepare(
      `INSERT INTO products (
        id, seller_id, name, category, subcategory, product_type,
        price_pkr, quantity_label, unit_value, rating, prep_time_min,
        dietary, in_stock, stock_count, ai_score, attributes_json,
        description, image, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 4.8, ?, ?, ?, ?, 91, ?, ?, ?, ?, ?)`
    ).run(
      id,
      sellerId,
      name,
      category,
      subcategory,
      productType,
      Math.round(pricePKR),
      quantityLabel,
      unitValue,
      Math.round(prepTimeMin),
      dietary,
      stockCount > 0 && body.inStock !== false ? 1 : 0,
      Math.round(stockCount),
      JSON.stringify(attributes),
      description,
      image,
      now,
      now
    )

    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(id)
    sendJson(201, { product: mapProduct(created) })
  })

  router.patch('/api/products/:id', ({ requireRoles, params, body, db, sendJson }) => {
    const user = requireRoles('seller', 'admin')
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(params.id)
    if (!product) throw new ValidationError('Product not found', 404)

    if (user.role === 'seller' && user.seller_id !== product.seller_id) {
      throw new ValidationError('You can only edit your own products', 403)
    }

    const name = body.name ? cleanString(body.name, 'Product name', { min: 2, max: 140 }) : product.name
    const category = body.category ? cleanString(body.category, 'Category', { max: 60 }) : product.category
    const subcategory = body.subcategory ? cleanString(body.subcategory, 'Subcategory', { max: 60 }) : product.subcategory
    const pricePKR =
      body.pricePKR !== undefined
        ? Math.round(cleanNumber(body.pricePKR, 'Price (PKR)', { min: 10, max: 500000 }))
        : product.price_pkr
    const quantityLabel = body.quantityLabel
      ? cleanString(body.quantityLabel, 'Quantity', { max: 80 })
      : product.quantity_label
    const stockCount =
      body.stockCount !== undefined
        ? Math.round(cleanNumber(body.stockCount, 'Stock count', { min: 0, max: 10000 }))
        : product.stock_count
    const inStock =
      body.inStock !== undefined ? (body.inStock ? 1 : 0) : product.in_stock
    const description =
      body.description !== undefined
        ? cleanString(body.description, 'Description', { max: 600 })
        : product.description

    db.prepare(
      `UPDATE products SET
        name = ?, category = ?, subcategory = ?, price_pkr = ?,
        quantity_label = ?, stock_count = ?, in_stock = ?, description = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      name,
      category,
      subcategory,
      pricePKR,
      quantityLabel,
      stockCount,
      inStock,
      description,
      new Date().toISOString(),
      product.id
    )

    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(product.id)
    sendJson(200, { product: mapProduct(updated) })
  })

  router.delete('/api/products/:id', ({ requireRoles, params, db, sendJson }) => {
    const user = requireRoles('seller', 'admin')
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(params.id)
    if (!product) throw new ValidationError('Product not found', 404)

    if (user.role === 'seller' && user.seller_id !== product.seller_id) {
      throw new ValidationError('You can only delete your own products', 403)
    }

    db.prepare('DELETE FROM products WHERE id = ?').run(params.id)
    sendJson(200, { deletedId: params.id })
  })

  // Deals
  router.get('/api/deals', ({ query, db, sendJson }) => {
    const rows =
      query.activeOnly === 'true'
        ? db.prepare('SELECT * FROM deals WHERE is_active = 1 ORDER BY created_at DESC').all()
        : db.prepare('SELECT * FROM deals ORDER BY created_at DESC').all()
    const mapped = rows.map(mapDeal)
    const now = new Date()
    const filtered =
      query.activeOnly === 'true'
        ? mapped.filter((d) => !d.validUntil || new Date(d.validUntil) > now)
        : mapped
    sendJson(200, { deals: filtered })
  })

  router.post('/api/deals', ({ requireRoles, body, db, sendJson }) => {
    const user = requireRoles('seller', 'admin')
    const productId = cleanString(body.productId, 'Product ID', { required: true })
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId)
    if (!product) throw new ValidationError('Referenced product not found', 404)

    if (user.role === 'seller' && user.seller_id !== product.seller_id) {
      throw new ValidationError('You can only create deals for your own products', 403)
    }

    const seller = db.prepare('SELECT * FROM sellers WHERE id = ?').get(product.seller_id)
    const title = cleanString(body.title, 'Deal title', { required: true, min: 3, max: 140 })
    const originalPricePKR = Math.round(
      cleanNumber(body.originalPricePKR ?? product.price_pkr, 'Original price', { min: 10 })
    )
    const discountedPricePKR = Math.round(
      cleanNumber(body.discountedPricePKR, 'Discounted price', { required: true, min: 10 })
    )
    if (discountedPricePKR >= originalPricePKR) {
      throw new ValidationError('Discounted price must be lower than original price')
    }

    const discountPercent = Math.max(
      1,
      Math.round(((originalPricePKR - discountedPricePKR) / originalPricePKR) * 100)
    )
    const expiresAt =
      cleanString(body.expiresAt, 'Expiry label', { max: 80 }) || 'Limited Time Offer'

    const id = `deal-${crypto.randomUUID().slice(0, 8)}`
    const now = new Date().toISOString()

    db.prepare(
      `INSERT INTO deals (
        id, title, category, seller_id, product_id, sector,
        original_price_pkr, discounted_price_pkr, discount_percent,
        expires_at, is_active, is_demo_data, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?)`
    ).run(
      id,
      title,
      product.category,
      product.seller_id,
      product.id,
      seller?.sector || 'Islamabad',
      originalPricePKR,
      discountedPricePKR,
      discountPercent,
      expiresAt,
      now
    )

    const created = db.prepare('SELECT * FROM deals WHERE id = ?').get(id)
    sendJson(201, { deal: mapDeal(created) })
  })

  router.patch('/api/deals/:id', ({ requireRoles, params, body, db, sendJson }) => {
    const user = requireRoles('seller', 'admin')
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(params.id)
    if (!deal) throw new ValidationError('Deal not found', 404)

    if (user.role === 'seller' && user.seller_id !== deal.seller_id) {
      throw new ValidationError('You can only update your own deals', 403)
    }

    const isActive = body.isActive !== undefined ? (body.isActive ? 1 : 0) : (deal.is_active ? 0 : 1)
    db.prepare('UPDATE deals SET is_active = ? WHERE id = ?').run(isActive, deal.id)
    const updated = db.prepare('SELECT * FROM deals WHERE id = ?').get(deal.id)
    sendJson(200, { deal: mapDeal(updated) })
  })

  router.delete('/api/deals/:id', ({ requireRoles, params, db, sendJson }) => {
    const user = requireRoles('seller', 'admin')
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(params.id)
    if (!deal) throw new ValidationError('Deal not found', 404)
    if (user.role === 'seller' && user.seller_id !== deal.seller_id) {
      throw new ValidationError('You can only delete your own deals', 403)
    }
    db.prepare('DELETE FROM deals WHERE id = ?').run(params.id)
    sendJson(200, { deletedId: params.id })
  })

  // Reviews
  router.get('/api/reviews', ({ query, db, sendJson }) => {
    let sql = 'SELECT * FROM reviews WHERE 1=1'
    const args = []
    if (query.productId) {
      sql += ' AND product_id = ?'
      args.push(query.productId)
    }
    if (query.sellerId) {
      sql += ' AND seller_id = ?'
      args.push(query.sellerId)
    }
    if (query.userId) {
      sql += ' AND user_id = ?'
      args.push(query.userId)
    }
    sql += ' ORDER BY created_at DESC'
    const rows = db.prepare(sql).all(...args)
    sendJson(200, { reviews: rows.map(mapReview) })
  })

  router.post('/api/reviews', ({ requireAuth, body, db, sendJson }) => {
    const user = requireAuth()
    const sellerId = cleanString(body.sellerId, 'Seller ID', { required: true })
    const productId = body.productId ? cleanString(body.productId, 'Product ID') : null
    const rating = Math.round(cleanNumber(body.rating, 'Rating', { required: true, min: 1, max: 5 }))
    const comment = cleanString(body.comment, 'Review comment', { required: true, min: 3, max: 500 })

    const seller = db.prepare('SELECT id FROM sellers WHERE id = ?').get(sellerId)
    if (!seller) throw new ValidationError('Seller not found', 404)

    const id = `rev-${crypto.randomUUID().slice(0, 8)}`
    const now = new Date().toISOString()

    db.prepare(
      `INSERT INTO reviews (id, user_id, user_name, seller_id, product_id, rating, comment, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, user.id, user.name, sellerId, productId, rating, comment, now)

    if (productId) {
      const stats = db
        .prepare('SELECT AVG(rating) AS avg_r FROM reviews WHERE product_id = ?')
        .get(productId)
      if (stats?.avg_r) {
        db.prepare('UPDATE products SET rating = ? WHERE id = ?').run(
          Number(stats.avg_r.toFixed(1)),
          productId
        )
      }
    }

    const sellerStats = db
      .prepare('SELECT AVG(rating) AS avg_r, COUNT(*) AS cnt FROM reviews WHERE seller_id = ?')
      .get(sellerId)
    if (sellerStats?.avg_r) {
      db.prepare('UPDATE sellers SET rating = ?, review_count = review_count + 1 WHERE id = ?').run(
        Number(sellerStats.avg_r.toFixed(1)),
        sellerId
      )
    }

    const created = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id)
    sendJson(201, { review: mapReview(created) })
  })
}
