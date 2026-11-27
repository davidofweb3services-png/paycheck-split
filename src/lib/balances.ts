import type { AppState } from './types'

export type BucketSummary = {
  bucketId: string
  allocatedThisMonth: number
  spentThisMonth: number
  balance: number
  low: boolean
}

export type MonthSummary = {
  month: string
  income: number
  spent: number
  paychecks: number
  buckets: BucketSummary[]
  byCategory: { category: string; amountCents: number; bucketId: string }[]
}

export const monthOf = (isoDate: string) => isoDate.slice(0, 7)

export function bucketBalances(state: AppState): Map<string, number> {
  const balances = new Map<string, number>(state.buckets.map((b) => [b.id, 0]))
  const add = (id: string, cents: number) => balances.set(id, (balances.get(id) ?? 0) + cents)
  for (const inc of state.incomes) for (const a of inc.allocations) add(a.bucketId, a.amountCents)
  for (const t of state.transfers) {
    add(t.fromBucketId, -t.amountCents)
    add(t.toBucketId, t.amountCents)
  }
  for (const tx of state.transactions) add(tx.bucketId, -tx.amountCents)
  return balances
}

export function monthSummary(state: AppState, month: string): MonthSummary {
  const balances = bucketBalances(state)
  const allocated = new Map<string, number>()
  const spent = new Map<string, number>()
  const add = (m: Map<string, number>, id: string, cents: number) => m.set(id, (m.get(id) ?? 0) + cents)

  let income = 0
  let paychecks = 0
  for (const inc of state.incomes) {
    if (monthOf(inc.date) !== month) continue
    income += inc.amountCents
    paychecks += 1
    for (const a of inc.allocations) add(allocated, a.bucketId, a.amountCents)
  }
  for (const t of state.transfers) {
    if (monthOf(t.date) !== month) continue
    add(allocated, t.fromBucketId, -t.amountCents)
    add(allocated, t.toBucketId, t.amountCents)
  }
  const categories = new Map<string, { amountCents: number; bucketId: string }>()
  let totalSpent = 0
  for (const tx of state.transactions) {
    if (monthOf(tx.date) !== month) continue
    totalSpent += tx.amountCents
    add(spent, tx.bucketId, tx.amountCents)
    const key = tx.category || 'Other'
    const prev = categories.get(key)
    categories.set(key, { amountCents: (prev?.amountCents ?? 0) + tx.amountCents, bucketId: prev?.bucketId ?? tx.bucketId })
  }

  const buckets = state.buckets.map((b) => {
    const balance = balances.get(b.id) ?? 0
    const spentThisMonth = spent.get(b.id) ?? 0
    const pool = balance + spentThisMonth
    return {
      bucketId: b.id,
      allocatedThisMonth: allocated.get(b.id) ?? 0,
      spentThisMonth,
      balance,
      low: !b.isBuffer && pool > 0 && balance < pool * 0.1,
    }
  })

  const byCategory = [...categories.entries()]
    .map(([category, v]) => ({ category, ...v }))
    .sort((a, b) => b.amountCents - a.amountCents)

  return { month, income, spent: totalSpent, paychecks, buckets, byCategory }
}

export function lastMonths(endMonth: string, count: number): string[] {
  const [y, m] = endMonth.split('-').map(Number)
  const out: string[] = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1)
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return out
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function monthLabel(month: string, style: 'long' | 'short' = 'long'): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1, 1)
  return style === 'long'
    ? d.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' })
    : d.toLocaleDateString('en-CA', { month: 'short' })
}
