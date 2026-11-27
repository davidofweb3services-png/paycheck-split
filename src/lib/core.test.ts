import { describe, expect, it } from 'vitest'
import { bucketBalances, lastMonths, monthSummary, shiftMonth } from './balances'
import { buildDrafts, guessMapping, parseCsvText, parseDate } from './csv'
import { emptyState, TEMPLATES } from './defaults'
import { restoreBackup, backupJson, transactionsCsv } from './exporters'
import { formatPercent, parseMoney, parsePercent } from './money'
import { reducer } from './reducer'
import { splitPaycheck } from './split'
import type { AppState, Bucket } from './types'

const sixBuckets = (): Bucket[] => TEMPLATES[0].buckets.map((b, i) => ({ ...b, id: `b${i}` }))

describe('parseMoney', () => {
  it('parses common inputs into cents', () => {
    expect(parseMoney('850')).toBe(85000)
    expect(parseMoney('$1,234.5')).toBe(123450)
    expect(parseMoney('0.07')).toBe(7)
    expect(parseMoney('-12.40')).toBe(-1240)
    expect(parseMoney('.5')).toBe(50)
  })
  it('rejects bad input', () => {
    expect(parseMoney('')).toBeNull()
    expect(parseMoney('abc')).toBeNull()
    expect(parseMoney('1.234')).toBeNull()
  })
})

describe('percent helpers', () => {
  it('round-trips basis points', () => {
    expect(parsePercent('55')).toBe(5500)
    expect(parsePercent('12.5%')).toBe(1250)
    expect(parsePercent('101')).toBeNull()
    expect(formatPercent(5500)).toBe('55%')
    expect(formatPercent(1250)).toBe('12.5%')
  })
})

describe('splitPaycheck', () => {
  it('splits $850 exactly like the spec example', () => {
    const result = splitPaycheck(85000, sixBuckets()).map((a) => a.amountCents)
    expect(result).toEqual([46750, 12750, 11900, 8500, 4250, 850])
  })
  it('sends leftover cents to the buffer bucket', () => {
    const result = splitPaycheck(10001, sixBuckets())
    expect(result.reduce((s, a) => s + a.amountCents, 0)).toBe(10001)
    expect(result[5].amountCents).toBe(101)
  })
  it('always totals the paycheck for many amounts', () => {
    const buckets = sixBuckets()
    for (let cents = 1; cents < 5000; cents += 37) {
      expect(splitPaycheck(cents, buckets).reduce((s, a) => s + a.amountCents, 0)).toBe(cents)
    }
  })
  it('refuses buckets that do not total 100%', () => {
    const buckets = sixBuckets()
    buckets[0].percentBp = 5400
    expect(() => splitPaycheck(1000, buckets)).toThrow()
  })
})

function seeded(): AppState {
  let s = reducer(emptyState(), { type: 'applyTemplate', templateId: 'six' })
  s = reducer(s, { type: 'addIncome', income: { amountCents: 85000, date: '2026-11-07', source: 'Job', note: '' } })
  s = reducer(s, { type: 'addIncome', income: { amountCents: 85000, date: '2026-11-21', source: 'Job', note: '' } })
  return s
}

describe('balances', () => {
  it('subtracts an expense from its bucket', () => {
    let s = seeded()
    const essentials = s.buckets[0].id
    s = reducer(s, { type: 'addTransaction', tx: { amountCents: 6000, date: '2026-11-22', bucketId: essentials, category: 'Groceries', payee: 'Store', note: '' } })
    expect(bucketBalances(s).get(essentials)).toBe(93500 - 6000)
  })
  it('summarizes a month and flags low buckets', () => {
    let s = seeded()
    const guiltFree = s.buckets[4].id
    s = reducer(s, { type: 'addTransaction', tx: { amountCents: 7850, date: '2026-11-23', bucketId: guiltFree, category: 'Eating out', payee: 'Cafe', note: '' } })
    const m = monthSummary(s, '2026-11')
    expect(m.income).toBe(170000)
    expect(m.spent).toBe(7850)
    expect(m.paychecks).toBe(2)
    expect(m.buckets[4].balance).toBe(650)
    expect(m.buckets[4].low).toBe(true)
    expect(m.buckets[0].low).toBe(false)
  })
  it('moves money with transfers', () => {
    let s = seeded()
    const [a, b] = [s.buckets[0].id, s.buckets[1].id]
    s = reducer(s, { type: 'addTransfer', transfer: { fromBucketId: a, toBucketId: b, amountCents: 1000, date: '2026-11-25', note: '' } })
    const bal = bucketBalances(s)
    expect(bal.get(a)).toBe(92500)
    expect(bal.get(b)).toBe(26500)
  })
  it('keeps old allocations when the split changes', () => {
    let s = seeded()
    const before = s.incomes[0].allocations.map((x) => x.amountCents)
    const buckets = s.buckets.map((b, i) => ({ ...b, percentBp: i === 0 ? 5000 : i === 1 ? 2000 : b.percentBp }))
    s = reducer(s, { type: 'saveBuckets', buckets })
    expect(s.buckets[0].percentBp).toBe(5000)
    expect(s.incomes[0].allocations.map((x) => x.amountCents)).toEqual(before)
  })
  it('rejects a split that is not 100%', () => {
    const s = seeded()
    const buckets = s.buckets.map((b, i) => ({ ...b, percentBp: i === 0 ? 5400 : b.percentBp }))
    expect(reducer(s, { type: 'saveBuckets', buckets }).buckets[0].percentBp).toBe(5500)
  })
  it('will not delete a bucket that has history', () => {
    const s = seeded()
    const buckets = s.buckets.slice(1).map((b, i) => ({ ...b, percentBp: i === 0 ? b.percentBp + 5500 : b.percentBp }))
    expect(reducer(s, { type: 'saveBuckets', buckets }).buckets).toHaveLength(6)
  })
})

describe('months', () => {
  it('shifts across years', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
    expect(lastMonths('2026-02', 3)).toEqual(['2025-12', '2026-01', '2026-02'])
  })
})

describe('csv import', () => {
  const csv = 'Transaction Date,Description,Amount\n2026-11-02,Save-On-Foods,-54.20\n11/03/2026,Tim Hortons,-12.40\n2026-11-05,Payroll,850.00\nbad,Oops,-1'
  it('parses dates in several formats', () => {
    expect(parseDate('2026-11-02')).toBe('2026-11-02')
    expect(parseDate('11/03/2026')).toBe('2026-11-03')
    expect(parseDate('Nov 3, 2026')).toBe('2026-11-03')
    expect(parseDate('3 Nov 2026')).toBe('2026-11-03')
    expect(parseDate('2026-02-30')).toBeNull()
  })
  it('guesses the mapping and flags duplicates, credits and errors', () => {
    const parsed = parseCsvText(csv)
    const mapping = guessMapping(parsed.headers)
    expect(mapping).toMatchObject({ date: 'Transaction Date', description: 'Description', amount: 'Amount' })
    const existing = [{ id: 'x', amountCents: 1240, date: '2026-11-03', bucketId: 'b', category: '', payee: 'TIM HORTONS', note: '' }]
    const drafts = buildDrafts(parsed, mapping, existing)
    expect(drafts[0]).toMatchObject({ amountCents: 5420, isCredit: false, duplicate: false })
    expect(drafts[1].duplicate).toBe(true)
    expect(drafts[2].isCredit).toBe(true)
    expect(drafts[3].error).toBeDefined()
  })
})

describe('export and backup', () => {
  it('exports csv and restores a backup', () => {
    const s = seeded()
    expect(transactionsCsv(s).split(/\r?\n/)[0]).toBe('Date,Type,Bucket,Category,Description,Amount,Note')
    expect(restoreBackup(backupJson(s)).incomes).toHaveLength(2)
    expect(() => restoreBackup('{"hello":1}')).toThrow()
  })
})
