import { useMemo, useState } from 'react'
import {
  ArrowLeftRight,
  ArrowUpRight,
  Clock,
  MapPin,
  Plus,
  RotateCcw,
  SearchX,
  Sparkles,
  Store,
  Wand2,
} from 'lucide-react'
import { formatPKR, KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { runLiveMatch } from '@/shared/lib/searchEngine'
import { useAppStore } from '@/shared/store/useAppStore'

const QUICK_PROMPTS = [
  'Best value lunch under Rs. 700',
  'Homemade biryani or tiffin',
  'Fresh mutton or chicken 1 kg',
  'Bakery pickup in Blue Area or F-6',
]

const BUDGET_OPTIONS = [
  { label: 'Any Budget', value: '' },
  { label: 'Under Rs. 600', value: '600' },
  { label: 'Under Rs. 1,000', value: '1000' },
  { label: 'Under Rs. 1,500', value: '1500' },
]

export function AiRecommenderPanel({ onOpenListing }) {
  const selectedSector = useAppStore((s) => s.selectedSector)
  const fulfillmentMode = useAppStore((s) => s.fulfillmentMode)
  const catalogProducts = useAppStore((s) => s.catalogProducts)
  const catalogSellers = useAppStore((s) => s.catalogSellers)
  const storeCategories = useAppStore((s) => s.categories)
  const addToCart = useAppStore((s) => s.addToCart)
  const setCartOpen = useAppStore((s) => s.setCartOpen)
  const toggleCompare = useAppStore((s) => s.toggleCompare)

  const categories = storeCategories?.length ? storeCategories : KHANAIQ_CATEGORIES

  const [prompt, setPrompt] = useState('Best value lunch under Rs. 700')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [maxBudget, setMaxBudget] = useState('')
  const [strictLocation, setStrictLocation] = useState(false)

  const matchResult = useMemo(
    () =>
      runLiveMatch({
        query: prompt,
        products: catalogProducts,
        sellers: catalogSellers,
        selectedSector,
        fulfillmentMode,
        categoryFilter,
        maxBudget: maxBudget ? Number(maxBudget) : null,
        strictLocation,
      }),
    [
      prompt,
      catalogProducts,
      catalogSellers,
      selectedSector,
      fulfillmentMode,
      categoryFilter,
      maxBudget,
      strictLocation,
    ]
  )

  const { matches, totalMatches, matchedSellers, appliedFilters } = matchResult

  const lowestMatchPrice =
    matches.length > 0
      ? Math.min(...matches.map((m) => m.product.pricePKR))
      : null
  const fastestMatchEta =
    matches.length > 0 ? Math.min(...matches.map((m) => m.eta)) : null

  const handleReset = () => {
    setPrompt('')
    setCategoryFilter('all')
    setMaxBudget('')
    setStrictLocation(false)
  }

  return (
    <section className="rounded-3xl border border-emerald-900/15 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 p-5 sm:p-7 text-white shadow-xl">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-amber-300 backdrop-blur-sm border border-white/10">
              <Sparkles className="h-3.5 w-3.5" />
              Live Match • {selectedSector}
            </span>
            <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-100">
              Smart Rule-Based Engine
            </span>
          </div>
          <h2 className="mt-3 text-xl sm:text-2xl font-bold tracking-tight">
            Instant Marketplace Matching for Islamabad
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-emerald-100/80">
            Matches your query, budget, category, and sector availability across live local listings.
          </p>
        </div>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex w-full max-w-lg items-center gap-2 rounded-2xl bg-white/10 p-1.5 border border-white/15 backdrop-blur-md"
        >
          <Wand2 className="ml-2.5 h-4 w-4 shrink-0 text-amber-300" />
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Homemade biryani under Rs. 600..."
            aria-label="Live Match query"
            className="w-full bg-transparent px-2 py-2 text-sm text-white placeholder:text-emerald-200/60 focus:outline-none"
          />
          {prompt && (
            <button
              type="button"
              onClick={() => setPrompt('')}
              className="rounded-lg px-2 py-1 text-xs text-emerald-200 hover:bg-white/10"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {/* Quick Prompts + Interactive Filters */}
      <div className="mt-4 flex flex-col gap-3 border-b border-white/10 pb-4">
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setPrompt(item)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                prompt === item
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/10 text-emerald-100 hover:bg-white/20'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Live Match category filter"
            className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-white focus:outline-none"
          >
            <option value="all" className="text-slate-900">
              Category: All Verticals
            </option>
            {categories
              .filter((c) => c.id !== 'deals-offers')
              .map((cat) => (
                <option key={cat.id} value={cat.id} className="text-slate-900">
                  {cat.label}
                </option>
              ))}
          </select>

          <select
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
            aria-label="Live Match budget filter"
            className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-white focus:outline-none"
          >
            {BUDGET_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value} className="text-slate-900">
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setStrictLocation((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-medium transition ${
              strictLocation
                ? 'border-amber-400 bg-amber-400 text-slate-950'
                : 'border-white/15 bg-white/10 text-emerald-100 hover:bg-white/20'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            {strictLocation ? `Only ${selectedSector}` : `All Islamabad`}
          </button>

          <span className="ml-auto text-[11px] text-emerald-200/80">
            {totalMatches} available {totalMatches === 1 ? 'match' : 'matches'}
            {appliedFilters.effectiveBudget
              ? ` • Max ${formatPKR(appliedFilters.effectiveBudget)}`
              : ''}
          </span>
        </div>
      </div>

      {/* Matching Sellers Strip */}
      {matchedSellers.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 text-emerald-200/80 font-medium">
            <Store className="h-3.5 w-3.5" /> Matching Sellers:
          </span>
          {matchedSellers.map((seller) => (
            <button
              key={seller.id}
              type="button"
              onClick={() => onOpenListing?.({ type: 'seller', item: seller })}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-white hover:bg-white/20"
            >
              <span>{seller.name}</span>
              <span className="text-emerald-200/75">({seller.sector})</span>
              <ArrowUpRight className="h-3 w-3 text-amber-300" />
            </button>
          ))}
        </div>
      )}

      {/* Results or No-Match State */}
      {matches.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-white/20 bg-white/5 p-8 text-center">
          <SearchX className="mx-auto h-8 w-8 text-amber-300" />
          <h3 className="mt-2.5 text-base font-bold text-white">
            No matching listings found
          </h3>
          <p className="mt-1 text-xs text-emerald-100/75 max-w-md mx-auto">
            Try widening your budget, disabling strict sector filtering, or searching for biryani, pulao, homemade tiffins, groceries, bakery boxes, or fresh meat.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Match Filters
          </button>
        </div>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {matches.slice(0, 3).map(({ product, seller, reason, eta }) => {
            const isBestPrice = product.pricePKR === lowestMatchPrice
            const isFastest = eta === fastestMatchEta

            return (
              <div
                key={product.id}
                className="flex flex-col justify-between rounded-2xl bg-white/10 p-3.5 border border-white/10 backdrop-blur-sm transition hover:bg-white/15"
              >
                <button
                  type="button"
                  onClick={() =>
                    onOpenListing?.({ type: 'product', item: product })
                  }
                  className="flex items-start gap-3 text-left"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-14 w-14 rounded-xl object-cover shrink-0 bg-slate-800"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-[11px] font-medium text-amber-300 truncate">
                        {reason}
                      </p>
                    </div>
                    <h3 className="text-sm font-semibold text-white truncate hover:underline">
                      {product.name}
                    </h3>
                    <p className="text-xs text-emerald-100/75 truncate">
                      {seller?.name} • {product.quantityLabel}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-emerald-200/80">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {eta}m {fulfillmentMode}
                      </span>
                      <span>• {product.unitValue}</span>
                      {isBestPrice && (
                        <span className="rounded bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200">
                          Best Price
                        </span>
                      )}
                      {isFastest && !isBestPrice && (
                        <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                          Fastest
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <div className="mt-3 flex items-center justify-between pt-2.5 border-t border-white/10">
                  <span className="text-sm font-bold text-white">
                    {formatPKR(product.pricePKR)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleCompare(product.id)}
                      className="rounded-lg bg-white/10 p-1.5 text-emerald-100 hover:bg-white/20"
                      title="Add to comparison"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        addToCart(product)
                        setCartOpen(true)
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Order
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
