import { evaluateOfferEligibility } from '../../src/shared/lib/pricing.js'
import { mapDeal, mapOrder, mapProduct, mapSeller, mapUser } from '../mappers.js'
import { cleanEnum, cleanNumber, cleanString, ValidationError } from '../security.js'

const VALID_STATUSES = ['New', 'Preparing', 'Ready', 'Out for Delivery', 'Completed', 'Cancelled']

function attachOrderItems(db, orderRows) {
  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?')
  return orderRows.map((row) => mapOrder(row, getItems.all(row.id)))
}

export function registerOrderRoutes(router) {
  // Place order (works for logged-in customer or guest checkout)
  router.post('/api/orders', ({ getAuthUser, body, db, sendJson }) => {
    const authUser = getAuthUser()
    const itemsInput = Array.isArray(body.items) ? body.items : []
    if (itemsInput.length === 0) {
      throw new ValidationError('Cart cannot be empty')
    }

    const fulfillment = cleanEnum(body.fulfillment, 'Fulfillment mode', ['delivery', 'pickup'], 'delivery')
    const sector = cleanString(body.sector, 'Islamabad sector', { required: true, max: 80 })
    const addressDetails = cleanString(body.addressDetails, 'Address details', { max: 240 })
    const paymentMethod = cleanEnum(
      body.paymentMethod,
      'Payment method',
      ['Cash on Delivery', 'JazzCash / EasyPaisa (Demo)', 'Debit / Credit Card (Demo)'],
      'Cash on Delivery'
    )
    const customerName = cleanString(
      body.customerName || authUser?.name || 'Islamabad Guest',
      'Customer name',
      { required: true, min: 2, max: 100 }
    )
    const customerPhone = cleanString(
      body.customerPhone || authUser?.phone || '',
      'Phone number',
      { max: 30 }
    )

    // Group items by sellerId so multi-seller carts create clean per-seller orders
    const groupedBySeller = new Map()
    const getProduct = db.prepare('SELECT * FROM products WHERE id = ?')
    const getActiveDeal = db.prepare(
      'SELECT * FROM deals WHERE product_id = ? AND is_active = 1 ORDER BY discounted_price_pkr ASC LIMIT 1'
    )

    for (const rawItem of itemsInput) {
      const productId = cleanString(rawItem.productId, 'Product ID', { required: true })
      const quantity = Math.round(cleanNumber(rawItem.quantity, 'Quantity', { required: true, min: 1, max: 50 }))
      const product = getProduct.get(productId)
      if (!product) throw new ValidationError(`Product not found: ${productId}`, 404)
      if (!product.in_stock) {
        throw new ValidationError(`${product.name} is currently out of stock`, 400)
      }

      const activeDealRow = rawItem.applyDeal ? getActiveDeal.get(product.id) : null
      const activeDeal = activeDealRow ? mapDeal(activeDealRow) : null
      const lineBase = product.price_pkr * quantity
      const seller = db.prepare('SELECT delivery_fee FROM sellers WHERE id = ?').get(product.seller_id)
      const sellerDelFee = fulfillment === 'delivery' ? (seller?.delivery_fee ?? 120) : 0
      const elig = activeDeal
        ? evaluateOfferEligibility({
            offer: activeDeal,
            basePricePKR: lineBase,
            deliveryFeePKR: sellerDelFee,
            paymentMethod,
          })
        : { eligible: false, discountPKR: 0, deliveryDiscountPKR: 0 }

      const discountTotal = elig.eligible ? elig.discountPKR : 0
      const deliveryWaived = elig.eligible ? elig.deliveryDiscountPKR : 0
      const unitPrice =
        elig.eligible && quantity > 0 && discountTotal > 0
          ? Math.max(1, Math.round((lineBase - discountTotal) / quantity))
          : product.price_pkr

      if (!groupedBySeller.has(product.seller_id)) {
        groupedBySeller.set(product.seller_id, [])
      }
      groupedBySeller.get(product.seller_id).push({
        product,
        quantity,
        unitPrice,
        discountTotal: discountTotal + deliveryWaived,
        deliveryWaived,
      })
    }

    const now = new Date().toISOString()
    const createdOrders = []
    const getSeller = db.prepare('SELECT * FROM sellers WHERE id = ?')
    const insertOrder = db.prepare(
      `INSERT INTO orders (
        id, customer_id, customer_name, customer_phone, seller_id, seller_name,
        sector, address_details, fulfillment, payment_method, status, eta_minutes,
        subtotal_pkr, delivery_fee_pkr, discount_pkr, total_pkr, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', ?, ?, ?, ?, ?, ?, ?)`
    )
    const insertOrderItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price_pkr, line_total_pkr)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    const decrementStock = db.prepare(
      `UPDATE products
       SET stock_count = MAX(0, stock_count - ?),
           in_stock = CASE WHEN MAX(0, stock_count - ?) <= 0 THEN 0 ELSE in_stock END,
           updated_at = ?
       WHERE id = ?`
    )

    for (const [sellerId, lineItems] of groupedBySeller.entries()) {
      const seller = getSeller.get(sellerId)
      const orderId = `KIQ-${Math.floor(5000 + Math.random() * 4900)}-${Date.now().toString().slice(-3)}`
      const subtotalPKR = lineItems.reduce((sum, li) => sum + li.unitPrice * li.quantity, 0)
      const discountPKR = lineItems.reduce((sum, li) => sum + li.discountTotal, 0)
      const maxDelWaived = Math.max(0, ...lineItems.map((li) => li.deliveryWaived || 0))
      const rawDeliveryFee = fulfillment === 'delivery' ? seller?.delivery_fee || 120 : 0
      const deliveryFeePKR = Math.max(0, rawDeliveryFee - maxDelWaived)
      const totalPKR = subtotalPKR + deliveryFeePKR
      const etaMinutes =
        fulfillment === 'delivery'
          ? seller?.delivery_time_min || 28
          : seller?.pickup_time_min || 12

      insertOrder.run(
        orderId,
        authUser?.id || null,
        customerName,
        customerPhone,
        sellerId,
        seller?.name || 'KhanaIQ Partner',
        sector,
        fulfillment === 'pickup' ? 'Self Pickup at Counter' : addressDetails,
        fulfillment,
        paymentMethod,
        etaMinutes,
        subtotalPKR,
        deliveryFeePKR,
        discountPKR,
        totalPKR,
        now,
        now
      )

      for (const li of lineItems) {
        insertOrderItem.run(
          orderId,
          li.product.id,
          li.product.name,
          li.quantity,
          li.unitPrice,
          li.unitPrice * li.quantity
        )
        decrementStock.run(li.quantity, li.quantity, now, li.product.id)
      }

      const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId)
      createdOrders.push(...attachOrderItems(db, [row]))
    }

    sendJson(201, { order: createdOrders[0], orders: createdOrders })
  })

  router.get('/api/orders/my', ({ requireAuth, db, sendJson }) => {
    const user = requireAuth()
    const rows = db
      .prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC')
      .all(user.id)
    sendJson(200, { orders: attachOrderItems(db, rows) })
  })

  router.get('/api/orders/seller', ({ requireRoles, db, sendJson }) => {
    const user = requireRoles('seller', 'admin')
    if (user.role === 'admin') {
      const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all()
      return sendJson(200, { orders: attachOrderItems(db, rows) })
    }
    if (!user.seller_id) return sendJson(200, { orders: [] })
    const rows = db
      .prepare('SELECT * FROM orders WHERE seller_id = ? ORDER BY created_at DESC')
      .all(user.seller_id)
    sendJson(200, { orders: attachOrderItems(db, rows) })
  })

  router.get('/api/orders', ({ requireRoles, db, sendJson }) => {
    requireRoles('admin')
    const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all()
    sendJson(200, { orders: attachOrderItems(db, rows) })
  })

  router.patch('/api/orders/:id/status', ({ requireAuth, params, body, db, sendJson }) => {
    const user = requireAuth()
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(params.id)
    if (!order) throw new ValidationError('Order not found', 404)

    const nextStatus = cleanEnum(body.status, 'Order status', VALID_STATUSES)

    const isSellerOwner = user.role === 'seller' && user.seller_id === order.seller_id
    const isAdmin = user.role === 'admin'
    const isCustomerCancel =
      user.role === 'customer' &&
      order.customer_id === user.id &&
      nextStatus === 'Cancelled' &&
      order.status === 'New'

    if (!isSellerOwner && !isAdmin && !isCustomerCancel) {
      throw new ValidationError('Not authorized to change this order status', 403)
    }

    db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(
      nextStatus,
      new Date().toISOString(),
      order.id
    )
    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id)
    sendJson(200, { order: attachOrderItems(db, [updated])[0] })
  })

  // Seller Dashboard & Automation
  router.get('/api/seller/dashboard', ({ requireRoles, query, db, sendJson }) => {
    const user = requireRoles('seller', 'admin')
    const sellerId =
      user.role === 'admin' && query.sellerId ? String(query.sellerId) : user.seller_id

    if (!sellerId) {
      throw new ValidationError('No seller shop associated with this user', 400)
    }

    const sellerRow = db.prepare('SELECT * FROM sellers WHERE id = ?').get(sellerId)
    if (!sellerRow) throw new ValidationError('Seller shop not found', 404)

    const products = db
      .prepare('SELECT * FROM products WHERE seller_id = ? ORDER BY created_at DESC')
      .all(sellerId)
      .map(mapProduct)

    const orders = attachOrderItems(
      db,
      db.prepare('SELECT * FROM orders WHERE seller_id = ? ORDER BY created_at DESC').all(sellerId)
    )

    const deals = db
      .prepare('SELECT * FROM deals WHERE seller_id = ? ORDER BY created_at DESC')
      .all(sellerId)
      .map(mapDeal)

    const automationRules = db
      .prepare('SELECT * FROM automation_rules WHERE seller_id = ?')
      .all(sellerId)
      .map((r) => ({
        id: r.id,
        sellerId: r.seller_id,
        name: r.name,
        description: r.description,
        enabled: Boolean(r.enabled),
        impact: r.impact,
      }))

    const revenuePKR = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.totalPKR, 0)

    const activeQueueCount = orders.filter(
      (o) => !['Completed', 'Cancelled'].includes(o.status)
    ).length

    sendJson(200, {
      seller: mapSeller(sellerRow),
      stats: {
        revenuePKR,
        totalOrders: orders.length,
        activeQueueCount,
        productCount: products.length,
        inStockCount: products.filter((p) => p.inStock).length,
        avgRating: Number(sellerRow.rating || 4.7),
      },
      products,
      orders,
      deals,
      automationRules,
    })
  })

  router.patch('/api/seller/automation/:ruleId', ({ requireRoles, params, db, sendJson }) => {
    const user = requireRoles('seller', 'admin')
    const rule = db.prepare('SELECT * FROM automation_rules WHERE id = ?').get(params.ruleId)
    if (!rule) throw new ValidationError('Automation rule not found', 404)

    if (user.role === 'seller' && user.seller_id !== rule.seller_id) {
      throw new ValidationError('Forbidden', 403)
    }

    const nextEnabled = rule.enabled ? 0 : 1
    db.prepare('UPDATE automation_rules SET enabled = ? WHERE id = ?').run(nextEnabled, rule.id)
    sendJson(200, {
      rule: {
        id: rule.id,
        sellerId: rule.seller_id,
        name: rule.name,
        description: rule.description,
        enabled: Boolean(nextEnabled),
        impact: rule.impact,
      },
    })
  })

  // Admin Control Center Dashboard
  router.get('/api/admin/dashboard', ({ requireRoles, db, sendJson }) => {
    requireRoles('admin')

    const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all().map(mapUser)
    const sellers = db.prepare('SELECT * FROM sellers ORDER BY created_at DESC').all().map(mapSeller)
    const products = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all().map(mapProduct)
    const deals = db.prepare('SELECT * FROM deals ORDER BY created_at DESC').all().map(mapDeal)
    const orders = attachOrderItems(
      db,
      db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all()
    )

    const totalRevenuePKR = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.totalPKR, 0)

    const statusCounts = VALID_STATUSES.map((status) => ({
      status,
      count: orders.filter((o) => o.status === status).length,
    })).filter((s) => s.count > 0)

    const sectorMap = new Map()
    orders.forEach((o) => {
      const prev = sectorMap.get(o.sector) || { sector: o.sector, orders: 0, revenuePKR: 0 }
      prev.orders += 1
      if (o.status !== 'Cancelled') prev.revenuePKR += o.totalPKR
      sectorMap.set(o.sector, prev)
    })

    sendJson(200, {
      stats: {
        totalUsers: users.length,
        totalCustomers: users.filter((u) => u.role === 'customer').length,
        totalSellers: sellers.length,
        verifiedSellers: sellers.filter((s) => s.isVerified).length,
        totalProducts: products.length,
        totalOrders: orders.length,
        activeDeals: deals.filter((d) => d.isActive).length,
        totalRevenuePKR,
        commissionRatePercent: 8.5,
      },
      statusCounts,
      sectorPerformance: Array.from(sectorMap.values()).sort((a, b) => b.revenuePKR - a.revenuePKR),
      users,
      sellers,
      deals,
      orders,
    })
  })
}
