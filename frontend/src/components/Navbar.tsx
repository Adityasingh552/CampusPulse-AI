import { BarChart3, Flame, Sparkles, Users } from 'lucide-react'
import type { TabKey } from '../types'

interface NavbarProps {
  activeTab: TabKey
  onTabChange: (tab: TabKey) => void
}

const NAV_ITEMS: { key: TabKey; label: string; icon: typeof Sparkles }[] = [
  { key: 'matcher', label: 'Smart Meal Matcher', icon: Sparkles },
  { key: 'groups', label: 'Group Hub', icon: Users },
  { key: 'dashboard', label: 'Merchant Dashboard', icon: BarChart3 },
]

export function Navbar({ activeTab, onTabChange }: NavbarProps) {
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
                Smart campus meal discovery &amp; demand insights
              </p>
            </div>
          </div>
          <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 lg:hidden">
            Synthetic Demo
          </span>
        </div>

        <nav className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => onTabChange(key)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:text-sm ${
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

        <div className="hidden lg:flex lg:items-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Synthetic Demo Data • No Live Orders
          </span>
        </div>
      </div>
    </header>
  )
}
