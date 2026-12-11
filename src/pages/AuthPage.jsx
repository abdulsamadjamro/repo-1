import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Shield,
  Sparkles,
  Store,
  User,
} from 'lucide-react'
import { ISLAMABAD_SECTORS, KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

const BUSINESS_TYPES = [
  'Restaurant',
  'Home Kitchen',
  'Fast Food Restaurant',
  'Grocery Store',
  'Fruits & Vegetables',
  'Meat & Fresh Food',
  'Bakery & Cafe',
]

export function AuthPage() {
  const navigate = useNavigate()
  const login = useAppStore((s) => s.login)
  const register = useAppStore((s) => s.register)
  const user = useAppStore((s) => s.user)
  const logout = useAppStore((s) => s.logout)

  const [mode, setMode] = useState('login') // 'login' | 'register' | 'admin'
  const [role, setRole] = useState('customer') // 'customer' | 'seller'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [sector, setSector] = useState('F-7 Jinnah Super')

  const [shopName, setShopName] = useState('')
  const [businessType, setBusinessType] = useState('Restaurant')
  const [category, setCategory] = useState('food')
  const [address, setAddress] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const redirectByRole = (r) => {
    if (r === 'admin') navigate('/admin')
    else if (r === 'seller') navigate('/seller')
    else navigate('/customer')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setLoading(true)
    try {
      if (mode === 'admin') {
        const res = await login(email, password, { adminOnly: true })
        setSuccessMsg('Administrator authenticated. Redirecting...')
        redirectByRole(res.user.role)
      } else if (mode === 'login') {
        const res = await login(email, password)
        setSuccessMsg(`Welcome back, ${res.user.name}. Redirecting...`)
        redirectByRole(res.user.role)
      } else {
        const res = await register({
          name,
          email,
          password,
          role,
          phone,
          sector,
          ...(role === 'seller'
            ? { shopName, businessType, category, address }
            : {}),
        })
        setSuccessMsg(`Account created for ${res.user.name}. Redirecting...`)
        redirectByRole(res.user.role)
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  if (user) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm space-y-4">
          <Badge variant="emerald">Signed In • {user.role.toUpperCase()}</Badge>
          <h1 className="text-2xl font-bold text-slate-900">{user.name}</h1>
          <p className="text-sm text-slate-600">{user.email} • {user.sector}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button onClick={() => redirectByRole(user.role)}>
              Go to My Dashboard
            </Button>
            <Button variant="secondary" onClick={logout}>
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl pb-16">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-800 text-white shadow-sm">
            <Sparkles className="h-5 w-5 text-amber-300" />
          </div>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">
            {mode === 'login'
              ? 'Sign in to KhanaIQ'
              : mode === 'admin'
              ? 'Admin Portal Sign In'
              : 'Create your KhanaIQ Account'}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Islamabad&apos;s food discovery, cost comparison &amp; ordering marketplace
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-stone-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setError('')
              setSuccessMsg('')
            }}
            className={`rounded-xl py-2 text-xs font-semibold transition ${
              mode === 'login'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Customer / Seller Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register')
              setError('')
              setSuccessMsg('')
            }}
            className={`rounded-xl py-2 text-xs font-semibold transition ${
              mode === 'register'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin')
              setError('')
              setSuccessMsg('')
            }}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold transition ${
              mode === 'admin'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="h-3.5 w-3.5" /> Admin Login
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('customer')}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${
                    role === 'customer'
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-stone-200 text-slate-600'
                  }`}
                >
                  <User className="h-4 w-4" /> Customer Account
                </button>
                <button
                  type="button"
                  onClick={() => setRole('seller')}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${
                    role === 'seller'
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-stone-200 text-slate-600'
                  }`}
                >
                  <Store className="h-4 w-4" /> Seller / Shop Owner
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ali Raza"
                    className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:border-emerald-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+92 300 1234567"
                      className="w-full rounded-xl border border-stone-200 pl-9 pr-3 py-2.5 text-sm focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Islamabad Sector
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-700" />
                  <select
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-white pl-9 pr-3 py-2.5 text-sm focus:border-emerald-700 focus:outline-none"
                  >
                    {ISLAMABAD_SECTORS.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {role === 'seller' && (
                <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-3">
                  <p className="text-xs font-bold text-slate-800">
                    Shop / Business Details
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Shop / Kitchen Name
                      </label>
                      <input
                        type="text"
                        required
                        value={shopName}
                        onChange={(e) => setShopName(e.target.value)}
                        placeholder="e.g. Margalla Kitchen"
                        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Business Type
                      </label>
                      <select
                        value={businessType}
                        onChange={(e) => setBusinessType(e.target.value)}
                        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                      >
                        {BUSINESS_TYPES.map((bt) => (
                          <option key={bt} value={bt}>
                            {bt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Primary Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                      >
                        {KHANAIQ_CATEGORIES.filter((c) => c.id !== 'deals-offers').map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Shop Address
                      </label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Markaz / Street #"
                        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-stone-200 pl-9 pr-3 py-2.5 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-stone-200 pl-9 pr-3 py-2.5 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {successMsg}
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full py-3">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {loading
              ? 'Authenticating...'
              : mode === 'admin'
              ? 'Sign In to Admin Control Center'
              : mode === 'login'
              ? 'Sign In'
              : `Register ${role === 'seller' ? 'Seller Shop' : 'Customer Account'}`}
          </Button>
        </form>
      </div>
    </div>
  )
}
