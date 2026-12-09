import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bike,
  Clock,
  Heart,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
} from 'lucide-react'
import { ProductCard } from '@/entities/product/ProductCard'
import { catalogApi } from '@/shared/api/client'
import { formatPKR } from '@/shared/config/islamabad'
import { getCategoryLabel } from '@/shared/lib/searchEngine'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

export function SellerDetailPage() {
  const { sellerId } = useParams()
  const catalogSellers = useAppStore((s) => s.catalogSellers)
  const catalogProducts = useAppStore((s) => s.catalogProducts)
  const favouriteSellerIds = useAppStore((s) => s.favouriteSellerIds)
  const toggleFavouriteSeller = useAppStore((s) => s.toggleFavouriteSeller)

  const [reviews, setReviews] = useState([])
  const seller = catalogSellers.find((s) => s.id === sellerId)
  const products = catalogProducts.filter((p) => p.sellerId === sellerId)

  useEffect(() => {
    if (!sellerId) return
    catalogApi
      .getReviews({ sellerId })
      .then((res) => setReviews(res.reviews || []))
      .catch(() => {})
  }, [sellerId])

  if (!seller) {
    return (
      <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center">
        <h1 className="text-xl font-bold text-slate-900">Shop not found</h1>
        <Link to="/" className="mt-4 inline-block">
          <Button>Back to Marketplace</Button>
        </Link>
      </div>
    )
  }

  const isFav = favouriteSellerIds.includes(seller.id)

  return (
    <div className="space-y-8 pb-20">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Islamabad Marketplace
      </Link>

      {/* Shop Header */}
      <section className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
        <div className="relative h-56 sm:h-64 bg-stone-100">
          <img
            src={seller.image}
            alt={seller.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-4 text-white">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge variant="dark" className="bg-slate-950/80">
                  {seller.businessType} • {getCategoryLabel(seller.category)}
                </Badge>
                {seller.isVerified && (
                  <Badge variant="emerald">
                    <ShieldCheck className="h-3 w-3" /> Verified Partner
                  </Badge>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold">{seller.name}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-stone-200">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-amber-400" />
                  {seller.sector} — {seller.address}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {seller.rating} ({seller.reviewCount} reviews)
                </span>
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => toggleFavouriteSeller(seller.id)}
            >
              <Heart
                className={`h-4 w-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`}
              />
              {isFav ? 'Saved Shop' : 'Favourite Shop'}
            </Button>
          </div>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-4 bg-stone-50/60 text-xs">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-emerald-700" />
            <div>
              <span className="block text-slate-400">Hours</span>
              <span className="font-semibold text-slate-800">{seller.operatingHours}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Bike className="h-4 w-4 text-emerald-700" />
            <div>
              <span className="block text-slate-400">Delivery</span>
              <span className="font-semibold text-slate-800">
                {seller.deliveryTimeMin} mins • {formatPKR(seller.deliveryFee)}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-emerald-700" />
            <div>
              <span className="block text-slate-400">Self Pickup</span>
              <span className="font-semibold text-emerald-700">
                {seller.pickupTimeMin} mins • Free
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <div>
              <span className="block text-slate-400">KhanaIQ Insight</span>
              <span className="font-semibold text-slate-800">{seller.aiHighlight}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Shop Catalog */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Menu &amp; Listed Products ({products.length})
        </h2>
        {products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
            This seller has no listed items yet.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {reviews.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            Customer Reviews ({reviews.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-stone-200 bg-white p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">
                    {rev.userName}
                  </span>
                  <Badge variant="amber">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {rev.rating}/5
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs text-slate-600">{rev.comment}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
