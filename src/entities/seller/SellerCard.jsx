import { Clock, MapPin, ShieldCheck, Sparkles, Star, Store } from 'lucide-react'
import { formatPKR, KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'

export function SellerCard({ seller, onSelectSeller, isSelected = false }) {
  const fulfillmentMode = useAppStore((s) => s.fulfillmentMode)
  const categoryObj = KHANAIQ_CATEGORIES.find((c) => c.id === seller.category)

  const eta =
    fulfillmentMode === 'pickup'
      ? `${seller.pickupTimeMin} min pickup`
      : `${seller.deliveryTimeMin} min delivery`

  return (
    <button
      type="button"
      onClick={() => onSelectSeller?.(seller)}
      className={`group text-left rounded-2xl border bg-white overflow-hidden transition-all duration-200 hover:shadow-md ${
        isSelected
          ? 'border-emerald-700 ring-2 ring-emerald-700/15 shadow-md'
          : 'border-stone-200/90 hover:border-stone-300'
      }`}
    >
      <div className="relative h-36 w-full overflow-hidden bg-stone-100">
        <img
          src={seller.image}
          alt={seller.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <Badge variant="dark" className="bg-slate-950/80 backdrop-blur-sm">
            {categoryObj?.shortLabel || seller.category}
          </Badge>
          {seller.isVerified && (
            <Badge
              variant="emerald"
              className="bg-emerald-950/85 text-emerald-100 border-emerald-700/60 backdrop-blur-sm"
            >
              <ShieldCheck className="h-3 w-3" />
              Verified
            </Badge>
          )}
        </div>
        <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between text-white">
          <div>
            <h3 className="font-semibold text-base leading-tight tracking-tight">
              {seller.name}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-200">
              <MapPin className="h-3 w-3 text-amber-400" />
              {seller.sector}
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-white/95 px-2 py-0.5 text-xs font-semibold text-slate-900 shadow-sm">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {seller.rating}
          </div>
        </div>
      </div>

      <div className="p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 font-medium text-slate-800">
            <Clock className="h-3.5 w-3.5 text-emerald-700" />
            {eta}
          </span>
          <span>
            {fulfillmentMode === 'pickup' ? (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                <Store className="h-3.5 w-3.5" /> Free Pickup
              </span>
            ) : (
              `Delivery ${formatPKR(seller.deliveryFee)}`
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl bg-stone-50 px-2.5 py-1.5 text-[11px] text-slate-600 border border-stone-100">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span className="truncate">{seller.aiHighlight}</span>
        </div>
      </div>
    </button>
  )
}
