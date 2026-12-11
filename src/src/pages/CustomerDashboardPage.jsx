import { Link } from 'react-router-dom'
import {
  Bike,
  CheckCircle2,
  Clock,
  Heart,
  MapPin,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react'
import { formatPKR } from '@/shared/config/islamabad'
import { PRODUCTS } from '@/shared/data/mockMarketplace'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

export function CustomerDashboardPage() {
  const selectedSector = useAppStore((s) => s.selectedSector)
  const customerOrders = useAppStore((s) => s.customerOrders)
  const savedIds = useAppStore((s) => s.savedIds)
  const toggleSaved = useAppStore((s) => s.toggleSaved)
  const addToCart = useAppStore((s) => s.addToCart)
  const setCartOpen = useAppStore((s) => s.setCartOpen)

  const savedProducts = PRODUCTS.filter((p) => savedIds.includes(p.id))
  const activeOrders = customerOrders.filter((o) => o.status !== 'Completed')
  const totalSpent = customerOrders.reduce((sum, o) => sum + o.totalPKR, 0)

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="emerald">Customer Dashboard</Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Welcome back, Islamabad Foodie
          </h1>
          <p className="text-sm text-slate-600">
            Track live orders, manage saved items, and view AI savings across your sectors.
          </p>
        </div>

        <Link to="/">
          <Button>
            <Plus className="h-4 w-4" /> New Order
          </Button>
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Active Orders</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {activeOrders.length}
          </p>
          <p className="mt-1 text-xs text-emerald-700 font-medium">
            Live tracking enabled
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Total Spend (Recent)
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatPKR(totalSpent)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Primary zone: {selectedSector}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
          <p className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
            <Sparkles className="h-3.5 w-3.5" /> AI Comparison Savings
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">Rs. 640</p>
          <p className="mt-1 text-xs text-amber-800/80">
            Saved this week via Home Kitchens &amp; Self Pickup
          </p>
        </div>
      </div>

      {/* Orders List */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Your Orders ({customerOrders.length})
        </h2>

        <div className="space-y-3">
          {customerOrders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                    {order.fulfillment === 'pickup' ? (
                      <Store className="h-5 w-5" />
                    ) : (
                      <Bike className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {order.id}
                      </span>
                      <Badge
                        variant={
                          order.status === 'Completed' ? 'neutral' : 'emerald'
                        }
                      >
                        {order.status === 'Completed' ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {order.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      {order.sellerName} • {order.createdAt}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-base font-bold text-slate-900">
                    {formatPKR(order.totalPKR)}
                  </p>
                  <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3 w-3 text-emerald-700" />
                    {order.sector}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-xs text-slate-600">
                <div>
                  {order.items.map((it, idx) => (
                    <span key={idx} className="mr-3 font-medium text-slate-800">
                      {it.quantity}× {it.name}
                    </span>
                  ))}
                </div>
                {order.status !== 'Completed' && (
                  <span className="font-semibold text-emerald-700">
                    Estimated {order.fulfillment}: {order.etaMinutes} mins
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Saved Favorites */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Saved Items ({savedProducts.length})
          </h2>
        </div>

        {savedProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-slate-500">
            Tap the heart icon on any dish or grocery item to save it here.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {savedProducts.map((product) => (
              <div
                key={product.id}
                className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-3.5"
              >
                <img
                  src={product.image}
                  alt={product.name}
                  className="h-16 w-16 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-slate-900 truncate">
                    {product.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {product.quantityLabel}
                  </p>
                  <p className="mt-1 text-sm font-bold text-emerald-800">
                    {formatPKR(product.pricePKR)}
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleSaved(product.id)}
                    className="self-end p-1 text-rose-500 hover:text-rose-700"
                    aria-label="Remove saved"
                  >
                    <Heart className="h-4 w-4 fill-rose-500" />
                  </button>
                  <Button
                    size="sm"
                    onClick={() => {
                      addToCart(product)
                      setCartOpen(true)
                    }}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
