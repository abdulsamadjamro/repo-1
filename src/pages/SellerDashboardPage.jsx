import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bot,
  CheckCircle2,
  Clock,
  DollarSign,
  LogIn,
  PackageCheck,
  Plus,
  Sparkles,
  Store,
  Tag,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { catalogApi } from '@/shared/api/client'
import { formatPKR, ISLAMABAD_SECTORS, KHANAIQ_CATEGORIES } from '@/shared/config/islamabad'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

export function SellerDashboardPage() {
  const user = useAppStore((s) => s.user)
  const sellerShop = useAppStore((s) => s.sellerShop)
  const sellerOrders = useAppStore((s) => s.sellerOrders)
  const sellerProducts = useAppStore((s) => s.sellerProducts)
  const deals = useAppStore((s) => s.deals)
  const automationRules = useAppStore((s) => s.automationRules)

  const login = useAppStore((s) => s.login)
  const loadSellerDashboard = useAppStore((s) => s.loadSellerDashboard)
  const advanceSellerOrderStatus = useAppStore((s) => s.advanceSellerOrderStatus)
  const updateOrderStatus = useAppStore((s) => s.updateOrderStatus)
  const toggleProductStock = useAppStore((s) => s.toggleProductStock)
  const updateProductPrice = useAppStore((s) => s.updateProductPrice)
  const updateSellerProduct = useAppStore((s) => s.updateSellerProduct)
  const addSellerProduct = useAppStore((s) => s.addSellerProduct)
  const deleteSellerProduct = useAppStore((s) => s.deleteSellerProduct)
  const createDeal = useAppStore((s) => s.createDeal)
  const toggleDealActive = useAppStore((s) => s.toggleDealActive)
  const deleteDeal = useAppStore((s) => s.deleteDeal)
  const toggleAutomationRule = useAppStore((s) => s.toggleAutomationRule)
  const refreshCatalog = useAppStore((s) => s.refreshCatalog)

  const [activeTab, setActiveTab] = useState('operations')
  const [feedback, setFeedback] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  // Add Product Form
  const [showAddProduct, setShowAddProduct] = useState(false)
  const [prodName, setProdName] = useState('')
  const [prodCategory, setProdCategory] = useState('food')
  const [prodSubcategory, setProdSubcategory] = useState('pakistani-food')
  const [prodType, setProdType] = useState('')
  const [prodPrice, setProdPrice] = useState('650')
  const [prodQty, setProdQty] = useState('1 Portion / 500g')
  const [prodStock, setProdStock] = useState('30')
  const [prodDietary, setProdDietary] = useState('Halal')
  const [prodDesc, setProdDesc] = useState('')
  const [prodImage, setProdImage] = useState('')

  // Create Deal Form
  const [dealProductId, setDealProductId] = useState('')
  const [dealTitle, setDealTitle] = useState('')
  const [dealPrice, setDealPrice] = useState('')
  const [dealExpiry, setDealExpiry] = useState('Limited Time Offer')

  // Shop Profile Form overrides (falls back to sellerShop without useEffect sync)
  const [shopDraft, setShopDraft] = useState({})
  const shopName = shopDraft.name ?? sellerShop?.name ?? ''
  const shopSector = shopDraft.sector ?? sellerShop?.sector ?? 'Blue Area'
  const shopHours = shopDraft.operatingHours ?? sellerShop?.operatingHours ?? '10:00 AM – 11:00 PM'
  const shopFee = shopDraft.deliveryFee ?? String(sellerShop?.deliveryFee ?? 120)
  const shopDeliveryEta = shopDraft.deliveryTimeMin ?? String(sellerShop?.deliveryTimeMin ?? 25)
  const shopPickupEta = shopDraft.pickupTimeMin ?? String(sellerShop?.pickupTimeMin ?? 12)

  useEffect(() => {
    if (user?.role === 'seller') {
      loadSellerDashboard()
    }
  }, [user, loadSellerDashboard])

  const isSellerAuthorized = user && (user.role === 'seller' || user.role === 'admin')

  if (!isSellerAuthorized) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-800 text-white">
            <Store className="h-6 w-6 text-amber-300" />
          </div>
          <Badge variant="dark">Seller Portal</Badge>
          <h1 className="text-2xl font-bold text-slate-900">
            Seller Authentication Required
          </h1>
          <p className="text-sm text-slate-600">
            Sign in with your Seller account to manage menu items, stock inventory, live orders, deals, and AI automations.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button
              onClick={() => login('seller@khanaiq.pk', 'Seller@123')}
            >
              <LogIn className="h-4 w-4" /> Demo Seller Login (Savour Foods)
            </Button>
            <Link to="/auth">
              <Button variant="secondary">Register / Sign In</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const sellerDeals = deals.filter(
    (d) => !sellerShop || d.sellerId === sellerShop.id
  )
  const activeRuleCount = automationRules.filter((r) => r.enabled).length
  const totalRevenue = sellerOrders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalPKR, 0)

  const selectedCatObj = KHANAIQ_CATEGORIES.find((c) => c.id === prodCategory)

  const notify = (msg) => {
    setFeedback(msg)
    setErrorMsg('')
    setTimeout(() => setFeedback(''), 3000)
  }

  const handleCreateProduct = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    try {
      await addSellerProduct({
        name: prodName,
        category: prodCategory,
        subcategory: prodSubcategory,
        productType: prodType,
        pricePKR: Number(prodPrice),
        quantityLabel: prodQty,
        stockCount: Number(prodStock),
        dietary: prodDietary,
        description: prodDesc,
        image: prodImage || undefined,
      })
      setProdName('')
      setProdDesc('')
      setProdImage('')
      setShowAddProduct(false)
      notify('New product published to KhanaIQ catalog.')
    } catch (err) {
      setErrorMsg(err.message || 'Failed to add product')
    }
  }

  const handleCreateDeal = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    try {
      const targetProdId = dealProductId || sellerProducts[0]?.id
      if (!targetProdId) throw new Error('Add a product first before creating a deal.')
      await createDeal({
        productId: targetProdId,
        title: dealTitle,
        discountedPricePKR: Number(dealPrice),
        expiresAt: dealExpiry,
      })
      setDealTitle('')
      setDealPrice('')
      notify('Deal created and published!')
    } catch (err) {
      setErrorMsg(err.message || 'Could not create deal')
    }
  }

  const handleSaveShop = async (e) => {
    e.preventDefault()
    if (!sellerShop) return
    setErrorMsg('')
    try {
      await catalogApi.updateSeller(sellerShop.id, {
        name: shopName,
        sector: shopSector,
        operatingHours: shopHours,
        deliveryFee: Number(shopFee),
        deliveryTimeMin: Number(shopDeliveryEta),
        pickupTimeMin: Number(shopPickupEta),
      })
      await refreshCatalog()
      await loadSellerDashboard()
      notify('Shop profile updated.')
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update shop')
    }
  }

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="dark">
            <Bot className="h-3.5 w-3.5 text-amber-400" />
            {sellerShop?.name || 'KhanaIQ Seller Portal'} • {sellerShop?.sector || 'Islamabad'}
          </Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Seller Operations, Inventory &amp; Automation
          </h1>
          <p className="text-sm text-slate-600">
            Manage live orders, product CRUD, inventory stock counts, active deals, and workflow rules.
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
            <span>Shop Revenue</span>
            <DollarSign className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatPKR(totalRevenue)}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-700">
            From {sellerOrders.length} recorded orders
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Live Order Queue</span>
            <PackageCheck className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {
              sellerOrders.filter(
                (o) => !['Completed', 'Cancelled'].includes(o.status)
              ).length
            }
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Delivery &amp; Self-Pickup combined
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Products</span>
            <Clock className="h-4 w-4 text-slate-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {sellerProducts.filter((p) => p.inStock).length} / {sellerProducts.length}
          </p>
          <p className="mt-1 text-xs text-emerald-700 font-medium">
            In-stock items live in search
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-800">
            <span>AI Demand Forecast (Demo)</span>
            <TrendingUp className="h-4 w-4 text-amber-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">+22% Peak</p>
          <p className="mt-1 text-xs text-amber-800/85">
            Simulated evening rush (8–10 PM)
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {[
          { id: 'operations', label: `Orders & Automations (${sellerOrders.length})` },
          { id: 'inventory', label: `Products & Inventory (${sellerProducts.length})` },
          { id: 'deals', label: `Deals & Discounts (${sellerDeals.length})` },
          { id: 'shop', label: 'Shop Settings' },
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

      {/* Operations Tab */}
      {activeTab === 'operations' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Live Order Queue</h2>
              <p className="text-xs text-slate-500">
                Advance orders from New → Preparing → Ready → Completed
              </p>
            </div>

            {sellerOrders.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No orders yet for your shop.
              </p>
            ) : (
              <div className="space-y-3">
                {sellerOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {order.id}
                          </span>
                          <Badge
                            variant={
                              order.status === 'New'
                                ? 'amber'
                                : order.status === 'Completed'
                                ? 'neutral'
                                : order.status === 'Cancelled'
                                ? 'rose'
                                : 'emerald'
                            }
                          >
                            {order.status}
                          </Badge>
                          <Badge variant="neutral">{order.fulfillment}</Badge>
                        </div>
                        <p className="mt-1 text-xs font-medium text-slate-700">
                          {order.customerName || order.customer} • {order.sector}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {order.items
                            ? order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')
                            : order.itemsSummary}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-900">
                          {formatPKR(order.totalPKR)}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {order.paymentMethod || 'Cash on Delivery'}
                        </p>
                      </div>
                    </div>

                    {!['Completed', 'Cancelled'].includes(order.status) && (
                      <div className="mt-3 flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'Cancelled')}
                          className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Cancel
                        </button>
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
            )}
          </section>

          <section className="rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Sparkles className="h-4 w-4 text-amber-500" />
                Business Automation Rules
              </h2>
              <p className="text-xs text-slate-500">
                Toggle automated shop workflow preferences (persisted in SQLite)
              </p>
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
      )}

      {/* Inventory & Product CRUD Tab */}
      {activeTab === 'inventory' && (
        <section className="rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Menu, Stock Inventory &amp; PKR Pricing
              </h2>
              <p className="text-xs text-slate-500">
                Create products, edit prices or stock counts, pause availability, or delete items
              </p>
            </div>
            <Button onClick={() => setShowAddProduct((v) => !v)}>
              <Plus className="h-4 w-4" />
              {showAddProduct ? 'Close Form' : 'Add New Product'}
            </Button>
          </div>

          {showAddProduct && (
            <form
              onSubmit={handleCreateProduct}
              className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-4"
            >
              <h3 className="text-sm font-bold text-emerald-950">
                New Product Listing
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="e.g. Chicken Handi Boneless"
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={prodCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value
                      setProdCategory(nextCat)
                      const catObj = KHANAIQ_CATEGORIES.find((c) => c.id === nextCat)
                      setProdSubcategory(catObj?.subcategories?.[0]?.id || 'general')
                    }}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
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
                    Subcategory
                  </label>
                  <select
                    value={prodSubcategory}
                    onChange={(e) => setProdSubcategory(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                  >
                    {(selectedCatObj?.subcategories || []).map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Price (PKR)
                  </label>
                  <input
                    type="number"
                    required
                    min={10}
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Portion / Weight Label
                  </label>
                  <input
                    type="text"
                    required
                    value={prodQty}
                    onChange={(e) => setProdQty(e.target.value)}
                    placeholder="e.g. 500g / Full Plate"
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Stock Count
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product Type
                  </label>
                  <input
                    type="text"
                    value={prodType}
                    onChange={(e) => setProdType(e.target.value)}
                    placeholder="e.g. Handi, Basmati, Cake"
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Dietary / Sourcing Tag
                  </label>
                  <select
                    value={prodDietary}
                    onChange={(e) => setProdDietary(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Halal">Halal</option>
                    <option value="Homemade">Homemade</option>
                    <option value="Fresh">Fresh</option>
                    <option value="Imported">Imported</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Image URL (optional)
                  </label>
                  <input
                    type="url"
                    value={prodImage}
                    onChange={(e) => setProdImage(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Describe ingredients, freshness, or preparation..."
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowAddProduct(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Publish Product</Button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">Item</th>
                  <th className="py-3 px-4">Portion</th>
                  <th className="py-3 px-4">Price (PKR)</th>
                  <th className="py-3 px-4">Stock Qty</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 pl-4 text-right">Actions</th>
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
                        <div>
                          <span className="font-semibold text-slate-900 block">
                            {product.name}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {product.category} / {product.subcategory}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {product.quantityLabel}
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min="10"
                        step="10"
                        defaultValue={product.pricePKR}
                        onBlur={(e) => {
                          if (Number(e.target.value) !== product.pricePKR) {
                            updateProductPrice(product.id, e.target.value)
                            notify(`Updated price for ${product.name}`)
                          }
                        }}
                        aria-label={`Price for ${product.name}`}
                        className="w-24 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min="0"
                        defaultValue={product.stockCount ?? 25}
                        onBlur={(e) => {
                          const nextStock = Number(e.target.value)
                          if (nextStock !== product.stockCount) {
                            updateSellerProduct(product.id, {
                              stockCount: nextStock,
                              inStock: nextStock > 0,
                            })
                            notify(`Updated stock for ${product.name}`)
                          }
                        }}
                        aria-label={`Stock for ${product.name}`}
                        className="w-20 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                      />
                    </td>
                    <td className="py-3 px-4">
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
                    <td className="py-3 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          deleteSellerProduct(product.id)
                          notify(`Deleted ${product.name}`)
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Delete ${product.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Deals Tab */}
      {activeTab === 'deals' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleCreateDeal}
            className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4"
          >
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Tag className="h-4 w-4 text-emerald-700" /> Create Product Deal
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Product
              </label>
              <select
                value={dealProductId || sellerProducts[0]?.id || ''}
                onChange={(e) => setDealProductId(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
              >
                {sellerProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatPKR(p.pricePKR)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Deal Title
              </label>
              <input
                type="text"
                required
                value={dealTitle}
                onChange={(e) => setDealTitle(e.target.value)}
                placeholder="e.g. Lunch Hour Special Discount"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Discounted Price (PKR)
                </label>
                <input
                  type="number"
                  required
                  min={10}
                  value={dealPrice}
                  onChange={(e) => setDealPrice(e.target.value)}
                  placeholder="e.g. 520"
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Duration / Expiry
                </label>
                <input
                  type="text"
                  value={dealExpiry}
                  onChange={(e) => setDealExpiry(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <Button type="submit" className="w-full">
              Publish Deal
            </Button>
          </form>

          <div className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              Your Active &amp; Paused Deals
            </h2>
            {sellerDeals.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="amber">{d.discountPercent}% OFF</Badge>
                    <Badge variant={d.isActive ? 'emerald' : 'neutral'}>
                      {d.isActive ? 'Active' : 'Paused'}
                    </Badge>
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-slate-900">{d.title}</h3>
                  <p className="text-xs text-slate-500">
                    {formatPKR(d.discountedPricePKR)} (was {formatPKR(d.originalPricePKR)}) • {d.expiresAt}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => toggleDealActive(d.id)}
                  >
                    {d.isActive ? 'Pause' : 'Activate'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => deleteDeal(d.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete deal"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Shop Settings Tab */}
      {activeTab === 'shop' && (
        <form
          onSubmit={handleSaveShop}
          className="max-w-2xl rounded-3xl border border-stone-200 bg-white p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900">Shop Profile &amp; Delivery Settings</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shop Name
              </label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopDraft((d) => ({ ...d, name: e.target.value }))}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Islamabad Sector
              </label>
              <select
                value={shopSector}
                onChange={(e) => setShopDraft((d) => ({ ...d, sector: e.target.value }))}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
              >
                {ISLAMABAD_SECTORS.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Operating Hours
              </label>
              <input
                type="text"
                value={shopHours}
                onChange={(e) => setShopDraft((d) => ({ ...d, operatingHours: e.target.value }))}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Delivery Fee (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={shopFee}
                onChange={(e) => setShopDraft((d) => ({ ...d, deliveryFee: e.target.value }))}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Delivery ETA (mins)
              </label>
              <input
                type="number"
                min={5}
                value={shopDeliveryEta}
                onChange={(e) => setShopDraft((d) => ({ ...d, deliveryTimeMin: e.target.value }))}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pickup ETA (mins)
              </label>
              <input
                type="number"
                min={5}
                value={shopPickupEta}
                onChange={(e) => setShopDraft((d) => ({ ...d, pickupTimeMin: e.target.value }))}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <Button type="submit">Save Shop Settings</Button>
        </form>
      )}
    </div>
  )
}
