import Papa from 'papaparse'
import { emptyState } from './defaults'
import type { AppState } from './types'

export function transactionsCsv(state: AppState): string {
  const bucketName = new Map(state.buckets.map((b) => [b.id, b.name]))
  const rows = [
    ...state.incomes.map((i) => ({
      Date: i.date,
      Type: 'Income',
      Bucket: '',
      Category: '',
      Description: i.source,
      Amount: (i.amountCents / 100).toFixed(2),
      Note: i.note,
    })),
    ...state.transactions.map((t) => ({
      Date: t.date,
      Type: 'Expense',
      Bucket: bucketName.get(t.bucketId) ?? '',
      Category: t.category,
      Description: t.payee,
      Amount: (-t.amountCents / 100).toFixed(2),
      Note: t.note,
    })),
    ...state.transfers.map((t) => ({
      Date: t.date,
      Type: 'Transfer',
      Bucket: `${bucketName.get(t.fromBucketId) ?? ''} -> ${bucketName.get(t.toBucketId) ?? ''}`,
      Category: '',
      Description: '',
      Amount: (t.amountCents / 100).toFixed(2),
      Note: t.note,
    })),
  ].sort((a, b) => a.Date.localeCompare(b.Date))
  return Papa.unparse(rows, { columns: ['Date', 'Type', 'Bucket', 'Category', 'Description', 'Amount', 'Note'] })
}

export function backupJson(state: AppState): string {
  return JSON.stringify(state, null, 2)
}

export function restoreBackup(text: string): AppState {
  const data = JSON.parse(text) as Partial<AppState>
  if (data.version !== 1 || !Array.isArray(data.buckets) || !Array.isArray(data.incomes) || !Array.isArray(data.transactions)) {
    throw new Error('This file is not a Paycheck Split backup')
  }
  return { ...emptyState(), ...data, version: 1 } as AppState
}

export function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
