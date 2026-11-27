import Papa from 'papaparse'
import { parseMoney } from './money'
import type { CsvMapping, Transaction } from './types'

export type ParsedCsv = { headers: string[]; rows: Record<string, string>[] }

export type ImportDraft = {
  key: string
  date: string
  payee: string
  amountCents: number
  isCredit: boolean
  duplicate: boolean
  error?: string
}

export function parseCsvText(text: string): ParsedCsv {
  const result = Papa.parse<Record<string, string>>(text.trim(), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  })
  const headers = (result.meta.fields ?? []).filter((h) => h !== '')
  return { headers, rows: result.data }
}

export function headerSignature(headers: string[]): string {
  return headers.map((h) => h.toLowerCase()).join('|')
}

const find = (headers: string[], patterns: RegExp[]) =>
  headers.find((h) => patterns.some((p) => p.test(h))) ?? ''

export function guessMapping(headers: string[]): CsvMapping {
  return {
    date: find(headers, [/date/i, /posted/i, /time/i]),
    description: find(headers, [/desc/i, /payee/i, /merchant/i, /name/i, /memo/i, /details/i]),
    amount: find(headers, [/amount/i, /cad/i, /value/i, /debit/i, /total/i]),
    spendingIsNegative: true,
  }
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export function parseDate(input: string): string | null {
  const s = input.trim()
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s)
  if (m) return iso(+m[1], +m[2], +m[3])
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s)
  if (m) return iso(+m[3], +m[1], +m[2])
  m = /^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})$/.exec(s)
  if (m) {
    const month = MONTHS.indexOf(m[1].toLowerCase()) + 1
    if (month > 0) return iso(+m[3], month, +m[2])
  }
  m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})$/.exec(s)
  if (m) {
    const month = MONTHS.indexOf(m[2].toLowerCase()) + 1
    if (month > 0) return iso(+m[3], month, +m[1])
  }
  return null
}

function iso(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null
  const date = new Date(y, m - 1, d)
  if (date.getMonth() !== m - 1) return null
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

export function duplicateKey(date: string, amountCents: number, payee: string): string {
  return `${date}|${amountCents}|${normalize(payee)}`
}

export function buildDrafts(parsed: ParsedCsv, mapping: CsvMapping, existing: Transaction[]): ImportDraft[] {
  const seen = new Set(existing.map((t) => duplicateKey(t.date, t.amountCents, t.payee)))
  return parsed.rows.map((row, i) => {
    const date = parseDate(row[mapping.date] ?? '')
    const raw = parseMoney(row[mapping.amount] ?? '')
    const payee = (row[mapping.description] ?? '').trim()
    if (!date || raw === null) {
      return { key: String(i), date: date ?? '', payee, amountCents: 0, isCredit: false, duplicate: false, error: !date ? 'Unreadable date' : 'Unreadable amount' }
    }
    const isCredit = mapping.spendingIsNegative ? raw > 0 : raw < 0
    const amountCents = Math.abs(raw)
    const k = duplicateKey(date, amountCents, payee)
    const duplicate = seen.has(k)
    seen.add(k)
    return { key: String(i), date, payee, amountCents, isCredit, duplicate }
  })
}
