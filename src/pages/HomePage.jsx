import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Bike,
  Clock,
  Filter,
  History,
  Loader2,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Store,
  Tag,
  X,
} from 'lucide-react'
import { ListingDetailModal } from '@/entities/listing/ListingDetailModal'
import { ProductCard } from '@/entities/product/ProductCard'
import { SellerCard } from '@/entities/seller/SellerCard'
import { AiRecommenderPanel } from '@/features/ai-assistant/AiRecommenderPanel'
import { BudgetFinder } from '@/features/discovery/BudgetFinder'
import { CategoryBar } from '@/features/discovery/CategoryBar'
import {
  CATEGORY_FILTER_CONFIG,
  formatPKR,
  ISLAMABAD_SECTORS,
  KHANAIQ_CATEGORIES,
} from '@/shared/config/islamabad'
import { getCategoryLabel, searchMarketplace } from '@/shared/lib/searchEngine'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

const POPULAR_SEARCHES = [
  'Biryani',
  'Savour Foods',
  'Home Kitchens',
  'Tehzeeb',
  'Mutton',
  'Cow Beef',
  'Grocery',
]

export function HomePage() {
  const selectedSector = useAppStore((s) => s.selectedSector)
  const setSelectedSector = useAppStore((s) => s.setSelectedSector)
  const fulfillmentMode = useAppStore((s) => s.fulfillmentMode)
  const setFulfillmentMode = useAppStore((s) => s.setFulfillmentMode)
  const catalogProducts = useAppStore((s) => s.catalogProducts)
  const catalogSellers = useAppStore((s) => s.catalogSellers)
  const storeCategories = useAppStore((s) => s.categories)
  const deals = useAppStore((s) => s.deals)
  const backendConnected = useAppStore((s) => s.backendConnected)
  const isBootstrapping = useAppStore((s) => s.isBootstrapping)
  const recentSearches = useAppStore((s) => s.recentSearches)
  const addRecentSearch = useAppStore((s) => s.addRecentSearch)
  const clearRecentSearches = useAppStore((s) => s.clearRecentSearches)
  const recentlyViewedIds = useAppStore((s) => s.recentlyViewedIds)
  const recordRecentlyViewed = useAppStore((s) => s.recordRecentlyViewed)
  const addToCart = useAppStore((s) => s.addToCart)
  const setCartOpen = useAppStore((s) => s.setCartOpen)

  const categories = storeCategories?.length ? storeCategories : KHANAIQ_CATEGORIES

  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedSubcategory, setSelectedSubcategory] = useState('all')
  const [selectedSellerId, setSelectedSellerId] = useState(null)
  const [sortBy, setSortBy] = useState('total-asc')
  const [activeListing, setActiveListing] = useState(null)

  // Smart Filters
  const [showSmartFilters, setShowSmartFilters] = useState(false)
  const [maxPrice, setMaxPrice] = useState('')
  const [minRating, setMinRating] = useState('')
  const [dietaryFilter, setDietaryFilter] = useState('all')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [attributeFilter, setAttributeFilter] = useState({ key: '', value: '' })

  const searchBoxRef = useRef(null)
  const isSearching = searchQuery !== debouncedQuery

  useEffect(() => {
    if (searchQuery === debouncedQuery) return undefined
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery)
    }, 150)
    return () => clearTimeout(timer)
  }, [searchQuery, debouncedQuery])

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setIsSearchDropdownOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsSearchDropdownOpen(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const categoryCounts = useMemo(() => {
    return catalogProducts.reduce((acc, product) => {
      acc[product.category] = (acc[product.category] || 0) + 1
      return acc
    }, {})
  }, [catalogProducts])

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.id === selectedCategory) || null,
    [categories, selectedCategory]
  )

  const categoryAttributeSpecs = CATEGORY_FILTER_CONFIG[selectedCategory] || []

  const dynamicAttributeValues = useMemo(() => {
    if (!attributeFilter.key) return []
    const vals = new Set()
    catalogProducts
      .filter((p) => selectedCategory === 'all' || p.category === selectedCategory)
      .forEach((p) => {
        const v = p.attributes?.[attributeFilter.key]
        if (v) vals.add(v)
      })
    return Array.from(vals)
  }, [catalogProducts, selectedCategory, attributeFilter.key])

  const { matchedProducts: baseProducts, matchedSellers: filteredSellers } =
    useMemo(
      () =>
        searchMarketplace({
          query: debouncedQuery,
          products: catalogProducts,
          sellers: catalogSellers,
          deals,
          selectedCategory:
            selectedCategory === 'deals-offers' ? 'all' : selectedCategory,
          selectedSubcategory,
          selectedSellerId,
          fulfillmentMode,
          sortBy,
        }),
      [
        debouncedQuery,
        catalogProducts,
        catalogSellers,
        deals,
        selectedCategory,
        selectedSubcategory,
        selectedSellerId,
        fulfillmentMode,
        sortBy,
      ]
    )

  const filteredProducts = useMemo(() => {
    return baseProducts.filter((p) => {
      if (maxPrice && p.pricePKR > Number(maxPrice)) return false
      if (minRating && (p.rating || 0) < Number(minRating)) return false
      if (inStockOnly && p.inStock === false) return false
      if (
        dietaryFilter !== 'all' &&
        String(p.dietary || '').toLowerCase() !== dietaryFilter.toLowerCase()
      ) {
        return false
      }
      if (
        attributeFilter.key &&
        attributeFilter.value &&
        p.attributes?.[attributeFilter.key] !== attributeFilter.value
      ) {
        return false
      }
      return true
    })
  }, [baseProducts, maxPrice, minRating, inStockOnly, dietaryFilter, attributeFilter])

  const instantDropdown = useMemo(() => {
    if (!searchQuery.trim()) return { matchedProducts: [], matchedSellers: [] }
    return searchMarketplace({
      query: searchQuery,
      products: catalogProducts,
      sellers: catalogSellers,
      deals,
      selectedCategory: 'all',
      selectedSellerId: null,
      fulfillmentMode,
      sortBy: 'total-asc',
    })
  }, [searchQuery, catalogProducts, catalogSellers, deals, fulfillmentMode])

  const activeSeller = catalogSellers.find((s) => s.id === selectedSellerId)
  const sellerMap = useMemo(
    () => new Map(catalogSellers.map((s) => [s.id, s])),
    [catalogSellers]
  )

  const recentlyViewedProducts = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => catalogProducts.find((p) => p.id === id))
        .filter(Boolean)
        .slice(0, 4),
    [recentlyViewedIds, catalogProducts]
  )

  const activeDeals = useMemo(() => deals.filter((d) => d.isActive), [deals])

  const handleClearSearch = () => {
    setSearchQuery('')
    setDebouncedQuery('')
    setIsSearchDropdownOpen(false)
  }

  const resetAllFilters = () => {
    handleClearSearch()
    setSelectedCategory('all')
    setSelectedSubcategory('all')
    setSelectedSellerId(null)
    setMaxPrice('')
    setMinRating('')
    setDietaryFilter('all')
    setInStockOnly(false)
    setAttributeFilter({ key: '', value: '' })
  }

  const activeFilterCount = [
    maxPrice,
    minRating,
    dietaryFilter !== 'all' ? dietaryFilter : '',
    inStockOnly ? 'stock' : '',
    attributeFilter.value,
    selectedSubcategory !== 'all' ? selectedSubcategory : '',
  ].filter(Boolean).length

  return (
    <div className="space-y-8 pb-20">
      {/* Hero Discovery Header */}
      <section className="rounded-3xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                <MapPin className="h-3.5 w-3.5" />
                Islamabad Marketplace • {selectedSector}
              </span>
              {!isBootstrapping && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    backendConnected
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {backendConnected ? 'Live Database Connected' : 'Demo Fallback Mode'}
                </span>
              )}
            </div>
            <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Discover. Compare. Order. Automate.
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
              Compare transparent final payable prices (base price + delivery fee − verified discounts), portion quantities, and delivery or pickup times across Islamabad.
            </p>
          </div>

          {/* Location + Pickup/Delivery Controls */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-stone-50 px-3 py-2">
              <MapPin className="h-4 w-4 text-emerald-700 shrink-0" />
              <select
                value={selectedSector}
                onChange={(e) => setSelectedSector(e.target.value)}
                aria-label="Select Islamabad sector"
                className="bg-transparent text-sm font-medium text-slate-800 focus:outline-none"
              >
                {ISLAMABAD_SECTORS.map((sec) => (
                  <option key={sec.id} value={sec.name}>
                    {sec.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex rounded-2xl border border-stone-200 bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => setFulfillmentMode('delivery')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  fulfillmentMode === 'delivery'
                    ? 'bg-white text-emerald-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Bike className="h-3.5 w-3.5" />
                Delivery
              </button>
              <button
                type="button"
                onClick={() => setFulfillmentMode('pickup')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  fulfillmentMode === 'pickup'
                    ? 'bg-white text-emerald-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                Pickup
              </button>
            </div>
          </div>
        </div>

        {/* Search & Sort Bar */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div ref={searchBoxRef} className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setIsSearchDropdownOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  addRecentSearch(searchQuery.trim())
                  setDebouncedQuery(searchQuery.trim())
                  setIsSearchDropdownOpen(false)
                }
              }}
              onChange={(e) => {
                const val = e.target.value
                setSearchQuery(val)
                setIsSearchDropdownOpen(true)
              }}
              placeholder="Search products, restaurants, home kitchens, grocery, bakeries, meat..."
              aria-label="Search KhanaIQ marketplace"
              className="w-full rounded-2xl border border-stone-200 bg-stone-50/70 py-3 pl-10 pr-16 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />

            <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
              {isSearching && (
                <Loader2 className="h-4 w-4 animate-spin text-emerald-700" />
              )}
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="rounded-lg p-1 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Search Suggestions & Instant Results Dropdown */}
            {isSearchDropdownOpen && (
              <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-[26rem] overflow-y-auto rounded-2xl border border-stone-200 bg-white p-3 shadow-xl">
                {!searchQuery.trim() ? (
                  <div className="space-y-3 p-1">
                    {recentSearches.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between px-2 pb-1.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            <History className="h-3 w-3" /> Recent Searches
                          </span>
                          <button
                            type="button"
                            onClick={clearRecentSearches}
                            className="text-[11px] text-slate-400 hover:text-rose-600"
                          >
                            Clear
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5 px-2">
                          {recentSearches.map((term) => (
                            <button
                              key={term}
                              type="button"
                              onClick={() => {
                                setSearchQuery(term)
                                setDebouncedQuery(term)
                                setIsSearchDropdownOpen(false)
                              }}
                              className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Suggested Categories
                      </p>
                      <div className="flex flex-wrap gap-1.5 px-2">
                        {categories
                          .filter((c) => c.id !== 'deals-offers')
                          .map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                setSelectedCategory(cat.id)
                                setSelectedSubcategory('all')
                                setIsSearchDropdownOpen(false)
                              }}
                              className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                            >
                              {cat.shortLabel}
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>
                ) : instantDropdown.matchedSellers.length === 0 &&
                  instantDropdown.matchedProducts.length === 0 ? (
                  <div className="p-5 text-center">
                    <p className="text-sm font-semibold text-slate-800">
                      No results for &ldquo;{searchQuery}&rdquo;
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Try searching for biryani, pulao, Savour Foods, Tehzeeb, Esajee&apos;s, mutton, or home kitchens.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {instantDropdown.matchedSellers.length > 0 && (
                      <div>
                        <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Matching Sellers ({instantDropdown.matchedSellers.length})
                        </p>
                        <div className="space-y-1">
                          {instantDropdown.matchedSellers
                            .slice(0, 4)
                            .map((seller) => (
                              <button
                                key={seller.id}
                                type="button"
                                onClick={() => {
                                  addRecentSearch(seller.name)
                                  setActiveListing({
                                    type: 'seller',
                                    item: seller,
                                  })
                                  setIsSearchDropdownOpen(false)
                                }}
                                className="flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-stone-50"
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <img
                                    src={seller.image}
                                    alt={seller.name}
                                    className="h-10 w-10 rounded-lg object-cover shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-slate-900 truncate">
                                      {seller.name}
                                    </p>
                                    <p className="text-xs text-slate-500 truncate">
                                      {getCategoryLabel(seller.category)} • {seller.sector}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0 text-xs font-semibold text-emerald-800">
                                  <span className="inline-flex items-center gap-0.5 text-amber-700">
                                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                    {seller.rating}
                                  </span>
                                  <ArrowUpRight className="h-3.5 w-3.5" />
                                </div>
                              </button>
                            ))}
                        </div>
                      </div>
                    )}

                    {instantDropdown.matchedProducts.length > 0 && (
                      <div>
                        <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Matching Products ({instantDropdown.matchedProducts.length})
                        </p>
                        <div className="space-y-1">
                          {instantDropdown.matchedProducts
                            .slice(0, 5)
                            .map((product) => {
                              const seller = sellerMap.get(product.sellerId)
                              return (
                                <button
                                  key={product.id}
                                  type="button"
                                  onClick={() => {
                                    addRecentSearch(product.name)
                                    recordRecentlyViewed(product.id)
                                    setActiveListing({
                                      type: 'product',
                                      item: product,
                                    })
                                    setIsSearchDropdownOpen(false)
                                  }}
                                  className="flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-stone-50"
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                    <img
                                      src={product.image}
                                      alt={product.name}
                                      className="h-10 w-10 rounded-lg object-cover shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <p className="text-sm font-semibold text-slate-900 truncate">
                                        {product.name}
                                      </p>
                                      <p className="text-xs text-slate-500 truncate">
                                        {seller?.name} • {getCategoryLabel(product.category)}
                                      </p>
                                    </div>
                                  </div>
                                  <span className="shrink-0 text-xs font-bold text-emerald-800">
                                    {formatPKR(product.pricePKR)}
                                  </span>
                                </button>
                              )
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSmartFilters((v) => !v)}
            className={`inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition ${
              showSmartFilters || activeFilterCount > 0
                ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                : 'border-stone-200 bg-stone-50/70 text-slate-700 hover:bg-stone-100'
            }`}
          >
            <Filter className="h-4 w-4" />
            <span>Smart Filters</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-emerald-800 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5">
            <SlidersHorizontal className="h-4 w-4 text-slate-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="bg-transparent text-sm font-medium text-slate-800 focus:outline-none"
            >
              <option value="total-asc">Sort: Lowest Total Payable</option>
              <option value="ai">Sort: AI Recommended</option>
              <option value="price-asc">Sort: Lowest Base Price (PKR)</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="fastest">
                Sort: Fastest {fulfillmentMode === 'pickup' ? 'Pickup' : 'Delivery'}
              </option>
            </select>
          </div>
        </div>

        {/* Quick Search Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 font-medium">Popular:</span>
          {POPULAR_SEARCHES.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setSearchQuery(term)
                setDebouncedQuery(term)
                addRecentSearch(term)
                setIsSearchDropdownOpen(false)
              }}
              className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              {term}
            </button>
          ))}
        </div>

        {/* Collapsible Smart Filters Panel */}
        {showSmartFilters && (
          <div className="mt-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Smart Marketplace Filters
              </span>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-emerald-800 hover:underline"
                >
                  Reset All Filters
                </button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Max Item Price (PKR)
                </label>
                <select
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium"
                >
                  <option value="">Any Price</option>
                  <option value="500">Up to Rs. 500</option>
                  <option value="800">Up to Rs. 800</option>
                  <option value="1200">Up to Rs. 1,200</option>
                  <option value="2000">Up to Rs. 2,000</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Minimum Rating
                </label>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium"
                >
                  <option value="">Any Rating</option>
                  <option value="4.5">4.5★ &amp; above</option>
                  <option value="4.8">4.8★ &amp; above</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Dietary / Sourcing Tag
                </label>
                <select
                  value={dietaryFilter}
                  onChange={(e) => setDietaryFilter(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium"
                >
                  <option value="all">All Tags</option>
                  <option value="Halal">Halal</option>
                  <option value="Homemade">Homemade</option>
                  <option value="Fresh">Fresh</option>
                  <option value="Imported">Imported</option>
                </select>
              </div>
              <div className="flex items-end">
                <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
                  <span>In Stock Only</span>
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="h-4 w-4 accent-emerald-800"
                  />
                </label>
              </div>
            </div>

            {categoryAttributeSpecs.length > 0 && (
              <div className="grid gap-3 pt-2 border-t border-stone-200 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Category Attribute ({activeCategoryObj?.shortLabel})
                  </label>
                  <select
                    value={attributeFilter.key}
                    onChange={(e) =>
                      setAttributeFilter({ key: e.target.value, value: '' })
                    }
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium"
                  >
                    <option value="">Select Attribute...</option>
                    {categoryAttributeSpecs.map((spec) => (
                      <option key={spec.key} value={spec.key}>
                        {spec.label}
                      </option>
                    ))}
                  </select>
                </div>
                {attributeFilter.key && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Attribute Value
                    </label>
                    <select
                      value={attributeFilter.value}
                      onChange={(e) =>
                        setAttributeFilter((prev) => ({
                          ...prev,
                          value: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium"
                    >
                      <option value="">All Values</option>
                      {dynamicAttributeValues.map((val) => (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Live Match Concierge */}
      <AiRecommenderPanel onOpenListing={setActiveListing} />

      {/* Smart Budget Finder */}
      <BudgetFinder />

      {/* KhanaIQ Categories + Subcategory Navigation */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Browse by Category
          </h2>
          <span className="text-xs text-slate-500">
            Food, Grocery, Fruits, Vegetables, Meat, Bakery, Beverages &amp; Deals
          </span>
        </div>
        <CategoryBar
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat)
            setSelectedSubcategory('all')
            setSelectedSellerId(null)
            setAttributeFilter({ key: '', value: '' })
          }}
          counts={categoryCounts}
        />

        {activeCategoryObj &&
          activeCategoryObj.id !== 'deals-offers' &&
          activeCategoryObj.subcategories?.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-1 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedSubcategory('all')}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  selectedSubcategory === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'border border-stone-200 bg-white text-slate-600 hover:bg-stone-100'
                }`}
              >
                All {activeCategoryObj.shortLabel}
              </button>
              {activeCategoryObj.subcategories.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSubcategory(sub.id)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    selectedSubcategory === sub.id
                      ? 'bg-emerald-800 text-white'
                      : 'border border-stone-200 bg-white text-slate-600 hover:bg-stone-100'
                  }`}
                >
                  {sub.label}
                  {sub.seasonal ? ' • Seasonal' : ''}
                </button>
              ))}
            </div>
          )}
      </section>

      {/* Inline Deals Banner when Deals category selected */}
      {selectedCategory === 'deals-offers' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Tag className="h-4 w-4 text-emerald-700" />
                Active Deals &amp; Offers ({activeDeals.length})
              </h2>
              <p className="text-xs text-slate-500">
                Order discounted items directly from verified Islamabad sellers
              </p>
            </div>
            <Link
              to="/deals"
              className="text-xs font-semibold text-emerald-800 hover:underline"
            >
              Open Full Deals Page →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeDeals.map((deal) => {
              const prod = catalogProducts.find((p) => p.id === deal.productId)
              const seller = sellerMap.get(deal.sellerId)
              return (
                <div
                  key={deal.id}
                  className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="amber">{deal.discountPercent}% OFF</Badge>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" /> {deal.expiresAt}
                      </span>
                    </div>
                    <h3 className="mt-2 font-bold text-slate-900 text-sm">
                      {deal.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {seller?.name} • {deal.sector}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-amber-200/60">
                    <div>
                      <span className="text-base font-extrabold text-emerald-800">
                        {formatPKR(deal.discountedPricePKR)}
                      </span>{' '}
                      <span className="text-xs line-through text-slate-400">
                        {formatPKR(deal.originalPricePKR)}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      disabled={!prod || prod.inStock === false}
                      onClick={() => {
                        if (!prod) return
                        addToCart(prod, deal)
                        setCartOpen(true)
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Order Deal
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Featured Islamabad Sellers */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Trusted Sellers Near {selectedSector}
            </h2>
            <p className="text-xs text-slate-500">
              Click any seller to filter their menu or inspect their store
            </p>
          </div>
          {selectedSellerId && (
            <button
              type="button"
              onClick={() => setSelectedSellerId(null)}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-50"
            >
              <X className="h-3.5 w-3.5" />
              Show All Sellers
            </button>
          )}
        </div>

        {filteredSellers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-xs text-slate-500">
            No sellers match &ldquo;{debouncedQuery || selectedCategory}&rdquo;.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredSellers.map((seller) => (
              <SellerCard
                key={seller.id}
                seller={seller}
                isSelected={selectedSellerId === seller.id}
                onSelectSeller={(s) =>
                  setSelectedSellerId((prev) => (prev === s.id ? null : s.id))
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* Products Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {activeSeller
                ? `${activeSeller.name} — Menu & Items`
                : 'Compare Total Cost & Order Across Islamabad'}
            </h2>
            <p className="text-xs text-slate-500">
              Showing {filteredProducts.length} items • Click &ldquo;Compare&rdquo; on up to 4 items
            </p>
          </div>
          {activeSeller && (
            <button
              type="button"
              onClick={() =>
                setActiveListing({ type: 'seller', item: activeSeller })
              }
              className="text-xs font-semibold text-emerald-800 hover:underline"
            >
              View {activeSeller.name} Details →
            </button>
          )}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No products match {debouncedQuery ? `"${debouncedQuery}"` : 'your current filter'}.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing your search or resetting smart filters.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-4 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOpenProduct={(p) =>
                  setActiveListing({ type: 'product', item: p })
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* Recently Viewed Strip */}
      {recentlyViewedProducts.length > 0 && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Recently Viewed Items
            </h2>
            <Link
              to="/customer"
              className="text-xs font-semibold text-emerald-800 hover:underline"
            >
              View Wishlist &amp; History →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewedProducts.map((item) => (
              <Link
                key={item.id}
                to={`/product/${item.id}`}
                className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-3 hover:border-emerald-300 hover:shadow-xs transition"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-12 w-12 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {item.name}
                  </p>
                  <p className="text-xs font-bold text-emerald-800">
                    {formatPKR(item.pricePKR)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <ListingDetailModal
        listing={activeListing}
        onClose={() => setActiveListing(null)}
        onSelectProduct={(p) => {
          recordRecentlyViewed(p.id)
          setActiveListing({ type: 'product', item: p })
        }}
      />
    </div>
  )
}
