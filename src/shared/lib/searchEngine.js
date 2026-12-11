import { KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { calculatePayableBreakdown } from '@/shared/lib/pricing'

const SPELLING_SYNONYMS = {
  biryani: ['biriyani', 'briyani', 'beryani', 'birani'],
  biriyani: ['biryani'],
  briyani: ['biryani'],
  pulao: ['pilaf', 'palao', 'pulav', 'plao'],
  pilaf: ['pulao'],
  kabab: ['kebab', 'kababs', 'kebabs'],
  kebab: ['kabab'],
  karahi: ['karai', 'kadai', 'karhai'],
  karai: ['karahi'],
  savour: ['savor', 'savourfoods'],
  savor: ['savour'],
  daal: ['dal', 'dhal', 'lentils', 'chawal'],
  dal: ['daal'],
  roti: ['chapati', 'chappati', 'naan'],
  chapati: ['roti'],
  tiffin: ['dabba', 'lunchbox', 'homemade', 'home'],
  dabba: ['tiffin'],
  homemade: ['home', 'ghar', 'ammi', 'kitchen'],
  ghar: ['homemade', 'home'],
  mutton: ['gosht', 'goat', 'lamb'],
  gosht: ['mutton', 'meat'],
  beef: ['cow', 'buffalo', 'nihari'],
  chicken: ['murghi', 'poultry', 'boneless', 'zinger', 'tikka'],
  murghi: ['chicken'],
  fish: ['rohu', 'catla', 'tilapia', 'trout', 'mahseer', 'pomfret', 'salmon', 'seafood'],
  rohu: ['fish', 'seafood'],
  bakery: ['bakeries', 'bread', 'pastry', 'pastries', 'croissant', 'patties', 'cake'],
  bakeries: ['bakery'],
  cake: ['cakes', 'chocolate', 'fudge'],
  grocery: ['groceries', 'mart', 'supermarket', 'rice', 'oil', 'eggs', 'essentials'],
  groceries: ['grocery'],
  fruit: ['fruits', 'apple', 'apples', 'mango', 'mangoes', 'kinnow', 'dates', 'ajwa'],
  fruits: ['fruit'],
  apple: ['apples', 'kulu'],
  apples: ['apple', 'kulu'],
  vegetable: ['vegetables', 'sabzi', 'potato', 'onion', 'tomato', 'spinach', 'palak'],
  vegetables: ['vegetable', 'sabzi'],
  sabzi: ['vegetables', 'vegetable'],
  beverage: ['beverages', 'juice', 'coffee', 'tea', 'latte', 'drink', 'drinks'],
  beverages: ['beverage', 'juice', 'drink'],
  meat: ['mutton', 'chicken', 'beef', 'buffalo', 'fish', 'poultry', 'cuts', 'zabiha'],
  esajees: ['esajee', 'esaji'],
  esajee: ['esajees'],
  tehzeeb: ['tehzeb'],
  tehzeb: ['tehzeeb'],
  burger: ['zinger', 'beef', 'smashcraft'],
  pizza: ['fajita', 'wood-fired'],
}

export function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/['’`"]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function expandTokenVariants(token) {
  const clean = normalizeText(token)
  if (!clean) return []
  const variants = new Set([clean])
  if (SPELLING_SYNONYMS[clean]) {
    SPELLING_SYNONYMS[clean].forEach((syn) => variants.add(syn))
  }
  return Array.from(variants)
}

export function matchesSearchText(haystack, query) {
  const cleanQuery = normalizeText(query)
  if (!cleanQuery) return true

  const cleanHaystack = normalizeText(haystack)
  if (cleanHaystack.includes(cleanQuery)) return true

  // Strip filler location/intent words like "best", "near me", "in f-10" when matching
  const cleanedTokens = cleanQuery
    .replace(/\b(best|near|me|in|at|the|fresh|good)\b/g, ' ')
    .split(' ')
    .filter((t) => t.length >= 2)

  if (cleanedTokens.length === 0) return true

  return cleanedTokens.every((token) => {
    const variants = expandTokenVariants(token)
    return variants.some((variant) => cleanHaystack.includes(variant))
  })
}

export function getCategoryLabel(categoryId) {
  return (
    KHANAIQ_CATEGORIES.find((c) => c.id === categoryId)?.label ||
    categoryId ||
    'Marketplace'
  )
}

export function getSubcategoryLabel(categoryId, subcategoryId) {
  const cat = KHANAIQ_CATEGORIES.find((c) => c.id === categoryId)
  return (
    cat?.subcategories?.find((s) => s.id === subcategoryId)?.label ||
    subcategoryId ||
    ''
  )
}

export function searchMarketplace({
  query = '',
  products = [],
  sellers = [],
  deals = [],
  selectedCategory = 'all',
  selectedSubcategory = 'all',
  selectedSellerId = null,
  fulfillmentMode = 'delivery',
  sortBy = 'ai',
}) {
  const sellerMap = new Map(sellers.map((s) => [s.id, s]))

  const matchedSellers = sellers.filter((seller) => {
    if (!seller) return false
    const sellerCats = Array.isArray(seller.categories)
      ? seller.categories
      : [seller.category]

    const matchesCategory =
      selectedCategory === 'all' ||
      selectedCategory === 'deals-offers' ||
      seller.category === selectedCategory ||
      sellerCats.includes(selectedCategory)

    const matchesFulfillment =
      fulfillmentMode === 'pickup'
        ? seller.supportsPickup !== false
        : seller.supportsDelivery !== false

    const sellerHaystack = [
      seller.name,
      seller.businessType,
      seller.sector,
      seller.address,
      seller.category,
      getCategoryLabel(seller.category),
      ...(sellerCats.map(getCategoryLabel)),
      seller.aiHighlight,
    ].join(' ')

    const matchesQuery = matchesSearchText(sellerHaystack, query)
    return matchesCategory && matchesFulfillment && matchesQuery
  })

  const filteredProducts = products.filter((product) => {
    if (!product) return false
    const seller = sellerMap.get(product.sellerId)
    const matchesCategory =
      selectedCategory === 'all' || product.category === selectedCategory
    const matchesSubcategory =
      selectedSubcategory === 'all' ||
      product.subcategory === selectedSubcategory
    const matchesSeller =
      !selectedSellerId || product.sellerId === selectedSellerId
    const matchesFulfillment =
      fulfillmentMode === 'pickup'
        ? seller?.supportsPickup !== false
        : seller?.supportsDelivery !== false

    const attrValues = product.attributes
      ? Object.values(product.attributes).join(' ')
      : ''

    const productHaystack = [
      product.name,
      product.description,
      product.category,
      getCategoryLabel(product.category),
      product.subcategory,
      getSubcategoryLabel(product.category, product.subcategory),
      product.productType,
      product.dietary,
      product.quantityLabel,
      attrValues,
      seller?.name,
      seller?.businessType,
      seller?.sector,
    ].join(' ')

    const matchesQuery = matchesSearchText(productHaystack, query)
    return (
      matchesCategory &&
      matchesSubcategory &&
      matchesSeller &&
      matchesFulfillment &&
      matchesQuery
    )
  })

  const dealByProduct = new Map()
  deals.forEach((d) => {
    if (d?.isActive && !dealByProduct.has(d.productId)) {
      dealByProduct.set(d.productId, d)
    }
  })

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'total-asc') {
      const pA = calculatePayableBreakdown({
        product: a,
        seller: sellerMap.get(a.sellerId),
        fulfillmentMode,
        activeDeal: dealByProduct.get(a.id) || null,
      })
      const pB = calculatePayableBreakdown({
        product: b,
        seller: sellerMap.get(b.sellerId),
        fulfillmentMode,
        activeDeal: dealByProduct.get(b.id) || null,
      })
      return (pA.finalPayablePKR ?? a.pricePKR ?? 0) - (pB.finalPayablePKR ?? b.pricePKR ?? 0)
    }
    if (sortBy === 'price-asc') return (a.pricePKR || 0) - (b.pricePKR || 0)
    if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0)
    if (sortBy === 'fastest') {
      const sA = sellerMap.get(a.sellerId)
      const sB = sellerMap.get(b.sellerId)
      const etaA =
        fulfillmentMode === 'pickup'
          ? sA?.pickupTimeMin || 15
          : sA?.deliveryTimeMin || 30
      const etaB =
        fulfillmentMode === 'pickup'
          ? sB?.pickupTimeMin || 15
          : sB?.deliveryTimeMin || 30
      return etaA - etaB
    }
    return (b.aiScore || 0) - (a.aiScore || 0)
  })

  return {
    matchedProducts: sortedProducts,
    matchedSellers,
  }
}

export function parseBudgetFromQuery(query) {
  const match = String(query || '').match(
    /(?:under|below|max|upto|up to|rs\.?)\s*(\d{2,5})/i
  )
  return match ? Number(match[1]) : null
}

export function detectCategoryFromQuery(query) {
  const q = normalizeText(query)
  if (!q) return null

  const categoryHints = [
    { id: 'meat-fresh-food', words: ['meat', 'mutton', 'cow beef', 'buffalo', 'chicken', 'rohu', 'fish', 'seafood', 'gosht', 'desi chicken'] },
    { id: 'fruits', words: ['fruit', 'fruits', 'apple', 'apples', 'mango', 'mangoes', 'kinnow', 'dates', 'ajwa', 'kulu'] },
    { id: 'vegetables', words: ['vegetable', 'vegetables', 'sabzi', 'spinach', 'palak', 'potato', 'onion', 'tomato'] },
    { id: 'grocery', words: ['grocery', 'groceries', 'mart', 'rice', 'basmati', 'oil', 'eggs', 'esajee', 'atta', 'daal'] },
    { id: 'bakery-desserts', words: ['bakery', 'bakeries', 'cake', 'sourdough', 'croissant', 'patties', 'tehzeeb', 'loafology', 'gulab jamun'] },
    { id: 'beverages', words: ['beverage', 'beverages', 'juice', 'latte', 'coffee', 'tea', 'smoothie'] },
    { id: 'food', words: ['food', 'burger', 'pizza', 'biryani', 'pulao', 'karahi', 'tikka', 'soup', 'tiffin', 'homemade', 'savour', 'kabul'] },
  ]

  for (const hint of categoryHints) {
    if (hint.words.some((w) => q.includes(w))) {
      return hint.id
    }
  }
  return null
}

export function runLiveMatch({
  query = '',
  products = [],
  sellers = [],
  selectedSector = '',
  fulfillmentMode = 'delivery',
  categoryFilter = 'all',
  maxBudget = null,
  strictLocation = false,
}) {
  const sellerMap = new Map(sellers.map((s) => [s.id, s]))
  const parsedBudget = parseBudgetFromQuery(query)
  const effectiveBudget = maxBudget || parsedBudget
  const detectedCategory = detectCategoryFromQuery(query)
  const effectiveCategory =
    categoryFilter !== 'all' ? categoryFilter : detectedCategory || 'all'

  const sectorPrefix = normalizeText(selectedSector).split(' ')[0]

  const cleanedTopic = normalizeText(query)
    .replace(/\b(under|below|max|upto|up to|rs|pkr|best|value|fast|near|me|in|or|and|for)\b/g, ' ')
    .replace(/\b\d{2,5}\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  const topicTokens = cleanedTopic.split(' ').filter((t) => t.length >= 2)

  const scoredProducts = products
    .filter((product) => {
      if (!product || product.inStock === false) return false
      const seller = sellerMap.get(product.sellerId)
      if (!seller) return false

      if (fulfillmentMode === 'pickup' && seller.supportsPickup === false) {
        return false
      }
      if (fulfillmentMode === 'delivery' && seller.supportsDelivery === false) {
        return false
      }
      if (
        effectiveCategory !== 'all' &&
        effectiveCategory !== 'deals-offers' &&
        product.category !== effectiveCategory
      ) {
        return false
      }
      if (effectiveBudget && product.pricePKR > effectiveBudget) {
        return false
      }

      const sellerSectorNorm = normalizeText(seller.sector)
      const isNearSector =
        sectorPrefix && sellerSectorNorm.includes(sectorPrefix)
      if (strictLocation && !isNearSector) {
        return false
      }

      if (topicTokens.length > 0) {
        const attrValues = product.attributes
          ? Object.values(product.attributes).join(' ')
          : ''
        const haystack = normalizeText(
          [
            product.name,
            product.description,
            product.category,
            getCategoryLabel(product.category),
            product.subcategory,
            product.productType,
            product.dietary,
            product.quantityLabel,
            attrValues,
            seller.name,
            seller.businessType,
            seller.sector,
          ].join(' ')
        )

        const hasAnyTokenMatch = topicTokens.some((token) =>
          expandTokenVariants(token).some((variant) => haystack.includes(variant))
        )
        if (!hasAnyTokenMatch && !detectedCategory) {
          return false
        }
      }

      return true
    })
    .map((product) => {
      const seller = sellerMap.get(product.sellerId)
      let score = (product.aiScore || 80) * 0.5 + (product.rating || 4.5) * 6
      const reasons = []

      if (effectiveBudget) {
        score += 20
        reasons.push(`Within Rs. ${effectiveBudget.toLocaleString('en-PK')}`)
      }

      const isNearSector =
        sectorPrefix && normalizeText(seller?.sector).includes(sectorPrefix)
      if (isNearSector) {
        score += 18
        reasons.push(`Located in ${seller.sector}`)
      }

      const eta =
        fulfillmentMode === 'pickup'
          ? seller?.pickupTimeMin || 15
          : seller?.deliveryTimeMin || 30
      if (eta <= 25) {
        score += 10
        reasons.push(`Fast ${eta}m ${fulfillmentMode}`)
      }

      if (effectiveCategory !== 'all') {
        reasons.push(getCategoryLabel(effectiveCategory))
      }

      if (reasons.length === 0) {
        reasons.push(`${product.unitValue || 'Great value'} • ${product.rating}★`)
      }

      return {
        product,
        seller,
        score,
        eta,
        reason: reasons.slice(0, 2).join(' • '),
      }
    })
    .sort((a, b) => b.score - a.score)

  const matchedSellerIds = new Set(scoredProducts.map((m) => m.seller.id))
  const matchedSellers = sellers.filter((s) => matchedSellerIds.has(s.id))

  return {
    matches: scoredProducts.slice(0, 6),
    totalMatches: scoredProducts.length,
    matchedSellers,
    appliedFilters: {
      effectiveBudget,
      effectiveCategory,
      strictLocation,
    },
  }
}
