import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bike,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from 'lucide-react'
import { formatPKR } from '@/shared/config/islamabad'
import { SELLERS } from '@/shared/data/mockMarketplace'
import { useAppStore } from '@/shared/store/useAppStore'
import { Button } from '@/shared/ui/Button'

export function CartDrawer() {
  const navigate = useNavigate()
  const isCartOpen = useAppStore((s) => s.isCartOpen)
  const setCartOpen = useAppStore((s) => s.setCartOpen)
  const cart = useAppStore((s) => s.cart)
  const updateCartQuantity = useAppStore((s) => s.updateCartQuantity)
  const removeFromCart = useAppStore((s) => s.removeFromCart)
  const fulfillmentMode = useAppStore((s) => s.fulfillmentMode)
  const setFulfillmentMode = useAppStore((s) => s.setFulfillmentMode)
  const selectedSector = useAppStore((s) => s.selectedSector)
  const placeOrder = useAppStore((s) => s.placeOrder)

  const [addressNote, setAddressNote] = useState('Street 14, House 8')
  const [placedOrderId, setPlacedOrderId] = useState(null)

  if (!isCartOpen) return null

  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.pricePKR * item.quantity,
    0
  )
  const firstSeller =
    cart.length > 0
      ? SELLERS.find((s) => s.id === cart[0].product.sellerId)
      : null
  const deliveryFee =
    cart.length > 0 && fulfillmentMode === 'delivery'
      ? firstSeller?.deliveryFee || 120
      : 0
  const total = subtotal + deliveryFee

  const handleCheckout = () => {
    const order = placeOrder(addressNote)
    if (order) {
      setPlacedOrderId(order.id)
      setTimeout(() => {
        setPlacedOrderId(null)
        navigate('/customer')
      }, 1200)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Your Order</h2>
              <p className="text-xs text-slate-500">
                {cart.length} {cart.length === 1 ? 'item' : 'items'} • {selectedSector}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="rounded-xl p-2 text-slate-500 hover:bg-stone-100 hover:text-slate-800"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-stone-200 bg-stone-50/70 px-5 py-3">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-stone-200/70 p-1">
            <button
              type="button"
              onClick={() => setFulfillmentMode('delivery')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                fulfillmentMode === 'delivery'
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Bike className="h-3.5 w-3.5" />
              Delivery
            </button>
            <button
              type="button"
              onClick={() => setFulfillmentMode('pickup')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                fulfillmentMode === 'pickup'
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              Self Pickup (Rs. 0)
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {placedOrderId ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-600" />
              <h3 className="mt-3 text-lg font-bold text-slate-900">
                Order {placedOrderId} Confirmed!
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Redirecting to your Customer Dashboard...
              </p>
            </div>
          ) : cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="h-10 w-10 text-stone-300" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                Your KhanaIQ cart is empty
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-xs">
                Add meals, home-kitchen tiffins, groceries, bakery boxes, or fresh meat from Islamabad sellers.
              </p>
            </div>
          ) : (
            <>
              {cart.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex items-center gap-3 rounded-2xl border border-stone-200 p-3"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-16 w-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-semibold text-slate-900 truncate">
                      {product.name}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {product.quantityLabel}
                    </p>
                    <p className="mt-1 text-sm font-bold text-emerald-800">
                      {formatPKR(product.pricePKR * quantity)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      className="text-slate-400 hover:text-rose-600"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <div className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product.id, -1)}
                        className="p-1 text-slate-600 hover:text-slate-900"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-4 text-center text-xs font-semibold">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product.id, 1)}
                        className="p-1 text-slate-600 hover:text-slate-900"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {fulfillmentMode === 'delivery' && (
                <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                    Delivery Details ({selectedSector})
                  </label>
                  <input
                    type="text"
                    value={addressNote}
                    onChange={(e) => setAddressNote(e.target.value)}
                    placeholder="Street, House / Apartment #"
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
              )}
            </>
          )}
        </div>

        {cart.length > 0 && !placedOrderId && (
          <div className="border-t border-stone-200 bg-white p-5 space-y-3">
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-medium text-slate-900">
                  {formatPKR(subtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>
                  {fulfillmentMode === 'pickup' ? 'Pickup Fee' : 'Delivery Fee'}
                </span>
                <span className="font-medium text-emerald-700">
                  {deliveryFee === 0 ? 'Free' : formatPKR(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-100 text-sm font-bold text-slate-900">
                <span>Total (PKR)</span>
                <span>{formatPKR(total)}</span>
              </div>
            </div>

            <Button onClick={handleCheckout} className="w-full py-3">
              Place {fulfillmentMode === 'pickup' ? 'Pickup' : 'Delivery'} Order •{' '}
              {formatPKR(total)}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
