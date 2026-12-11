export function isOfferExpired(offer, now = new Date()) {
  if (!offer) return true
  if (offer.isActive === false) return true
  if (offer.validFrom) {
    const start = new Date(offer.validFrom)
    if (!Number.isNaN(start.getTime()) && now < start) return true
  }
  if (offer.validUntil) {
    const end = new Date(offer.validUntil)
    if (!Number.isNaN(end.getTime()) && now > end) return true
  }
  return false
}

function matchesPaymentMethod(rule, paymentMethod) {
  if (!rule || rule === 'any') return true
  const pm = String(paymentMethod || '').toLowerCase()
  if (!pm || pm === 'any') return false
  if (rule === 'visa') return pm.includes('visa') || pm.includes('card')
  if (rule === 'mastercard') return pm.includes('mastercard') || pm.includes('card')
  if (rule === 'debit_card') return pm.includes('debit') || pm.includes('card')
  if (rule === 'credit_card') return pm.includes('credit') || pm.includes('card')
  if (rule === 'bank_hbl') return pm.includes('hbl') || pm.includes('card')
  if (rule === 'bank_meezan') return pm.includes('meezan') || pm.includes('card')
  if (rule === 'bank_ubl') return pm.includes('ubl') || pm.includes('card')
  if (rule === 'jazzcash') return pm.includes('jazzcash') || pm.includes('easypaisa')
  return pm.includes(rule.toLowerCase())
}

export function evaluateOfferEligibility({
  offer,
  basePricePKR,
  deliveryFeePKR = 0,
  paymentMethod = 'any',
  now = new Date(),
}) {
  if (!offer) {
    return {
      eligible: false,
      reason: 'No offer provided',
      discountPKR: 0,
      deliveryDiscountPKR: 0,
      capped: false,
    }
  }

  if (offer.isActive === false) {
    return {
      eligible: false,
      reason: 'Offer is paused or inactive',
      discountPKR: 0,
      deliveryDiscountPKR: 0,
      capped: false,
    }
  }

  if (isOfferExpired(offer, now)) {
    return {
      eligible: false,
      reason: 'Offer has expired',
      discountPKR: 0,
      deliveryDiscountPKR: 0,
      capped: false,
    }
  }

  const minOrder = Number(offer.minOrderPKR || 0)
  if (minOrder > 0 && basePricePKR < minOrder) {
    return {
      eligible: false,
      reason: `Minimum order of Rs. ${minOrder.toLocaleString('en-PK')} required`,
      discountPKR: 0,
      deliveryDiscountPKR: 0,
      capped: false,
    }
  }

  const rule = offer.paymentMethodRule || 'any'
  if (rule !== 'any' && !matchesPaymentMethod(rule, paymentMethod)) {
    return {
      eligible: false,
      reason: `Requires ${offer.bankOrNetwork || rule.replace('_', ' ')} payment`,
      discountPKR: 0,
      deliveryDiscountPKR: 0,
      capped: false,
    }
  }

  const discountType = offer.discountType || 'percentage'
  let rawDiscount = 0
  let deliveryDiscountPKR = 0

  if (discountType === 'free_delivery') {
    deliveryDiscountPKR = Math.max(0, Number(deliveryFeePKR || 0))
  } else if (discountType === 'fixed') {
    const fixedAmt = Number(
      offer.discountValue || Math.max(0, basePricePKR - Number(offer.discountedPricePKR || basePricePKR))
    )
    rawDiscount = Math.min(basePricePKR, Math.max(0, fixedAmt))
  } else if (discountType === 'bogo') {
    rawDiscount = 0
  } else {
    const pct = Number(offer.discountValue || offer.discountPercent || 0)
    rawDiscount = Math.round((basePricePKR * pct) / 100)
    if (
      rawDiscount === 0 &&
      offer.discountedPricePKR &&
      Number(offer.discountedPricePKR) < basePricePKR
    ) {
      rawDiscount = basePricePKR - Number(offer.discountedPricePKR)
    }
  }

  let capped = false
  let discountPKR = rawDiscount
  if (
    offer.maxDiscountPKR !== null &&
    offer.maxDiscountPKR !== undefined &&
    Number(offer.maxDiscountPKR) > 0 &&
    discountPKR > Number(offer.maxDiscountPKR)
  ) {
    discountPKR = Number(offer.maxDiscountPKR)
    capped = true
  }

  return {
    eligible: true,
    reason: capped
      ? `Eligible (capped at Rs. ${Number(offer.maxDiscountPKR).toLocaleString('en-PK')})`
      : 'Eligible',
    discountPKR,
    deliveryDiscountPKR,
    capped,
  }
}

export function calculatePayableBreakdown({
  product,
  seller,
  fulfillmentMode = 'delivery',
  activeDeal = null,
  paymentMethod = 'any',
  now = new Date(),
}) {
  const basePricePKR = Number(product?.pricePKR || 0)

  const hasDeliveryFeeData =
    fulfillmentMode === 'pickup' ||
    (seller !== undefined &&
      seller !== null &&
      seller.deliveryFee !== undefined &&
      seller.deliveryFee !== null)

  const deliveryFeePKR =
    fulfillmentMode === 'pickup'
      ? 0
      : hasDeliveryFeeData
      ? Number(seller.deliveryFee)
      : null

  const offerCheck = activeDeal
    ? evaluateOfferEligibility({
        offer: activeDeal,
        basePricePKR,
        deliveryFeePKR: deliveryFeePKR ?? 0,
        paymentMethod,
        now,
      })
    : { eligible: false, reason: '', discountPKR: 0, deliveryDiscountPKR: 0, capped: false }

  const discountPKR = offerCheck.eligible
    ? offerCheck.discountPKR + offerCheck.deliveryDiscountPKR
    : 0

  const serviceFeePKR = 0
  const finalPayablePKR = hasDeliveryFeeData
    ? Math.max(0, basePricePKR + deliveryFeePKR + serviceFeePKR - discountPKR)
    : null

  return {
    basePricePKR,
    deliveryFeePKR,
    serviceFeePKR,
    discountPKR,
    finalPayablePKR,
    hasDeliveryFeeData,
    hasVerifiedDeal: offerCheck.eligible && discountPKR > 0,
    offerEligibility: offerCheck,
    discountPercent: offerCheck.eligible ? Number(activeDeal?.discountPercent || 0) : 0,
  }
}
