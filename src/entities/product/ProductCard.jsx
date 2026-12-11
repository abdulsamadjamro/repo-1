import {
  ArrowLeftRight,
  Check,
  Clock,
  Heart,
  Plus,
  Sparkles,
  Star,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatPKR, KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { calculatePayableBreakdown } from '@/shared/lib/pricing'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'

export function ProductCard({ product, onOpenProduct }) {
  const catalogSellers = useAppStore((s) => s.catalogSellers)
  const deals = useAppStore((s) => s.deals)
  const fulfillmentMode = useAppStore((s) => s.fulfillmentMode)
  const addToCart = useAppStore((s) => s.addToCart)
  const setCartOpen = useAppStore((s) => s.setCartOpen)
  const compareIds = useAppStore((s) => s.compareIds)
  const toggleCompare = useAppStore((s) => s.toggleCompare)
  const savedIds = useAppStore((s) => s.savedIds)
  const toggleSaved = useAppStore((s) => s.toggleSaved)
  const recordRecentlyViewed = useAppStore((s) => s.recordRecentlyViewed)

  const seller = catalogSellers.find((s) => s.id === product.sellerId)
  const activeDeal = deals.find((d) => d.isActive && d.productId === product.id) || null
  const categoryObj = KHANAIQ_CATEGORIES.find((c) => c.id === product.category)
  const isCompared = compareIds.includes(product.id)
  const isSaved = savedIds.includes(product.id)
  const isAvailable = product.inStock !== false

  const breakdown = calculatePayableBreakdown({
    product,
    seller,
    fulfillmentMode,
    activeDeal,
  })

  const etaMin =
    fulfillmentMode === 'pickup'
      ? seller?.pickupTimeMin || product.prepTimeMin || 15
      : seller?.deliveryTimeMin || 28

  const handleAdd = () => {
    if (!isAvailable) return
    addToCart(product, breakdown.hasVerifiedDeal ? activeDeal : null)
    setCartOpen(true)
  }

  const handleOpen = () => {
    recordRecentlyViewed(product.id)
    onOpenProduct?.(product)
  }

  return (
    <article className="group flex flex-col rounded-2xl border border-stone-200/90 bg-white overflow-hidden transition-all duration-200 hover:shadow-lg hover:border-emerald-300/80">
      <div className="relative h-44 w-full overflow-hidden bg-stone-100">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            !isAvailable ? 'grayscale opacity-75' : ''
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/15" />

        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <Badge variant="dark" className="bg-slate-950/80 backdrop-blur-sm">
            {categoryObj?.shortLabel || product.category}
          </Badge>
          {breakdown.hasVerifiedDeal && (
            <Badge variant="amber" className="font-bold">
              {breakdown.discountPercent}% OFF
            </Badge>
          )}
          {!isAvailable ? (
            <Badge variant="rose">Out of Stock</Badge>
          ) : (
            <Badge
              variant="amber"
              className="bg-white/95 text-slate-900 border-white/50 backdrop-blur-sm"
            >
              <Sparkles className="h-3 w-3 text-amber-500" />
              Score {product.aiScore}
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleSaved(product.id)}
          aria-label={isSaved ? 'Remove from saved' : 'Save item'}
          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm backdrop-blur-sm transition hover:bg-white"
        >
          <Heart
            className={`h-4 w-4 ${
              isSaved ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
            }`}
          />
        </button>

        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-white">
          <span className="rounded-md bg-slate-950/75 px-2 py-0.5 font-medium backdrop-blur-sm">
            {product.quantityLabel}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-0.5 font-medium backdrop-blur-sm">
            <Clock className="h-3 w-3 text-emerald-300" />
            {etaMin} min {fulfillmentMode === 'pickup' ? 'pickup' : 'delivery'}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              to={`/seller/${seller?.id || ''}`}
              className="text-xs font-medium text-emerald-800 hover:underline truncate block"
            >
              {seller?.name || 'Verified Seller'} • {seller?.sector || 'Islamabad'}
            </Link>
            <h3 className="mt-0.5 font-semibold text-slate-900 leading-snug line-clamp-1">
              {onOpenProduct ? (
                <button
                  type="button"
                  onClick={handleOpen}
                  className="text-left hover:text-emerald-800 hover:underline"
                >
                  {product.name}
                </button>
              ) : (
                <Link
                  to={`/product/${product.id}`}
                  onClick={() => recordRecentlyViewed(product.id)}
                  className="hover:text-emerald-800 hover:underline"
                >
                  {product.name}
                </Link>
              )}
            </h3>
          </div>
          {product.rating ? (
            <div className="flex items-center gap-1 shrink-0 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 border border-amber-200/70">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {product.rating}
            </div>
          ) : null}
        </div>

        <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
          {product.description}
        </p>

        {/* Transparent Cost Breakdown */}
        <div className="mt-3 rounded-xl border border-stone-100 bg-stone-50/80 px-3 py-2 text-[11px] text-slate-600 space-y-0.5">
          <div className="flex items-center justify-between">
            <span>Base Price</span>
            <span className="font-medium text-slate-800">
              {formatPKR(breakdown.basePricePKR)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>{fulfillmentMode === 'pickup' ? 'Pickup Fee' : 'Delivery Fee'}</span>
            <span className="font-medium text-slate-800">
              {!breakdown.hasDeliveryFeeData
                ? 'Not available'
                : breakdown.deliveryFeePKR === 0
                ? 'Free (Rs. 0)'
                : formatPKR(breakdown.deliveryFeePKR)}
            </span>
          </div>
          {breakdown.discountPKR > 0 && (
            <div className="flex items-center justify-between text-emerald-700 font-semibold">
              <span>Verified Offer Discount</span>
              <span>− {formatPKR(breakdown.discountPKR)}</span>
            </div>
          )}
        </div>

        <div className="mt-auto pt-3 flex items-center justify-between border-t border-stone-100">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Final Payable
            </span>
            <div className="text-lg font-extrabold tracking-tight text-emerald-800">
              {breakdown.finalPayablePKR !== null
                ? formatPKR(breakdown.finalPayablePKR)
                : 'Not available'}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleCompare(product.id)}
              title="Compare total payable cost"
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                isCompared
                  ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                  : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
              }`}
            >
              {isCompared ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <ArrowLeftRight className="h-3.5 w-3.5" />
              )}
              {isCompared ? 'Added' : 'Compare'}
            </button>

            <button
              type="button"
              disabled={!isAvailable}
              onClick={handleAdd}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-800 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-900 active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Plus className="h-3.5 w-3.5" />
              {isAvailable ? 'Add' : 'Unavailable'}
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
