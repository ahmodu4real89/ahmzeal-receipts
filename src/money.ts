// Money is kept in kobo (whole numbers) everywhere. ₦45,000 = 4_500_000.

export function toKobo(naira: string | number): number {
  if (typeof naira === 'number') return Math.round(naira * 100)
  const cleaned = naira.replace(/[^0-9.]/g, '')
  if (!cleaned) return 0
  const [whole, frac = ''] = cleaned.split('.')
  return Number(whole || 0) * 100 + Number((frac + '00').slice(0, 2))
}

export function koboToNairaString(kobo: number): string {
  // For input fields: "45000" or "45000.50"
  const n = kobo / 100
  return Number.isInteger(n) ? String(n) : n.toFixed(2)
}

const fmt = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtWhole = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 })

/** ₦45,000.00 */
export function formatNaira(kobo: number, opts: { symbol?: boolean; whole?: boolean } = {}): string {
  const { symbol = true, whole = false } = opts
  const neg = kobo < 0
  const abs = Math.abs(kobo) / 100
  const s = whole && Number.isInteger(abs) ? fmtWhole.format(abs) : fmt.format(abs)
  return `${neg ? '-' : ''}${symbol ? '₦' : ''}${s}`
}

/** For the PDF: the built-in PDF fonts have no ₦ glyph, so we write "N". */
export function formatNairaPdf(kobo: number): string {
  return formatNaira(kobo, { symbol: false })
}

/** Line amount = qty × rate, rounded to the nearest kobo (matches the database). */
export function lineAmount(qty: number, rate: number): number {
  return Math.round(qty * rate)
}

export interface Totals {
  subtotal: number
  discount: number
  vat: number
  total: number
}

export function computeTotals(items: { qty: number; rate: number }[], discount: number, vatRate: number): Totals {
  const subtotal = items.reduce((s, i) => s + lineAmount(Number(i.qty) || 0, Number(i.rate) || 0), 0)
  const d = Math.min(Math.max(discount || 0, 0), subtotal)
  const vat = Math.round(((subtotal - d) * (vatRate || 0)) / 100)
  return { subtotal, discount: d, vat, total: subtotal - d + vat }
}

// ---------------------------------------------------------------------------
// Amount in words, e.g. 4_500_000 → "Forty-Five Thousand Naira Only"
// ---------------------------------------------------------------------------
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
const SCALES = ['', 'Thousand', 'Million', 'Billion', 'Trillion']

function underThousand(n: number): string {
  const parts: string[] = []
  const h = Math.floor(n / 100)
  const r = n % 100
  if (h) parts.push(`${ONES[h]} Hundred`)
  if (r) {
    if (h) parts.push('and')
    if (r < 20) parts.push(ONES[r])
    else parts.push(TENS[Math.floor(r / 10)] + (r % 10 ? `-${ONES[r % 10]}` : ''))
  }
  return parts.join(' ')
}

export function numberToWords(n: number): string {
  n = Math.floor(Math.abs(n))
  if (n === 0) return 'Zero'
  const groups: string[] = []
  let scale = 0
  while (n > 0) {
    const chunk = n % 1000
    if (chunk) {
      let words = underThousand(chunk)
      // "One Thousand and Five" reads better than "One Thousand Five"
      if (scale === 0 && groups.length === 0 && chunk < 100 && n >= 1000) words = `and ${words}`
      groups.unshift(SCALES[scale] ? `${words} ${SCALES[scale]}` : words)
    }
    n = Math.floor(n / 1000)
    scale++
  }
  return groups.join(' ').replace(/ and and /g, ' and ')
}

export function amountInWords(kobo: number, currency = 'Naira', subunit = 'Kobo'): string {
  const naira = Math.floor(Math.abs(kobo) / 100)
  const k = Math.abs(kobo) % 100
  let s = `${numberToWords(naira)} ${currency}`
  if (k) s += `, ${numberToWords(k)} ${subunit}`
  return `${s} Only`
}

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------
export function todayISO(): string {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() + days)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

/** 09/12/2026 */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

// ---------------------------------------------------------------------------
// Phone numbers → WhatsApp (international format without "+")
// ---------------------------------------------------------------------------
export function toWhatsAppNumber(phone: string | null | undefined, defaultCountry = '234'): string | null {
  if (!phone) return null
  let p = phone.replace(/[^0-9+]/g, '')
  if (!p) return null
  if (p.startsWith('+')) return p.slice(1)
  if (p.startsWith('00')) return p.slice(2)
  if (p.startsWith('0')) return defaultCountry + p.slice(1)
  if (p.length <= 10) return defaultCountry + p
  return p
}
