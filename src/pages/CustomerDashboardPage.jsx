import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bike,
  CheckCircle2,
  Clock,
  Heart,
  History,
  LogIn,
  MapPin,
  Plus,
  ShoppingBag,
  Star,
  Store,
  Trash2,
  User,
} from 'lucide-react'
import { formatPKR, ISLAMABAD_SECTORS } from '@/shared/config/islamabad'
import { useAppStore } from '@/shared/store/useAppStore'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'

export function CustomerDashboardPage() {
  const user = useAppStore((s) => s.user)
  const selectedSector = useAppStore((s) => s.selectedSector)
  const catalogProducts = useAppStore((s) => s.catalogProducts)
  const catalogSellers = useAppStore((s) => s.catalogSellers)
  const customerOrders = useAppStore((s) => s.customerOrders)
  const updateOrderStatus = useAppStore((s) => s.updateOrderStatus)
  const savedIds = useAppStore((s) => s.savedIds)
  const toggleSaved = useAppStore((s) => s.toggleSaved)
  const recentlyViewedIds = useAppStore((s) => s.recentlyViewedIds)
  const favouriteSellerIds = useAppStore((s) => s.favouriteSellerIds)
  const toggleFavouriteSeller = useAppStore((s) => s.toggleFavouriteSeller)
  const customerAddresses = useAppStore((s) => s.customerAddresses)
  const addCustomerAddress = useAppStore((s) => s.addCustomerAddress)
  const setDefaultAddress = useAppStore((s) => s.setDefaultAddress)
  const deleteCustomerAddress = useAppStore((s) => s.deleteCustomerAddress)
  const customerProfile = useAppStore((s) => s.customerProfile)
  const updateCustomerProfile = useAppStore((s) => s.updateCustomerProfile)
  const customerReviews = useAppStore((s) => s.customerReviews)
  const addToCart = useAppStore((s) => s.addToCart)
  const setCartOpen = useAppStore((s) => s.setCartOpen)
  const login = useAppStore((s) => s.login)

  const [activeTab, setActiveTab] = useState('orders')
  const [addrLabel, setAddrLabel] = useState('Home')
  const [addrSector, setAddrSector] = useState(selectedSector)
  const [addrDetails, setAddrDetails] = useState('')
  const [profileName, setProfileName] = useState(user?.name || customerProfile.name || '')
  const [profilePhone, setProfilePhone] = useState(user?.phone || customerProfile.phone || '')
  const [profileSector, setProfileSector] = useState(user?.sector || selectedSector)
  const [statusMessage, setStatusMessage] = useState('')

  const savedProducts = catalogProducts.filter((p) => savedIds.includes(p.id))
  const recentlyViewedProducts = recentlyViewedIds
    .map((id) => catalogProducts.find((p) => p.id === id))
    .filter(Boolean)
  const favSellers = catalogSellers.filter((s) => favouriteSellerIds.includes(s.id))
  const activeOrders = customerOrders.filter(
    (o) => !['Completed', 'Cancelled'].includes(o.status)
  )
  const totalSpent = customerOrders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalPKR, 0)

  const handleAddAddress = async (e) => {
    e.preventDefault()
    if (!addrDetails.trim()) return
    await addCustomerAddress({
      label: addrLabel,
      sector: addrSector,
      details: addrDetails,
      isDefault: customerAddresses.length === 0,
    })
    setAddrDetails('')
    setStatusMessage('Address saved.')
    setTimeout(() => setStatusMessage(''), 2500)
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    await updateCustomerProfile({
      name: profileName,
      phone: profilePhone,
      sector: profileSector,
    })
    setStatusMessage('Profile updated.')
    setTimeout(() => setStatusMessage(''), 2500)
  }

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="emerald">Customer Dashboard</Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {user ? `Welcome back, ${user.name}` : 'Customer Orders & Wishlist'}
          </h1>
          <p className="text-sm text-slate-600">
            Track live orders, manage saved items, recently viewed products, delivery addresses, and reviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!user && (
            <Button
              variant="secondary"
              onClick={() => login('customer@khanaiq.pk', 'Customer@123')}
            >
              <LogIn className="h-4 w-4" /> Demo Customer Sign In
            </Button>
          )}
          <Link to="/">
            <Button>
              <Plus className="h-4 w-4" /> New Order
            </Button>
          </Link>
        </div>
      </div>

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <span>
            You are browsing as a guest. Sign in or register to sync orders, addresses, and wishlist with the database.
          </span>
          <Link to="/auth" className="font-bold text-emerald-800 hover:underline">
            Sign In / Register →
          </Link>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Active Orders</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {activeOrders.length}
          </p>
          <p className="mt-1 text-xs text-emerald-700 font-medium">
            Live status tracking
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Spend</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatPKR(totalSpent)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Primary zone: {user?.sector || selectedSector}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Wishlist &amp; Saved Shops
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {savedProducts.length} / {favSellers.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {recentlyViewedProducts.length} recently viewed items
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {[
          { id: 'orders', label: `Orders (${customerOrders.length})` },
          { id: 'wishlist', label: `Wishlist & Viewed (${savedProducts.length})` },
          { id: 'addresses', label: `Addresses (${customerAddresses.length})` },
          { id: 'profile', label: 'Profile & Reviews' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-emerald-800 text-white'
                : 'border border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {statusMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">
          {statusMessage}
        </div>
      )}

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <section className="space-y-4">
          {customerOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
              No orders placed yet. Explore Islamabad sellers to place your first order!
            </div>
          ) : (
            <div className="space-y-3">
              {customerOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                        {order.fulfillment === 'pickup' ? (
                          <Store className="h-5 w-5" />
                        ) : (
                          <Bike className="h-5 w-5" />
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">{order.id}</span>
                          <Badge
                            variant={
                              order.status === 'Completed'
                                ? 'neutral'
                                : order.status === 'Cancelled'
                                ? 'rose'
                                : 'emerald'
                            }
                          >
                            {order.status === 'Completed' ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            {order.status}
                          </Badge>
                          {order.paymentMethod && (
                            <Badge variant="neutral">{order.paymentMethod}</Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {order.sellerName} • {new Date(order.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-base font-bold text-slate-900">
                        {formatPKR(order.totalPKR)}
                      </p>
                      <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3 w-3 text-emerald-700" />
                        {order.sector}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-xs text-slate-600">
                    <div>
                      {order.items?.map((it, idx) => (
                        <span key={idx} className="mr-3 font-medium text-slate-800">
                          {it.quantity}× {it.name}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-3">
                      {!['Completed', 'Cancelled'].includes(order.status) && (
                        <span className="font-semibold text-emerald-700">
                          Est. {order.fulfillment}: {order.etaMinutes} mins
                        </span>
                      )}
                      {order.status === 'New' && user && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'Cancelled')}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Wishlist & Recently Viewed Tab */}
      {activeTab === 'wishlist' && (
        <div className="space-y-8">
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Saved Wishlist ({savedProducts.length})
            </h2>
            {savedProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-slate-500">
                Tap the heart icon on any product to save it here.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {savedProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-3.5"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-16 w-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/product/${product.id}`}
                        className="text-sm font-semibold text-slate-900 truncate block hover:text-emerald-800 hover:underline"
                      >
                        {product.name}
                      </Link>
                      <p className="text-xs text-slate-500">{product.quantityLabel}</p>
                      <p className="mt-1 text-sm font-bold text-emerald-800">
                        {formatPKR(product.pricePKR)}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleSaved(product.id)}
                        className="self-end p-1 text-rose-500 hover:text-rose-700"
                        aria-label="Remove saved"
                      >
                        <Heart className="h-4 w-4 fill-rose-500" />
                      </button>
                      <Button
                        size="sm"
                        disabled={product.inStock === false}
                        onClick={() => {
                          addToCart(product)
                          setCartOpen(true)
                        }}
                      >
                        <ShoppingBag className="h-3.5 w-3.5" /> Add
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <History className="h-4 w-4 text-emerald-700" />
              Recently Viewed ({recentlyViewedProducts.length})
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {recentlyViewedProducts.map((p) => (
                <Link
                  key={p.id}
                  to={`/product/${p.id}`}
                  className="rounded-2xl border border-stone-200 bg-white p-3 hover:border-emerald-300 transition"
                >
                  <img
                    src={p.image}
                    alt={p.name}
                    className="h-28 w-full rounded-xl object-cover"
                  />
                  <h3 className="mt-2 text-xs font-bold text-slate-900 truncate">
                    {p.name}
                  </h3>
                  <p className="text-xs font-bold text-emerald-800 mt-0.5">
                    {formatPKR(p.pricePKR)}
                  </p>
                </Link>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Favourite Shops ({favSellers.length})
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {favSellers.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4"
                >
                  <Link to={`/seller/${s.id}`} className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-slate-900 truncate hover:text-emerald-800">
                      {s.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {s.sector} • {s.rating}★
                    </p>
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFavouriteSeller(s.id)}
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                    aria-label="Remove favourite seller"
                  >
                    <Heart className="h-4 w-4 fill-rose-500" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Addresses Tab */}
      {activeTab === 'addresses' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              Saved Islamabad Addresses
            </h2>
            {customerAddresses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-xs text-slate-500">
                No saved addresses yet. Add one on the right.
              </div>
            ) : (
              customerAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {addr.label}
                      </span>
                      <Badge variant="emerald">{addr.sector}</Badge>
                      {addr.isDefault && <Badge variant="amber">Default</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{addr.details}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!addr.isDefault && user && (
                      <button
                        type="button"
                        onClick={() => setDefaultAddress(addr.id)}
                        className="text-xs font-semibold text-emerald-800 hover:underline"
                      >
                        Set Default
                      </button>
                    )}
                    {user && (
                      <button
                        type="button"
                        onClick={() => deleteCustomerAddress(addr.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Delete address"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">Add New Address</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Label
                </label>
                <input
                  type="text"
                  required
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Home / Office"
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Islamabad Sector
                </label>
                <select
                  value={addrSector}
                  onChange={(e) => setAddrSector(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                >
                  {ISLAMABAD_SECTORS.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Street &amp; House Details
              </label>
              <input
                type="text"
                required
                value={addrDetails}
                onChange={(e) => setAddrDetails(e.target.value)}
                placeholder="e.g. Street 14, House 8, F-7/2"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <Button type="submit" className="w-full">
              <Plus className="h-4 w-4" /> Save Address
            </Button>
          </form>
        </div>
      )}

      {/* Profile & Reviews Tab */}
      {activeTab === 'profile' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4"
          >
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <User className="h-4 w-4 text-emerald-700" /> Profile Preferences
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                placeholder="+92 300 0000000"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Primary Islamabad Sector
              </label>
              <select
                value={profileSector}
                onChange={(e) => setProfileSector(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
              >
                {ISLAMABAD_SECTORS.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit">Save Profile</Button>
          </form>

          <div className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              My Reviews ({customerReviews.length})
            </h2>
            {customerReviews.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-xs text-slate-500">
                Open any product page to leave your first review!
              </div>
            ) : (
              customerReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-stone-200 bg-white p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-800">
                      {rev.productName || rev.sellerName || 'Verified Review'}
                    </span>
                    <Badge variant="amber">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {rev.rating}/5
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
