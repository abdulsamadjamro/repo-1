export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}) {
  const variants = {
    primary:
      'bg-emerald-800 text-white hover:bg-emerald-900 shadow-sm active:scale-[0.99]',
    secondary:
      'bg-white text-slate-800 border border-stone-200 hover:bg-stone-50 shadow-sm',
    ghost: 'text-slate-700 hover:bg-stone-100',
    amber:
      'bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-sm font-semibold',
  }

  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2 text-sm rounded-xl',
    lg: 'px-5 py-2.5 text-sm rounded-xl',
  }

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${
        variants[variant] || variants.primary
      } ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
