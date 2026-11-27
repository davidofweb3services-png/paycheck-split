import { emptyState, newId, TEMPLATES } from './defaults'
import { splitPaycheck, totalPercentBp, TOTAL_BP } from './split'
import type { AppState, Bucket, CsvMapping, Income, Transaction, Transfer } from './types'

export type Action =
  | { type: 'applyTemplate'; templateId: string }
  | { type: 'finishOnboarding' }
  | { type: 'saveBuckets'; buckets: Bucket[] }
  | { type: 'addIncome'; income: Omit<Income, 'id' | 'allocations'>; allocations?: Income['allocations'] }
  | { type: 'updateIncome'; income: Income }
  | { type: 'deleteIncome'; id: string }
  | { type: 'addTransaction'; tx: Omit<Transaction, 'id'> }
  | { type: 'addTransactions'; txs: Omit<Transaction, 'id'>[] }
  | { type: 'updateTransaction'; tx: Transaction }
  | { type: 'deleteTransaction'; id: string }
  | { type: 'addTransfer'; transfer: Omit<Transfer, 'id'> }
  | { type: 'deleteTransfer'; id: string }
  | { type: 'addCategory'; name: string }
  | { type: 'saveCsvMapping'; signature: string; mapping: CsvMapping }
  | { type: 'setCurrency'; currency: string }
  | { type: 'replaceAll'; state: AppState }
  | { type: 'reset' }

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'applyTemplate': {
      const template = TEMPLATES.find((t) => t.id === action.templateId) ?? TEMPLATES[0]
      return { ...state, buckets: template.buckets.map((b) => ({ ...b, id: newId() })) }
    }
    case 'finishOnboarding':
      return { ...state, onboarded: true }
    case 'saveBuckets': {
      if (action.buckets.length === 0 || totalPercentBp(action.buckets) !== TOTAL_BP) return state
      const kept = new Set(action.buckets.map((b) => b.id))
      const used = new Set<string>([
        ...state.transactions.map((t) => t.bucketId),
        ...state.incomes.flatMap((i) => i.allocations.map((a) => a.bucketId)),
        ...state.transfers.flatMap((t) => [t.fromBucketId, t.toBucketId]),
      ])
      if ([...used].some((id) => state.buckets.some((b) => b.id === id) && !kept.has(id))) return state
      return { ...state, buckets: action.buckets }
    }
    case 'addIncome': {
      const allocations = action.allocations ?? splitPaycheck(action.income.amountCents, state.buckets)
      return { ...state, incomes: [...state.incomes, { ...action.income, id: newId(), allocations }] }
    }
    case 'updateIncome':
      return { ...state, incomes: state.incomes.map((i) => (i.id === action.income.id ? action.income : i)) }
    case 'deleteIncome':
      return { ...state, incomes: state.incomes.filter((i) => i.id !== action.id) }
    case 'addTransaction':
      return { ...state, transactions: [...state.transactions, { ...action.tx, id: newId() }] }
    case 'addTransactions':
      return { ...state, transactions: [...state.transactions, ...action.txs.map((tx) => ({ ...tx, id: newId() }))] }
    case 'updateTransaction':
      return { ...state, transactions: state.transactions.map((t) => (t.id === action.tx.id ? action.tx : t)) }
    case 'deleteTransaction':
      return { ...state, transactions: state.transactions.filter((t) => t.id !== action.id) }
    case 'addTransfer':
      if (action.transfer.fromBucketId === action.transfer.toBucketId || action.transfer.amountCents <= 0) return state
      return { ...state, transfers: [...state.transfers, { ...action.transfer, id: newId() }] }
    case 'deleteTransfer':
      return { ...state, transfers: state.transfers.filter((t) => t.id !== action.id) }
    case 'addCategory': {
      const name = action.name.trim()
      if (!name || state.categories.some((c) => c.toLowerCase() === name.toLowerCase())) return state
      return { ...state, categories: [...state.categories, name] }
    }
    case 'saveCsvMapping':
      return { ...state, csvMappings: { ...state.csvMappings, [action.signature]: action.mapping } }
    case 'setCurrency':
      return { ...state, currency: action.currency }
    case 'replaceAll':
      return action.state
    case 'reset':
      return emptyState()
  }
}
