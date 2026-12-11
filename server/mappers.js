export function safeJsonParse(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback
  } catch {
    return fallback
  }
}

export function mapUser(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone || '',
    sector: row.sector || 'F-7 Jinnah Super',
    preferredFulfillment: row.preferred_fulfillment || 'delivery',
    sellerId: row.seller_id || null,
    createdAt: row.created_at,
  }
}

export function mapSeller(row) {
  if (!row) return null
  return {
    id: row.id,
    ownerUserId: row.owner_user_id || null,
    name: row.name,
    businessType: row.business_type,
    category: row.category,
    categories: safeJsonParse(row.categories_json, [row.category]),
    sector: row.sector,
    address: row.address || '',
    operatingHours: row.operating_hours || '9:00 AM – 11:00 PM',
    rating: Number(row.rating || 4.7),
    reviewCount: Number(row.review_count || 0),
    deliveryTimeMin: Number(row.delivery_time_min || 25),
    pickupTimeMin: Number(row.pickup_time_min || 12),
    deliveryFee: Number(row.delivery_fee || 120),
    supportsDelivery: Boolean(row.supports_delivery),
    supportsPickup: Boolean(row.supports_pickup),
    isVerified: Boolean(row.is_verified),
    aiHighlight: row.ai_highlight || '',
    image: row.image || '',
    createdAt: row.created_at,
  }
}

export function mapProduct(row) {
  if (!row) return null
  return {
    id: row.id,
    sellerId: row.seller_id,
    name: row.name,
    category: row.category,
    subcategory: row.subcategory,
    productType: row.product_type || '',
    pricePKR: Number(row.price_pkr),
    quantityLabel: row.quantity_label,
    unitValue: row.unit_value || '',
    rating: Number(row.rating || 4.7),
    prepTimeMin: Number(row.prep_time_min || 15),
    dietary: row.dietary || 'Halal',
    inStock: Boolean(row.in_stock),
    stockCount: Number(row.stock_count ?? 25),
    aiScore: Number(row.ai_score || 90),
    attributes: safeJsonParse(row.attributes_json, {}),
    description: row.description || '',
    image: row.image || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapDeal(row) {
  if (!row) return null
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    sellerId: row.seller_id,
    productId: row.product_id,
    sector: row.sector,
    originalPricePKR: Number(row.original_price_pkr),
    discountedPricePKR: Number(row.discounted_price_pkr),
    discountPercent: Number(row.discount_percent),
    expiresAt: row.expires_at,
    isActive: Boolean(row.is_active),
    isDemoData: Boolean(row.is_demo_data),
    offerSource: row.offer_source || 'restaurant',
    discountType: row.discount_type || 'percentage',
    discountValue: Number(row.discount_value || row.discount_percent || 0),
    minOrderPKR: Number(row.min_order_pkr || 0),
    maxDiscountPKR:
      row.max_discount_pkr !== null && row.max_discount_pkr !== undefined
        ? Number(row.max_discount_pkr)
        : null,
    paymentMethodRule: row.payment_method_rule || 'any',
    bankOrNetwork: row.bank_or_network || '',
    eligibleCardsText: row.eligible_cards_text || '',
    validFrom: row.valid_from || null,
    validUntil: row.valid_until || null,
    terms: row.terms || '',
    stackable: Boolean(row.stackable),
    createdAt: row.created_at,
  }
}

export function mapOrder(row, items = []) {
  if (!row) return null
  return {
    id: row.id,
    customerId: row.customer_id || null,
    customerName: row.customer_name,
    customerPhone: row.customer_phone || '',
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    sector: row.sector,
    addressDetails: row.address_details || '',
    fulfillment: row.fulfillment,
    paymentMethod: row.payment_method || 'Cash on Delivery',
    status: row.status,
    etaMinutes: Number(row.eta_minutes || 0),
    subtotalPKR: Number(row.subtotal_pkr),
    deliveryFeePKR: Number(row.delivery_fee_pkr || 0),
    discountPKR: Number(row.discount_pkr || 0),
    totalPKR: Number(row.total_pkr),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items: items.map((it) => ({
      productId: it.product_id,
      name: it.product_name,
      quantity: Number(it.quantity),
      pricePKR: Number(it.unit_price_pkr),
      lineTotalPKR: Number(it.line_total_pkr),
    })),
  }
}

export function mapReview(row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    sellerId: row.seller_id,
    productId: row.product_id,
    rating: Number(row.rating),
    comment: row.comment,
    createdAt: row.created_at,
  }
}
