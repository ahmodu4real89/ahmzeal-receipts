import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { shop } from './shop'
import { addDays, computeTotals, formatNaira, lineAmount, toKobo, toWhatsAppNumber, todayISO } from './money'
import { Receipt, type DocData, type DocType, type Item } from './Receipt'
import { download, makeImage, makePdf, share } from './export'

const newItem = (): Item => ({ id: crypto.randomUUID(), description: '', qty: '1', rate: '' })

function nextNumber(type: DocType): string {
  const start = type === 'quote' ? shop.quoteStart : shop.receiptStart
  const n = Number(localStorage.getItem(`next-${type}`)) || start
  return (type === 'quote' ? shop.quotePrefix : shop.receiptPrefix) + String(n).padStart(shop.numberDigits, '0')
}

/** After a document is saved or shared, the next one gets the following number. */
function markUsed(type: DocType, number: string) {
  const n = Number(number.replace(/\D/g, ''))
  if (!n) return
  const current = Number(localStorage.getItem(`next-${type}`)) || 0
  if (n + 1 > current) localStorage.setItem(`next-${type}`, String(n + 1))
}

type FormState = Omit<DocData, 'totalKobo'> & { sent?: boolean }

function blank(type: DocType): FormState {
  return {
    type, number: nextNumber(type), date: todayISO(), validUntil: addDays(todayISO(), shop.quoteValidDays),
    customerName: '', customerPhone: '', customerAddress: '', paidBy: '', items: [newItem()],
  }
}

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base outline-none focus:border-cyan-700'

export function App() {
  const [form, setForm] = useState<FormState>(() => {
    try {
      const saved = localStorage.getItem('draft')
      if (saved) {
        const draft = JSON.parse(saved) as FormState
        // Already sent last time? Start the next one with a fresh number and today's date.
        return draft.sent ? blank(draft.type) : { ...draft, number: draft.number || nextNumber(draft.type) }
      }
    } catch { /* ignore */ }
    return blank('receipt')
  })
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const receiptRef = useRef<HTMLDivElement>(null)

  // Keep the form if the page is closed by mistake
  useEffect(() => localStorage.setItem('draft', JSON.stringify(form)), [form])

  const total = computeTotals(form.items.map((i) => ({ qty: Number(i.qty) || 0, rate: toKobo(i.rate) })), 0, 0).total
  const doc: DocData = { ...form, totalKobo: total }
  const isQuote = form.type === 'quote'

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm({ ...form, [k]: v })
  const setItem = (id: string, patch: Partial<Item>) => set('items', form.items.map((i) => (i.id === id ? { ...i, ...patch } : i)))

  function switchType(type: DocType) {
    if (type === form.type) return
    setForm(form.sent ? blank(type) : { ...form, type, number: nextNumber(type) })
  }

  function startNew() {
    if (form.sent || confirm('Clear this form and start a new one?')) setForm(blank(form.type))
  }

  const fileName = (ext: string) =>
    `${isQuote ? 'Quotation' : 'Receipt'}-${form.number}${form.customerName ? '-' + form.customerName.replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/\s+/g, '-') : ''}.${ext}`

  const message = () =>
    `Hello${form.customerName ? ' ' + form.customerName.trim() : ''}, here is your ${isQuote ? 'quotation' : 'receipt'} ${form.number} for ${formatNaira(total, { whole: true })}.\nThank you — ${shop.name}`

  async function run(kind: 'img' | 'pdf', action: 'share' | 'save') {
    if (!receiptRef.current) return
    setBusy(kind + action)
    setError(null)
    try {
      const blob = kind === 'img' ? await makeImage(receiptRef.current) : await makePdf(receiptRef.current)
      const name = fileName(kind === 'img' ? 'png' : 'pdf')
      if (action === 'save') download(blob, name)
      else await share(blob, name, message(), toWhatsAppNumber(form.customerPhone))
      markUsed(form.type, form.number)
      setForm((f) => ({ ...f, sent: true }))
    } catch (e) {
      console.error(e)
      setError('Could not create the file. Please try again.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[420px_1fr] lg:gap-6 lg:p-6">
      {/* ---------- Form ---------- */}
      <div className="space-y-4 p-4 lg:p-0">
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold" style={{ color: shop.color }}>{shop.name}</h1>
          <button onClick={startNew} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 active:bg-slate-200">New</button>
        </header>

        <div className="grid grid-cols-2 rounded-xl bg-slate-200 p-1">
          {(['receipt', 'quote'] as DocType[]).map((t) => (
            <button key={t} onClick={() => switchType(t)}
              className={`rounded-lg py-2.5 font-semibold ${form.type === t ? 'bg-white shadow' : 'text-slate-600'}`}>
              {t === 'receipt' ? 'Receipt' : 'Quotation'}
            </button>
          ))}
        </div>

        <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium">No. <span className="font-normal text-slate-500">(automatic)</span>
              <input className={inputCls} value={form.number} onChange={(e) => set('number', e.target.value)} />
            </label>
            <label className="block text-sm font-medium">Date
              <input type="date" className={inputCls} value={form.date} onChange={(e) => set('date', e.target.value)} />
            </label>
          </div>
          {isQuote ? (
            <label className="block text-sm font-medium">Valid until
              <input type="date" className={inputCls} value={form.validUntil} onChange={(e) => set('validUntil', e.target.value)} />
            </label>
          ) : (
            <div>
              <span className="text-sm font-medium">Paid by</span>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {['Cash', 'Transfer', 'POS'].map((p) => (
                  <button key={p} onClick={() => set('paidBy', form.paidBy === p ? '' : p)}
                    className={`rounded-lg border py-2.5 text-sm font-semibold ${form.paidBy === p ? 'border-transparent text-white' : 'border-slate-300 bg-white'}`}
                    style={form.paidBy === p ? { background: shop.color } : undefined}>{p}</button>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-bold">Customer</h2>
          <input className={inputCls} placeholder="Name (e.g. Mr Ade)" value={form.customerName} onChange={(e) => set('customerName', e.target.value)} />
          <input className={inputCls} type="tel" inputMode="tel" placeholder="WhatsApp number" value={form.customerPhone} onChange={(e) => set('customerPhone', e.target.value)} />
          <input className={inputCls} placeholder="Address (optional)" value={form.customerAddress} onChange={(e) => set('customerAddress', e.target.value)} />
        </section>

        <section className="space-y-3">
          <h2 className="px-1 font-bold">Items</h2>
          {form.items.map((it, idx) => (
            <div key={it.id} className="space-y-2 rounded-xl bg-white p-3 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-6 text-center text-sm font-bold text-slate-500">{idx + 1}</span>
                <input className={inputCls} placeholder="Description" value={it.description} onChange={(e) => setItem(it.id, { description: e.target.value })} />
                {form.items.length > 1 ? (
                  <button aria-label="Remove item" onClick={() => set('items', form.items.filter((i) => i.id !== it.id))}
                    className="rounded-lg px-2 py-2 text-xl text-slate-400 active:bg-red-50 active:text-red-600">×</button>
                ) : null}
              </div>
              <div className="grid grid-cols-[1fr_1.5fr] gap-2 pl-8">
                <input className={inputCls} inputMode="decimal" placeholder="Qty" value={it.qty} onChange={(e) => setItem(it.id, { qty: e.target.value.replace(/[^0-9.]/g, '') })} />
                <input className={inputCls} inputMode="decimal" placeholder="Rate ₦" value={it.rate} onChange={(e) => setItem(it.id, { rate: e.target.value.replace(/[^0-9.,]/g, '') })} />
              </div>
              <p className="text-right text-sm text-slate-500">= <b className="text-slate-900">{formatNaira(lineAmount(Number(it.qty) || 0, toKobo(it.rate)))}</b></p>
            </div>
          ))}
          <button onClick={() => set('items', [...form.items, newItem()])} className="w-full rounded-xl border-2 border-dashed border-slate-300 py-3 font-semibold text-slate-600 active:bg-slate-100">
            + Add item
          </button>
          <div className="flex items-center justify-between rounded-xl px-4 py-3 text-white" style={{ background: shop.color }}>
            <span className="font-semibold">Total</span>
            <span className="text-2xl font-extrabold">{formatNaira(total)}</span>
          </div>
        </section>

        {/* Actions */}
        <section className="space-y-2 rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-bold">Send to customer</h2>
          <div className="grid grid-cols-2 gap-2">
            <ActionButton primary label="Share image" busy={busy === 'imgshare'} onClick={() => void run('img', 'share')} />
            <ActionButton primary label="Share PDF" busy={busy === 'pdfshare'} onClick={() => void run('pdf', 'share')} />
            <ActionButton label="Save image" busy={busy === 'imgsave'} onClick={() => void run('img', 'save')} />
            <ActionButton label="Save PDF" busy={busy === 'pdfsave'} onClick={() => void run('pdf', 'save')} />
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          {form.sent ? (
            <div className="flex items-center justify-between gap-3 rounded-lg bg-green-50 p-3 text-sm text-green-900">
              <span>{form.number} is done. Next number: <b>{nextNumber(form.type)}</b></span>
              <button onClick={startNew} className="shrink-0 rounded-lg px-3 py-2 font-semibold text-white" style={{ background: shop.color }}>
                Next {isQuote ? 'quotation' : 'receipt'}
              </button>
            </div>
          ) : null}
          <p className="text-xs text-slate-500">On a phone, “Share” opens the share menu — pick WhatsApp and the customer. On a computer the file downloads and WhatsApp opens so you can attach it.</p>
        </section>
      </div>

      {/* ---------- Preview ---------- */}
      <div className="p-4 lg:p-0">
        <h2 className="mb-2 font-bold">Preview</h2>
        <ScaledPreview>
          <Receipt ref={receiptRef} doc={doc} toKobo={toKobo} />
        </ScaledPreview>
      </div>
    </div>
  )
}

function ActionButton({ label, onClick, busy, primary }: { label: string; onClick: () => void; busy: boolean; primary?: boolean }) {
  return (
    <button onClick={onClick} disabled={busy}
      className={`min-h-12 rounded-xl font-semibold disabled:opacity-60 ${primary ? 'bg-[#25D366] text-white' : 'border border-slate-300 bg-white'}`}>
      {busy ? 'Please wait…' : label}
    </button>
  )
}

/** Shrinks the 800px-wide receipt to fit the screen without changing the saved file. */
function ScaledPreview({ children }: { children: React.ReactNode }) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [height, setHeight] = useState(0)

  useLayoutEffect(() => {
    const update = () => {
      if (!outer.current || !inner.current) return
      const s = Math.min(1, outer.current.clientWidth / 800)
      setScale(s)
      setHeight(inner.current.offsetHeight * s)
    }
    update()
    const ro = new ResizeObserver(update)
    if (outer.current) ro.observe(outer.current)
    if (inner.current) ro.observe(inner.current)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={outer} className="overflow-hidden rounded-lg shadow-lg" style={{ height }}>
      <div ref={inner} style={{ width: 800, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        {children}
      </div>
    </div>
  )
}
