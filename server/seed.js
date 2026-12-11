import { KHANAIQ_CATEGORIES } from '../src/shared/config/islamabad.js'
import {
  INITIAL_AUTOMATION_RULES,
  INITIAL_CUSTOMER_ADDRESSES,
  INITIAL_DEALS,
  PRODUCTS,
  SELLERS,
} from '../src/shared/data/mockMarketplace.js'
import { hashPassword } from './security.js'

export function seedDatabase(db) {
  const existingCatCount = db.prepare('SELECT COUNT(*) AS cnt FROM categories').get().cnt
  const now = new Date().toISOString()

  if (existingCatCount === 0) {
    const insertCat = db.prepare(
      `INSERT INTO categories (id, label, short_label, description, accent, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`
    )
    const insertSub = db.prepare(
      `INSERT INTO subcategories (id, category_id, label, types_json, seasonal, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`
    )

    KHANAIQ_CATEGORIES.forEach((cat, idx) => {
      insertCat.run(cat.id, cat.label, cat.shortLabel, cat.description || '', cat.accent || '', idx)
      ;(cat.subcategories || []).forEach((sub) => {
        insertSub.run(
          sub.id,
          cat.id,
          sub.label,
          JSON.stringify(sub.types || []),
          sub.seasonal ? 1 : 0
        )
      })
    })
  }

  const existingUsersCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt
  if (existingUsersCount === 0) {
    const insertUser = db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, phone, sector, preferred_fulfillment, seller_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )

    insertUser.run(
      'user-customer-demo',
      'Hamza Tariq',
      'customer@khanaiq.pk',
      hashPassword('Customer@123'),
      'customer',
      '+92 300 5551020',
      'F-7 Jinnah Super',
      'delivery',
      null,
      now
    )
    insertUser.run(
      'user-seller-savour',
      'Savour Blue Area Manager',
      'seller@khanaiq.pk',
      hashPassword('Seller@123'),
      'seller',
      '+92 51 2274000',
      'Blue Area',
      'delivery',
      'savour-blue-area',
      now
    )
    insertUser.run(
      'user-seller-ammi',
      "Ammi's Kitchen Host",
      'ammi@khanaiq.pk',
      hashPassword('Seller@123'),
      'seller',
      '+92 321 5558899',
      'F-10 Markaz',
      'delivery',
      'ammis-dastarkhwan',
      now
    )
    insertUser.run(
      'user-admin-demo',
      'KhanaIQ Platform Admin',
      'admin@khanaiq.pk',
      hashPassword('Admin@123'),
      'admin',
      '+92 51 111000999',
      'Blue Area',
      'delivery',
      null,
      now
    )
  }

  const existingSellersCount = db.prepare('SELECT COUNT(*) AS cnt FROM sellers').get().cnt
  if (existingSellersCount === 0) {
    const insertSeller = db.prepare(
      `INSERT INTO sellers (
        id, owner_user_id, name, business_type, category, categories_json,
        sector, address, operating_hours, rating, review_count,
        delivery_time_min, pickup_time_min, delivery_fee,
        supports_delivery, supports_pickup, is_verified, ai_highlight, image, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )

    SELLERS.forEach((s) => {
      const ownerId =
        s.id === 'savour-blue-area'
          ? 'user-seller-savour'
          : s.id === 'ammis-dastarkhwan'
          ? 'user-seller-ammi'
          : null
      insertSeller.run(
        s.id,
        ownerId,
        s.name,
        s.businessType,
        s.category,
        JSON.stringify(s.categories || [s.category]),
        s.sector,
        s.address || '',
        s.operatingHours || '9:00 AM – 11:00 PM',
        s.rating || 4.7,
        s.reviewCount || 0,
        s.deliveryTimeMin || 25,
        s.pickupTimeMin || 12,
        s.deliveryFee || 120,
        s.supportsDelivery === false ? 0 : 1,
        s.supportsPickup === false ? 0 : 1,
        s.isVerified ? 1 : 0,
        s.aiHighlight || '',
        s.image || '',
        now
      )
    })
  }

  const existingProductsCount = db.prepare('SELECT COUNT(*) AS cnt FROM products').get().cnt
  if (existingProductsCount === 0) {
    const insertProduct = db.prepare(
      `INSERT INTO products (
        id, seller_id, name, category, subcategory, product_type,
        price_pkr, quantity_label, unit_value, rating, prep_time_min,
        dietary, in_stock, stock_count, ai_score, attributes_json,
        description, image, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )

    PRODUCTS.forEach((p) => {
      insertProduct.run(
        p.id,
        p.sellerId,
        p.name,
        p.category,
        p.subcategory,
        p.productType || '',
        p.pricePKR,
        p.quantityLabel,
        p.unitValue || '',
        p.rating || 4.7,
        p.prepTimeMin || 15,
        p.dietary || 'Halal',
        p.inStock === false ? 0 : 1,
        p.inStock === false ? 0 : 30,
        p.aiScore || 90,
        JSON.stringify(p.attributes || {}),
        p.description || '',
        p.image || '',
        now,
        now
      )
    })
  }

  const existingDealsCount = db.prepare('SELECT COUNT(*) AS cnt FROM deals').get().cnt
  if (existingDealsCount === 0) {
    const insertDeal = db.prepare(
      `INSERT INTO deals (
        id, title, category, seller_id, product_id, sector,
        original_price_pkr, discounted_price_pkr, discount_percent,
        expires_at, is_active, is_demo_data,
        offer_source, discount_type, discount_value, min_order_pkr, max_discount_pkr,
        payment_method_rule, bank_or_network, eligible_cards_text, valid_until, terms,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )

    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    INITIAL_DEALS.forEach((d) => {
      insertDeal.run(
        d.id,
        d.title,
        d.category,
        d.sellerId,
        d.productId,
        d.sector,
        d.originalPricePKR,
        d.discountedPricePKR,
        d.discountPercent,
        d.expiresAt,
        d.isActive ? 1 : 0,
        d.isDemoData ? 1 : 0,
        'restaurant',
        'percentage',
        d.discountPercent,
        0,
        null,
        'any',
        '',
        'All Customers (Sample)',
        nextWeek,
        'Sample promotional offer; subject to seller availability.',
        now
      )
    })
  }

  // Seed clearly labelled sample bank/card & free delivery offers if not yet present
  const hasBankSample = db
    .prepare("SELECT 1 FROM deals WHERE id = 'deal-sample-visa-kabul'")
    .get()
  if (!hasBankSample) {
    const insertExtended = db.prepare(
      `INSERT OR IGNORE INTO deals (
        id, title, category, seller_id, product_id, sector,
        original_price_pkr, discounted_price_pkr, discount_percent,
        expires_at, is_active, is_demo_data,
        offer_source, discount_type, discount_value, min_order_pkr, max_discount_pkr,
        payment_method_rule, bank_or_network, eligible_cards_text, valid_until, terms,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    const in5Days = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
    const in2Days = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
    const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()

    insertExtended.run(
      'deal-sample-visa-kabul',
      'Visa Card Sample: 20% Off Kabuli Pulao (Cap Rs. 300)',
      'food',
      'kabul-f7',
      'prod-kabuli-kabul',
      'F-7 Jinnah Super',
      1350,
      1080,
      20,
      'Expires in 5 days (Sample)',
      1,
      1,
      'card',
      'percentage',
      20,
      1000,
      300,
      'visa',
      'Visa',
      'Visa Debit & Credit Cards (Sample — No official bank partnership claimed)',
      in5Days,
      'Min order Rs. 1,000. Max discount Rs. 300. Non-stackable sample rule.',
      now
    )
    insertExtended.run(
      'deal-sample-hbl-tehzeeb',
      'HBL Card Sample: Rs. 350 Off Belgian Fudge Cake',
      'bakery-desserts',
      'tehzeeb-blue-area',
      'prod-cake-tehzeeb',
      'Blue Area',
      2250,
      1900,
      16,
      'Expires in 2 days (Sample)',
      1,
      1,
      'bank',
      'fixed',
      350,
      1500,
      350,
      'bank_hbl',
      'HBL',
      'HBL Debit/Credit Cards (Sample — No official bank partnership claimed)',
      in2Days,
      'Min order Rs. 1,500. Valid on Blue Area orders.',
      now
    )
    insertExtended.run(
      'deal-sample-freedel-savour',
      'Free Delivery Sample on Savour Pulao Double',
      'food',
      'savour-blue-area',
      'prod-pulao-savour',
      'Blue Area',
      680,
      680,
      15,
      'Ends in 2 days (Sample)',
      1,
      1,
      'restaurant',
      'free_delivery',
      120,
      500,
      120,
      'any',
      '',
      'All Payment Methods (Sample)',
      in2Days,
      'Waives Rs. 120 delivery fee on orders Rs. 500+.',
      now
    )
    insertExtended.run(
      'deal-sample-expired',
      'Expired Sample Promo (Should Never Show Active)',
      'food',
      'smashcraft-f6',
      'prod-zinger-smashcraft',
      'F-6 Markaz',
      790,
      600,
      24,
      'Expired',
      1,
      1,
      'restaurant',
      'percentage',
      24,
      0,
      null,
      'any',
      '',
      'Expired',
      pastDate,
      'Expired sample offer for validation testing.',
      now
    )
  }

  const existingOrdersCount = db.prepare('SELECT COUNT(*) AS cnt FROM orders').get().cnt
  if (existingOrdersCount === 0) {
    const insertOrder = db.prepare(
      `INSERT INTO orders (
        id, customer_id, customer_name, customer_phone, seller_id, seller_name,
        sector, address_details, fulfillment, payment_method, status, eta_minutes,
        subtotal_pkr, delivery_fee_pkr, discount_pkr, total_pkr, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    const insertItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price_pkr, line_total_pkr)
       VALUES (?, ?, ?, ?, ?, ?)`
    )

    insertOrder.run(
      'KIQ-4821',
      'user-customer-demo',
      'Hamza Tariq',
      '+92 300 5551020',
      'savour-blue-area',
      'Savour Foods',
      'F-7 Jinnah Super',
      'Street 14, House 8, F-7/2',
      'delivery',
      'Cash on Delivery',
      'Preparing',
      18,
      1360,
      120,
      0,
      1480,
      new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      now
    )
    insertItem.run('KIQ-4821', 'prod-pulao-savour', 'Chicken Pulao Kabab (Double)', 2, 680, 1360)

    insertOrder.run(
      'KIQ-4790',
      'user-customer-demo',
      'Hamza Tariq',
      '+92 300 5551020',
      'ammis-dastarkhwan',
      "Ammi's Dastarkhwan",
      'F-10 Markaz',
      'Self Pickup at Counter',
      'pickup',
      'Cash on Delivery',
      'Completed',
      0,
      1100,
      0,
      0,
      1100,
      new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      now
    )
    insertItem.run('KIQ-4790', 'prod-biryani-ammi', 'Homemade Sindhi Chicken Biryani', 2, 550, 1100)

    insertOrder.run(
      'KIQ-4835',
      null,
      'Ayesha Khan',
      '+92 333 5552100',
      'savour-blue-area',
      'Savour Foods',
      'F-6 Markaz',
      'Street 7, House 19',
      'delivery',
      'Cash on Delivery',
      'New',
      24,
      1360,
      120,
      0,
      1480,
      new Date(Date.now() - 3 * 60 * 1000).toISOString(),
      now
    )
    insertItem.run('KIQ-4835', 'prod-pulao-savour', 'Chicken Pulao Kabab (Double)', 2, 680, 1360)
  }

  const existingAddrCount = db.prepare('SELECT COUNT(*) AS cnt FROM customer_addresses').get().cnt
  if (existingAddrCount === 0) {
    const insertAddr = db.prepare(
      `INSERT INTO customer_addresses (id, user_id, label, sector, details, is_default, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    INITIAL_CUSTOMER_ADDRESSES.forEach((a) => {
      insertAddr.run(a.id, 'user-customer-demo', a.label, a.sector, a.details, a.isDefault ? 1 : 0, now)
    })
  }

  const existingReviewsCount = db.prepare('SELECT COUNT(*) AS cnt FROM reviews').get().cnt
  if (existingReviewsCount === 0) {
    const insertRev = db.prepare(
      `INSERT INTO reviews (id, user_id, user_name, seller_id, product_id, rating, comment, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    insertRev.run(
      'rev-1',
      'user-customer-demo',
      'Hamza Tariq',
      'ammis-dastarkhwan',
      'prod-biryani-ammi',
      5,
      'Authentic home-cooked taste and generous portion for Rs. 550.',
      new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    )
    insertRev.run(
      'rev-2',
      'user-customer-demo',
      'Hamza Tariq',
      'savour-blue-area',
      'prod-pulao-savour',
      5,
      'Consistently hot and fresh in Blue Area, shami kababs are always crispy.',
      new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
    )
  }

  const existingWishlistCount = db.prepare('SELECT COUNT(*) AS cnt FROM wishlists').get().cnt
  if (existingWishlistCount === 0) {
    const insertWish = db.prepare(
      `INSERT INTO wishlists (user_id, product_id, created_at) VALUES (?, ?, ?)`
    )
    insertWish.run('user-customer-demo', 'prod-biryani-ammi', now)
    insertWish.run('user-customer-demo', 'prod-puff-tehzeeb', now)

    const insertFav = db.prepare(
      `INSERT INTO favorite_sellers (user_id, seller_id, created_at) VALUES (?, ?, ?)`
    )
    insertFav.run('user-customer-demo', 'savour-blue-area', now)
    insertFav.run('user-customer-demo', 'ammis-dastarkhwan', now)
    insertFav.run('user-customer-demo', 'tehzeeb-blue-area', now)
  }

  const existingRulesCount = db.prepare('SELECT COUNT(*) AS cnt FROM automation_rules').get().cnt
  if (existingRulesCount === 0) {
    const insertRule = db.prepare(
      `INSERT INTO automation_rules (id, seller_id, name, description, enabled, impact)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    INITIAL_AUTOMATION_RULES.forEach((r) => {
      insertRule.run(r.id, 'savour-blue-area', r.name, r.description, r.enabled ? 1 : 0, r.impact || '')
    })
  }
}
