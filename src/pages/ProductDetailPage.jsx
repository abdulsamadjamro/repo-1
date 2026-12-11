import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowLeftRight,
  Bike,
  Check,
  Heart,
  MapPin,
  MessageSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
} from 'lucide-react'
import { ProductCard } from '@/entities/product/ProductCard'
import { catalogApi } from '@/shared/api/client'
import { formatPKR } from '@/shared/config/islamabad'
import { calculatePayableBreakdown } from '@/shared/lib/pricing'
import { getCategoryLabel, getSubcategoryLabel } from '@/shared/lib/searchEngine'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

export function ProductDetailPage() {
  const { productId } = useParams()
  const catalogProducts = useAppStore((s) => s.catalogProducts)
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
  const user = useAppStore((s) => s.user)
  const addCustomerReview = useAppStore((s) => s.addCustomerReview)

  const [reviews, setReviews] = useState([])
  const [ratingInput, setRatingInput] = useState(5)
  const [commentInput, setCommentInput] = useState('')
  const [reviewError, setReviewError] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const product = catalogProducts.find((p) => p.id === productId)
  const seller = product
    ? catalogSellers.find((s) => s.id === product.sellerId)
    : null
  const activeDeal = deals.find(
    (d) => d.isActive && d.productId === product?.id
  )

  useEffect(() => {
    if (!productId) return
    recordRecentlyViewed(productId)
    catalogApi
      .getReviews({ productId })
      .then((res) => setReviews(res.reviews || []))
      .catch(() => {})
  }, [productId, recordRecentlyViewed])

  if (!product) {
    return (
      <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center">
        <h1 className="text-xl font-bold text-slate-900">Product not found</h1>
        <p className="mt-1 text-sm text-slate-500">
          This listing may have been removed or is unavailable.
        </p>
        <Link to="/" className="mt-4 inline-block">
          <Button>Back to Marketplace</Button>
        </Link>
      </div>
    )
  }

  const breakdown = calculatePayableBreakdown({
    product,
    seller,
    fulfillmentMode,
    activeDeal,
  })
  const isCompared = compareIds.includes(product.id)
  const isSaved = savedIds.includes(product.id)
  const isAvailable = product.inStock !== false
  const related = catalogProducts
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 3)

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    setReviewError('')
    setSubmittingReview(true)
    try {
      const created = await addCustomerReview({
        sellerId: product.sellerId,
        productId: product.id,
        rating: ratingInput,
        comment: commentInput,
      })
      setReviews((prev) => [created, ...prev])
      setCommentInput('')
    } catch (err) {
      setReviewError(err.message || 'Could not submit review')
    } finally {
      setSubmittingReview(false)
    }
  }

  return (
    <div className="space-y-8 pb-20">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Islamabad Marketplace
      </Link>

      <div className="grid gap-8 lg:grid-cols-2 rounded-3xl border border-stone-200 bg-white p-5 sm:p-8 shadow-sm">
        <div className="relative overflow-hidden rounded-2xl bg-stone-100 min-h-[280px] sm:min-h-[360px]">
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute top-4 left-4 flex flex-wrap gap-2">
            <Badge variant="dark" className="bg-slate-950/85">
              {getCategoryLabel(product.category)}
            </Badge>
            {product.subcategory && (
              <Badge variant="neutral" className="bg-white/95">
                {getSubcategoryLabel(product.category, product.subcategory)}
              </Badge>
            )}
            <Badge variant={isAvailable ? 'emerald' : 'rose'}>
              {isAvailable ? `In Stock (${product.stockCount ?? 25} left)` : 'Out of Stock'}
            </Badge>
          </div>
        </div>

        <div className="flex flex-col space-y-5">
          <div>
            {seller && (
              <Link
                to={`/seller/${seller.id}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline"
              >
                <Store className="h-3.5 w-3.5" />
                {seller.name} • {seller.sector}
                {seller.isVerified && <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />}
              </Link>
            )}
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-slate-900">
              {product.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {product.rating} ({reviews.length || seller?.reviewCount || 12} reviews)
              </span>
              <span>•</span>
              <Badge variant="amber">
                <Sparkles className="h-3 w-3" /> KhanaIQ Score {product.aiScore}/100
              </Badge>
              {product.dietary && <Badge variant="emerald">{product.dietary}</Badge>}
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Item / Base Price ({product.quantityLabel})</span>
              <span className="font-semibold text-slate-900">{formatPKR(breakdown.basePricePKR)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">{fulfillmentMode === 'pickup' ? 'Self-Pickup Fee' : 'Delivery Fee'}</span>
              <span className="font-semibold text-slate-900">
                {!breakdown.hasDeliveryFeeData
                  ? 'Not available'
                  : breakdown.deliveryFeePKR === 0
                  ? 'Free (Rs. 0)'
                  : formatPKR(breakdown.deliveryFeePKR)}
              </span>
            </div>
            {breakdown.discountPKR > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Verified Offer Discount ({breakdown.discountPercent}% OFF)</span>
                <span>− {formatPKR(breakdown.discountPKR)}</span>
              </div>
            )}
            <div className="flex items-baseline justify-between border-t border-stone-200 pt-2">
              <span className="text-sm font-bold text-slate-900">Final Payable Total</span>
              <span className="text-2xl font-extrabold text-emerald-800">
                {breakdown.finalPayablePKR !== null
                  ? formatPKR(breakdown.finalPayablePKR)
                  : 'Not available'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span className="inline-flex items-center gap-1">
                <Bike className="h-3.5 w-3.5 text-emerald-700" />
                Delivery ETA: {seller?.deliveryTimeMin || 25} mins
              </span>
              <span className="font-medium text-emerald-700">
                Self Pickup: {seller?.pickupTimeMin || 12} mins (Free)
              </span>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>

          {product.attributes && Object.keys(product.attributes).length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {Object.entries(product.attributes).map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs"
                >
                  <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                    {k.replace(/([A-Z])/g, ' $1')}
                  </span>
                  <span className="font-semibold text-slate-800">{String(v)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-3 border-t border-stone-100">
            <Button
              disabled={!isAvailable}
              onClick={() => {
                addToCart(product, breakdown.hasVerifiedDeal ? activeDeal : null)
                setCartOpen(true)
              }}
              className="flex-1 min-w-[200px] py-3"
            >
              <Plus className="h-4 w-4" />
              {isAvailable
                ? `Add to ${fulfillmentMode === 'pickup' ? 'Pickup' : 'Delivery'} Order`
                : 'Out of Stock'}
            </Button>

            <Button variant="secondary" onClick={() => toggleCompare(product.id)}>
              {isCompared ? <Check className="h-4 w-4 text-emerald-700" /> : <ArrowLeftRight className="h-4 w-4" />}
              {isCompared ? 'Compared' : 'Compare'}
            </Button>

            <Button variant="secondary" onClick={() => toggleSaved(product.id)}>
              <Heart className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
              {isSaved ? 'Saved' : 'Wishlist'}
            </Button>
          </div>
        </div>
      </div>

      {/* Reviews & Ratings */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <MessageSquare className="h-4 w-4 text-emerald-700" />
              Customer Reviews ({reviews.length})
            </h2>
            {seller && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-emerald-700" /> {seller.sector}
              </span>
            )}
          </div>

          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No reviews yet for this item. Be the first to review!
            </p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">
                      {rev.userName}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {rev.rating}/5
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">Write a Review</h3>
          {user ? (
            <form onSubmit={handleReviewSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rating
                </label>
                <select
                  value={ratingInput}
                  onChange={(e) => setRatingInput(Number(e.target.value))}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                >
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Very Good</option>
                  <option value={3}>3 Stars — Good</option>
                  <option value={2}>2 Stars — Fair</option>
                  <option value={1}>1 Star — Poor</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Your Review
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={3}
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Share quality, portion size, and freshness..."
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                />
              </div>
              {reviewError && (
                <p className="text-xs text-rose-600">{reviewError}</p>
              )}
              <Button type="submit" disabled={submittingReview} className="w-full">
                {submittingReview ? 'Submitting...' : 'Post Review'}
              </Button>
            </form>
          ) : (
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-center space-y-2">
              <p className="text-xs text-slate-600">
                Sign in to share your verified review and rating.
              </p>
              <Link to="/auth" className="inline-block">
                <Button size="sm">Sign In to Review</Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Similar Items in {getCategoryLabel(product.category)}
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
