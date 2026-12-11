import { create } from 'zustand'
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

export const useAppStore = create((set, get) => ({
  // Location & Fulfillment
  selectedCity: 'Islamabad',
  selectedSector: 'F-7 Jinnah Super',
  fulfillmentMode: 'delivery', // 'delivery' | 'pickup'
  setSelectedCity: (city) => set({ selectedCity: city }),
  setSelectedSector: (sector) => set({ selectedSector: sector }),
  setFulfillmentMode: (mode) => set({ fulfillmentMode: mode }),

  // Live Marketplace Catalog (shared by Discovery, Seller & Admin)
  catalogProducts: PRODUCTS,
  catalogSellers: SELLERS,
  deals: INITIAL_DEALS,

  // Search History & Recently Viewed (Frontend Demo)
  recentSearches: ['Biryani', 'Savour Foods', 'Desi Chicken', 'Kala Kulu Apples'],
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
      return { recentSearches: next }
    }),
  clearRecentSearches: () => set({ recentSearches: [] }),

  recentlyViewedIds: ['prod-pulao-savour', 'prod-biryani-ammi', 'prod-apple-gulberg'],
  recordRecentlyViewed: (productId) =>
    set((state) => {
      if (!productId) return state
      const next = [
        productId,
        ...state.recentlyViewedIds.filter((id) => id !== productId),
      ].slice(0, 8)
      return { recentlyViewedIds: next }
    }),

  // Cart & Drawer
  cart: [],
  isCartOpen: false,
  setCartOpen: (open) => set({ isCartOpen: open }),

  addToCart: (product) =>
    set((state) => {
      const existing = state.cart.find((item) => item.product.id === product.id)
      if (existing) {
        return {
          cart: state.cart.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          ),
        }
      }
      return { cart: [...state.cart, { product, quantity: 1 }] }
    }),

  updateCartQuantity: (productId, delta) =>
    set((state) => ({
      cart: state.cart
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0),
    })),

  removeFromCart: (productId) =>
    set((state) => ({
      cart: state.cart.filter((item) => item.product.id !== productId),
    })),

  clearCart: () => set({ cart: [] }),

  // Comparison (up to 4 products)
  compareIds: ['prod-pulao-savour', 'prod-biryani-ammi'],
  toggleCompare: (productId) =>
    set((state) => {
      if (state.compareIds.includes(productId)) {
        return {
          compareIds: state.compareIds.filter((id) => id !== productId),
        }
      }
      if (state.compareIds.length >= 4) {
        return {
          compareIds: [...state.compareIds.slice(1), productId],
        }
      }
      return { compareIds: [...state.compareIds, productId] }
    }),
  clearCompare: () => set({ compareIds: [] }),

  // Saved Favorites & Favourite Sellers
  savedIds: ['prod-biryani-ammi', 'prod-puff-tehzeeb'],
  toggleSaved: (productId) =>
    set((state) => ({
      savedIds: state.savedIds.includes(productId)
        ? state.savedIds.filter((id) => id !== productId)
        : [...state.savedIds, productId],
    })),

  favouriteSellerIds: ['savour-blue-area', 'ammis-dastarkhwan', 'tehzeeb-blue-area'],
  toggleFavouriteSeller: (sellerId) =>
    set((state) => ({
      favouriteSellerIds: state.favouriteSellerIds.includes(sellerId)
        ? state.favouriteSellerIds.filter((id) => id !== sellerId)
        : [...state.favouriteSellerIds, sellerId],
    })),

  // Customer Profile, Addresses, Orders & Reviews
  customerProfile: {
    name: 'Hamza Tariq (Demo)',
    email: 'hamza.demo@khanaiq.pk',
    phone: '+92 300 0000000',
    preferredFulfillment: 'delivery',
  },
  updateCustomerProfile: (patch) =>
    set((state) => ({
      customerProfile: { ...state.customerProfile, ...patch },
    })),

  customerAddresses: INITIAL_CUSTOMER_ADDRESSES,
  addCustomerAddress: (address) =>
    set((state) => ({
      customerAddresses: [
        ...state.customerAddresses,
        { id: `addr-${Date.now()}`, isDefault: false, ...address },
      ],
    })),

  customerReviews: INITIAL_CUSTOMER_REVIEWS,
  addCustomerReview: (review) =>
    set((state) => ({
      customerReviews: [
        { id: `rev-${Date.now()}`, date: 'Just now (Demo)', ...review },
        ...state.customerReviews,
      ],
    })),

  customerOrders: INITIAL_CUSTOMER_ORDERS,
  placeOrder: (addressNote = '') => {
    const state = get()
    if (state.cart.length === 0) return null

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
      createdAt: 'Just now',
      sellerName: firstSeller?.name || 'KhanaIQ Partner',
      sector: addressNote
        ? `${state.selectedSector} (${addressNote})`
        : state.selectedSector,
      fulfillment: state.fulfillmentMode,
      status: 'Preparing',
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

    set({
      customerOrders: [newOrder, ...state.customerOrders],
      cart: [],
      isCartOpen: false,
    })
    return newOrder
  },

  // Seller Dashboard Live State
  sellerProducts: PRODUCTS.slice(0, 8),
  toggleProductStock: (productId) =>
    set((state) => ({
      sellerProducts: state.sellerProducts.map((p) =>
        p.id === productId ? { ...p, inStock: !p.inStock } : p
      ),
      catalogProducts: state.catalogProducts.map((p) =>
        p.id === productId ? { ...p, inStock: !p.inStock } : p
      ),
    })),
  updateProductPrice: (productId, newPrice) =>
    set((state) => ({
      sellerProducts: state.sellerProducts.map((p) =>
        p.id === productId ? { ...p, pricePKR: Number(newPrice) || p.pricePKR } : p
      ),
      catalogProducts: state.catalogProducts.map((p) =>
        p.id === productId ? { ...p, pricePKR: Number(newPrice) || p.pricePKR } : p
      ),
    })),
  addSellerProduct: (productInput) =>
    set((state) => {
      const newProd = {
        id: `prod-custom-${Date.now()}`,
        sellerId: 'savour-blue-area',
        rating: 4.8,
        prepTimeMin: 15,
        dietary: 'Halal',
        inStock: true,
        aiScore: 90,
        unitValue: `Rs. ${productInput.pricePKR} / unit`,
        image:
          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
        ...productInput,
      }
      return {
        sellerProducts: [newProd, ...state.sellerProducts],
        catalogProducts: [newProd, ...state.catalogProducts],
      }
    }),

  sellerOrders: INITIAL_SELLER_ORDERS,
  advanceSellerOrderStatus: (orderId) =>
    set((state) => {
      const nextMap = {
        New: 'Preparing',
        Preparing: 'Ready',
        Ready: 'Completed',
        Completed: 'Completed',
      }
      return {
        sellerOrders: state.sellerOrders.map((order) =>
          order.id === orderId
            ? { ...order, status: nextMap[order.status] || 'Completed' }
            : order
        ),
      }
    }),

  automationRules: INITIAL_AUTOMATION_RULES,
  toggleAutomationRule: (ruleId) =>
    set((state) => ({
      automationRules: state.automationRules.map((rule) =>
        rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule
      ),
    })),

  // Admin Control Center Demo Actions
  toggleDealActive: (dealId) =>
    set((state) => ({
      deals: state.deals.map((d) =>
        d.id === dealId ? { ...d, isActive: !d.isActive } : d
      ),
    })),
  toggleSellerVerified: (sellerId) =>
    set((state) => ({
      catalogSellers: state.catalogSellers.map((s) =>
        s.id === sellerId ? { ...s, isVerified: !s.isVerified } : s
      ),
    })),
}))
