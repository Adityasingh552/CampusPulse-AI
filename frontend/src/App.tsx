import { useEffect, useState } from 'react'
import { CheckCircle2, ShoppingBag, X } from 'lucide-react'
import { CartDrawer } from './components/CartDrawer'
import { GroupHub } from './components/GroupHub'
import { Navbar } from './components/Navbar'
import { SmartMealMatcher } from './components/SmartMealMatcher'
import type { CartItem, MealRecommendation, TabKey } from './types'

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('matcher')
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const itemTotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  )

  useEffect(() => {
    if (!toastMessage) return
    const timer = window.setTimeout(() => {
      setToastMessage(null)
    }, 4500)
    return () => window.clearTimeout(timer)
  }, [toastMessage])

  function handleAddToCart(
    meal: Pick<
      MealRecommendation,
      'id' | 'name' | 'cuisine' | 'price' | 'dietary' | 'prep_time'
    >,
  ) {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === meal.id)
      if (existing) {
        return prev.map((item) =>
          item.id === meal.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        )
      }
      return [
        ...prev,
        {
          id: meal.id,
          name: meal.name,
          cuisine: meal.cuisine,
          price: meal.price,
          dietary: meal.dietary,
          prep_time: meal.prep_time,
          quantity: 1,
        },
      ]
    })
  }

  function handleDecrementCart(id: string | number) {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === id)
      if (!existing) return prev
      if (existing.quantity <= 1) {
        return prev.filter((item) => item.id !== id)
      }
      return prev.map((item) =>
        item.id === id ? { ...item, quantity: item.quantity - 1 } : item,
      )
    })
  }

  function handleClearCart() {
    setCartItems([])
  }

  function handleSimulateOrder() {
    setCartOpen(false)
    setToastMessage(
      'Demo order simulated — no real payment or Swiggy order placed',
    )
  }

  function handleShareInGroupHub() {
    setCartOpen(false)
    setActiveTab('groups')
  }

  function handleBrowseMeals() {
    setCartOpen(false)
    setActiveTab('matcher')
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        cartCount={totalItems}
        onOpenCart={() => setCartOpen(true)}
      />

      <main
        className={`mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 ${
          totalItems > 0 ? 'pb-28' : ''
        }`}
      >
        {activeTab === 'matcher' && (
          <SmartMealMatcher
            cartItems={cartItems}
            onAddToCart={handleAddToCart}
            onDecrementCart={handleDecrementCart}
          />
        )}
        {activeTab === 'groups' && <GroupHub />}
      </main>

      <footer
        className={`border-t border-slate-200 bg-white/70 py-4 text-center text-xs text-slate-500 ${
          totalItems > 0 ? 'pb-24' : ''
        }`}
      >
        CampusPulse AI • Synthetic Demo Data • No Live Orders
      </footer>

      {totalItems > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-6 sm:pb-4">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 py-3 text-white shadow-xl ring-1 ring-emerald-700/20 sm:px-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-3">
              <p className="text-sm font-extrabold tracking-tight sm:text-base">
                {totalItems} {totalItems === 1 ? 'item' : 'items'} | ₹{itemTotal}
              </p>
              <span className="inline-flex items-center rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-emerald-50">
                Simulated cart • No real order
              </span>
            </div>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-orange-600 shadow-sm transition hover:bg-orange-50 active:scale-[0.98] sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              View Cart
            </button>
          </div>
        </div>
      )}

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onIncrement={handleAddToCart}
        onDecrement={handleDecrementCart}
        onClear={handleClearCart}
        onSimulateOrder={handleSimulateOrder}
        onShareInGroupHub={handleShareInGroupHub}
        onBrowseMeals={handleBrowseMeals}
      />

      {toastMessage && (
        <div
          role="status"
          className={`fixed right-4 z-50 flex max-w-sm items-start gap-2.5 rounded-2xl border border-emerald-200 bg-white p-4 text-xs font-semibold text-slate-800 shadow-xl sm:text-sm ${
            totalItems > 0 ? 'bottom-24' : 'bottom-5'
          }`}
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span className="flex-1">{toastMessage}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToastMessage(null)}
            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}

export default App
