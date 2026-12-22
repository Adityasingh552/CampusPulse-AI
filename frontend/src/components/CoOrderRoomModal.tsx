import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  MessageSquare,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Star,
  Store,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { fetchMenu, joinMealIntent, sendMealIntentChat } from '../api'
import type {
  ChatMessage,
  MealIntent,
  MenuItem,
  PaymentMode,
  SharedCartItem,
} from '../types'

interface CoOrderRoomModalProps {
  intent: MealIntent
  onClose: () => void
  onIntentUpdated: (updated: MealIntent) => void
}

const DEMO_DELIVERY_FEE = 40
const QUICK_REPLIES = ["Same dish works!", "Let's split delivery"]
const CATEGORY_ORDER = ['Starters', 'Mains', 'Combos', 'Beverages']

export function CoOrderRoomModal({
  intent,
  onClose,
  onIntentUpdated,
}: CoOrderRoomModalProps) {
  const [members, setMembers] = useState<string[]>(intent.members)
  const [messages, setMessages] = useState<ChatMessage[]>(intent.messages)
  const [menu, setMenu] = useState<MenuItem[]>([])
  const [menuNote, setMenuNote] = useState<string | null>(null)
  const [menuLoading, setMenuLoading] = useState(true)
  const [menuError, setMenuError] = useState<string | null>(null)

  const [activeAlias, setActiveAlias] = useState('You')
  const [joining, setJoining] = useState(false)
  const [roomError, setRoomError] = useState<string | null>(null)

  const [chatInput, setChatInput] = useState('')
  const [sendingChat, setSendingChat] = useState(false)

  const [sharedCart, setSharedCart] = useState<SharedCartItem[]>([])
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('split')
  const [payer, setPayer] = useState<string>(intent.members[0] ?? 'You')
  const [confirmation, setConfirmation] = useState<string | null>(null)

  const isFull = members.length >= intent.max_members
  const alreadyJoined = members.some(
    (m) => m.toLowerCase() === activeAlias.trim().toLowerCase(),
  )

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    let active = true
    async function loadRoomMenu() {
      setMenuNote(null)
      try {
        const byRestaurant = await fetchMenu({
          restaurant_name: intent.restaurant_name,
        })
        let items = Array.isArray(byRestaurant?.items) ? byRestaurant.items : []
        let fallbackNote: string | null = null

        if (items.length === 0 && intent.cuisine) {
          const byCuisine = await fetchMenu({ cuisine: intent.cuisine })
          items = Array.isArray(byCuisine?.items) ? byCuisine.items : []
          if (items.length > 0) {
            fallbackNote = `Showing ${intent.cuisine} items because ${intent.restaurant_name} had no exact menu match.`
          }
        }

        if (items.length === 0) {
          const full = await fetchMenu()
          items = Array.isArray(full?.items) ? full.items : []
          if (items.length > 0) {
            fallbackNote = `Showing the full campus menu because no exact match was found for ${intent.restaurant_name}.`
          }
        }

        if (!active) return
        setMenu(items)
        setMenuNote(fallbackNote)
        setMenuError(null)
        if (intent.dish_name) {
          const matchedDish = items.find(
            (item) => item.name.toLowerCase() === intent.dish_name?.toLowerCase(),
          )
          if (matchedDish) {
            setSharedCart((prev) =>
              prev.length > 0
                ? prev
                : [
                    {
                      id: matchedDish.id,
                      name: matchedDish.name,
                      price: matchedDish.price,
                      dietary: matchedDish.dietary,
                      quantity: 1,
                      added_by: intent.members[0] ?? intent.student_alias,
                    },
                  ],
            )
          }
        }
      } catch {
        if (!active) return
        setMenuError('Unable to load restaurant menu.')
      } finally {
        if (active) {
          setMenuLoading(false)
        }
      }
    }

    void loadRoomMenu()
    return () => {
      active = false
    }
  }, [intent.restaurant_name, intent.cuisine, intent.dish_name, intent.members, intent.student_alias])

  async function handleJoinRoom() {
    const alias = activeAlias.trim()
    if (!alias) {
      setRoomError('Enter your alias to join the room.')
      return
    }
    setJoining(true)
    setRoomError(null)
    try {
      const { intent: updated } = await joinMealIntent(intent.id, alias)
      setMembers(updated.members)
      setMessages(updated.messages)
      onIntentUpdated(updated)
      if (!updated.members.includes(payer)) {
        setPayer(updated.members[0] ?? alias)
      }
    } catch (err: unknown) {
      const message =
        typeof err === 'object' &&
        err !== null &&
        'response' in err &&
        typeof (err as { response?: { data?: { detail?: string } } }).response?.data?.detail === 'string'
          ? (err as { response?: { data?: { detail?: string } } }).response!.data!.detail!
          : 'Could not join this co-order room.'
      setRoomError(message)
    } finally {
      setJoining(false)
    }
  }

  async function submitChat(textValue: string) {
    const trimmed = textValue.trim()
    const sender = activeAlias.trim() || 'You'
    if (!trimmed) return
    setSendingChat(true)
    setRoomError(null)
    try {
      const data = await sendMealIntentChat(intent.id, sender, trimmed)
      setMessages(data.messages)
      setChatInput('')
      onIntentUpdated({ ...intent, members, messages: data.messages })
    } catch {
      setRoomError('Failed to send chat message.')
    } finally {
      setSendingChat(false)
    }
  }

  function handleChatForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submitChat(chatInput)
  }

  function handleAddSharedItem(item: MenuItem) {
    const adder = activeAlias.trim() || 'You'
    setConfirmation(null)
    setSharedCart((prev) => {
      const existing = prev.find((entry) => entry.id === item.id)
      if (existing) {
        return prev.map((entry) =>
          entry.id === item.id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry,
        )
      }
      return [
        ...prev,
        {
          id: item.id,
          name: item.name,
          price: item.price,
          dietary: item.dietary,
          quantity: 1,
          added_by: adder,
        },
      ]
    })
  }

  function handleDecrementSharedItem(id: string | number) {
    setConfirmation(null)
    setSharedCart((prev) => {
      const existing = prev.find((entry) => entry.id === id)
      if (!existing) return prev
      if (existing.quantity <= 1) {
        return prev.filter((entry) => entry.id !== id)
      }
      return prev.map((entry) =>
        entry.id === id ? { ...entry, quantity: entry.quantity - 1 } : entry,
      )
    })
  }

  const memberCount = Math.max(1, members.length)
  const itemTotal = sharedCart.reduce(
    (sum, entry) => sum + entry.price * entry.quantity,
    0,
  )
  const deliveryFee = sharedCart.length > 0 ? DEMO_DELIVERY_FEE : 0
  const deliverySplit =
    sharedCart.length > 0 ? Math.round(DEMO_DELIVERY_FEE / memberCount) : 0
  const grandTotal = itemTotal + deliveryFee
  const perMemberShare = Math.round(grandTotal / memberCount)

  function handleConfirmCoOrder() {
    const label =
      paymentMode === 'split'
        ? `Split Equally (₹${perMemberShare}/member)`
        : paymentMode === 'full'
          ? `One User Pays Full (${payer} pays ₹${grandTotal})`
          : `Cash on Delivery (COD) (₹${grandTotal} total / ₹${perMemberShare} per member)`
    setConfirmation(
      `Simulated co-order confirmed! Payment mode: ${label} — no real payment or Swiggy order placed.`,
    )
  }

  const groupedMenu: { category: string; items: MenuItem[] }[] = []
  const menuByCategory = new Map<string, MenuItem[]>()
  for (const item of menu) {
    const cat = item.category || 'Mains'
    const bucket = menuByCategory.get(cat) ?? []
    bucket.push(item)
    menuByCategory.set(cat, bucket)
  }
  for (const cat of CATEGORY_ORDER) {
    const items = menuByCategory.get(cat)
    if (items && items.length > 0) {
      groupedMenu.push({ category: cat, items })
      menuByCategory.delete(cat)
    }
  }
  for (const [category, items] of menuByCategory.entries()) {
    groupedMenu.push({ category, items })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Co-Order Room"
    >
      <button
        type="button"
        aria-label="Close room backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
      />

      <div className="relative z-10 flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-2xl">
        <header className="flex flex-col gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-bold text-orange-700">
                  <Store className="h-3.5 w-3.5" />
                  {intent.restaurant_name}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                  {intent.cuisine}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    isFull
                      ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                      : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  }`}
                >
                  <Users className="h-3 w-3" />
                  {members.length} / {intent.max_members} joined
                  {isFull ? ' • Group Full' : ''}
                </span>
              </div>
              <h2 className="mt-1.5 text-lg font-extrabold text-slate-900">
                Co-Order Room: {intent.dish_name || intent.cuisine}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Members:</span>
                {members.map((member) => (
                  <span
                    key={member}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                  >
                    {member}
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close room"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={activeAlias}
              onChange={(event) => setActiveAlias(event.target.value)}
              maxLength={40}
              placeholder="Your alias"
              aria-label="Your room alias"
              className="w-32 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-orange-400 focus:bg-white"
            />
            {alreadyJoined ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Joined
              </span>
            ) : (
              <button
                type="button"
                disabled={isFull || joining}
                onClick={() => void handleJoinRoom()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {isFull ? 'Group Full' : joining ? 'Joining...' : 'Join Room'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close room"
              className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:inline-flex"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {roomError && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{roomError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="space-y-3 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600">
                  Restaurant Menu
                </h3>
                <span className="text-xs text-slate-500">
                  {menu.length} item{menu.length === 1 ? '' : 's'} • {intent.cuisine}
                </span>
              </div>

              {menuNote && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                  {menuNote}
                </div>
              )}

              {menuLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
                    />
                  ))}
                </div>
              ) : menuError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
                  {menuError}
                </div>
              ) : (
                <div className="space-y-5">
                  {groupedMenu.map((section) => (
                    <div key={section.category} className="space-y-2.5">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-orange-700">
                          {section.category}
                        </h4>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                          {section.items.length}
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {section.items.map((item) => {
                          const isVeg = item.dietary === 'veg'
                          const cartEntry = sharedCart.find((e) => e.id === item.id)
                          return (
                            <article
                              key={item.id}
                              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
                            >
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    title={isVeg ? 'Veg' : 'Non-Veg'}
                                    className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border ${
                                      isVeg ? 'border-emerald-600' : 'border-red-600'
                                    }`}
                                  >
                                    <span
                                      className={`h-2 w-2 rounded-full ${
                                        isVeg ? 'bg-emerald-600' : 'bg-red-600'
                                      }`}
                                    />
                                  </span>
                                  <h5 className="text-sm font-bold text-slate-900">
                                    {item.name}
                                  </h5>
                                  {cartEntry && (
                                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
                                      Added by {cartEntry.added_by}
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                                  <span className="text-sm font-extrabold text-slate-900">
                                    ₹{item.price}
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="h-3.5 w-3.5 text-orange-500" />
                                    {item.prep_time} min
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                    {item.rating.toFixed(1)}
                                  </span>
                                </div>
                              </div>

                              {!cartEntry ? (
                                <button
                                  type="button"
                                  onClick={() => handleAddSharedItem(item)}
                                  className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-orange-300 bg-orange-50 px-3.5 py-2 text-xs font-bold text-orange-600 transition hover:bg-orange-500 hover:text-white"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  Add to Shared Cart
                                </button>
                              ) : (
                                <div className="inline-flex shrink-0 items-center overflow-hidden rounded-xl border border-emerald-600 bg-emerald-600 text-white shadow-sm self-start sm:self-center">
                                  <button
                                    type="button"
                                    aria-label={`Remove one ${item.name}`}
                                    onClick={() => handleDecrementSharedItem(item.id)}
                                    className="px-3 py-2 hover:bg-emerald-700"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="min-w-[2rem] text-center text-xs font-bold">
                                    {cartEntry.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Add one more ${item.name}`}
                                    onClick={() => handleAddSharedItem(item)}
                                    className="px-3 py-2 hover:bg-emerald-700"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </article>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-orange-500" />
                  <h3 className="text-sm font-bold text-slate-900">Group Chat</h3>
                </div>
                <span className="text-[11px] font-medium text-slate-400">
                  {messages.length} message{messages.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto p-4 max-h-64 min-h-48">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    No messages yet. Say hi to coordinate your shared order!
                  </p>
                ) : (
                  messages.map((msg, idx) => {
                    const isSelf =
                      msg.sender.toLowerCase() ===
                      (activeAlias.trim() || 'You').toLowerCase()
                    return (
                      <div
                        key={`${msg.sender}-${msg.time}-${idx}`}
                        className={`flex flex-col ${
                          isSelf ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div className="mb-0.5 flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                          <span>{msg.sender}</span>
                          <span>•</span>
                          <span>{msg.time}</span>
                        </div>
                        <div
                          className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                            isSelf
                              ? 'bg-orange-500 text-white'
                              : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              <div className="space-y-2 border-t border-slate-100 p-3">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_REPLIES.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      disabled={sendingChat}
                      onClick={() => void submitChat(reply)}
                      className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-700 transition hover:bg-orange-100 disabled:opacity-50"
                    >
                      {reply}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleChatForm} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(event) => setChatInput(event.target.value)}
                    placeholder="Bhai paneer roll share karein?"
                    maxLength={300}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-orange-400 focus:bg-white"
                  />
                  <button
                    type="submit"
                    disabled={sendingChat || !chatInput.trim()}
                    className="inline-flex items-center justify-center rounded-xl bg-orange-500 px-3 py-2 text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </section>
          </div>

          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShoppingBag className="h-4 w-4 text-emerald-600" />
                Shared Cart &amp; Payment Selection
              </h3>
              <span className="text-[11px] font-medium text-amber-700">
                Simulated co-order • No real payment or Swiggy order
              </span>
            </div>

            {sharedCart.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
                Add items from the restaurant menu above to build the shared cart and split payment.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-6">
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70">
                    {sharedCart.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-900">
                            {entry.name} × {entry.quantity}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Added by {entry.added_by}
                          </p>
                        </div>
                        <span className="shrink-0 font-bold text-slate-900">
                          ₹{entry.price * entry.quantity}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <dl className="space-y-1.5 rounded-xl border border-slate-100 bg-white p-3 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <dt>Item Total</dt>
                      <dd className="font-semibold text-slate-900">₹{itemTotal}</dd>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <dt>
                        Delivery Fee (₹40 split across {memberCount} member
                        {memberCount === 1 ? '' : 's'})
                      </dt>
                      <dd className="font-semibold text-emerald-700">
                        ₹{deliveryFee} (₹{deliverySplit}/member)
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-extrabold text-slate-900">
                      <dt>Grand Total</dt>
                      <dd className="text-emerald-700">₹{grandTotal}</dd>
                    </div>
                  </dl>
                </div>

                <div className="space-y-3 lg:col-span-6">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                    <CreditCard className="h-3.5 w-3.5 text-orange-500" />
                    Payment Option
                  </p>

                  <div className="space-y-2">
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-xs transition hover:border-orange-300">
                      <input
                        type="radio"
                        name="payment-mode"
                        checked={paymentMode === 'split'}
                        onChange={() => setPaymentMode('split')}
                        className="mt-0.5 accent-orange-500"
                      />
                      <div>
                        <p className="font-bold text-slate-900">Split Equally</p>
                        <p className="text-slate-500">
                          ₹{perMemberShare} / member across {memberCount}{' '}
                          {memberCount === 1 ? 'member' : 'members'}
                        </p>
                      </div>
                    </label>

                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-xs transition hover:border-orange-300">
                      <input
                        type="radio"
                        name="payment-mode"
                        checked={paymentMode === 'full'}
                        onChange={() => setPaymentMode('full')}
                        className="mt-0.5 accent-orange-500"
                      />
                      <div className="w-full space-y-1.5">
                        <p className="font-bold text-slate-900">
                          One User Pays Full
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={payer}
                            onChange={(event) => setPayer(event.target.value)}
                            disabled={paymentMode !== 'full'}
                            aria-label="Select paying member"
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800 disabled:opacity-50"
                          >
                            {members.map((member) => (
                              <option key={member} value={member}>
                                {member}
                              </option>
                            ))}
                          </select>
                          <span className="text-slate-500">
                            pays ₹{grandTotal}
                          </span>
                        </div>
                      </div>
                    </label>

                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-xs transition hover:border-orange-300">
                      <input
                        type="radio"
                        name="payment-mode"
                        checked={paymentMode === 'cod'}
                        onChange={() => setPaymentMode('cod')}
                        className="mt-0.5 accent-orange-500"
                      />
                      <div>
                        <p className="font-bold text-slate-900">
                          Cash on Delivery (COD)
                        </p>
                        <p className="text-slate-500">
                          Pay on arrival: ₹{grandTotal} total (₹{perMemberShare}/member)
                        </p>
                      </div>
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={handleConfirmCoOrder}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Confirm Simulated Co-Order
                  </button>
                </div>
              </div>
            )}

            {confirmation && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{confirmation}</span>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
