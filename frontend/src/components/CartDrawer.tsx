import { useEffect } from 'react'
import {
  CheckCircle2,
  Info,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import type { CartItem } from '../types'

interface CartDrawerProps {
  open: boolean
  items: CartItem[]
  onClose: () => void
  onIncrement: (item: CartItem) => void
  onDecrement: (id: string | number) => void
  onClear: () => void
  onSimulateOrder: () => void
  onShareInGroupHub: () => void
  onBrowseMeals: () => void
}

const DEMO_DELIVERY_FEE = 20

export function CartDrawer({
  open,
  items,
  onClose,
  onIncrement,
  onDecrement,
  onClear,
  onSimulateOrder,
  onShareInGroupHub,
  onBrowseMeals,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const itemTotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  )
  const deliveryFee = items.length > 0 ? DEMO_DELIVERY_FEE : 0
  const grandTotal = itemTotal + deliveryFee

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Simulated Demo Cart"
    >
      <button
        type="button"
        aria-label="Close cart overlay"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] transition-opacity"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-slate-50 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 leading-tight">
                Demo Cart
                {totalCount > 0 ? ` (${totalCount})` : ''}
              </h2>
              <p className="text-[11px] font-medium text-amber-700 leading-tight">
                Simulated cart • No real order
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                Your demo cart is empty
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Add meals from Smart Meal Matcher to preview a simulated campus bill.
              </p>
              <button
                type="button"
                onClick={onBrowseMeals}
                className="mt-5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-orange-600"
              >
                Browse Meals
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <ul className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const isVeg = item.dietary === 'veg'
                    return (
                      <li key={item.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-2.5">
                            <span
                              title={isVeg ? 'Veg' : 'Non-Veg'}
                              className={`mt-1 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                                isVeg ? 'border-emerald-600' : 'border-red-600'
                              }`}
                            >
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  isVeg ? 'bg-emerald-600' : 'bg-red-600'
                                }`}
                              />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-slate-900">
                                {item.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {item.cuisine} • ₹{item.price} each
                              </p>
                            </div>
                          </div>

                          <span className="shrink-0 text-sm font-bold text-slate-900">
                            ₹{item.price * item.quantity}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-end">
                          <div className="inline-flex items-center overflow-hidden rounded-lg border border-orange-300 bg-orange-50">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
                              onClick={() => onDecrement(item.id)}
                              className="px-2.5 py-1 text-orange-600 transition hover:bg-orange-100"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[2rem] text-center text-xs font-bold text-orange-700">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.name}`}
                              onClick={() => onIncrement(item)}
                              className="px-2.5 py-1 text-orange-600 transition hover:bg-orange-100"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Bill Summary
                </h3>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between text-slate-600">
                    <dt>Item Total</dt>
                    <dd className="font-medium text-slate-900">₹{itemTotal}</dd>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <dt>
                      Demo Delivery Fee{' '}
                      <span className="text-[11px] text-slate-400">
                        (illustrative)
                      </span>
                    </dt>
                    <dd className="font-medium text-slate-900">₹{deliveryFee}</dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-base font-extrabold text-slate-900">
                    <dt>Grand Total</dt>
                    <dd className="text-emerald-700">₹{grandTotal}</dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Frontend-only simulated demo cart. No real payment or Swiggy order will be placed.
                </span>
              </div>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-2.5 border-t border-slate-200 bg-white p-4 sm:p-5">
            <button
              type="button"
              onClick={onSimulateOrder}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              Save as Demo Order Intent
            </button>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={onShareInGroupHub}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-orange-300 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700 transition hover:bg-orange-100"
              >
                <Users className="h-3.5 w-3.5" />
                Share interest in Group Hub
              </button>
              <button
                type="button"
                onClick={onClear}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Cart
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}
