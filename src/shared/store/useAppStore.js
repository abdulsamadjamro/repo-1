import { create } from 'zustand'
import {
  authApi,
  catalogApi,
  customerApi,
  getStoredToken,
  ordersApi,
  sellerApi,
  setStoredToken,
} from '@/shared/api/client'
import { KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import {
  INITIAL_AUTOMATION_RULES,
  INITIAL_CUSTOMER_ADDRESSES,
  INITIAL_CUSTOMER_ORDERS,
  INITIAL_CUSTOMER_REVIEWS,
  INITIAL_DEALS,
  INITIAL_SELLER_ORDERS,
  PRODUCTS,
  SELLERS,
} from '@/shared/data/mockMarketplace'

function readLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeLocalJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch {
    // ignore storage errors
  }
}

export const useAppStore = create((set, get) => ({
  // Backend & Auth State
  backendConnected: false,
  isBootstrapping: false,
  user: null,
  sellerShop: null,
  token: getStoredToken(),

  // Location & Fulfillment
  selectedCity: 'Islamabad',
  selectedSector: readLocalJson('khanaiq_sector', 'F-7 Jinnah Super'),
  fulfillmentMode: readLocalJson('khanaiq_fulfillment', 'delivery'),
  setSelectedCity: (city) => set({ selectedCity: city }),
  setSelectedSector: (sector) => {
    writeLocalJson('khanaiq_sector', sector)
    set({ selectedSector: sector })
  },
  setFulfillmentMode: (mode) => {
    writeLocalJson('khanaiq_fulfillment', mode)
    set({ fulfillmentMode: mode })
  },

  // Live Marketplace Catalog (synced from backend, fallback to seed)
  categories: KHANAIQ_CATEGORIES,
  catalogProducts: PRODUCTS,
  catalogSellers: SELLERS,
  deals: INITIAL_DEALS,

  // Search History & Recently Viewed
  recentSearches: readLocalJson('khanaiq_recent_searches', [
    'Biryani',
    'Savour Foods',
    'Desi Chicken',
    'Kala Kulu Apples',
  ]),
  addRecentSearch: (term) =>
    set((state) => {
      const clean = String(term || '').trim()
      if (!clean) return state
      const next = [
        clean,
        ...state.recentSearches.filter(
          (item) => item.toLowerCase() !== clean.toLowerCase()
        ),
      ].slice(0, 6)
      writeLocalJson('khanaiq_recent_searches', next)
      return { recentSearches: next }
    }),
  clearRecentSearches: () => {
    writeLocalJson('khanaiq_recent_searches', [])
    set({ recentSearches: [] })
  },

  recentlyViewedIds: readLocalJson('khanaiq_recently_viewed', [
    'prod-pulao-savour',
    'prod-biryani-ammi',
    'prod-apple-gulberg',
  ]),
  recordRecentlyViewed: (productId) =>
    set((state) => {
      if (!productId) return state
      const next = [
        productId,
        ...state.recentlyViewedIds.filter((id) => id !== productId),
      ].slice(0, 8)
      writeLocalJson('khanaiq_recently_viewed', next)
      return { recentlyViewedIds: next }
    }),

  // Cart & Drawer
  cart: readLocalJson('khanaiq_cart', []),
  isCartOpen: false,
  setCartOpen: (open) => set({ isCartOpen: open }),

  addToCart: (product, dealOverride = null) =>
    set((state) => {
      const effectiveProduct = dealOverride
        ? {
            ...product,
            pricePKR: dealOverride.discountedPricePKR,
            originalPricePKR: dealOverride.originalPricePKR,
            appliedDealId: dealOverride.id,
          }
        : product
      const existing = state.cart.find(
        (item) => item.product.id === effectiveProduct.id
      )
      const nextCart = existing
        ? state.cart.map((item) =>
            item.product.id === effectiveProduct.id
              ? { ...item, product: effectiveProduct, quantity: item.quantity + 1 }
              : item
          )
        : [...state.cart, { product: effectiveProduct, quantity: 1 }]
      writeLocalJson('khanaiq_cart', nextCart)
      return { cart: nextCart }
    }),

  updateCartQuantity: (productId, delta) =>
    set((state) => {
      const nextCart = state.cart
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
      writeLocalJson('khanaiq_cart', nextCart)
      return { cart: nextCart }
    }),

  removeFromCart: (productId) =>
    set((state) => {
      const nextCart = state.cart.filter((item) => item.product.id !== productId)
      writeLocalJson('khanaiq_cart', nextCart)
      return { cart: nextCart }
    }),

  clearCart: () => {
    writeLocalJson('khanaiq_cart', [])
    set({ cart: [] })
  },

  // Comparison (up to 4 products)
  compareIds: readLocalJson('khanaiq_compare', [
    'prod-pulao-savour',
    'prod-biryani-ammi',
  ]),
  toggleCompare: (productId) =>
    set((state) => {
      let next
      if (state.compareIds.includes(productId)) {
        next = state.compareIds.filter((id) => id !== productId)
      } else if (state.compareIds.length >= 4) {
        next = [...state.compareIds.slice(1), productId]
      } else {
        next = [...state.compareIds, productId]
      }
      writeLocalJson('khanaiq_compare', next)
      return { compareIds: next }
    }),
  clearCompare: () => {
    writeLocalJson('khanaiq_compare', [])
    set({ compareIds: [] })
  },

  // Saved Wishlist & Favourite Sellers
  savedIds: readLocalJson('khanaiq_saved', ['prod-biryani-ammi', 'prod-puff-tehzeeb']),
  toggleSaved: async (productId) => {
    const state = get()
    const optimistic = state.savedIds.includes(productId)
      ? state.savedIds.filter((id) => id !== productId)
      : [...state.savedIds, productId]
    writeLocalJson('khanaiq_saved', optimistic)
    set({ savedIds: optimistic })

    if (state.token && state.backendConnected) {
      try {
        const res = await customerApi.toggleWishlist(productId)
        set({ savedIds: res.wishlistIds })
        writeLocalJson('khanaiq_saved', res.wishlistIds)
      } catch {
        // keep optimistic local state
      }
    }
  },

  favouriteSellerIds: ['savour-blue-area', 'ammis-dastarkhwan', 'tehzeeb-blue-area'],
  toggleFavouriteSeller: async (sellerId) => {
    const state = get()
    const optimistic = state.favouriteSellerIds.includes(sellerId)
      ? state.favouriteSellerIds.filter((id) => id !== sellerId)
      : [...state.favouriteSellerIds, sellerId]
    set({ favouriteSellerIds: optimistic })

    if (state.token && state.backendConnected) {
      try {
        const res = await customerApi.toggleFavoriteSeller(sellerId)
        set({ favouriteSellerIds: res.favoriteSellerIds })
      } catch {
        // ignore
      }
    }
  },

  // Customer Profile, Addresses, Orders & Reviews
  customerProfile: {
    name: 'Guest Shopper',
    email: '',
    phone: '',
    preferredFulfillment: 'delivery',
  },
  customerAddresses: INITIAL_CUSTOMER_ADDRESSES,
  customerReviews: INITIAL_CUSTOMER_REVIEWS,
  customerOrders: INITIAL_CUSTOMER_ORDERS,

  // Seller Dashboard State
  sellerProducts: PRODUCTS.slice(0, 8),
  sellerOrders: INITIAL_SELLER_ORDERS,
  automationRules: INITIAL_AUTOMATION_RULES,

  // Bootstrap & Auth Actions
  refreshCatalog: async () => {
    try {
      const [catRes, sellRes, prodRes, dealRes] = await Promise.all([
        catalogApi.getCategories(),
        catalogApi.getSellers(),
        catalogApi.getProducts(),
        catalogApi.getDeals(),
      ])
      set({
        backendConnected: true,
        categories: catRes.categories || KHANAIQ_CATEGORIES,
        catalogSellers: sellRes.sellers || SELLERS,
        catalogProducts: prodRes.products || PRODUCTS,
        deals: dealRes.deals || INITIAL_DEALS,
      })
      return true
    } catch {
      set({ backendConnected: false })
      return false
    }
  },

  bootstrapApp: async () => {
    set({ isBootstrapping: true })
    const connected = await get().refreshCatalog()
    const token = get().token
    if (connected && token) {
      try {
        const me = await authApi.me()
        set({
          user: me.user,
          sellerShop: me.seller || null,
          customerProfile: {
            name: me.user.name,
            email: me.user.email,
            phone: me.user.phone || '',
            preferredFulfillment: me.user.preferredFulfillment || 'delivery',
          },
          customerAddresses: me.addresses || [],
          savedIds: me.wishlistIds || [],
          favouriteSellerIds: me.favoriteSellerIds || [],
        })
        if (me.user.role === 'customer') {
          await get().loadCustomerData()
        } else if (me.user.role === 'seller') {
          await get().loadSellerDashboard()
        }
      } catch {
        setStoredToken('')
        set({ token: '', user: null, sellerShop: null })
      }
    }
    set({ isBootstrapping: false })
  },

  loadCustomerData: async () => {
    if (!get().token) return
    try {
      const [ordRes, revRes] = await Promise.all([
        ordersApi.getMyOrders(),
        catalogApi.getReviews({ userId: get().user?.id }),
      ])
      set({
        customerOrders: ordRes.orders || [],
        customerReviews: revRes.reviews || [],
      })
    } catch {
      // ignore if unauthenticated
    }
  },

  loadSellerDashboard: async () => {
    if (!get().token) return
    try {
      const dash = await sellerApi.getDashboard()
      set({
        sellerShop: dash.seller,
        sellerProducts: dash.products || [],
        sellerOrders: dash.orders || [],
        automationRules: dash.automationRules || [],
      })
    } catch {
      // ignore
    }
  },

  login: async (email, password) => {
    const res = await authApi.login({ email, password })
    setStoredToken(res.token)
    set({
      token: res.token,
      backendConnected: true,
      user: res.user,
      sellerShop: res.seller || null,
      customerProfile: {
        name: res.user.name,
        email: res.user.email,
        phone: res.user.phone || '',
        preferredFulfillment: res.user.preferredFulfillment || 'delivery',
      },
      customerAddresses: res.addresses || [],
      savedIds: res.wishlistIds || [],
      favouriteSellerIds: res.favoriteSellerIds || [],
    })
    if (res.user.role === 'customer') {
      await get().loadCustomerData()
    } else if (res.user.role === 'seller') {
      await get().loadSellerDashboard()
    }
    return res
  },

  register: async (payload) => {
    const res = await authApi.register(payload)
    setStoredToken(res.token)
    set({
      token: res.token,
      backendConnected: true,
      user: res.user,
      sellerShop: res.seller || null,
      customerProfile: {
        name: res.user.name,
        email: res.user.email,
        phone: res.user.phone || '',
        preferredFulfillment: res.user.preferredFulfillment || 'delivery',
      },
      customerAddresses: res.addresses || [],
      savedIds: res.wishlistIds || [],
      favouriteSellerIds: res.favoriteSellerIds || [],
    })
    await get().refreshCatalog()
    if (res.user.role === 'customer') {
      await get().loadCustomerData()
    } else if (res.user.role === 'seller') {
      await get().loadSellerDashboard()
    }
    return res
  },

  logout: () => {
    setStoredToken('')
    set({
      token: '',
      user: null,
      sellerShop: null,
      customerOrders: [],
      customerAddresses: [],
      customerReviews: [],
      customerProfile: {
        name: 'Guest Shopper',
        email: '',
        phone: '',
        preferredFulfillment: 'delivery',
      },
    })
  },

  // Customer Profile & Addresses
  updateCustomerProfile: async (patch) => {
    if (get().token && get().backendConnected) {
      const res = await customerApi.updateProfile(patch)
      set((state) => ({
        user: res.user,
        customerProfile: { ...state.customerProfile, ...patch, name: res.user.name, phone: res.user.phone },
      }))
      return res.user
    }
    set((state) => ({
      customerProfile: { ...state.customerProfile, ...patch },
    }))
    return get().customerProfile
  },

  addCustomerAddress: async (address) => {
    if (get().token && get().backendConnected) {
      const res = await customerApi.addAddress(address)
      set({ customerAddresses: res.addresses })
      return res.addresses
    }
    set((state) => ({
      customerAddresses: [
        ...state.customerAddresses,
        { id: `addr-${Date.now()}`, isDefault: false, ...address },
      ],
    }))
    return get().customerAddresses
  },

  setDefaultAddress: async (id) => {
    if (get().token && get().backendConnected) {
      const res = await customerApi.setDefaultAddress(id)
      set({ customerAddresses: res.addresses })
    }
  },

  deleteCustomerAddress: async (id) => {
    if (get().token && get().backendConnected) {
      const res = await customerApi.deleteAddress(id)
      set({ customerAddresses: res.addresses })
    }
  },

  addCustomerReview: async (review) => {
    if (get().token && get().backendConnected) {
      const res = await catalogApi.createReview(review)
      set((state) => ({
        customerReviews: [res.review, ...state.customerReviews],
      }))
      await get().refreshCatalog()
      return res.review
    }
    const localRev = { id: `rev-${Date.now()}`, createdAt: new Date().toISOString(), ...review }
    set((state) => ({
      customerReviews: [localRev, ...state.customerReviews],
    }))
    return localRev
  },

  // Order Checkout
  placeOrder: async ({
    addressNote = '',
    customerName = '',
    customerPhone = '',
    paymentMethod = 'Cash on Delivery',
  } = {}) => {
    const state = get()
    if (state.cart.length === 0) return null

    if (state.backendConnected) {
      const payload = {
        fulfillment: state.fulfillmentMode,
        sector: state.selectedSector,
        addressDetails: addressNote,
        customerName: customerName || state.user?.name || state.customerProfile.name || 'Islamabad Customer',
        customerPhone: customerPhone || state.user?.phone || state.customerProfile.phone || '',
        paymentMethod,
        items: state.cart.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
          applyDeal: Boolean(item.product.appliedDealId),
        })),
      }
      const res = await ordersApi.create(payload)
      const createdOrders = res.orders || [res.order]
      writeLocalJson('khanaiq_cart', [])
      set({
        customerOrders: [...createdOrders, ...state.customerOrders],
        cart: [],
        isCartOpen: false,
      })
      await get().refreshCatalog()
      return createdOrders[0]
    }

    // Fallback offline demo mode
    const firstSeller = state.catalogSellers.find(
      (s) => s.id === state.cart[0].product.sellerId
    )
    const subtotal = state.cart.reduce(
      (sum, item) => sum + item.product.pricePKR * item.quantity,
      0
    )
    const deliveryFee =
      state.fulfillmentMode === 'delivery' ? firstSeller?.deliveryFee || 120 : 0

    const newOrder = {
      id: `KIQ-${Math.floor(4850 + Math.random() * 500)}`,
      createdAt: new Date().toISOString(),
      sellerName: firstSeller?.name || 'KhanaIQ Partner',
      sector: state.selectedSector,
      addressDetails: addressNote,
      fulfillment: state.fulfillmentMode,
      paymentMethod,
      status: 'New',
      etaMinutes:
        state.fulfillmentMode === 'delivery'
          ? firstSeller?.deliveryTimeMin || 28
          : firstSeller?.pickupTimeMin || 15,
      totalPKR: subtotal + deliveryFee,
      items: state.cart.map((item) => ({
        name: item.product.name,
        quantity: item.quantity,
        pricePKR: item.product.pricePKR,
      })),
    }

    writeLocalJson('khanaiq_cart', [])
    set({
      customerOrders: [newOrder, ...state.customerOrders],
      cart: [],
      isCartOpen: false,
    })
    return newOrder
  },

  // Seller Product & Order Operations
  toggleProductStock: async (productId) => {
    const prod = get().catalogProducts.find((p) => p.id === productId)
    if (!prod) return
    const nextInStock = !prod.inStock

    if (get().token && get().backendConnected) {
      const res = await catalogApi.updateProduct(productId, { inStock: nextInStock })
      set((state) => ({
        sellerProducts: state.sellerProducts.map((p) =>
          p.id === productId ? res.product : p
        ),
        catalogProducts: state.catalogProducts.map((p) =>
          p.id === productId ? res.product : p
        ),
      }))
      return
    }

    set((state) => ({
      sellerProducts: state.sellerProducts.map((p) =>
        p.id === productId ? { ...p, inStock: nextInStock } : p
      ),
      catalogProducts: state.catalogProducts.map((p) =>
        p.id === productId ? { ...p, inStock: nextInStock } : p
      ),
    }))
  },

  updateProductPrice: async (productId, newPrice) => {
    const pricePKR = Number(newPrice)
    if (!Number.isFinite(pricePKR) || pricePKR < 10) return

    if (get().token && get().backendConnected) {
      const res = await catalogApi.updateProduct(productId, { pricePKR })
      set((state) => ({
        sellerProducts: state.sellerProducts.map((p) =>
          p.id === productId ? res.product : p
        ),
        catalogProducts: state.catalogProducts.map((p) =>
          p.id === productId ? res.product : p
        ),
      }))
      return
    }

    set((state) => ({
      sellerProducts: state.sellerProducts.map((p) =>
        p.id === productId ? { ...p, pricePKR } : p
      ),
      catalogProducts: state.catalogProducts.map((p) =>
        p.id === productId ? { ...p, pricePKR } : p
      ),
    }))
  },

  updateSellerProduct: async (productId, patch) => {
    if (get().token && get().backendConnected) {
      const res = await catalogApi.updateProduct(productId, patch)
      set((state) => ({
        sellerProducts: state.sellerProducts.map((p) =>
          p.id === productId ? res.product : p
        ),
        catalogProducts: state.catalogProducts.map((p) =>
          p.id === productId ? res.product : p
        ),
      }))
      return res.product
    }
    return null
  },

  addSellerProduct: async (productInput) => {
    if (get().token && get().backendConnected) {
      const res = await catalogApi.createProduct(productInput)
      set((state) => ({
        sellerProducts: [res.product, ...state.sellerProducts],
        catalogProducts: [res.product, ...state.catalogProducts],
      }))
      return res.product
    }

    const newProd = {
      id: `prod-custom-${Date.now()}`,
      sellerId: get().user?.sellerId || 'savour-blue-area',
      rating: 4.8,
      prepTimeMin: 15,
      dietary: 'Halal',
      inStock: true,
      stockCount: 25,
      aiScore: 90,
      unitValue: `Rs. ${productInput.pricePKR} / unit`,
      image:
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
      ...productInput,
    }
    set((state) => ({
      sellerProducts: [newProd, ...state.sellerProducts],
      catalogProducts: [newProd, ...state.catalogProducts],
    }))
    return newProd
  },

  deleteSellerProduct: async (productId) => {
    if (get().token && get().backendConnected) {
      await catalogApi.deleteProduct(productId)
    }
    set((state) => ({
      sellerProducts: state.sellerProducts.filter((p) => p.id !== productId),
      catalogProducts: state.catalogProducts.filter((p) => p.id !== productId),
    }))
  },

  updateOrderStatus: async (orderId, nextStatus) => {
    if (get().token && get().backendConnected) {
      const res = await ordersApi.updateStatus(orderId, nextStatus)
      set((state) => ({
        sellerOrders: state.sellerOrders.map((o) =>
          o.id === orderId ? res.order : o
        ),
        customerOrders: state.customerOrders.map((o) =>
          o.id === orderId ? res.order : o
        ),
      }))
      return res.order
    }
    set((state) => ({
      sellerOrders: state.sellerOrders.map((o) =>
        o.id === orderId ? { ...o, status: nextStatus } : o
      ),
      customerOrders: state.customerOrders.map((o) =>
        o.id === orderId ? { ...o, status: nextStatus } : o
      ),
    }))
    return null
  },

  advanceSellerOrderStatus: async (orderId) => {
    const order = get().sellerOrders.find((o) => o.id === orderId)
    if (!order) return
    const nextMap = {
      New: 'Preparing',
      Preparing: 'Ready',
      Ready: 'Completed',
      'Out for Delivery': 'Completed',
      Completed: 'Completed',
    }
    const nextStatus = nextMap[order.status] || 'Completed'
    await get().updateOrderStatus(orderId, nextStatus)
  },

  toggleAutomationRule: async (ruleId) => {
    if (get().token && get().backendConnected) {
      const res = await sellerApi.toggleAutomation(ruleId)
      set((state) => ({
        automationRules: state.automationRules.map((rule) =>
          rule.id === ruleId ? res.rule : rule
        ),
      }))
      return
    }
    set((state) => ({
      automationRules: state.automationRules.map((rule) =>
        rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule
      ),
    }))
  },

  // Deals & Admin Operations
  createDeal: async (dealInput) => {
    const res = await catalogApi.createDeal(dealInput)
    set((state) => ({
      deals: [res.deal, ...state.deals],
    }))
    return res.deal
  },

  toggleDealActive: async (dealId) => {
    if (get().token && get().backendConnected) {
      const res = await catalogApi.toggleDeal(dealId)
      set((state) => ({
        deals: state.deals.map((d) => (d.id === dealId ? res.deal : d)),
      }))
      return
    }
    set((state) => ({
      deals: state.deals.map((d) =>
        d.id === dealId ? { ...d, isActive: !d.isActive } : d
      ),
    }))
  },

  deleteDeal: async (dealId) => {
    if (get().token && get().backendConnected) {
      await catalogApi.deleteDeal(dealId)
    }
    set((state) => ({
      deals: state.deals.filter((d) => d.id !== dealId),
    }))
  },

  toggleSellerVerified: async (sellerId) => {
    if (get().token && get().backendConnected) {
      const res = await catalogApi.toggleSellerVerify(sellerId)
      set((state) => ({
        catalogSellers: state.catalogSellers.map((s) =>
          s.id === sellerId ? res.seller : s
        ),
      }))
      return
    }
    set((state) => ({
      catalogSellers: state.catalogSellers.map((s) =>
        s.id === sellerId ? { ...s, isVerified: !s.isVerified } : s
      ),
    }))
  },
}))
