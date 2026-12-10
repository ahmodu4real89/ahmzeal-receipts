// The receipt / quotation as the customer sees it.
// It is drawn at a fixed width (800px) and saved as an image or PDF.
import { forwardRef, useState } from 'react'
import { shop } from './shop'
import { amountInWords, formatDate, formatNaira, lineAmount } from './money'

export type DocType = 'receipt' | 'quote'

export interface Item {
  id: string
  description: string
  qty: string
  rate: string // naira as typed
}

export interface DocData {
  type: DocType
  number: string
  date: string
  validUntil: string
  customerName: string
  customerPhone: string
  customerAddress: string
  paidBy: string
  items: Item[]
  totalKobo: number
}

const naira = (kobo: number) => formatNaira(kobo, { symbol: false })

export const Receipt = forwardRef<HTMLDivElement, { doc: DocData; toKobo: (s: string) => number }>(function Receipt({ doc, toKobo }, ref) {
  const [logoOk, setLogoOk] = useState(true)
  const [sigOk, setSigOk] = useState(true)
  const c = shop.color
  const isQuote = doc.type === 'quote'
  const items = doc.items.filter((i) => i.description.trim() || toKobo(i.rate) > 0)

  return (
    <div ref={ref} style={{ width: 800, fontFamily: 'Arial, Helvetica, sans-serif' }} className="bg-white p-10 text-[15px] text-slate-900">
      {/* Letterhead */}
      <div className="relative overflow-hidden rounded-t-lg text-white" style={{ background: c }}>
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-10" style={{ background: 'white' }} />
        <div className="relative flex items-center gap-5 px-7 py-6">
          {shop.logo && logoOk ? (
            <img src={shop.logo} alt="" onError={() => setLogoOk(false)} className="h-24 w-24 rounded-lg bg-white object-contain p-1" />
          ) : null}
          <div className="flex-1 text-center">
            <div className="text-[38px] font-extrabold uppercase leading-none tracking-wide">{shop.name}</div>
            {shop.parentCompany ? (
              <div className="mt-2 text-[15px] uppercase tracking-wide">
                <span className="text-[12px] normal-case italic opacity-80">subsidiary of</span>{' '}
                <span className="font-bold">{shop.parentCompany}</span>
              </div>
            ) : null}
            {shop.services.length ? (
              <div className="mt-2 border-t border-white/25 pt-2 text-[14px] italic opacity-90">{shop.services.join('  •  ')}</div>
            ) : null}
          </div>
          {shop.logo && logoOk ? <div className="w-24" /> : null}
        </div>
      </div>
      <div className="rounded-b-lg border border-t-0 px-7 py-3 text-center text-[13.5px] leading-relaxed text-slate-700" style={{ borderColor: `${c}55`, background: `${c}0d` }}>
        {shop.address ? <div>{shop.address}</div> : null}
        <div>
          {shop.phones.filter(Boolean).length ? <span><b>Tel:</b> {shop.phones.join(', ')}</span> : null}
          {shop.email ? <span>{'   |   '}<b>Email:</b> {shop.email}</span> : null}
        </div>
        {shop.regNumber ? <div><b>BN:</b> {shop.regNumber}</div> : null}
      </div>

      {/* Title, number and date */}
      <div className="mt-6 flex items-stretch justify-between gap-4">
        <div className="flex items-center rounded px-6 text-[22px] font-bold tracking-[0.18em] text-white" style={{ background: c }}>
          {isQuote ? 'QUOTATION' : 'SALES RECEIPT'}
        </div>
        <div className="flex overflow-hidden rounded border border-slate-300 text-right">
          <div className="px-4 py-2">
            <div className="text-[11px] uppercase tracking-wide text-slate-500">No.</div>
            <div className="text-[22px] font-bold leading-tight text-red-700">{doc.number}</div>
          </div>
          <div className="border-l border-slate-300 px-4 py-2">
            <div className="text-[11px] uppercase tracking-wide text-slate-500">Date</div>
            <div className="text-[22px] font-bold leading-tight">{formatDate(doc.date)}</div>
          </div>
        </div>
      </div>

      {/* Customer */}
      <div className="mt-5 flex gap-4">
        <div className="flex-[2] rounded border border-slate-300 p-3">
          <div className="text-[11px] uppercase tracking-wide text-slate-500">{isQuote ? 'Prepared for' : 'Customer'}</div>
          <div className="text-[16px] font-bold">{doc.customerName || '—'}</div>
          {doc.customerAddress ? <div>{doc.customerAddress}</div> : null}
          {doc.customerPhone ? <div>{doc.customerPhone}</div> : null}
        </div>
        {(isQuote && doc.validUntil) || (!isQuote && doc.paidBy) ? (
          <div className="flex-1 rounded border border-slate-300 p-3">
            <div className="text-[11px] uppercase tracking-wide text-slate-500">{isQuote ? 'Valid until' : 'Paid by'}</div>
            <div className="text-[16px] font-bold">{isQuote ? formatDate(doc.validUntil) : doc.paidBy}</div>
          </div>
        ) : null}
      </div>

      {/* Items */}
      <table className="mt-5 w-full border-collapse text-[14px]">
        <thead>
          <tr className="text-white" style={{ background: c }}>
            <th className="w-12 p-2 text-center">S/N</th>
            <th className="p-2 text-left">DESCRIPTION</th>
            <th className="w-16 p-2 text-center">QTY</th>
            <th className="w-32 p-2 text-right">RATE (₦)</th>
            <th className="w-36 p-2 text-right">AMOUNT (₦)</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it, i) => (
            <tr key={it.id} style={{ background: i % 2 ? `${c}14` : 'white' }} className="border-b border-slate-200">
              <td className="p-2 text-center">{i + 1}</td>
              <td className="p-2">{it.description}</td>
              <td className="p-2 text-center">{it.qty}</td>
              <td className="p-2 text-right">{naira(toKobo(it.rate))}</td>
              <td className="p-2 text-right">{naira(lineAmount(Number(it.qty) || 0, toKobo(it.rate)))}</td>
            </tr>
          ))}
          {items.length === 0 ? (
            <tr><td colSpan={5} className="p-6 text-center text-slate-400">No items yet</td></tr>
          ) : null}
        </tbody>
      </table>

      {/* Total + words */}
      <div className="mt-4 flex items-start gap-4">
        <div className="flex-1">
          <div className="rounded border border-slate-300 p-3" style={{ background: `${c}10` }}>
            <div className="text-[11px] uppercase tracking-wide text-slate-500">Amount in words</div>
            <div className="font-bold">{amountInWords(doc.totalKobo)}</div>
          </div>
          {shop.bankName && shop.accountNumber ? (
            <div className="mt-3 rounded border border-slate-300 p-3 text-[14px]">
              <div className="text-[11px] uppercase tracking-wide text-slate-500">Bank details</div>
              <div>Bank: <b>{shop.bankName}</b></div>
              <div>Account name: <b>{shop.accountName}</b></div>
              <div>Account no: <b>{shop.accountNumber}</b></div>
            </div>
          ) : null}
        </div>
        <div className="flex w-64 justify-between rounded px-4 py-3 text-[20px] font-bold text-white" style={{ background: c }}>
          <span>TOTAL</span>
          <span>₦{naira(doc.totalKobo)}</span>
        </div>
      </div>

      {/* Signatures */}
      <div className="mt-16 flex items-end justify-between text-[13px]">
        <div className="w-56 text-center">
          {shop.signature && sigOk ? (
            <img src={shop.signature} alt="" onError={() => setSigOk(false)} className="mx-auto -mb-1 h-16 max-w-full object-contain" />
          ) : null}
          <div className="border-t border-slate-800 pt-1">Manager’s Signature</div>
        </div>
        {isQuote ? (
          <div className="text-slate-500">Prices valid until {formatDate(doc.validUntil)}</div>
        ) : (
          <div className="w-56 border-t border-slate-800 pt-1 text-center">Customer’s Signature</div>
        )}
      </div>

      <div className="mt-8 border-t border-slate-200 pt-2 text-center text-[13px] italic text-slate-600">
        {[shop.footer, 'Thank you for your patronage.'].filter(Boolean).join('  •  ')}
      </div>
    </div>
  )
})
