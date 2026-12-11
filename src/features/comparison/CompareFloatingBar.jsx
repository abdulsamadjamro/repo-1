import { ArrowLeftRight, ArrowRight, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppStore } from '@/shared/store/useAppStore'

export function CompareFloatingBar() {
  const compareIds = useAppStore((s) => s.compareIds)
  const catalogProducts = useAppStore((s) => s.catalogProducts)
  const toggleCompare = useAppStore((s) => s.toggleCompare)
  const clearCompare = useAppStore((s) => s.clearCompare)

  if (compareIds.length === 0) return null

  const selectedProducts = catalogProducts.filter((p) => compareIds.includes(p.id))
  if (selectedProducts.length === 0) return null

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 rounded-2xl border border-stone-200 bg-white/95 p-3 shadow-2xl backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 overflow-x-auto">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
            <ArrowLeftRight className="h-4 w-4" />
          </div>
          <div className="flex items-center gap-2">
            {selectedProducts.map((product) => (
              <div
                key={product.id}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 py-1 pl-1.5 pr-2 text-xs font-medium text-slate-800"
              >
                <img
                  src={product.image}
                  alt={product.name}
                  className="h-6 w-6 rounded-md object-cover"
                />
                <span className="max-w-[110px] truncate">{product.name}</span>
                <button
                  type="button"
                  onClick={() => toggleCompare(product.id)}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label={`Remove ${product.name}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 px-2 py-1"
          >
            Clear
          </button>
          <Link
            to="/compare"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-900"
          >
            Compare ({selectedProducts.length})
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  )
}
