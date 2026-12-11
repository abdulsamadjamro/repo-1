import { useEffect } from 'react'
import {
  ArrowLeftRight,
  ArrowUpRight,
  Bike,
  Check,
  Clock,
  Heart,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatPKR } from '@/shared/config/islamabad'
import { calculatePayableBreakdown } from '@/shared/lib/pricing'
import { getCategoryLabel } from '@/shared/lib/searchEngine'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

export function ListingDetailModal({ listing, onClose, onSelectProduct }) {
  const fulfillmentMode = useAppStore((s) => s.fulfillmentMode)
  const catalogProducts = useAppStore((s) => s.catalogProducts)
  const catalogSellers = useAppStore((s) => s.catalogSellers)
  const deals = useAppStore((s) => s.deals)
  const addToCart = useAppStore((s) => s.addToCart)
  const setCartOpen = useAppStore((s) => s.setCartOpen)
  const compareIds = useAppStore((s) => s.compareIds)
  const toggleCompare = useAppStore((s) => s.toggleCompare)
  const savedIds = useAppStore((s) => s.savedIds)
  const toggleSaved = useAppStore((s) => s.toggleSaved)

  useEffect(() => {
    if (!listing) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [listing, onClose])

  if (!listing) return null

  const isProduct = listing.type === 'product'
  const product = isProduct ? listing.item : null
  const seller = isProduct
    ? catalogSellers.find((s) => s.id === product?.sellerId)
    : listing.item

  const activeDeal = product
    ? deals.find((d) => d.isActive && d.productId === product.id) || null
    : null

  const breakdown = product
    ? calculatePayableBreakdown({ product, seller, fulfillmentMode, activeDeal })
    : null

  const sellerProducts = !isProduct
    ? catalogProducts.filter((p) => p.sellerId === seller?.id)
    : []

  const isCompared = product ? compareIds.includes(product.id) : false
  const isSaved = product ? savedIds.includes(product.id) : false

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-stone-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-md hover:bg-stone-100"
        >
          <X className="h-4 w-4" />
        </button>

        {isProduct && product && breakdown ? (
          <div>
            <div className="relative h-56 sm:h-64 w-full bg-stone-100">
              <img
                src={product.image}
                alt={product.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center gap-2">
                <Badge variant="dark" className="bg-slate-950/80">
                  {getCategoryLabel(product.category)}
                </Badge>
                <Badge
                  variant={product.inStock !== false ? 'emerald' : 'rose'}
                >
                  {product.inStock !== false ? 'Available Now' : 'Out of Stock'}
                </Badge>
                {product.dietary && (
                  <Badge variant="amber">{product.dietary}</Badge>
                )}
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <Link
                    to={`/seller/${seller?.id || ''}`}
                    onClick={onClose}
                    className="text-xs font-semibold text-emerald-800 hover:underline"
                  >
                    {seller?.name || 'Verified Partner'} • {seller?.sector || 'Islamabad'}
                  </Link>
                  <h2 className="mt-1 text-xl sm:text-2xl font-bold text-slate-900">
                    {product.name}
                  </h2>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Final Payable
                  </span>
                  <div className="text-2xl font-extrabold text-emerald-800">
                    {breakdown.finalPayablePKR !== null
                      ? formatPKR(breakdown.finalPayablePKR)
                      : 'Not available'}
                  </div>
                  <div className="text-xs text-slate-500">
                    Base {formatPKR(breakdown.basePricePKR)} • {product.quantityLabel}
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                {product.description}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-3.5 text-xs">
                <div>
                  <span className="text-slate-500 block">Rating</span>
                  <span className="mt-0.5 inline-flex items-center gap-1 font-bold text-slate-900">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {product.rating} ({seller?.reviewCount || 120}+)
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Delivery</span>
                  <span className="mt-0.5 inline-flex items-center gap-1 font-bold text-slate-900">
                    <Bike className="h-3.5 w-3.5 text-emerald-700" />
                    {seller ? `${seller.deliveryTimeMin} min (${formatPKR(seller.deliveryFee)})` : 'Not available'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Self Pickup</span>
                  <span className="mt-0.5 inline-flex items-center gap-1 font-bold text-emerald-700">
                    <Store className="h-3.5 w-3.5" />
                    {seller?.pickupTimeMin || 12} min (Free)
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => toggleCompare(product.id)}
                  >
                    {isCompared ? (
                      <Check className="h-4 w-4 text-emerald-700" />
                    ) : (
                      <ArrowLeftRight className="h-4 w-4" />
                    )}
                    {isCompared ? 'In Comparison' : 'Compare'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => toggleSaved(product.id)}
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        isSaved ? 'fill-rose-500 text-rose-500' : ''
                      }`}
                    />
                    {isSaved ? 'Saved' : 'Save'}
                  </Button>
                  <Link
                    to={`/product/${product.id}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                  >
                    Full Details &amp; Reviews
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <Button
                  disabled={product.inStock === false}
                  onClick={() => {
                    addToCart(product, breakdown.hasVerifiedDeal ? activeDeal : null)
                    onClose()
                    setCartOpen(true)
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Add to {fulfillmentMode === 'pickup' ? 'Pickup' : 'Delivery'} Order
                </Button>
              </div>
            </div>
          </div>
        ) : seller ? (
          <div>
            <div className="relative h-52 w-full bg-stone-100">
              <img
                src={seller.image}
                alt={seller.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <Badge variant="dark" className="bg-slate-950/80">
                    {getCategoryLabel(seller.category)}
                  </Badge>
                  {seller.isVerified && (
                    <Badge variant="emerald">
                      <ShieldCheck className="h-3 w-3" /> Verified Partner
                    </Badge>
                  )}
                </div>
                <h2 className="text-2xl font-bold">{seller.name}</h2>
                <p className="mt-0.5 flex items-center gap-2 text-xs text-stone-200">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-amber-400" />
                    {seller.sector}
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {seller.rating} ({seller.reviewCount} reviews)
                  </span>
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-3.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <Clock className="h-4 w-4 text-emerald-700" />
                  Delivery {seller.deliveryTimeMin}m ({formatPKR(seller.deliveryFee)}) • Pickup {seller.pickupTimeMin}m (Free)
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  {seller.aiHighlight}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Available Items from {seller.name} ({sellerProducts.length})
                </h3>
                <Link
                  to={`/seller/${seller.id}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
                >
                  Open Full Shop Page <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {sellerProducts.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No active items listed right now.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {sellerProducts.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 p-3 hover:bg-stone-50/70"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectProduct?.(item)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-12 w-12 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {item.quantityLabel} • {formatPKR(item.pricePKR)}
                          </p>
                        </div>
                      </button>
                      <Button
                        size="sm"
                        disabled={item.inStock === false}
                        onClick={() => {
                          addToCart(item)
                          onClose()
                          setCartOpen(true)
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
