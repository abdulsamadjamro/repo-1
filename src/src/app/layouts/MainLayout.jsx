import {
  Compass,
  MapPin,
  Scale,
  ShoppingBag,
  Sparkles,
  Store,
  User,
} from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { CompareFloatingBar } from '@/features/comparison/CompareFloatingBar'
import { CartDrawer } from '@/features/ordering/CartDrawer'
import { useAppStore } from '@/shared/store/useAppStore'

const NAV_ITEMS = [
  { to: '/', label: 'Discover', icon: Compass },
  { to: '/compare', label: 'Compare', icon: Scale },
  { to: '/customer', label: 'Customer', icon: User },
  { to: '/seller', label: 'Seller Portal', icon: Store },
]

export function MainLayout() {
  const selectedSector = useAppStore((s) => s.selectedSector)
  const cart = useAppStore((s) => s.cart)
  const compareIds = useAppStore((s) => s.compareIds)
  const setCartOpen = useAppStore((s) => s.setCartOpen)

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-slate-900">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-white shadow-sm">
              <Sparkles className="h-4 w-4 text-amber-300" />
            </div>
            <div>
              <span className="block text-base font-extrabold tracking-tight text-slate-900 leading-none">
                Khana<span className="text-emerald-700">IQ</span>
              </span>
              <span className="hidden sm:block text-[10px] font-medium tracking-wide text-slate-500 mt-0.5">
                Discover. Compare. Order. Automate.
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 rounded-2xl border border-stone-200 bg-stone-100/70 p-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                {to === '/compare' && compareIds.length > 0 && (
                  <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 leading-none">
                    {compareIds.length}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            <div className="hidden lg:inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-emerald-700" />
              <span>{selectedSector}</span>
            </div>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-900"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Cart</span>
              {cartCount > 0 && (
                <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold text-slate-950 leading-none">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="flex md:hidden items-center justify-around border-t border-stone-100 bg-white px-2 py-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600'
                }`
              }
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-white py-6 text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p className="font-medium text-slate-700">
            KhanaIQ • Islamabad, Pakistan — Restaurants, Home Kitchens, Grocery, Bakeries &amp; Meat &amp; Fresh Food
          </p>
          <p>Discover. Compare. Order. Automate.</p>
        </div>
      </footer>

      <CompareFloatingBar />
      <CartDrawer />
    </div>
  )
}
