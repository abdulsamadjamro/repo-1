import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Bike,
  Loader2,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  Store,
  X,
} from 'lucide-react'
import { ListingDetailModal } from '@/entities/listing/ListingDetailModal'
import { ProductCard } from '@/entities/product/ProductCard'
import { SellerCard } from '@/entities/seller/SellerCard'
import { AiRecommenderPanel } from '@/features/ai-assistant/AiRecommenderPanel'
import { CategoryBar } from '@/features/discovery/CategoryBar'
import { formatPKR, ISLAMABAD_SECTORS } from '@/shared/config/islamabad'
import { PRODUCTS, SELLERS } from '@/shared/data/mockMarketplace'
import { getCategoryLabel, searchMarketplace } from '@/shared/lib/searchEngine'
import { useAppStore } from '@/shared/store/useAppStore'

const POPULAR_SEARCHES = [
  'Biryani',
  'Savour Foods',
  'Home Kitchens',
  'Tehzeeb',
  'Mutton',
  'Grocery',
]

export function HomePage() {
  const selectedSector = useAppStore((s) => s.selectedSector)
  const setSelectedSector = useAppStore((s) => s.setSelectedSector)
  const fulfillmentMode = useAppStore((s) => s.fulfillmentMode)
  const setFulfillmentMode = useAppStore((s) => s.setFulfillmentMode)

  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedSellerId, setSelectedSellerId] = useState(null)
  const [sortBy, setSortBy] = useState('ai')
  const [activeListing, setActiveListing] = useState(null)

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
    return PRODUCTS.reduce((acc, product) => {
      acc[product.category] = (acc[product.category] || 0) + 1
      return acc
    }, {})
  }, [])

  const { matchedProducts: filteredProducts, matchedSellers: filteredSellers } =
    useMemo(
      () =>
        searchMarketplace({
          query: debouncedQuery,
          products: PRODUCTS,
          sellers: SELLERS,
          selectedCategory,
          selectedSellerId,
          fulfillmentMode,
          sortBy,
        }),
      [
        debouncedQuery,
        selectedCategory,
        selectedSellerId,
        fulfillmentMode,
        sortBy,
      ]
    )

  // Instant dropdown searches across all categories even if a category tab is active
  const instantDropdown = useMemo(() => {
    if (!searchQuery.trim()) return { matchedProducts: [], matchedSellers: [] }
    return searchMarketplace({
      query: searchQuery,
      products: PRODUCTS,
      sellers: SELLERS,
      selectedCategory: 'all',
      selectedSellerId: null,
      fulfillmentMode,
      sortBy: 'ai',
    })
  }, [searchQuery, fulfillmentMode])

  const activeSeller = SELLERS.find((s) => s.id === selectedSellerId)
  const sellerMap = useMemo(
    () => new Map(SELLERS.map((s) => [s.id, s])),
    []
  )

  const handleClearSearch = () => {
    setSearchQuery('')
    setDebouncedQuery('')
    setIsSearchDropdownOpen(false)
  }

  return (
    <div className="space-y-8 pb-20">
      {/* Hero Discovery Header */}
      <section className="rounded-3xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <MapPin className="h-3.5 w-3.5" />
              Islamabad Marketplace • {selectedSector}
            </div>
            <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Discover. Compare. Order. Automate.
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
              Compare real-time prices, portion quantities, ratings, and delivery or pickup times across Islamabad&apos;s top restaurants, home kitchens, grocery stores, bakeries, and fresh meat providers.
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
              onFocus={() => {
                if (searchQuery.trim()) setIsSearchDropdownOpen(true)
              }}
              onChange={(e) => {
                const val = e.target.value
                setSearchQuery(val)
                setIsSearchDropdownOpen(Boolean(val.trim()))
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

            {/* Instant Search Results Dropdown */}
            {isSearchDropdownOpen && searchQuery.trim() && (
              <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-[26rem] overflow-y-auto rounded-2xl border border-stone-200 bg-white p-3 shadow-xl">
                {instantDropdown.matchedSellers.length === 0 &&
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

          <div className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5">
            <SlidersHorizontal className="h-4 w-4 text-slate-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="bg-transparent text-sm font-medium text-slate-800 focus:outline-none"
            >
              <option value="ai">Sort: AI Recommended</option>
              <option value="price-asc">Sort: Lowest Price (PKR)</option>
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
                setIsSearchDropdownOpen(false)
              }}
              className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              {term}
            </button>
          ))}
        </div>
      </section>

      {/* Live Match Concierge */}
      <AiRecommenderPanel onOpenListing={setActiveListing} />

      {/* 5 KhanaIQ Categories */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Browse by Category
          </h2>
          <span className="text-xs text-slate-500">
            5 verified Islamabad verticals
          </span>
        </div>
        <CategoryBar
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat)
            setSelectedSellerId(null)
          }}
          counts={categoryCounts}
        />
      </section>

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
                : 'Compare & Order Across Islamabad'}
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
              Try clearing your search or switching back to All Categories.
            </p>
            <button
              type="button"
              onClick={() => {
                handleClearSearch()
                setSelectedCategory('all')
                setSelectedSellerId(null)
              }}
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

      <ListingDetailModal
        listing={activeListing}
        onClose={() => setActiveListing(null)}
        onSelectProduct={(p) => setActiveListing({ type: 'product', item: p })}
      />
    </div>
  )
}
