import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  MapPin,
  Plus,
  Star,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatPKR, ISLAMABAD_SECTORS, KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { calculatePayableBreakdown, isOfferExpired } from '@/shared/lib/pricing'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

const BUDGET_CHIPS = [500, 800, 1200, 2000]

const PAYMENT_FILTER_OPTIONS = [
  { label: 'Cash on Delivery', value: 'Cash on Delivery' },
  { label: 'Visa Card', value: 'Visa' },
  { label: 'Mastercard', value: 'Mastercard' },
  { label: 'HBL Card', value: 'HBL' },
]

export function BudgetFinder() {
  const catalogProducts = useAppStore((s) => s.catalogProducts)
  const catalogSellers = useAppStore((s) => s.catalogSellers)
  const deals = useAppStore((s) => s.deals)
  const fulfillmentMode = useAppStore((s) => s.fulfillmentMode)
  const backendConnected = useAppStore((s) => s.backendConnected)
  const addToCart = useAppStore((s) => s.addToCart)
  const setCartOpen = useAppStore((s) => s.setCartOpen)
  const compareIds = useAppStore((s) => s.compareIds)
  const toggleCompare = useAppStore((s) => s.toggleCompare)

  const [maxBudget, setMaxBudget] = useState(800)
  const [category, setCategory] = useState('all')
  const [area, setArea] = useState('all')
  const [minRating, setMinRating] = useState('')
  const [inStockOnly, setInStockOnly] = useState(true)
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery')

  const sellerMap = useMemo(
    () => new Map(catalogSellers.map((s) => [s.id, s])),
    [catalogSellers]
  )

  const activeAreas = useMemo(() => {
    const present = new Set(catalogSellers.map((s) => s.sector))
    return ISLAMABAD_SECTORS.filter((sec) => present.has(sec.name))
  }, [catalogSellers])

  const { affordableItems, incompleteCount } = useMemo(() => {
    const now = new Date()
    let incomplete = 0
    const matches = []

    for (const product of catalogProducts) {
      if (!product) continue
      if (inStockOnly && product.inStock === false) continue
      if (category !== 'all' && product.category !== category) continue
      if (minRating && (product.rating || 0) < Number(minRating)) continue

      const seller = sellerMap.get(product.sellerId)
      if (area !== 'all' && seller?.sector !== area) continue

      // Pick single best eligible non-expired offer (no stacking)
      const productDeals = deals.filter(
        (d) => d.productId === product.id && !isOfferExpired(d, now)
      )
      let bestBreakdown = calculatePayableBreakdown({
        product,
        seller,
        fulfillmentMode,
        activeDeal: null,
        paymentMethod,
        now,
      })
      let bestDeal = null

      for (const d of productDeals) {
        const candidate = calculatePayableBreakdown({
          product,
          seller,
          fulfillmentMode,
          activeDeal: d,
          paymentMethod,
          now,
        })
        if (
          candidate.finalPayablePKR !== null &&
          (bestBreakdown.finalPayablePKR === null ||
            candidate.finalPayablePKR < bestBreakdown.finalPayablePKR)
        ) {
          bestBreakdown = candidate
          bestDeal = candidate.hasVerifiedDeal ? d : null
        }
      }

      if (!bestBreakdown.hasDeliveryFeeData || bestBreakdown.finalPayablePKR === null) {
        incomplete += 1
        continue
      }

      if (bestBreakdown.finalPayablePKR <= Number(maxBudget || 0)) {
        matches.push({
          product,
          seller,
          activeDeal: bestDeal,
          breakdown: bestBreakdown,
        })
      }
    }

    matches.sort(
      (a, b) => a.breakdown.finalPayablePKR - b.breakdown.finalPayablePKR
    )

    return { affordableItems: matches, incompleteCount: incomplete }
  }, [
    catalogProducts,
    sellerMap,
    deals,
    fulfillmentMode,
    maxBudget,
    category,
    area,
    minRating,
    inStockOnly,
    paymentMethod,
  ])

  return (
    <section className="rounded-3xl border border-emerald-200/80 bg-white p-5 sm:p-7 shadow-sm space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="emerald">
              <Wallet className="h-3 w-3" /> Smart Budget Finder
            </Badge>
            <Badge variant={backendConnected ? 'emerald' : 'amber'}>
              {backendConnected ? 'Live Catalog Data' : 'Sample Fallback Data'}
            </Badge>
          </div>
          <h2 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900">
            Find What Actually Fits Your Total Budget
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Filters strictly by <strong>Final Payable = Item + {fulfillmentMode === 'pickup' ? 'Pickup (Rs. 0)' : 'Delivery Fee'} − Valid Discounts</strong>. Never hides delivery charges.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {BUDGET_CHIPS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setMaxBudget(amt)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                Number(maxBudget) === amt
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'border border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100'
              }`}
            >
              ≤ {formatPKR(amt)}
            </button>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Max Budget (PKR)
          </label>
          <input
            type="number"
            min={50}
            step={50}
            value={maxBudget}
            onChange={(e) => setMaxBudget(Math.max(0, Number(e.target.value)))}
            aria-label="Maximum budget in PKR"
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-emerald-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Budget Finder category"
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium"
          >
            <option value="all">All Categories</option>
            {KHANAIQ_CATEGORIES.filter((c) => c.id !== 'deals-offers').map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortLabel}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Islamabad Area
          </label>
          <select
            value={area}
            onChange={(e) => setArea(e.target.value)}
            aria-label="Budget Finder area"
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium"
          >
            <option value="all">All Active Areas</option>
            {activeAreas.map((sec) => (
              <option key={sec.id} value={sec.name}>
                {sec.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Min Rating
          </label>
          <select
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            aria-label="Budget Finder rating"
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium"
          >
            <option value="">Any Rating</option>
            <option value="4.5">4.5★ &amp; up</option>
            <option value="4.8">4.8★ &amp; up</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Payment Method
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            aria-label="Budget Finder payment method"
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium"
          >
            {PAYMENT_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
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

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          Found <strong className="text-emerald-800">{affordableItems.length}</strong> options with Final Payable ≤{' '}
          <strong>{formatPKR(maxBudget)}</strong> (sorted lowest total first)
        </span>
        {incompleteCount > 0 && (
          <span className="inline-flex items-center gap-1 text-amber-700">
            <AlertCircle className="h-3.5 w-3.5" />
            {incompleteCount} item(s) excluded due to unavailable delivery fee
          </span>
        )}
      </div>

      {/* Results Grid */}
      {affordableItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50/50 p-8 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No complete-total listings found within {formatPKR(maxBudget)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try increasing your budget, switching to Self Pickup (Rs. 0 fee), or widening the area filter.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {affordableItems.slice(0, 6).map(({ product, seller, activeDeal, breakdown }) => {
            const isCompared = compareIds.includes(product.id)
            return (
              <div
                key={product.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-stone-50/40 p-3.5 hover:border-emerald-300 hover:bg-white transition"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-14 w-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-emerald-800 truncate">
                        {seller?.name}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-700 shrink-0">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {product.rating}
                      </span>
                    </div>
                    <Link
                      to={`/product/${product.id}`}
                      className="text-sm font-bold text-slate-900 truncate block hover:text-emerald-800 hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <MapPin className="h-3 w-3 text-emerald-700" />
                      {seller?.sector} • {product.quantityLabel}
                    </p>
                  </div>
                </div>

                <div className="mt-3 rounded-xl bg-white border border-stone-100 px-2.5 py-2 text-[11px] text-slate-600 space-y-0.5">
                  <div className="flex justify-between">
                    <span>Base + {fulfillmentMode === 'pickup' ? 'Pickup' : 'Delivery'}</span>
                    <span>
                      {formatPKR(breakdown.basePricePKR)} + {formatPKR(breakdown.deliveryFeePKR)}
                    </span>
                  </div>
                  {breakdown.discountPKR > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Discount</span>
                      <span>− {formatPKR(breakdown.discountPKR)}</span>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between pt-2 border-t border-stone-200/70">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Final Payable
                    </span>
                    <span className="text-base font-extrabold text-emerald-800">
                      {formatPKR(breakdown.finalPayablePKR)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleCompare(product.id)}
                      className={`rounded-lg border p-1.5 text-xs transition ${
                        isCompared
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                          : 'border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
                      }`}
                      title="Compare item"
                    >
                      {isCompared ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <Button
                      size="sm"
                      onClick={() => {
                        addToCart(product, activeDeal)
                        setCartOpen(true)
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </Button>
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
