import { Link } from 'react-router-dom'
import { AlertIcon, SwapIcon } from '../components/icons'
import { ButtonLink, Card, Dot, Page, Progress, SectionTitle } from '../components/ui'
import { monthLabel, monthSummary } from '../lib/balances'
import { todayIso } from '../lib/defaults'
import { formatMoney, formatPercent } from '../lib/money'
import { useAppState } from '../lib/store'

export default function Dashboard() {
  const state = useAppState()
  const month = todayIso().slice(0, 7)
  const summary = monthSummary(state, month)
  const money = (c: number) => formatMoney(c, state.currency)
  const totalLeft = summary.buckets.reduce((s, b) => s + b.balance, 0)
  const lows = state.buckets.filter((b) => summary.buckets.find((s) => s.bucketId === b.id)?.low)
  const empty = state.incomes.length === 0 && state.transactions.length === 0

  return (
    <Page nav>
      <header className="flex items-center justify-between">
        <div>
          <p className="text-[13px] text-muted">This month</p>
          <h1 className="font-display text-lg font-semibold">{monthLabel(month)}</h1>
        </div>
        <Link to="/transfer" className="flex h-11 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-sm font-semibold hover:bg-black/[0.03]">
          <SwapIcon size={18} />
          Move money
        </Link>
      </header>

      <section className="mt-3 rounded-[18px] bg-ink p-[18px] text-white">
        <p className="text-[13px] text-[#C9CCD3]">Left in all buckets</p>
        <p className={`mt-1 font-display text-[34px] font-bold tracking-tight ${totalLeft < 0 ? 'text-[#FCA5A5]' : ''}`}>{money(totalLeft)}</p>
        <dl className="mt-3.5 flex gap-5 text-[13px]">
          <div>
            <dt className="text-[#C9CCD3]">Income</dt>
            <dd className="font-semibold">{money(summary.income)}</dd>
          </div>
          <div>
            <dt className="text-[#C9CCD3]">Spent</dt>
            <dd className="font-semibold">{money(summary.spent)}</dd>
          </div>
          <div>
            <dt className="text-[#C9CCD3]">Paychecks</dt>
            <dd className="font-semibold">{summary.paychecks}</dd>
          </div>
        </dl>
      </section>

      {lows.map((b) => {
        const s = summary.buckets.find((x) => x.bucketId === b.id)!
        return (
          <div key={b.id} role="alert" className="mt-3 flex items-center gap-2 rounded-xl border border-warn-line bg-warn-bg px-3 py-2.5 text-[13px] text-[#7A4100]">
            <AlertIcon size={18} className="shrink-0 text-warn" />
            {b.name} is down to {money(s.balance)}
          </div>
        )
      })}

      {empty && (
        <Card className="mt-4 p-4">
          <p className="font-semibold">Log your first paycheck</p>
          <p className="mt-1 text-sm text-muted">It gets split into your buckets right away.</p>
          <ButtonLink to="/add?type=income" className="mt-3">Add paycheck</ButtonLink>
        </Card>
      )}

      <SectionTitle action={<Link to="/buckets" className="text-[13px] font-semibold text-brand hover:underline">Edit split</Link>}>
        Buckets
      </SectionTitle>
      <ul className="flex flex-col gap-1.5">
        {state.buckets.map((b) => {
          const s = summary.buckets.find((x) => x.bucketId === b.id)!
          const pool = s.balance + s.spentThisMonth
          const pct = pool > 0 ? (s.spentThisMonth / pool) * 100 : s.spentThisMonth > 0 ? 100 : 0
          return (
            <li key={b.id} className={`rounded-2xl border bg-white px-3.5 py-2.5 ${s.low ? 'border-warn-line' : 'border-soft'}`}>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="flex min-w-0 items-center gap-2 font-semibold">
                  <Dot color={b.color} />
                  <span className="truncate">{b.name}</span>
                  <span className="text-xs font-normal text-muted">{formatPercent(b.percentBp)}</span>
                </span>
                <strong className={`shrink-0 ${s.balance < 0 ? 'text-danger' : s.low ? 'text-warn' : ''}`}>{money(s.balance)} left</strong>
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <Progress value={pct} color={b.color} />
                <span className="text-xs text-muted">{money(s.spentThisMonth)} spent</span>
              </div>
            </li>
          )
        })}
      </ul>
    </Page>
  )
}
