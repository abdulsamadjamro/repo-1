import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react'
import { formatPKR, KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { calculatePayableBreakdown, isOfferExpired } from '@/shared/lib/pricing'
import { getCategoryLabel } from '@/shared/lib/searchEngine'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

const OFFER_TYPE_FILTERS = [
  { id: 'all', label: 'All Valid Offers' },
  { id: 'restaurant', label: 'Restaurant Discounts' },
  { id: 'bank', label: 'Bank Offers' },
  { id: 'card', label: 'Card Offers' },
  { id: 'free_delivery', label: 'Free Delivery' },
]

const PAYMENT_SIM_OPTIONS = [
  { label: 'Any / Cash on Delivery', value: 'Cash on Delivery' },
  { label: 'Visa Debit / Credit Card', value: 'Visa' },
  { label: 'Mastercard', value: 'Mastercard' },
  { label: 'HBL Card', value: 'HBL' },
]

export function DealsPage() {
  const deals = useAppStore((s) => s.deals)
  const catalogProducts = useAppStore((s) => s.catalogProducts)
  const catalogSellers = useAppStore((s) => s.catalogSellers)
  const fulfillmentMode = useAppStore((s) => s.fulfillmentMode)
  const addToCart = useAppStore((s) => s.addToCart)
  const setCartOpen = useAppStore((s) => s.setCartOpen)

  const [offerFilter, setOfferFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sortBy, setSortBy] = useState('highest-discount')
  const [paymentMethod, setPaymentMethod] = useState('Visa')
  const [query, setQuery] = useState('')

  const enrichedDeals = useMemo(() => {
    const now = new Date()
    const list = []

    for (const deal of deals) {
      if (isOfferExpired(deal, now)) continue
      if (categoryFilter !== 'all' && deal.category !== categoryFilter) continue

      if (offerFilter === 'restaurant' && deal.offerSource !== 'restaurant') continue
      if (offerFilter === 'bank' && deal.offerSource !== 'bank') continue
      if (offerFilter === 'card' && deal.offerSource !== 'card') continue
      if (offerFilter === 'free_delivery' && deal.discountType !== 'free_delivery') continue

      if (
        query.trim() &&
        !`${deal.title} ${deal.sector} ${deal.category} ${deal.bankOrNetwork || ''}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())
      ) {
        continue
      }

      const product = catalogProducts.find((p) => p.id === deal.productId) || null
      const seller = catalogSellers.find((s) => s.id === deal.sellerId) || null

      const breakdown = product
        ? calculatePayableBreakdown({
            product,
            seller,
            fulfillmentMode,
            activeDeal: deal,
            paymentMethod,
            now,
          })
        : null

      list.push({
        deal,
        product,
        seller,
        breakdown,
      })
    }

    list.sort((a, b) => {
      if (sortBy === 'lowest-final') {
        return (
          (a.breakdown?.finalPayablePKR ?? a.deal.discountedPricePKR) -
          (b.breakdown?.finalPayablePKR ?? b.deal.discountedPricePKR)
        )
      }
      if (sortBy === 'expiring-soon') {
        const tA = a.deal.validUntil ? new Date(a.deal.validUntil).getTime() : Number.MAX_SAFE_INTEGER
        const tB = b.deal.validUntil ? new Date(b.deal.validUntil).getTime() : Number.MAX_SAFE_INTEGER
        return tA - tB
      }
      return (b.deal.discountPercent || 0) - (a.deal.discountPercent || 0)
    })

    return list
  }, [
    deals,
    catalogProducts,
    catalogSellers,
    fulfillmentMode,
    offerFilter,
    categoryFilter,
    sortBy,
    paymentMethod,
    query,
  ])

  return (
    <div className="space-y-6 pb-20">
      <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Badge variant="amber">
              <Tag className="h-3 w-3" /> Smart Deals, Bank &amp; Card Offers
            </Badge>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900">
              Verified Offers &amp; Final Payable Savings
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Expired offers are automatically hidden. Sample bank/card rules are clearly labelled and do not imply official bank partnerships.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dish, bank, sector..."
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm focus:border-emerald-700 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort deals"
              className="rounded-2xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700"
            >
              <option value="highest-discount">Sort: Highest Discount</option>
              <option value="lowest-final">Sort: Lowest Final Payable</option>
              <option value="expiring-soon">Sort: Expiring Soon</option>
            </select>
          </div>
        </div>

        {/* Offer Type & Payment Eligibility Tester */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
          <div className="flex flex-wrap gap-2">
            {OFFER_TYPE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setOfferFilter(f.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  offerFilter === f.id
                    ? 'bg-emerald-800 text-white'
                    : 'border border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <CreditCard className="h-4 w-4 text-emerald-700" />
            <span className="font-medium text-slate-600">Check Eligibility With:</span>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              aria-label="Test offer eligibility with payment method"
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 font-semibold text-slate-800"
            >
              {PAYMENT_SIM_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              categoryFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'border border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
            }`}
          >
            All Categories
          </button>
          {KHANAIQ_CATEGORIES.filter((c) => c.id !== 'deals-offers').map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                categoryFilter === cat.id
                  ? 'bg-emerald-800 text-white'
                  : 'border border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
              }`}
            >
              {cat.shortLabel}
            </button>
          ))}
        </div>
      </section>

      {enrichedDeals.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-12 text-center text-sm text-slate-500">
          No active non-expired offers match your current filter.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {enrichedDeals.map(({ deal, product, seller, breakdown }) => {
            const elig = breakdown?.offerEligibility
            const isEligible = elig ? elig.eligible : true

            return (
              <article
                key={deal.id}
                className="flex flex-col rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-xs hover:shadow-md transition"
              >
                <div className="relative h-44 bg-stone-100">
                  <img
                    src={
                      product?.image ||
                      seller?.image ||
                      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80'
                    }
                    alt={deal.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <Badge variant="amber" className="font-bold">
                      {deal.discountType === 'free_delivery'
                        ? 'FREE DELIVERY'
                        : deal.discountType === 'fixed'
                        ? `Rs. ${deal.discountValue} OFF`
                        : `${deal.discountPercent}% OFF`}
                    </Badge>
                    <Badge variant="dark" className="bg-slate-950/80">
                      {deal.offerSource === 'bank'
                        ? 'Bank Offer'
                        : deal.offerSource === 'card'
                        ? 'Card Offer'
                        : getCategoryLabel(deal.category)}
                    </Badge>
                    {deal.isDemoData && (
                      <Badge variant="neutral" className="bg-white/95 text-[10px]">
                        Sample Offer
                      </Badge>
                    )}
                  </div>
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-white">
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-0.5">
                      <MapPin className="h-3 w-3 text-amber-400" /> {deal.sector}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-0.5">
                      <Clock className="h-3 w-3 text-emerald-300" /> {deal.expiresAt}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4 space-y-3">
                  <div>
                    {seller && (
                      <Link
                        to={`/seller/${seller.id}`}
                        className="text-xs font-semibold text-emerald-800 hover:underline"
                      >
                        {seller.name}
                      </Link>
                    )}
                    <h2 className="mt-0.5 text-base font-bold text-slate-900 leading-snug">
                      {deal.title}
                    </h2>
                  </div>

                  {/* Offer Rules & Metadata */}
                  <div className="rounded-xl border border-stone-100 bg-stone-50 p-3 text-[11px] text-slate-600 space-y-1">
                    {deal.bankOrNetwork && (
                      <p>
                        <strong>Network / Bank:</strong> {deal.bankOrNetwork}
                      </p>
                    )}
                    {deal.eligibleCardsText && (
                      <p>
                        <strong>Eligibility:</strong> {deal.eligibleCardsText}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3">
                      <span>
                        <strong>Min Order:</strong>{' '}
                        {deal.minOrderPKR > 0 ? formatPKR(deal.minOrderPKR) : 'None'}
                      </span>
                      {deal.maxDiscountPKR && (
                        <span>
                          <strong>Max Cap:</strong> {formatPKR(deal.maxDiscountPKR)}
                        </span>
                      )}
                    </div>
                    {deal.validUntil && (
                      <p>
                        <strong>Valid Until:</strong>{' '}
                        {new Date(deal.validUntil).toLocaleDateString('en-PK')}
                      </p>
                    )}
                    {deal.terms && <p className="text-slate-500">{deal.terms}</p>}
                  </div>

                  {/* Eligibility Result */}
                  <div
                    className={`flex items-start gap-1.5 rounded-xl px-3 py-2 text-[11px] font-medium ${
                      isEligible
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {isEligible ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    )}
                    <span>
                      {isEligible
                        ? `Eligible with ${paymentMethod}${
                            elig?.capped ? ` (discount capped at ${formatPKR(deal.maxDiscountPKR)})` : ''
                          }`
                        : `Not applicable: ${elig?.reason}`}
                    </span>
                  </div>

                  <div className="mt-auto flex items-center justify-between pt-3 border-t border-stone-100">
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Final Payable ({fulfillmentMode})
                      </span>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-extrabold text-emerald-800">
                          {breakdown?.finalPayablePKR !== null && breakdown?.finalPayablePKR !== undefined
                            ? formatPKR(breakdown.finalPayablePKR)
                            : 'Not available'}
                        </span>
                        {breakdown?.discountPKR > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-700">
                            <Sparkles className="h-3 w-3" /> −{formatPKR(breakdown.discountPKR)}
                          </span>
                        )}
                      </div>
                    </div>

                    <Button
                      size="sm"
                      disabled={!product || product.inStock === false}
                      onClick={() => {
                        if (!product) return
                        addToCart(product, isEligible ? deal : null)
                        setCartOpen(true)
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Order
                    </Button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
