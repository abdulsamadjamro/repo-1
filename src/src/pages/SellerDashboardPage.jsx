import {
  Bot,
  CheckCircle2,
  Clock,
  DollarSign,
  PackageCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { formatPKR } from '@/shared/config/islamabad'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

export function SellerDashboardPage() {
  const sellerOrders = useAppStore((s) => s.sellerOrders)
  const advanceSellerOrderStatus = useAppStore(
    (s) => s.advanceSellerOrderStatus
  )
  const sellerProducts = useAppStore((s) => s.sellerProducts)
  const toggleProductStock = useAppStore((s) => s.toggleProductStock)
  const updateProductPrice = useAppStore((s) => s.updateProductPrice)
  const automationRules = useAppStore((s) => s.automationRules)
  const toggleAutomationRule = useAppStore((s) => s.toggleAutomationRule)

  const activeRuleCount = automationRules.filter((r) => r.enabled).length
  const totalRevenue =
    sellerOrders.reduce((sum, o) => sum + o.totalPKR, 0) + 28400

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="dark">
            <Bot className="h-3.5 w-3.5 text-amber-400" />
            KhanaIQ Business Automation Portal
          </Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Seller Operations &amp; AI Automation
          </h1>
          <p className="text-sm text-slate-600">
            Manage Islamabad orders, dynamic PKR pricing, stock availability, and automated kitchen workflows.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">
          <Zap className="h-4 w-4 text-amber-500" />
          {activeRuleCount} / {automationRules.length} Automations Active
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Today&apos;s Revenue</span>
            <DollarSign className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatPKR(totalRevenue)}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-700">
            +14.2% vs. last Tuesday
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Live Order Queue</span>
            <PackageCheck className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {sellerOrders.filter((o) => o.status !== 'Completed').length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Delivery &amp; Self-Pickup combined
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Avg Prep Time</span>
            <Clock className="h-4 w-4 text-slate-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">14 mins</p>
          <p className="mt-1 text-xs text-emerald-700 font-medium">
            4 mins faster with Auto-Accept
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-800">
            <span>AI Demand Forecast</span>
            <TrendingUp className="h-4 w-4 text-amber-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">+22% Peak</p>
          <p className="mt-1 text-xs text-amber-800/85">
            Expected 8:00–10:00 PM in F-6 / F-7
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Live Order Queue */}
        <section className="rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Live Order Queue
              </h2>
              <p className="text-xs text-slate-500">
                Advance orders from New → Preparing → Ready → Completed
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {sellerOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {order.id}
                      </span>
                      <Badge
                        variant={
                          order.status === 'New'
                            ? 'amber'
                            : order.status === 'Completed'
                            ? 'neutral'
                            : 'emerald'
                        }
                      >
                        {order.status}
                      </Badge>
                      <Badge variant="neutral">{order.fulfillment}</Badge>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-700">
                      {order.customer} • {order.sector}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {order.itemsSummary}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900">
                      {formatPKR(order.totalPKR)}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {order.receivedAt}
                    </p>
                  </div>
                </div>

                {order.status !== 'Completed' && (
                  <div className="mt-3 flex justify-end">
                    <Button
                      size="sm"
                      onClick={() => advanceSellerOrderStatus(order.id)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark as{' '}
                      {order.status === 'New'
                        ? 'Preparing'
                        : order.status === 'Preparing'
                        ? 'Ready'
                        : 'Completed'}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Business Automation Rules */}
        <section className="rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Sparkles className="h-4 w-4 text-amber-500" />
                AI Business Automation Rules
              </h2>
              <p className="text-xs text-slate-500">
                Toggle automated workflows to save staff time and boost margins
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {automationRules.map((rule) => (
              <div
                key={rule.id}
                className="flex items-start justify-between gap-4 rounded-2xl border border-stone-200 p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {rule.name}
                    </h3>
                    <Badge variant={rule.enabled ? 'emerald' : 'neutral'}>
                      {rule.impact}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {rule.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleAutomationRule(rule.id)}
                  role="switch"
                  aria-checked={rule.enabled}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                    rule.enabled ? 'bg-emerald-700' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                      rule.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Menu & Dynamic PKR Pricing Manager */}
      <section className="rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Menu, Stock &amp; PKR Pricing Control
          </h2>
          <p className="text-xs text-slate-500">
            Update prices or pause out-of-stock items across KhanaIQ discovery in real time
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">Item</th>
                <th className="py-3 px-4">Portion</th>
                <th className="py-3 px-4">Price (PKR)</th>
                <th className="py-3 px-4">AI Score</th>
                <th className="py-3 pl-4 text-right">Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sellerProducts.map((product) => (
                <tr key={product.id}>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                      <span className="font-semibold text-slate-900">
                        {product.name}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {product.quantityLabel}
                  </td>
                  <td className="py-3 px-4">
                    <input
                      type="number"
                      min="50"
                      step="10"
                      value={product.pricePKR}
                      onChange={(e) =>
                        updateProductPrice(product.id, e.target.value)
                      }
                      aria-label={`Price for ${product.name}`}
                      className="w-24 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant="amber">AI {product.aiScore}</Badge>
                  </td>
                  <td className="py-3 pl-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleProductStock(product.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        product.inStock
                          ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      {product.inStock ? 'In Stock' : 'Paused'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
