import type { AppState, Bucket } from './types'

export const BUCKET_COLORS = ['#2563EB', '#0F766E', '#7C3AED', '#EA580C', '#DB2777', '#64748B', '#CA8A04', '#0891B2']

export type Template = { id: string; name: string; buckets: Omit<Bucket, 'id'>[] }

export const TEMPLATES: Template[] = [
  {
    id: 'six',
    name: '6-bucket split',
    buckets: [
      { name: 'Essential Expenses', percentBp: 5500, color: '#2563EB', isBuffer: false },
      { name: 'Long-Term Goals', percentBp: 1500, color: '#0F766E', isBuffer: false },
      { name: 'Short-Term Goals', percentBp: 1400, color: '#7C3AED', isBuffer: false },
      { name: 'Debt Repayment', percentBp: 1000, color: '#EA580C', isBuffer: false },
      { name: 'Guilt-Free Money', percentBp: 500, color: '#DB2777', isBuffer: false },
      { name: 'Buffer', percentBp: 100, color: '#64748B', isBuffer: true },
    ],
  },
  {
    id: '503020',
    name: '50 / 30 / 20',
    buckets: [
      { name: 'Needs', percentBp: 5000, color: '#2563EB', isBuffer: false },
      { name: 'Wants', percentBp: 3000, color: '#DB2777', isBuffer: false },
      { name: 'Savings', percentBp: 2000, color: '#0F766E', isBuffer: true },
    ],
  },
  {
    id: 'blank',
    name: 'Start blank',
    buckets: [{ name: 'Everything', percentBp: 10000, color: '#2563EB', isBuffer: true }],
  },
]

export const DEFAULT_CATEGORIES = ['Groceries', 'Rent', 'Transport', 'Phone', 'Eating out', 'Bills', 'Shopping', 'Debt payment', 'Savings', 'Other']

export function emptyState(): AppState {
  return {
    version: 1,
    onboarded: false,
    currency: 'CAD',
    buckets: [],
    incomes: [],
    transactions: [],
    transfers: [],
    categories: [...DEFAULT_CATEGORIES],
    csvMappings: {},
  }
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function todayIso(): string {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
