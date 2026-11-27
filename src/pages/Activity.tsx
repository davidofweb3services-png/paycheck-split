import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ImportIcon } from '../components/icons'
import { Dot, Page } from '../components/ui'
import { formatMoney } from '../lib/money'
import { useAppState, useDispatch } from '../lib/store'

type Item = { id: string; date: string; kind: 'income' | 'expense' | 'transfer'; title: string; sub: string; amount: number; color: string }

export default function Activity() {
  const state = useAppState()
  const dispatch = useDispatch()
  const [filter, setFilter] = useState<'all' | 'income' | 'expense' | 'transfer'>('all')
  const [query, setQuery] = useState('')
  const bucket = new Map(state.buckets.map((b) => [b.id, b]))

  const items: Item[] = [
    ...state.incomes.map((i) => ({ id: i.id, date: i.date, kind: 'income' as const, title: i.source || 'Paycheck', sub: 'Split across buckets', amount: i.amountCents, color: '#0F766E' })),
    ...state.transactions.map((t) => ({
      id: t.id,
      date: t.date,
      kind: 'expense' as const,
      title: t.payee || t.category || 'Expense',
      sub: [bucket.get(t.bucketId)?.name, t.category].filter(Boolean).join(' · '),
      amount: -t.amountCents,
      color: bucket.get(t.bucketId)?.color ?? '#64748B',
    })),
    ...state.transfers.map((t) => ({
      id: t.id,
      date: t.date,
      kind: 'transfer' as const,
      title: 'Moved money',
      sub: `${bucket.get(t.fromBucketId)?.name ?? '?'} → ${bucket.get(t.toBucketId)?.name ?? '?'}`,
      amount: t.amountCents,
      color: '#64748B',
    })),
  ]
    .filter((i) => filter === 'all' || i.kind === filter)
    .filter((i) => !query || `${i.title} ${i.sub}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date))

  const groups = new Map<string, Item[]>()
  for (const i of items) groups.set(i.date, [...(groups.get(i.date) ?? []), i])

  return (
    <Page nav>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold">Activity</h1>
        <Link to="/import" className="flex h-11 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-sm font-semibold hover:bg-black/[0.03]">
          <ImportIcon size={18} /> Import CSV
        </Link>
      </div>
      <input
        type="search"
        placeholder="Search payee, bucket or category"
        aria-label="Search transactions"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mt-3 h-11 rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-brand"
      />
      <div className="mt-2 flex gap-2 overflow-x-auto">
        {(['all', 'income', 'expense', 'transfer'] as const).map((f) => (
          <button
            key={f}
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`h-9 shrink-0 rounded-full px-3.5 text-[13px] capitalize ${filter === f ? 'bg-ink font-semibold text-white' : 'border border-line bg-white'}`}
          >
            {f === 'all' ? 'All' : `${f}s`}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="mt-10 text-center text-sm text-muted">Nothing here yet.</p>
      ) : (
        [...groups.entries()].map(([date, list]) => (
          <section key={date} className="mt-4">
            <h2 className="mb-1.5 text-xs font-semibold text-muted">
              {new Date(`${date}T12:00:00`).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            </h2>
            <ul className="overflow-hidden rounded-2xl border border-soft bg-white">
              {list.map((i) => {
                const body = (
                  <>
                    <Dot color={i.color} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{i.title}</span>
                      <span className="block truncate text-xs text-muted">{i.sub}</span>
                    </span>
                    <strong className={`shrink-0 text-sm ${i.kind === 'income' ? 'text-brand' : ''}`}>
                      {i.kind === 'income' ? '+' : i.kind === 'expense' ? '−' : ''}
                      {formatMoney(Math.abs(i.amount), state.currency)}
                    </strong>
                  </>
                )
                return (
                  <li key={i.id} className="border-b border-[#F0F0EB] last:border-0">
                    {i.kind === 'transfer' ? (
                      <div className="flex items-center gap-3 px-3.5 py-2.5">
                        {body}
                        <button onClick={() => dispatch({ type: 'deleteTransfer', id: i.id })} className="h-9 px-2 text-xs font-semibold text-danger hover:underline">Undo</button>
                      </div>
                    ) : (
                      <Link to={`/edit/${i.kind}/${i.id}`} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-black/[0.02]">{body}</Link>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
    </Page>
  )
}
