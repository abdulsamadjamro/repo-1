import {
  Apple,
  Beef,
  Carrot,
  Croissant,
  CupSoda,
  LayoutGrid,
  ShoppingBasket,
  Tag,
  UtensilsCrossed,
} from 'lucide-react'
import { KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { useAppStore } from '@/shared/store/useAppStore'

const CATEGORY_ICONS = {
  food: UtensilsCrossed,
  grocery: ShoppingBasket,
  fruits: Apple,
  vegetables: Carrot,
  'meat-fresh-food': Beef,
  'bakery-desserts': Croissant,
  beverages: CupSoda,
  'deals-offers': Tag,
}

export function CategoryBar({ selectedCategory, onSelectCategory, counts = {} }) {
  const storeCategories = useAppStore((s) => s.categories)
  const deals = useAppStore((s) => s.deals)
  const categories = storeCategories?.length ? storeCategories : KHANAIQ_CATEGORIES
  const activeDealsCount = deals.filter((d) => d.isActive).length
  const totalCount = Object.values(counts).reduce((a, b) => a + b, 0)

  return (
    <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
      <button
        type="button"
        onClick={() => onSelectCategory('all')}
        className={`inline-flex shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-medium transition-all ${
          selectedCategory === 'all'
            ? 'border-emerald-800 bg-emerald-800 text-white shadow-sm'
            : 'border-stone-200 bg-white text-slate-700 hover:border-stone-300 hover:bg-stone-50'
        }`}
      >
        <LayoutGrid className="h-4 w-4" />
        <span>All Categories</span>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            selectedCategory === 'all'
              ? 'bg-emerald-700 text-emerald-50'
              : 'bg-stone-100 text-slate-600'
          }`}
        >
          {totalCount}
        </span>
      </button>

      {categories.map((category) => {
        const Icon = CATEGORY_ICONS[category.id] || UtensilsCrossed
        const isActive = selectedCategory === category.id
        const count =
          category.id === 'deals-offers'
            ? activeDealsCount
            : counts[category.id] || 0

        return (
          <button
            key={category.id}
            type="button"
            onClick={() => onSelectCategory(category.id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-medium transition-all ${
              isActive
                ? 'border-emerald-800 bg-emerald-800 text-white shadow-sm'
                : 'border-stone-200 bg-white text-slate-700 hover:border-stone-300 hover:bg-stone-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{category.shortLabel}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                isActive
                  ? 'bg-emerald-700 text-emerald-50'
                  : 'bg-stone-100 text-slate-600'
              }`}
            >
              {count}
            </span>
          </button>
        )
      })}
    </div>
  )
}
