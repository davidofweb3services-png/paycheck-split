export function parseMoney(input: string): number | null {
  const cleaned = input.replace(/[\s$,]/g, '').replace(/^CAD/i, '')
  const match = /^(-)?(\d*)(?:\.(\d{0,2}))?$/.exec(cleaned)
  if (!match) return null
  const [, neg, whole, frac = ''] = match
  if (whole === '' && frac === '') return null
  const cents = Number(whole || '0') * 100 + Number(frac.padEnd(2, '0'))
  if (!Number.isSafeInteger(cents)) return null
  return neg ? -cents : cents
}

const formatters = new Map<string, Intl.NumberFormat>()

export function formatMoney(cents: number, currency = 'CAD'): string {
  let f = formatters.get(currency)
  if (!f) {
    f = new Intl.NumberFormat('en-CA', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
    formatters.set(currency, f)
  }
  return f.format(cents / 100)
}

export function formatPercent(bp: number): string {
  const value = bp / 100
  return `${Number.isInteger(value) ? value : value.toFixed(2).replace(/0+$/, '')}%`
}

export function parsePercent(input: string): number | null {
  const cleaned = input.replace(/[\s%]/g, '')
  const match = /^(\d{1,3})(?:\.(\d{0,2}))?$/.exec(cleaned)
  if (!match) return null
  const bp = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
  return bp > 10000 ? null : bp
}
