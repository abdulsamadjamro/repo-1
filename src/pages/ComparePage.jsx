import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  Clock,
  Plus,
  Scale,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react'
import { formatPKR, KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

export function ComparePage() {
  const compareIds = useAppStore((s) => s.compareIds)
  const catalogProducts = useAppStore((s) => s.catalogProducts)
  const catalogSellers = useAppStore((s) => s.catalogSellers)
  const toggleCompare = useAppStore((s) => s.toggleCompare)
  const addToCart = useAppStore((s) => s.addToCart)
  const setCartOpen = useAppStore((s) => s.setCartOpen)

  const comparedItems = catalogProducts.filter((p) => compareIds.includes(p.id))
  const availableToAdd = catalogProducts.filter((p) => !compareIds.includes(p.id))

  const lowestPrice =
    comparedItems.length > 0
      ? Math.min(...comparedItems.map((p) => p.pricePKR))
      : null

  const fastestDelivery =
    comparedItems.length > 0
      ? Math.min(
          ...comparedItems.map(
            (p) =>
              catalogSellers.find((s) => s.id === p.sellerId)?.deliveryTimeMin || 30
          )
        )
      : null

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Islamabad Marketplace
          </Link>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Smart Price &amp; Value Comparison
          </h1>
          <p className="text-sm text-slate-600">
            Compare PKR price, portion quantity, ratings, delivery fees, and pickup times side by side.
          </p>
        </div>

        {availableToAdd.length > 0 && comparedItems.length < 4 && (
          <div className="flex items-center gap-2">
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  toggleCompare(e.target.value)
                  e.target.value = ''
                }
              }}
              className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-700 focus:outline-none"
            >
              <option value="" disabled>
                + Add item to compare...
              </option>
              {availableToAdd.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatPKR(p.pricePKR)})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {comparedItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-14 text-center">
          <Scale className="mx-auto h-10 w-10 text-stone-300" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            No items selected for comparison
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Select up to 4 items from Discovery to compare prices, quantities, and delivery ETAs.
          </p>
          <Link to="/" className="mt-4 inline-block">
            <Button>Explore Marketplace</Button>
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/70">
                <th className="w-44 p-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Comparison Metric
                </th>
                {comparedItems.map((item) => {
                  const seller = catalogSellers.find((s) => s.id === item.sellerId)
                  const isCheapest = item.pricePKR === lowestPrice
                  const isFastest = seller?.deliveryTimeMin === fastestDelivery

                  return (
                    <th key={item.id} className="p-4 align-top">
                      <div className="relative rounded-2xl border border-stone-200 bg-white p-3">
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.id)}
                          className="absolute right-2 top-2 rounded-lg p-1 text-slate-400 hover:bg-stone-100 hover:text-rose-600"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-28 w-full rounded-xl object-cover"
                        />
                        <div className="mt-2.5 flex flex-wrap gap-1">
                          {isCheapest && (
                            <Badge variant="emerald">
                              <Award className="h-3 w-3" /> Best Price
                            </Badge>
                          )}
                          {isFastest && (
                            <Badge variant="amber">
                              <Clock className="h-3 w-3" /> Fastest
                            </Badge>
                          )}
                        </div>
                        <Link
                          to={`/product/${item.id}`}
                          className="mt-2 block text-sm font-bold text-slate-900 hover:text-emerald-800 hover:underline"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {seller?.name} • {seller?.sector}
                        </p>
                      </div>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              <tr>
                <td className="p-4 font-medium text-slate-600">Category</td>
                {comparedItems.map((item) => (
                  <td key={item.id} className="p-4 text-slate-800">
                    {KHANAIQ_CATEGORIES.find((c) => c.id === item.category)
                      ?.label || item.category}
                  </td>
                ))}
              </tr>
              <tr className="bg-stone-50/40">
                <td className="p-4 font-medium text-slate-600">Price (PKR)</td>
                {comparedItems.map((item) => (
                  <td
                    key={item.id}
                    className="p-4 text-base font-bold text-emerald-800"
                  >
                    {formatPKR(item.pricePKR)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">
                  Quantity / Portion
                </td>
                {comparedItems.map((item) => (
                  <td key={item.id} className="p-4 text-slate-800">
                    {item.quantityLabel}
                  </td>
                ))}
              </tr>
              <tr className="bg-stone-50/40">
                <td className="p-4 font-medium text-slate-600">Unit Value</td>
                {comparedItems.map((item) => (
                  <td key={item.id} className="p-4 font-medium text-slate-700">
                    {item.unitValue}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">Dietary &amp; Stock</td>
                {comparedItems.map((item) => (
                  <td key={item.id} className="p-4 text-xs">
                    <span className="font-semibold text-slate-800">{item.dietary}</span> •{' '}
                    <span className={item.inStock !== false ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
                      {item.inStock !== false ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </td>
                ))}
              </tr>
              <tr className="bg-stone-50/40">
                <td className="p-4 font-medium text-slate-600">Rating</td>
                {comparedItems.map((item) => (
                  <td key={item.id} className="p-4">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      {item.rating}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">
                  Delivery Time &amp; Fee
                </td>
                {comparedItems.map((item) => {
                  const seller = catalogSellers.find((s) => s.id === item.sellerId)
                  return (
                    <td key={item.id} className="p-4 text-slate-800">
                      {seller?.deliveryTimeMin} min •{' '}
                      {formatPKR(seller?.deliveryFee)}
                    </td>
                  )
                })}
              </tr>
              <tr className="bg-stone-50/40">
                <td className="p-4 font-medium text-slate-600">Self Pickup</td>
                {comparedItems.map((item) => {
                  const seller = catalogSellers.find((s) => s.id === item.sellerId)
                  return (
                    <td key={item.id} className="p-4 text-emerald-700 font-medium">
                      {seller?.pickupTimeMin} min (Free)
                    </td>
                  )
                })}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">
                  KhanaIQ AI Score
                </td>
                {comparedItems.map((item) => (
                  <td key={item.id} className="p-4">
                    <Badge variant="amber">
                      <Sparkles className="h-3 w-3" /> {item.aiScore} / 100
                    </Badge>
                  </td>
                ))}
              </tr>
              <tr className="bg-stone-50/40">
                <td className="p-4 font-medium text-slate-600">Action</td>
                {comparedItems.map((item) => (
                  <td key={item.id} className="p-4">
                    <Button
                      size="sm"
                      disabled={item.inStock === false}
                      onClick={() => {
                        addToCart(item)
                        setCartOpen(true)
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add to Order
                    </Button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
