import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, MapPin, Plus, Search, Sparkles, Tag } from 'lucide-react'
import { formatPKR, KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { getCategoryLabel } from '@/shared/lib/searchEngine'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

export function DealsPage() {
  const deals = useAppStore((s) => s.deals)
  const catalogProducts = useAppStore((s) => s.catalogProducts)
  const catalogSellers = useAppStore((s) => s.catalogSellers)
  const addToCart = useAppStore((s) => s.addToCart)
  const setCartOpen = useAppStore((s) => s.setCartOpen)

  const [categoryFilter, setCategoryFilter] = useState('all')
  const [query, setQuery] = useState('')

  const activeDeals = useMemo(() => {
    return deals.filter((d) => {
      if (!d.isActive) return false
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false
      if (
        query.trim() &&
        !`${d.title} ${d.sector} ${d.category}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())
      ) {
        return false
      }
      return true
    })
  }, [deals, categoryFilter, query])

  return (
    <div className="space-y-6 pb-20">
      <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Badge variant="amber">
              <Tag className="h-3 w-3" /> Islamabad Deals &amp; Offers
            </Badge>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900">
              Active Savings Across Islamabad
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Verified seller discounts across restaurants, home kitchens, grocery bundles, bakery boxes, and fresh meat.
            </p>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter deals by dish or sector..."
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              categoryFilter === 'all'
                ? 'bg-emerald-800 text-white'
                : 'border border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
            }`}
          >
            All Deals ({deals.filter((d) => d.isActive).length})
          </button>
          {KHANAIQ_CATEGORIES.filter((c) => c.id !== 'deals-offers').map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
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

      {activeDeals.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-12 text-center text-sm text-slate-500">
          No active deals match your filter right now.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {activeDeals.map((deal) => {
            const product = catalogProducts.find((p) => p.id === deal.productId)
            const seller = catalogSellers.find((s) => s.id === deal.sellerId)
            const savings = deal.originalPricePKR - deal.discountedPricePKR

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
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <Badge variant="amber" className="font-bold">
                      {deal.discountPercent}% OFF
                    </Badge>
                    <Badge variant="dark" className="bg-slate-950/80">
                      {getCategoryLabel(deal.category)}
                    </Badge>
                    {deal.isDemoData && (
                      <Badge variant="neutral" className="bg-white/90 text-[10px]">
                        Sample Deal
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

                  <div className="mt-auto flex items-center justify-between pt-3 border-t border-stone-100">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-extrabold text-emerald-800">
                          {formatPKR(deal.discountedPricePKR)}
                        </span>
                        <span className="text-xs line-through text-slate-400">
                          {formatPKR(deal.originalPricePKR)}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <Sparkles className="h-3 w-3" /> Save {formatPKR(savings)}
                      </span>
                    </div>

                    <Button
                      size="sm"
                      disabled={!product || product.inStock === false}
                      onClick={() => {
                        if (!product) return
                        addToCart(product, deal)
                        setCartOpen(true)
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Order Deal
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
