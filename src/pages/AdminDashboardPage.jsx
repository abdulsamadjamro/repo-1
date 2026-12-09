import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  FolderPlus,
  Layers,
  LogIn,
  Package,
  RefreshCw,
  Shield,
  ShieldCheck,
  Store,
  Tag,
  Trash2,
  Users,
} from 'lucide-react'
import { adminApi, catalogApi, ordersApi } from '@/shared/api/client'
import { formatPKR } from '@/shared/config/islamabad'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

export function AdminDashboardPage() {
  const user = useAppStore((s) => s.user)
  const login = useAppStore((s) => s.login)
  const toggleSellerVerified = useAppStore((s) => s.toggleSellerVerified)
  const toggleDealActive = useAppStore((s) => s.toggleDealActive)
  const deleteDeal = useAppStore((s) => s.deleteDeal)
  const refreshCatalog = useAppStore((s) => s.refreshCatalog)

  const [activeTab, setActiveTab] = useState('overview')
  const [dashboard, setDashboard] = useState(null)
  const [allCategories, setAllCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  // Add Category / Subcategory Forms
  const [newCatLabel, setNewCatLabel] = useState('')
  const [newCatDesc, setNewCatDesc] = useState('')
  const [targetCatId, setTargetCatId] = useState('food')
  const [newSubLabel, setNewSubLabel] = useState('')
  const [newSubTypes, setNewSubTypes] = useState('')

  const loadAdminData = useCallback(async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const [dashRes, catRes] = await Promise.all([
        adminApi.getDashboard(),
        catalogApi.getCategories(true),
      ])
      setDashboard(dashRes)
      setAllCategories(catRes.categories || [])
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load admin metrics')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (user?.role !== 'admin') return
    let cancelled = false
    Promise.all([adminApi.getDashboard(), catalogApi.getCategories(true)])
      .then(([dashRes, catRes]) => {
        if (cancelled) return
        setDashboard(dashRes)
        setAllCategories(catRes.categories || [])
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err.message || 'Failed to load admin metrics')
      })
    return () => {
      cancelled = true
    }
  }, [user])

  const notify = (msg) => {
    setFeedback(msg)
    setTimeout(() => setFeedback(''), 3000)
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">
            <Shield className="h-6 w-6 text-amber-400" />
          </div>
          <Badge variant="dark">Admin Control Center</Badge>
          <h1 className="text-2xl font-bold text-slate-900">
            Administrator Authentication Required
          </h1>
          <p className="text-sm text-slate-600">
            Sign in with an Admin account to manage sellers, categories, deals, orders, and platform analytics.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button onClick={() => login('admin@khanaiq.pk', 'Admin@123')}>
              <LogIn className="h-4 w-4" /> Demo Admin Login
            </Button>
            <Link to="/auth">
              <Button variant="secondary">Go to Sign In</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const stats = dashboard?.stats || {
    totalUsers: 0,
    totalCustomers: 0,
    totalSellers: 0,
    verifiedSellers: 0,
    totalProducts: 0,
    totalOrders: 0,
    activeDeals: 0,
    totalRevenuePKR: 0,
  }

  const handleVerifySeller = async (sellerId) => {
    await toggleSellerVerified(sellerId)
    await loadAdminData()
    notify('Seller verification status updated.')
  }

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    await ordersApi.updateStatus(orderId, nextStatus)
    await loadAdminData()
    notify(`Order ${orderId} updated to ${nextStatus}.`)
  }

  const handleCreateCategory = async (e) => {
    e.preventDefault()
    try {
      await catalogApi.createCategory({
        label: newCatLabel,
        shortLabel: newCatLabel,
        description: newCatDesc,
      })
      setNewCatLabel('')
      setNewCatDesc('')
      await refreshCatalog()
      await loadAdminData()
      notify('New category added.')
    } catch (err) {
      setErrorMsg(err.message)
    }
  }

  const handleCreateSubcategory = async (e) => {
    e.preventDefault()
    try {
      await catalogApi.createSubcategory(targetCatId, {
        label: newSubLabel,
        types: newSubTypes
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      })
      setNewSubLabel('')
      setNewSubTypes('')
      await refreshCatalog()
      await loadAdminData()
      notify('Subcategory added.')
    } catch (err) {
      setErrorMsg(err.message)
    }
  }

  const handleToggleCategory = async (cat) => {
    await catalogApi.updateCategory(cat.id, { isActive: !cat.isActive })
    await refreshCatalog()
    await loadAdminData()
    notify(`Category ${cat.label} updated.`)
  }

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="dark">
            <Shield className="h-3.5 w-3.5 text-amber-400" /> KhanaIQ Admin Control Center
          </Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Islamabad Platform Governance &amp; Live Metrics
          </h1>
          <p className="text-sm text-slate-600">
            Real-time database statistics, seller verification, category management, deals moderation &amp; order oversight.
          </p>
        </div>

        <Button variant="secondary" onClick={loadAdminData} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </Button>
      </div>

      {/* Live KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Platform Revenue</span>
            <Package className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatPKR(stats.totalRevenuePKR)}
          </p>
          <p className="mt-1 text-xs text-emerald-700 font-medium">
            {stats.totalOrders} total orders
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Registered Sellers</span>
            <Store className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats.totalSellers}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.verifiedSellers} verified shops
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Catalog &amp; Deals</span>
            <Tag className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats.totalProducts} items
          </p>
          <p className="mt-1 text-xs text-amber-700 font-medium">
            {stats.activeDeals} active deals
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Registered Accounts</span>
            <Users className="h-4 w-4 text-slate-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats.totalUsers}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.totalCustomers} customers
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {[
          { id: 'overview', label: `Orders & Sectors (${dashboard?.orders?.length || 0})` },
          { id: 'sellers', label: `Sellers (${dashboard?.sellers?.length || 0})` },
          { id: 'categories', label: `Categories (${allCategories.length})` },
          { id: 'deals', label: `Deals (${dashboard?.deals?.length || 0})` },
          { id: 'users', label: `Users (${dashboard?.users?.length || 0})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === t.id
                ? 'bg-emerald-800 text-white'
                : 'border border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Overview & Orders */}
      {activeTab === 'overview' && dashboard && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              All Platform Orders ({dashboard.orders.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-slate-500 uppercase">
                    <th className="py-2 pr-3">Order</th>
                    <th className="py-2 px-3">Customer</th>
                    <th className="py-2 px-3">Seller</th>
                    <th className="py-2 px-3">Total</th>
                    <th className="py-2 pl-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {dashboard.orders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3 pr-3 font-bold text-slate-900">{ord.id}</td>
                      <td className="py-3 px-3">
                        {ord.customerName}
                        <span className="block text-[11px] text-slate-400">
                          {ord.sector}
                        </span>
                      </td>
                      <td className="py-3 px-3">{ord.sellerName}</td>
                      <td className="py-3 px-3 font-bold text-emerald-800">
                        {formatPKR(ord.totalPKR)}
                      </td>
                      <td className="py-3 pl-3">
                        <select
                          value={ord.status}
                          onChange={(e) => handleOrderStatusChange(ord.id, e.target.value)}
                          className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-semibold"
                        >
                          {['New', 'Preparing', 'Ready', 'Out for Delivery', 'Completed', 'Cancelled'].map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Order Status Breakdown
              </h3>
              <div className="mt-3 space-y-2">
                {dashboard.statusCounts.map((sc) => (
                  <div
                    key={sc.status}
                    className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-slate-700">{sc.status}</span>
                    <Badge variant="emerald">{sc.count}</Badge>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900">
                Top Islamabad Sectors
              </h3>
              <div className="mt-3 space-y-2">
                {dashboard.sectorPerformance.map((sp) => (
                  <div
                    key={sp.sector}
                    className="flex items-center justify-between rounded-xl border border-stone-100 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-700">
                      {sp.sector} ({sp.orders})
                    </span>
                    <span className="font-bold text-emerald-800">
                      {formatPKR(sp.revenuePKR)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sellers Verification Tab */}
      {activeTab === 'sellers' && dashboard && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {dashboard.sellers.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3"
            >
              <div className="flex items-center gap-3">
                <img
                  src={s.image}
                  alt={s.name}
                  className="h-12 w-12 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/seller/${s.id}`}
                    className="text-sm font-bold text-slate-900 truncate block hover:text-emerald-800"
                  >
                    {s.name}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {s.businessType} • {s.sector}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                <Badge variant={s.isVerified ? 'emerald' : 'amber'}>
                  {s.isVerified ? (
                    <>
                      <ShieldCheck className="h-3 w-3" /> Verified
                    </>
                  ) : (
                    'Pending Verification'
                  )}
                </Badge>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleVerifySeller(s.id)}
                >
                  {s.isVerified ? 'Revoke' : 'Verify Shop'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Categories & Subcategories Management Tab */}
      {activeTab === 'categories' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-700" />
              Marketplace Categories &amp; Subcategories
            </h2>
            {allCategories.map((cat) => (
              <div
                key={cat.id}
                className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900">{cat.label}</span>
                    <span className="ml-2 text-xs text-slate-400">({cat.id})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={cat.isActive ? 'emerald' : 'rose'}>
                      {cat.isActive ? 'Active' : 'Hidden'}
                    </Badge>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleToggleCategory(cat)}
                    >
                      {cat.isActive ? 'Hide' : 'Enable'}
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {cat.subcategories?.map((sub) => (
                    <span
                      key={sub.id}
                      className="rounded-lg bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {sub.label}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-5">
            <form
              onSubmit={handleCreateCategory}
              className="rounded-3xl border border-stone-200 bg-white p-5 space-y-3"
            >
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <FolderPlus className="h-4 w-4 text-emerald-700" /> Add Category
              </h3>
              <input
                type="text"
                required
                value={newCatLabel}
                onChange={(e) => setNewCatLabel(e.target.value)}
                placeholder="Category Name"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Short description"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
              />
              <Button type="submit" size="sm" className="w-full">
                Create Category
              </Button>
            </form>

            <form
              onSubmit={handleCreateSubcategory}
              className="rounded-3xl border border-stone-200 bg-white p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-slate-900">Add Subcategory</h3>
              <select
                value={targetCatId}
                onChange={(e) => setTargetCatId(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs"
              >
                {allCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={newSubLabel}
                onChange={(e) => setNewSubLabel(e.target.value)}
                placeholder="Subcategory Name"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={newSubTypes}
                onChange={(e) => setNewSubTypes(e.target.value)}
                placeholder="Types (comma-separated)"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
              />
              <Button type="submit" size="sm" className="w-full">
                Add Subcategory
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* Deals Tab */}
      {activeTab === 'deals' && dashboard && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {dashboard.deals.map((d) => (
            <div
              key={d.id}
              className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant="amber">{d.discountPercent}% OFF</Badge>
                <Badge variant={d.isActive ? 'emerald' : 'neutral'}>
                  {d.isActive ? 'Active' : 'Paused'}
                </Badge>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{d.title}</h3>
              <p className="text-xs text-slate-500">
                {formatPKR(d.discountedPricePKR)} (was {formatPKR(d.originalPricePKR)}) • {d.sector}
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    await toggleDealActive(d.id)
                    await loadAdminData()
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {d.isActive ? 'Pause' : 'Activate'}
                </Button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteDeal(d.id)
                    await loadAdminData()
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Delete deal"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && dashboard && (
        <div className="rounded-3xl border border-stone-200 bg-white p-6 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-slate-500 uppercase">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 px-3">Email</th>
                <th className="py-2 px-3">Role</th>
                <th className="py-2 px-3">Sector</th>
                <th className="py-2 pl-3">Phone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {dashboard.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-3 font-semibold text-slate-900">{u.name}</td>
                  <td className="py-3 px-3 text-slate-600">{u.email}</td>
                  <td className="py-3 px-3">
                    <Badge
                      variant={
                        u.role === 'admin'
                          ? 'dark'
                          : u.role === 'seller'
                          ? 'amber'
                          : 'emerald'
                      }
                    >
                      {u.role}
                    </Badge>
                  </td>
                  <td className="py-3 px-3 text-slate-600">{u.sector}</td>
                  <td className="py-3 pl-3 text-slate-500">{u.phone || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
