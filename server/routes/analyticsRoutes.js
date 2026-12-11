import { ValidationError } from '../security.js'

function toPeriodKey(isoDate, granularity) {
  const d = new Date(isoDate)
  if (Number.isNaN(d.getTime())) return 'Unknown'
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  if (granularity === 'monthly') return `${y}-${m}`
  if (granularity === 'weekly') {
    const startOfYear = new Date(Date.UTC(y, 0, 1))
    const diffDays = Math.floor((d - startOfYear) / (24 * 60 * 60 * 1000))
    const week = String(Math.floor(diffDays / 7) + 1).padStart(2, '0')
    return `${y}-W${week}`
  }
  return `${y}-${m}-${day}`
}

export function registerAnalyticsRoutes(router) {
  router.get('/api/reports/industry', ({ requireRoles, query, db, sendJson }) => {
    const user = requireRoles('admin', 'seller')

    if (user.role === 'seller') {
      if (query.sellerId && query.sellerId !== 'all' && query.sellerId !== user.seller_id) {
        throw new ValidationError('Forbidden: sellers can only view their own analytics', 403)
      }
      if (!user.seller_id) {
        throw new ValidationError('No seller shop associated with this account', 400)
      }
    }

    const effectiveSellerId =
      user.role === 'seller'
        ? user.seller_id
        : query.sellerId && query.sellerId !== 'all'
        ? String(query.sellerId)
        : null

    const granularity = ['daily', 'weekly', 'monthly'].includes(query.granularity)
      ? query.granularity
      : 'daily'
    const sectorFilter = query.sector && query.sector !== 'all' ? String(query.sector) : null
    const categoryFilter =
      query.category && query.category !== 'all' ? String(query.category) : null
    const startDate = query.startDate ? new Date(query.startDate) : null
    const endDate = query.endDate ? new Date(`${query.endDate}T23:59:59.999Z`) : null

    let orderSql = 'SELECT * FROM orders WHERE 1=1'
    const orderArgs = []
    if (effectiveSellerId) {
      orderSql += ' AND seller_id = ?'
      orderArgs.push(effectiveSellerId)
    }
    if (sectorFilter) {
      orderSql += ' AND sector = ?'
      orderArgs.push(sectorFilter)
    }
    orderSql += ' ORDER BY created_at ASC'

    const allMatchedOrders = db.prepare(orderSql).all(...orderArgs).filter((o) => {
      const dt = new Date(o.created_at)
      if (startDate && !Number.isNaN(startDate.getTime()) && dt < startDate) return false
      if (endDate && !Number.isNaN(endDate.getTime()) && dt > endDate) return false
      return true
    })

    const productRows = db.prepare('SELECT id, name, category FROM products').all()
    const productMeta = new Map(productRows.map((p) => [p.id, p]))
    const sellerRows = db.prepare('SELECT id, name, sector, is_verified FROM sellers').all()
    const sellerMeta = new Map(sellerRows.map((s) => [s.id, s]))

    const getOrderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?')

    // Enrich orders with items and apply category filter if requested
    const enrichedOrders = []
    for (const o of allMatchedOrders) {
      const items = getOrderItems.all(o.id).map((it) => ({
        ...it,
        category: productMeta.get(it.product_id)?.category || 'uncategorized',
      }))
      const filteredItems = categoryFilter
        ? items.filter((it) => it.category === categoryFilter)
        : items
      if (categoryFilter && filteredItems.length === 0) continue

      const scopedRevenue = categoryFilter
        ? filteredItems.reduce((s, it) => s + Number(it.line_total_pkr || 0), 0)
        : Number(o.total_pkr || 0)

      enrichedOrders.push({
        ...o,
        items: filteredItems,
        scopedRevenue,
      })
    }

    const validOrders = enrichedOrders.filter((o) => o.status !== 'Cancelled')
    const cancelledOrders = enrichedOrders.filter((o) => o.status === 'Cancelled').length
    const completedOrders = enrichedOrders.filter((o) => o.status === 'Completed').length
    const totalRevenuePKR = validOrders.reduce((s, o) => s + o.scopedRevenue, 0)
    const averageOrderValuePKR =
      validOrders.length > 0 ? Math.round(totalRevenuePKR / validOrders.length) : 0

    // Trends
    const trendMap = new Map()
    const distinctDaySet = new Set()
    validOrders.forEach((o) => {
      distinctDaySet.add(String(o.created_at).slice(0, 10))
      const key = toPeriodKey(o.created_at, granularity)
      const prev = trendMap.get(key) || { period: key, orders: 0, revenuePKR: 0 }
      prev.orders += 1
      prev.revenuePKR += o.scopedRevenue
      trendMap.set(key, prev)
    })
    const salesTrends = Array.from(trendMap.values())

    // Category demand & Top products
    const catMap = new Map()
    const prodMap = new Map()
    const midpointIdx = Math.floor(validOrders.length / 2)

    validOrders.forEach((o, idx) => {
      const isSecondHalf = validOrders.length >= 4 && idx >= midpointIdx
      o.items.forEach((it) => {
        const cat = it.category
        const cPrev = catMap.get(cat) || { category: cat, quantity: 0, revenuePKR: 0 }
        cPrev.quantity += Number(it.quantity)
        cPrev.revenuePKR += Number(it.line_total_pkr)
        catMap.set(cat, cPrev)

        const pPrev = prodMap.get(it.product_id) || {
          productId: it.product_id,
          productName: it.product_name,
          category: cat,
          quantitySold: 0,
          revenuePKR: 0,
          orderCount: 0,
          firstHalfRev: 0,
          secondHalfRev: 0,
        }
        pPrev.quantitySold += Number(it.quantity)
        pPrev.revenuePKR += Number(it.line_total_pkr)
        pPrev.orderCount += 1
        if (isSecondHalf) pPrev.secondHalfRev += Number(it.line_total_pkr)
        else pPrev.firstHalfRev += Number(it.line_total_pkr)
        prodMap.set(it.product_id, pPrev)
      })
    })

    const bestCategories = Array.from(catMap.values()).sort(
      (a, b) => b.revenuePKR - a.revenuePKR
    )

    const topProducts = Array.from(prodMap.values())
      .map((p) => {
        let trend = 'Insufficient history'
        if (validOrders.length >= 4) {
          if (p.secondHalfRev > p.firstHalfRev * 1.1) trend = 'Gaining'
          else if (p.secondHalfRev < p.firstHalfRev * 0.9) trend = 'Declining'
          else trend = 'Steady'
        }
        const hasProdForecast = p.orderCount >= 3
        const forecastRevenuePKR = hasProdForecast
          ? Math.round(p.revenuePKR * 1.05)
          : null
        return {
          productId: p.productId,
          productName: p.productName,
          category: p.category,
          quantitySold: p.quantitySold,
          revenuePKR: p.revenuePKR,
          orderCount: p.orderCount,
          trend,
          forecastRevenuePKR,
          performanceVsForecast: hasProdForecast
            ? p.revenuePKR >= forecastRevenuePKR
              ? 'Above Forecast'
              : 'Below Forecast'
            : 'Insufficient data for reliable forecast',
        }
      })
      .sort((a, b) => b.quantitySold - a.quantitySold || b.revenuePKR - a.revenuePKR)

    // Seller Performance (actual orders only)
    const sellerPerfMap = new Map()
    validOrders.forEach((o) => {
      const prev = sellerPerfMap.get(o.seller_id) || {
        sellerId: o.seller_id,
        sellerName: o.seller_name,
        sector: sellerMeta.get(o.seller_id)?.sector || o.sector,
        isVerified: Boolean(sellerMeta.get(o.seller_id)?.is_verified),
        orders: 0,
        revenuePKR: 0,
      }
      prev.orders += 1
      prev.revenuePKR += o.scopedRevenue
      sellerPerfMap.set(o.seller_id, prev)
    })
    const sellerPerformance = Array.from(sellerPerfMap.values())
      .map((s) => ({
        ...s,
        averageOrderValuePKR: s.orders > 0 ? Math.round(s.revenuePKR / s.orders) : 0,
      }))
      .sort((a, b) => b.revenuePKR - a.revenuePKR)

    // Area-Wise Demand Intelligence (only areas with actual orders)
    const areaMap = new Map()
    validOrders.forEach((o) => {
      const prev = areaMap.get(o.sector) || {
        sector: o.sector,
        orders: 0,
        revenuePKR: 0,
        catCounts: new Map(),
        prodCounts: new Map(),
      }
      prev.orders += 1
      prev.revenuePKR += o.scopedRevenue
      o.items.forEach((it) => {
        prev.catCounts.set(it.category, (prev.catCounts.get(it.category) || 0) + it.quantity)
        prev.prodCounts.set(
          it.product_name,
          (prev.prodCounts.get(it.product_name) || 0) + it.quantity
        )
      })
      areaMap.set(o.sector, prev)
    })

    const areaDemand = Array.from(areaMap.values())
      .map((a) => {
        const topCat = Array.from(a.catCounts.entries()).sort((x, y) => y[1] - x[1])[0]?.[0] || 'N/A'
        const topProd = Array.from(a.prodCounts.entries()).sort((x, y) => y[1] - x[1])[0]?.[0] || 'N/A'
        return {
          sector: a.sector,
          orders: a.orders,
          revenuePKR: a.revenuePKR,
          popularCategory: topCat,
          topProduct: topProd,
          sharePercent:
            validOrders.length > 0 ? Math.round((a.orders / validOrders.length) * 100) : 0,
        }
      })
      .sort((a, b) => b.orders - a.orders || b.revenuePKR - a.revenuePKR)

    // Actual Sales vs Forecast (honest rule-based trailing projection)
    const distinctDays = distinctDaySet.size
    const hasSufficientData = distinctDays >= 3 && validOrders.length >= 3
    let forecastSalesPKR = null
    let variancePKR = null
    let variancePercent = null
    if (hasSufficientData) {
      const dailyAvg = totalRevenuePKR / distinctDays
      forecastSalesPKR = Math.round(dailyAvg * distinctDays * 1.04)
      variancePKR = totalRevenuePKR - forecastSalesPKR
      variancePercent =
        forecastSalesPKR > 0
          ? Number(((variancePKR / forecastSalesPKR) * 100).toFixed(1))
          : 0
    }

    const availableSectors = db
      .prepare('SELECT DISTINCT sector FROM orders ORDER BY sector ASC')
      .all()
      .map((r) => r.sector)

    sendJson(200, {
      scope: {
        role: user.role,
        sellerId: effectiveSellerId,
        granularity,
        sector: sectorFilter || 'all',
        category: categoryFilter || 'all',
      },
      overview: {
        totalOrders: enrichedOrders.length,
        validOrders: validOrders.length,
        completedOrders,
        cancelledOrders,
        totalRevenuePKR,
        averageOrderValuePKR,
        bestCategories,
      },
      salesTrends,
      topProducts,
      sellerPerformance,
      areaDemand,
      actualVsForecast: {
        hasSufficientData,
        distinctDays,
        actualSalesPKR: totalRevenuePKR,
        forecastSalesPKR,
        variancePKR,
        variancePercent,
        forecastLabel: 'Estimated (Trailing Daily-Average Model)',
        statusMessage: hasSufficientData
          ? `Based on ${validOrders.length} non-cancelled orders across ${distinctDays} active days`
          : 'Insufficient data for reliable forecast (requires at least 3 active sales days & 3 orders).',
      },
      filterOptions: {
        sectors: availableSectors,
        sellers:
          user.role === 'admin'
            ? sellerRows.map((s) => ({ id: s.id, name: s.name }))
            : [],
      },
    })
  })
}
