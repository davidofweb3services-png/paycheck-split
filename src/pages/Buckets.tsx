import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { DownIcon, InfoIcon, TrashIcon, UpIcon } from '../components/icons'
import { Button, Page, SplitBar, TopBar } from '../components/ui'
import { BUCKET_COLORS, newId } from '../lib/defaults'
import { formatPercent, parsePercent } from '../lib/money'
import { totalPercentBp, TOTAL_BP } from '../lib/split'
import { useAppState, useDispatch } from '../lib/store'
import type { Bucket } from '../lib/types'

type Row = Bucket & { percentInput: string }

export default function Buckets() {
  const state = useAppState()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const onboarding = params.get('onboarding') === '1' || !state.onboarded

  const [rows, setRows] = useState<Row[]>(() => state.buckets.map((b) => ({ ...b, percentInput: String(b.percentBp / 100) })))

  const used = new Set<string>([
    ...state.transactions.map((t) => t.bucketId),
    ...state.incomes.flatMap((i) => i.allocations.map((a) => a.bucketId)),
    ...state.transfers.flatMap((t) => [t.fromBucketId, t.toBucketId]),
  ])

  const parsed = rows.map((r) => ({ ...r, percentBp: parsePercent(r.percentInput) ?? -1 }))
  const anyInvalid = parsed.some((r) => r.percentBp < 0 || r.name.trim() === '')
  const total = parsed.reduce((s, r) => s + Math.max(0, r.percentBp), 0)
  const off = total !== TOTAL_BP
  const canSave = !anyInvalid && !off && rows.length > 0

  const update = (id: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const move = (index: number, delta: number) =>
    setRows((rs) => {
      const next = [...rs]
      const [item] = next.splice(index, 1)
      next.splice(index + delta, 0, item)
      return next
    })
  const cycleColor = (r: Row) => {
    const i = BUCKET_COLORS.indexOf(r.color)
    update(r.id, { color: BUCKET_COLORS[(i + 1) % BUCKET_COLORS.length] })
  }

  const save = () => {
    if (!canSave) return
    const buckets: Bucket[] = parsed.map((r) => ({ id: r.id, name: r.name.trim(), color: r.color, percentBp: r.percentBp, isBuffer: r.isBuffer }))
    if (totalPercentBp(buckets) !== TOTAL_BP) return
    dispatch({ type: 'saveBuckets', buckets })
    if (onboarding) dispatch({ type: 'finishOnboarding' })
    navigate('/')
  }

  const diff = TOTAL_BP - total

  return (
    <Page>
      <TopBar title="Edit buckets" back={onboarding ? '/onboarding' : '/'} />

      <div className={`mt-3 rounded-2xl border bg-white p-3.5 ${off ? 'border-[#F1B5B5]' : 'border-soft'}`}>
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] text-muted">Total</span>
          <span className={`font-display text-[22px] font-bold ${off ? 'text-danger' : 'text-brand'}`}>
            {formatPercent(total)} <span className="font-sans text-[13px] font-medium text-muted">of 100%</span>
          </span>
        </div>
        <div className="mt-2.5">
          <SplitBar buckets={parsed.map((r) => ({ id: r.id, color: r.color, percentBp: Math.max(0, r.percentBp) }))} />
        </div>
        {off && (
          <p role="alert" className="mt-2 text-xs text-danger">
            {diff > 0 ? `Add ${formatPercent(diff)} to a bucket so the split totals 100%.` : `Remove ${formatPercent(-diff)} so the split totals 100%.`}
          </p>
        )}
      </div>

      <ul className="mt-3.5 flex flex-col gap-2">
        {rows.map((r, i) => {
          const pctBad = parsePercent(r.percentInput) === null
          const locked = used.has(r.id)
          return (
            <li key={r.id} className="rounded-2xl border border-soft bg-white p-2.5">
              <div className="flex items-center gap-2">
                <button type="button" aria-label={`Change color of ${r.name || 'bucket'}`} onClick={() => cycleColor(r)} className="flex size-9 shrink-0 items-center justify-center">
                  <span className="size-6 rounded-full" style={{ background: r.color }} />
                </button>
                <input
                  aria-label="Bucket name"
                  value={r.name}
                  onChange={(e) => update(r.id, { name: e.target.value })}
                  className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-1.5 text-sm font-medium outline-none focus:border-line"
                />
                <label className={`flex h-10 w-[72px] shrink-0 items-center rounded-[10px] px-2 ${pctBad ? 'border-2 border-danger' : 'border border-line'}`}>
                  <input
                    aria-label={`${r.name} percent`}
                    inputMode="decimal"
                    value={r.percentInput}
                    onChange={(e) => update(r.id, { percentInput: e.target.value })}
                    className="w-full border-0 bg-transparent text-right text-[15px] font-semibold outline-none"
                  />
                  <span className="text-[13px] text-muted">%</span>
                </label>
              </div>
              <div className="mt-1 flex items-center gap-1 pl-9 text-xs text-muted">
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="buffer"
                    checked={r.isBuffer}
                    onChange={() => setRows((rs) => rs.map((x) => ({ ...x, isBuffer: x.id === r.id })))}
                    className="accent-brand"
                  />
                  Gets leftover cents
                </label>
                <span className="ml-auto flex">
                  <button type="button" aria-label={`Move ${r.name} up`} disabled={i === 0} onClick={() => move(i, -1)} className="flex size-9 items-center justify-center rounded-lg hover:bg-black/5 disabled:opacity-30"><UpIcon size={18} /></button>
                  <button type="button" aria-label={`Move ${r.name} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)} className="flex size-9 items-center justify-center rounded-lg hover:bg-black/5 disabled:opacity-30"><DownIcon size={18} /></button>
                  <button
                    type="button"
                    aria-label={locked ? `${r.name} has transactions and cannot be deleted` : `Delete ${r.name}`}
                    title={locked ? 'This bucket has transactions, so it cannot be deleted' : undefined}
                    disabled={locked || rows.length === 1}
                    onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}
                    className="flex size-9 items-center justify-center rounded-lg text-danger hover:bg-red-50 disabled:text-muted disabled:opacity-30"
                  >
                    <TrashIcon size={18} />
                  </button>
                </span>
              </div>
            </li>
          )
        })}
      </ul>

      <button
        type="button"
        onClick={() =>
          setRows((rs) => [...rs, { id: newId(), name: 'New bucket', percentBp: 0, percentInput: '0', color: BUCKET_COLORS[rs.length % BUCKET_COLORS.length], isBuffer: false }])
        }
        className="mt-2.5 h-12 rounded-2xl border border-dashed border-[#A9ABA3] text-sm font-semibold text-brand hover:bg-white"
      >
        + Add bucket
      </button>

      <p className="mt-3.5 flex gap-2 text-xs leading-relaxed text-muted">
        <InfoIcon size={16} className="mt-px shrink-0" />
        New paychecks use the new split. Past paychecks keep the split they were saved with. Buckets with transactions can be renamed but not deleted.
      </p>

      <div className="mt-auto pt-6">
        <Button className="w-full" disabled={!canSave} onClick={save}>{onboarding ? 'Save and start' : 'Save split'}</Button>
      </div>
    </Page>
  )
}
