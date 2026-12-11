import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BarChart3,
  Download,
  Lock,
  LogIn,
  MapPin,
  RefreshCw,
  ShoppingBag,
  Store,
  TrendingUp,
} from 'lucide-react'
import { reportsApi } from '@/shared/api/client'
import { formatPKR, KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { getCategoryLabel } from '@/shared/lib/searchEngine'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

function escapeCsv(val) {
  const s = String(val ?? '')
  return s.includes(',') || s.includes('"') || s.includes('\n')
    ? `"${s.replace(/"/g, '""')}"`
    : s
}

export function IndustryReportsPage() {
  const user = useAppStore((s) => s.user)

  const [granularity, setGranularity] = useState('daily')
  const [sector, setSector] = useState('all')
  const [category, setCategory] = useState('all')
  const [sellerId, setSellerId] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const isAuthorized = user && (user.role === 'admin' || user.role === 'seller')

  const fetchReport = async () => {
    if (!isAuthorized) return
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await reportsApi.getIndustryReport({
        granularity,
        sector,
        category,
        sellerId: user.role === 'admin' ? sellerId : undefined,
        startDate,
        endDate,
      })
      setReport(res)
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load industry report')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isAuthorized) return
    let cancelled = false
    reportsApi
      .getIndustryReport({
        granularity,
        sector,
        category,
        sellerId: user.role === 'admin' ? sellerId : undefined,
        startDate,
        endDate,
      })
      .then((res) => {
        if (!cancelled) setReport(res)
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err.message || 'Failed to load industry report')
      })
    return () => {
      cancelled = true
    }
  }, [isAuthorized, granularity, sector, category, sellerId, user?.role, startDate, endDate])

  const handleExportCsv = () => {
    if (!report) return
    const lines = []
    lines.push('SECTION,ITEM,METRIC_1,METRIC_2,METRIC_3,NOTES')
    lines.push(
      `Overview,Total Orders,${report.overview.totalOrders},Valid: ${report.overview.validOrders},Cancelled: ${report.overview.cancelledOrders},`
    )
    lines.push(
      `Overview,Total Revenue PKR,${report.overview.totalRevenuePKR},AOV: ${report.overview.averageOrderValuePKR},,Actual non-cancelled orders`
    )
    lines.push(
      `Forecast,Actual vs Forecast,${report.actualVsForecast.actualSalesPKR},${
        report.actualVsForecast.forecastSalesPKR ?? 'Insufficient data'
      },${report.actualVsForecast.variancePercent ?? 'N/A'}%,${escapeCsv(
        report.actualVsForecast.statusMessage
      )}`
    )
    report.topProducts.forEach((p) => {
      lines.push(
        `Top Product,${escapeCsv(p.productName)},Qty: ${p.quantitySold},Rev: ${p.revenuePKR},Trend: ${p.trend},${escapeCsv(
          p.performanceVsForecast
        )}`
      )
    })
    report.sellerPerformance.forEach((s) => {
      lines.push(
        `Seller Performance,${escapeCsv(s.sellerName)},Orders: ${s.orders},Rev: ${s.revenuePKR},AOV: ${s.averageOrderValuePKR},${escapeCsv(
          s.sector
        )}`
      )
    })
    report.areaDemand.forEach((a) => {
      lines.push(
        `Area Demand,${escapeCsv(a.sector)},Orders: ${a.orders},Rev: ${a.revenuePKR},Share: ${a.sharePercent}%,Top Product: ${escapeCsv(
          a.topProduct
        )}`
      )
    })

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `khanaiq-industry-report-${granularity}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-800 text-white">
            <BarChart3 className="h-6 w-6 text-amber-300" />
          </div>
          <Badge variant="dark">Industry Intelligence &amp; Sales Reports</Badge>
          <h1 className="text-2xl font-bold text-slate-900">
            Authorized Access Required
          </h1>
          <p className="text-sm text-slate-600">
            Sign in with an Admin or Seller account to view sales analytics, area-wise demand intelligence, and forecast reports.
          </p>
          <Link to="/auth" className="inline-block">
            <Button>
              <LogIn className="h-4 w-4" /> Sign In
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  if (user.role === 'customer') {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
            <Lock className="h-6 w-6" />
          </div>
          <Badge variant="rose">403 — Access Restricted</Badge>
          <h1 className="text-2xl font-bold text-slate-900">
            Private Business Analytics
          </h1>
          <p className="text-sm text-slate-600">
            Customer accounts cannot access private Industry Intelligence &amp; Seller Sales Reports.
          </p>
          <Link to="/customer" className="inline-block">
            <Button>Return to Customer Dashboard</Button>
          </Link>
        </div>
      </div>
    )
  }

  const overview = report?.overview || {
    totalOrders: 0,
    validOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    totalRevenuePKR: 0,
    averageOrderValuePKR: 0,
    bestCategories: [],
  }
  const forecast = report?.actualVsForecast
  const maxTrendRev = Math.max(
    1,
    ...(report?.salesTrends?.map((t) => t.revenuePKR) || [1])
  )

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="dark">
            <BarChart3 className="h-3.5 w-3.5 text-amber-400" />
            {user.role === 'admin'
              ? 'Platform-Wide Industry Intelligence'
              : 'Seller Private Sales & Demand Analytics'}
          </Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Industry Intelligence &amp; Sales Reports
          </h1>
          <p className="text-sm text-slate-600">
            {user.role === 'admin'
              ? 'Live SQLite order analytics across Islamabad sectors, sellers, categories, and forecast models.'
              : 'Scoped strictly to your shop’s actual orders and product performance.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={fetchReport} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={handleExportCsv} disabled={!report}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Period Granularity
            </label>
            <select
              value={granularity}
              onChange={(e) => setGranularity(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Area / Sector
            </label>
            <select
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium"
            >
              <option value="all">All Active Areas</option>
              {(report?.filterOptions?.sectors || []).map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium"
            >
              <option value="all">All Categories</option>
              {KHANAIQ_CATEGORIES.filter((c) => c.id !== 'deals-offers').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortLabel}
                </option>
              ))}
            </select>
          </div>

          {user.role === 'admin' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Seller Filter
              </label>
              <select
                value={sellerId}
                onChange={(e) => setSellerId(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium"
              >
                <option value="all">All Sellers</option>
                {(report?.filterOptions?.sellers || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* A. Sales Overview KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Valid Orders</p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {overview.validOrders}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {overview.completedOrders} completed • {overview.cancelledOrders} cancelled
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Actual Sales Revenue</p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-800">
            {formatPKR(overview.totalRevenuePKR)}
          </p>
          <p className="mt-1 text-xs text-emerald-700 font-medium">
            Verified database orders only
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Average Order Value</p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {formatPKR(overview.averageOrderValuePKR)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Per non-cancelled order</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
          <p className="text-xs font-semibold text-amber-800">Top Category</p>
          <p className="mt-1.5 text-xl font-extrabold text-slate-900 truncate">
            {overview.bestCategories?.[0]
              ? getCategoryLabel(overview.bestCategories[0].category)
              : 'No sales yet'}
          </p>
          <p className="mt-1 text-xs text-amber-800/80">
            {overview.bestCategories?.[0]
              ? `${overview.bestCategories[0].quantity} units • ${formatPKR(
                  overview.bestCategories[0].revenuePKR
                )}`
              : 'Waiting for orders'}
          </p>
        </div>
      </section>

      {/* B. Sales Trends + Actual vs Forecast */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Sales Trends ({granularity})
              </h2>
              <p className="text-xs text-slate-500">
                Actual revenue &amp; order volume over recorded periods
              </p>
            </div>
            <Badge variant="emerald">Live DB Data</Badge>
          </div>

          {!report?.salesTrends?.length ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No sales records match the selected filters.
            </p>
          ) : (
            <div className="space-y-3">
              {report.salesTrends.map((row) => {
                const widthPct = Math.max(6, Math.round((row.revenuePKR / maxTrendRev) * 100))
                return (
                  <div key={row.period} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700">{row.period}</span>
                      <span className="font-bold text-emerald-800">
                        {formatPKR(row.revenuePKR)} ({row.orders} orders)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-700 transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <TrendingUp className="h-4 w-4 text-amber-600" />
              Actual vs Forecast
            </h2>
            <Badge variant="amber">Estimated</Badge>
          </div>

          {forecast?.hasSufficientData ? (
            <div className="space-y-3 text-xs">
              <div className="rounded-2xl bg-stone-50 p-3.5 flex justify-between items-center">
                <span className="text-slate-600">Actual Sales</span>
                <span className="text-base font-extrabold text-slate-900">
                  {formatPKR(forecast.actualSalesPKR)}
                </span>
              </div>
              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-3.5 flex justify-between items-center">
                <span className="text-amber-900 font-medium">
                  Forecast Sales (Estimated)
                </span>
                <span className="text-base font-extrabold text-amber-900">
                  {formatPKR(forecast.forecastSalesPKR)}
                </span>
              </div>
              <div className="rounded-2xl border border-stone-200 p-3.5 flex justify-between items-center">
                <span className="text-slate-600">Difference / Variance</span>
                <span
                  className={`font-bold ${
                    forecast.variancePKR >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {forecast.variancePKR >= 0 ? '+' : ''}
                  {formatPKR(forecast.variancePKR)} ({forecast.variancePercent}%)
                </span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                <strong>Model:</strong> {forecast.forecastLabel}. {forecast.statusMessage}.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/50 p-5 text-center space-y-2">
              <AlertTriangle className="mx-auto h-7 w-7 text-amber-600" />
              <p className="text-sm font-bold text-slate-900">
                Insufficient data for reliable forecast
              </p>
              <p className="text-xs text-slate-600">
                {forecast?.statusMessage ||
                  'Requires at least 3 distinct active sales days and 3 orders to compute a trailing forecast.'}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* C. Top-Selling Products & Demand vs Forecast */}
      <section className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <ShoppingBag className="h-4 w-4 text-emerald-700" />
              Top-Selling Products &amp; Category Demand
            </h2>
            <p className="text-xs text-slate-500">
              Product-wise quantity, revenue, trend, and forecast status
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-slate-500 uppercase">
                <th className="py-2.5 pr-3">Product</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Qty Sold</th>
                <th className="py-2.5 px-3">Actual Revenue</th>
                <th className="py-2.5 px-3">Demand Trend</th>
                <th className="py-2.5 pl-3">Forecast Comparison</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(report?.topProducts || []).map((p) => (
                <tr key={p.productId}>
                  <td className="py-3 pr-3 font-semibold text-slate-900">
                    {p.productName}
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    {getCategoryLabel(p.category)}
                  </td>
                  <td className="py-3 px-3 font-bold text-slate-900">
                    {p.quantitySold}
                  </td>
                  <td className="py-3 px-3 font-bold text-emerald-800">
                    {formatPKR(p.revenuePKR)}
                  </td>
                  <td className="py-3 px-3">
                    <Badge
                      variant={
                        p.trend === 'Gaining'
                          ? 'emerald'
                          : p.trend === 'Declining'
                          ? 'rose'
                          : 'neutral'
                      }
                    >
                      {p.trend}
                    </Badge>
                  </td>
                  <td className="py-3 pl-3 text-slate-600">
                    {p.forecastRevenuePKR !== null
                      ? `${p.performanceVsForecast} (Est. ${formatPKR(p.forecastRevenuePKR)})`
                      : p.performanceVsForecast}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* D & E. Seller Performance + Area-Wise Demand Intelligence */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Store className="h-4 w-4 text-emerald-700" />
            Restaurant &amp; Seller Performance
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-slate-500 uppercase">
                  <th className="py-2 pr-3">Seller</th>
                  <th className="py-2 px-3">Orders</th>
                  <th className="py-2 px-3">Revenue</th>
                  <th className="py-2 pl-3">AOV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {(report?.sellerPerformance || []).map((s) => (
                  <tr key={s.sellerId}>
                    <td className="py-3 pr-3">
                      <span className="font-semibold text-slate-900 block">
                        {s.sellerName}
                      </span>
                      <span className="text-[11px] text-slate-400">{s.sector}</span>
                    </td>
                    <td className="py-3 px-3 font-semibold">{s.orders}</td>
                    <td className="py-3 px-3 font-bold text-emerald-800">
                      {formatPKR(s.revenuePKR)}
                    </td>
                    <td className="py-3 pl-3 text-slate-600">
                      {formatPKR(s.averageOrderValuePKR)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <MapPin className="h-4 w-4 text-emerald-700" />
              Area-Wise Demand Intelligence (Islamabad)
            </h2>
            <p className="text-xs text-slate-500">
              Showing only sectors with recorded platform orders
            </p>
          </div>
          <div className="space-y-3">
            {(report?.areaDemand || []).map((a) => (
              <div
                key={a.sector}
                className="rounded-2xl border border-stone-200 bg-stone-50/50 p-3.5 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{a.sector}</span>
                  <span className="font-bold text-emerald-800">
                    {formatPKR(a.revenuePKR)} • {a.orders} orders ({a.sharePercent}%)
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 text-[11px] text-slate-600">
                  <span>
                    <strong>Top Category:</strong> {getCategoryLabel(a.popularCategory)}
                  </span>
                  <span>
                    <strong>Most Ordered:</strong> {a.topProduct}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
