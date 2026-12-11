export function Badge({ children, variant = 'neutral', className = '' }) {
  const variants = {
    neutral: 'bg-stone-100 text-stone-700 border-stone-200',
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    rose: 'bg-rose-50 text-rose-700 border-rose-200',
    dark: 'bg-slate-900 text-white border-slate-900',
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight ${
        variants[variant] || variants.neutral
      } ${className}`}
    >
      {children}
    </span>
  )
}
