import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowLeftRight,
  Award,
  Clock,
  Plus,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react'
import { formatPKR, KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { calculatePayableBreakdown } from '@/shared/lib/pricing'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

export function ComparePage() {
  const compareIds = useAppStore((s) => s.compareIds)
  const catalogProducts = useAppStore((s) => s.catalogProducts)
  const catalogSellers = useAppStore((s) => s.catalogSellers)
  const deals = useAppStore((s) => s.deals)
  const fulfillmentMode = useAppStore((s) => s.fulfillmentMode)
  const toggleCompare = useAppStore((s) => s.toggleCompare)
  const addToCart = useAppStore((s) => s.addToCart)
  const setCartOpen = useAppStore((s) => s.setCartOpen)

  const comparedItems = catalogProducts.filter((p) => compareIds.includes(p.id))
  const availableToAdd = catalogProducts.filter((p) => !compareIds.includes(p.id))

  const breakdowns = comparedItems.map((item) => {
    const seller = catalogSellers.find((s) => s.id === item.sellerId)
    const activeDeal = deals.find((d) => d.isActive && d.productId === item.id) || null
    return {
      item,
      seller,
      activeDeal,
      breakdown: calculatePayableBreakdown({
        product: item,
        seller,
        fulfillmentMode,
        activeDeal,
      }),
    }
  })

  const lowestFinalPayable =
    breakdowns.length > 0
      ? Math.min(
          ...breakdowns.map((b) =>
            b.breakdown.finalPayablePKR !== null
              ? b.breakdown.finalPayablePKR
              : b.item.pricePKR
          )
        )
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
            Total Cost &amp; Value Comparison
          </h1>
          <p className="text-sm text-slate-600">
            Compare base price, delivery fee, verified discounts, and final payable PKR side by side.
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
          <ArrowLeftRight className="mx-auto h-10 w-10 text-stone-300" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            No items selected for comparison
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Select up to 4 items from Discovery to compare total payable cost, quantities, and delivery ETAs.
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
                <th className="w-48 p-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Comparison Metric
                </th>
                {breakdowns.map(({ item, seller, breakdown }) => {
                  const effectiveTotal =
                    breakdown.finalPayablePKR !== null
                      ? breakdown.finalPayablePKR
                      : item.pricePKR
                  const isCheapestTotal = effectiveTotal === lowestFinalPayable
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
                          {isCheapestTotal && (
                            <Badge variant="emerald">
                              <Award className="h-3 w-3" /> Lowest Total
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
                {breakdowns.map(({ item }) => (
                  <td key={item.id} className="p-4 text-slate-800">
                    {KHANAIQ_CATEGORIES.find((c) => c.id === item.category)
                      ?.label || item.category}
                  </td>
                ))}
              </tr>
              <tr className="bg-stone-50/40">
                <td className="p-4 font-medium text-slate-600">1. Item / Base Price</td>
                {breakdowns.map(({ item, breakdown }) => (
                  <td key={item.id} className="p-4 font-semibold text-slate-900">
                    {formatPKR(breakdown.basePricePKR)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">
                  2. {fulfillmentMode === 'pickup' ? 'Self-Pickup Fee' : 'Delivery Fee'}
                </td>
                {breakdowns.map(({ item, breakdown }) => (
                  <td key={item.id} className="p-4 text-slate-800">
                    {!breakdown.hasDeliveryFeeData
                      ? 'Not available'
                      : breakdown.deliveryFeePKR === 0
                      ? 'Free (Rs. 0)'
                      : formatPKR(breakdown.deliveryFeePKR)}
                  </td>
                ))}
              </tr>
              <tr className="bg-stone-50/40">
                <td className="p-4 font-medium text-slate-600">
                  3. Service / Other Charges
                </td>
                {breakdowns.map(({ item, breakdown }) => (
                  <td key={item.id} className="p-4 text-slate-600">
                    {formatPKR(breakdown.serviceFeePKR)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">
                  4. Valid Discount
                </td>
                {breakdowns.map(({ item, breakdown }) => (
                  <td
                    key={item.id}
                    className={`p-4 font-semibold ${
                      breakdown.discountPKR > 0 ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {breakdown.discountPKR > 0
                      ? `− ${formatPKR(breakdown.discountPKR)} (${breakdown.discountPercent}% OFF)`
                      : 'None'}
                  </td>
                ))}
              </tr>
              <tr className="bg-emerald-50/60">
                <td className="p-4 font-bold text-emerald-950">
                  5. Final Payable Total
                </td>
                {breakdowns.map(({ item, breakdown }) => (
                  <td
                    key={item.id}
                    className="p-4 text-lg font-extrabold text-emerald-800"
                  >
                    {breakdown.finalPayablePKR !== null
                      ? formatPKR(breakdown.finalPayablePKR)
                      : 'Not available'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">
                  Quantity / Portion
                </td>
                {breakdowns.map(({ item }) => (
                  <td key={item.id} className="p-4 text-slate-800">
                    {item.quantityLabel}
                  </td>
                ))}
              </tr>
              <tr className="bg-stone-50/40">
                <td className="p-4 font-medium text-slate-600">Unit Value</td>
                {breakdowns.map(({ item }) => (
                  <td key={item.id} className="p-4 font-medium text-slate-700">
                    {item.unitValue}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">Rating &amp; Stock</td>
                {breakdowns.map(({ item }) => (
                  <td key={item.id} className="p-4 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900 mr-2">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      {item.rating}
                    </span>
                    <span className={item.inStock !== false ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
                      {item.inStock !== false ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </td>
                ))}
              </tr>
              <tr className="bg-stone-50/40">
                <td className="p-4 font-medium text-slate-600">
                  Delivery / Pickup ETA
                </td>
                {breakdowns.map(({ item, seller }) => (
                  <td key={item.id} className="p-4 text-xs text-slate-800">
                    Delivery: {seller?.deliveryTimeMin || 'N/A'}m • Pickup: {seller?.pickupTimeMin || 'N/A'}m
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">
                  KhanaIQ AI Score
                </td>
                {breakdowns.map(({ item }) => (
                  <td key={item.id} className="p-4">
                    <Badge variant="amber">
                      <Sparkles className="h-3 w-3" /> {item.aiScore} / 100
                    </Badge>
                  </td>
                ))}
              </tr>
              <tr className="bg-stone-50/40">
                <td className="p-4 font-medium text-slate-600">Action</td>
                {breakdowns.map(({ item, activeDeal, breakdown }) => (
                  <td key={item.id} className="p-4">
                    <Button
                      size="sm"
                      disabled={item.inStock === false}
                      onClick={() => {
                        addToCart(item, breakdown.hasVerifiedDeal ? activeDeal : null)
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
