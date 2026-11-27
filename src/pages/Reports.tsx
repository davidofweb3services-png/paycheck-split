import { useState } from 'react'
import { BackIcon, NextIcon } from '../components/icons'
import { Card, Page } from '../components/ui'
import { lastMonths, monthLabel, monthSummary, shiftMonth } from '../lib/balances'
import { todayIso } from '../lib/defaults'
import { formatMoney } from '../lib/money'
import { useAppState } from '../lib/store'

export default function Reports() {
  const state = useAppState()
  const current = todayIso().slice(0, 7)
  const [month, setMonth] = useState(current)
  const summary = monthSummary(state, month)
  const money = (c: number) => formatMoney(c, state.currency)
  const trend = lastMonths(month, 6).map((m) => {
    const s = monthSummary(state, m)
    return { month: m, income: s.income, spent: s.spent }
  })
  const max = Math.max(1, ...trend.flatMap((t) => [t.income, t.spent]))
  const bucketColor = new Map(state.buckets.map((b) => [b.id, b.color]))
  const topCategory = summary.byCategory[0]?.amountCents ?? 1

  return (
    <Page nav>
      <div className="flex items-center justify-between">
        <button aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))} className="flex size-11 items-center justify-center rounded-full hover:bg-black/5"><BackIcon /></button>
        <h1 className="font-display text-lg font-semibold">{monthLabel(month)}</h1>
        <button aria-label="Next month" disabled={month >= current} onClick={() => setMonth(shiftMonth(month, 1))} className="flex size-11 items-center justify-center rounded-full hover:bg-black/5 disabled:opacity-30"><NextIcon /></button>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-2">
        {[
          ['Income', summary.income, ''],
          ['Spent', summary.spent, ''],
          ['Net', summary.income - summary.spent, summary.income - summary.spent < 0 ? 'text-danger' : 'text-brand'],
        ].map(([label, value, cls]) => (
          <Card key={label as string} className="px-3 py-2.5">
            <p className="text-xs text-muted">{label}</p>
            <p className={`mt-0.5 font-display text-base font-semibold ${cls}`}>{money(value as number)}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-3 p-3.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[15px] font-semibold">Last 6 months</h2>
          <div className="flex gap-3 text-[11px] text-body">
            <span className="flex items-center gap-1"><span className="size-2 rounded-sm bg-brand" />Income</span>
            <span className="flex items-center gap-1"><span className="size-2 rounded-sm bg-[#F0A35E]" />Spent</span>
          </div>
        </div>
        <div className="mt-3 flex h-32 items-end justify-between border-b border-[#DADAD3] px-1" role="img" aria-label={`Income and spending for the 6 months ending ${monthLabel(month)}`}>
          {trend.map((t) => (
            <div key={t.month} className="flex items-end gap-[3px]" title={`${monthLabel(t.month)}: income ${money(t.income)}, spent ${money(t.spent)}`}>
              <span className="w-3.5 rounded-t-[3px] bg-brand" style={{ height: `${(t.income / max) * 120}px` }} />
              <span className="w-3.5 rounded-t-[3px] bg-[#F0A35E]" style={{ height: `${(t.spent / max) * 120}px` }} />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between px-1 text-[11px] text-muted">
          {trend.map((t) => (
            <span key={t.month} className={`w-[31px] text-center ${t.month === month ? 'font-semibold text-ink' : ''}`}>{monthLabel(t.month, 'short')}</span>
          ))}
        </div>
      </Card>

      <Card className="mt-3 p-3.5">
        <h2 className="mb-2.5 font-display text-[15px] font-semibold">Spending by category</h2>
        {summary.byCategory.length === 0 ? (
          <p className="text-sm text-muted">No spending this month yet.</p>
        ) : (
          <ul className="flex flex-col gap-2.5 text-[13px]">
            {summary.byCategory.map((c) => (
              <li key={c.category}>
                <div className="flex justify-between"><span>{c.category}</span><strong>{money(c.amountCents)}</strong></div>
                <div className="mt-1 h-1.5 rounded-full bg-soft">
                  <div className="h-1.5 rounded-full" style={{ width: `${(c.amountCents / topCategory) * 100}%`, background: bucketColor.get(c.bucketId) ?? '#64748B' }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mt-3 p-3.5">
        <h2 className="mb-2 font-display text-[15px] font-semibold">Buckets this month</h2>
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="pb-1 font-medium">Bucket</th>
              <th className="pb-1 text-right font-medium">In</th>
              <th className="pb-1 text-right font-medium">Spent</th>
            </tr>
          </thead>
          <tbody>
            {state.buckets.map((b) => {
              const s = summary.buckets.find((x) => x.bucketId === b.id)!
              return (
                <tr key={b.id} className="border-t border-[#F0F0EB]">
                  <td className="py-1.5"><span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: b.color }} />{b.name}</td>
                  <td className="py-1.5 text-right">{money(s.allocatedThisMonth)}</td>
                  <td className="py-1.5 text-right">{money(s.spentThisMonth)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>
    </Page>
  )
}
