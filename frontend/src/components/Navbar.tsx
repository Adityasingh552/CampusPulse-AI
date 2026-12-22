import { Flame, ShoppingCart, Sparkles, Users } from 'lucide-react'
import type { TabKey } from '../types'

interface NavbarProps {
  activeTab: TabKey
  onTabChange: (tab: TabKey) => void
  cartCount: number
  onOpenCart: () => void
}

const NAV_ITEMS: { key: TabKey; label: string; icon: typeof Sparkles }[] = [
  { key: 'matcher', label: 'Smart Meal Matcher', icon: Sparkles },
  { key: 'groups', label: 'Group Hub', icon: Users },
]

export function Navbar({
  activeTab,
  onTabChange,
  cartCount,
  onOpenCart,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-tight">
                CampusPulse AI
              </h1>
              <p className="text-xs text-slate-500 leading-tight">
                Smart campus meal discovery &amp; co-ordering
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
              Synthetic Demo
            </span>
            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Open demo cart"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-[1.2rem] items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold leading-4 text-white shadow-sm">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <nav className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 sm:flex sm:items-center">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => onTabChange(key)}
                className={`flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                  active
                    ? 'bg-white text-orange-600 shadow-sm ring-1 ring-slate-200/70'
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>

        <div className="hidden lg:flex lg:items-center lg:gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Synthetic Demo Data • No Live Orders
          </span>
          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Open demo cart"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
          >
            <ShoppingCart className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-[1.2rem] items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold leading-4 text-white shadow-sm">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
