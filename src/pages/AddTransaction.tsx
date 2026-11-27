import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AlertIcon } from '../components/icons'
import { Button, Card, Dot, Field, Page, SplitBar, TopBar } from '../components/ui'
import { bucketBalances } from '../lib/balances'
import { todayIso } from '../lib/defaults'
import { formatMoney, formatPercent, parseMoney } from '../lib/money'
import { splitPaycheck } from '../lib/split'
import { useAppState, useDispatch } from '../lib/store'
import type { Allocation, Bucket } from '../lib/types'

const centsToInput = (c: number) => (c / 100).toFixed(2)

export default function AddTransaction() {
  const { kind, id } = useParams()
  const [params] = useSearchParams()
  const state = useAppState()
  const editingIncome = kind === 'income' ? state.incomes.find((i) => i.id === id) : undefined
  const editingTx = kind === 'expense' ? state.transactions.find((t) => t.id === id) : undefined
  const isEdit = Boolean(editingIncome || editingTx)
  const initialType = kind ? (kind === 'income' ? 'income' : 'expense') : params.get('type') === 'expense' ? 'expense' : 'income'
  const [type, setType] = useState<'income' | 'expense'>(initialType)

  if (kind && !isEdit) {
    return (
      <Page>
        <TopBar back="/activity" title="Not found" />
        <p className="mt-4 text-muted">This transaction no longer exists.</p>
      </Page>
    )
  }

  return (
    <Page>
      <div className="flex items-center justify-between">
        <TopBar back={isEdit ? '/activity' : '/'} close />
        {!isEdit && (
          <div role="tablist" aria-label="Transaction type" className="flex rounded-xl bg-[#E9E9E3] p-1">
            {(['income', 'expense'] as const).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={type === t}
                onClick={() => setType(t)}
                className={`h-9 rounded-[9px] px-[18px] text-sm capitalize ${type === t ? 'bg-white font-semibold text-ink' : 'font-medium text-muted'}`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        {isEdit && <h1 className="font-display text-lg font-semibold">Edit {type}</h1>}
        <span className="w-11" />
      </div>
      {type === 'income' ? <IncomeForm key={editingIncome?.id ?? 'new-income'} /> : <ExpenseForm key={editingTx?.id ?? 'new-expense'} />}
    </Page>
  )
}

function DeleteButton({ onDelete }: { onDelete: () => void }) {
  const [armed, setArmed] = useState(false)
  return armed ? (
    <div className="flex gap-2">
      <Button type="button" variant="outline" className="flex-1" onClick={() => setArmed(false)}>Keep it</Button>
      <Button type="button" variant="danger" className="flex-1" onClick={onDelete}>Yes, delete</Button>
    </div>
  ) : (
    <Button type="button" variant="danger" onClick={() => setArmed(true)}>Delete</Button>
  )
}

function IncomeForm() {
  const { id } = useParams()
  const state = useAppState()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const existing = state.incomes.find((i) => i.id === id)

  const [amount, setAmount] = useState(existing ? centsToInput(existing.amountCents) : '')
  const [date, setDate] = useState(existing?.date ?? todayIso())
  const [source, setSource] = useState(existing?.source ?? '')
  const [note, setNote] = useState(existing?.note ?? '')
  const [manual, setManual] = useState<Record<string, string> | null>(null)
  const cents = parseMoney(amount)

  const splitBuckets: Bucket[] = useMemo(() => {
    if (!existing) return state.buckets
    return existing.allocations.map((a) => {
      const b = state.buckets.find((x) => x.id === a.bucketId)
      return { id: a.bucketId, percentBp: a.percentBp, name: b?.name ?? 'Deleted bucket', color: b?.color ?? '#94A3B8', isBuffer: b?.isBuffer ?? false }
    })
  }, [existing, state.buckets])

  const auto: Allocation[] = cents && cents > 0 ? splitPaycheck(cents, splitBuckets) : []
  const manualAllocs: Allocation[] | null = manual
    ? splitBuckets.map((b) => ({ bucketId: b.id, percentBp: b.percentBp, amountCents: parseMoney(manual[b.id] ?? '') ?? 0 }))
    : null
  const allocations = manualAllocs ?? auto
  const allocatedTotal = allocations.reduce((s, a) => s + a.amountCents, 0)
  const manualOff = manualAllocs !== null && cents !== null && allocatedTotal !== cents
  const valid = cents !== null && cents > 0 && date !== '' && !manualOff

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!valid || cents === null) return
    const finalAllocs = allocations.map((a) => ({ ...a, percentBp: manualAllocs ? Math.round((a.amountCents / cents) * 10000) : a.percentBp }))
    const income = { amountCents: cents, date, source: source.trim(), note: note.trim() }
    if (existing) dispatch({ type: 'updateIncome', income: { ...existing, ...income, allocations: finalAllocs } })
    else dispatch({ type: 'addIncome', income, allocations: finalAllocs })
    navigate('/')
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col">
      <label htmlFor="amt" className="mt-5 text-center text-[13px] text-muted">Paycheck amount</label>
      <input
        id="amt"
        inputMode="decimal"
        placeholder="$0.00"
        autoFocus={!existing}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="mt-1 w-full border-0 bg-transparent text-center font-display text-[44px] font-bold outline-none placeholder:text-[#B8BAB3]"
      />
      {amount !== '' && cents === null && <p className="text-center text-sm text-danger">Enter an amount like 850 or 850.25</p>}

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Field label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        <Field label="Source" placeholder="e.g. Work" value={source} onChange={(e) => setSource(e.target.value)} />
      </div>

      <div className="mb-2 mt-5 flex items-baseline justify-between">
        <h2 className="font-display text-base font-semibold">Split preview</h2>
        {cents !== null && cents > 0 && (
          <button
            type="button"
            className="h-8 text-[13px] font-semibold text-brand hover:underline"
            onClick={() => setManual(manual ? null : Object.fromEntries(auto.map((a) => [a.bucketId, centsToInput(a.amountCents)])))}
          >
            {manual ? 'Use automatic split' : 'Adjust this paycheck'}
          </button>
        )}
      </div>
      <Card className="px-3.5 py-1.5">
        <div className="my-2">
          <SplitBar buckets={splitBuckets} />
        </div>
        <ul className="text-sm">
          {splitBuckets.map((b) => {
            const a = allocations.find((x) => x.bucketId === b.id)
            return (
              <li key={b.id} className="flex h-[38px] items-center gap-2.5 border-b border-[#F0F0EB]">
                <Dot color={b.color} />
                <span className="truncate">{b.name}</span>
                <span className="ml-auto w-12 text-right text-xs text-muted">{formatPercent(b.percentBp)}</span>
                {manual ? (
                  <input
                    aria-label={`${b.name} amount`}
                    inputMode="decimal"
                    value={manual[b.id] ?? ''}
                    onChange={(e) => setManual({ ...manual, [b.id]: e.target.value })}
                    className="h-8 w-24 rounded-lg border border-line px-2 text-right font-semibold"
                  />
                ) : (
                  <strong className="w-24 text-right">{a ? formatMoney(a.amountCents, state.currency) : '—'}</strong>
                )}
              </li>
            )
          })}
          <li className="flex h-10 items-center gap-2.5 font-bold">
            Total
            <span className={`ml-auto text-xs font-semibold ${manualOff ? 'text-danger' : 'text-brand'}`}>
              {manualOff ? `${formatMoney(allocatedTotal, state.currency)} of` : '100%'}
            </span>
            <span className="w-24 text-right">{cents ? formatMoney(cents, state.currency) : '—'}</span>
          </li>
        </ul>
      </Card>
      {manualOff && <p role="alert" className="mt-2 text-xs text-danger">The bucket amounts must add up to the paycheck amount.</p>}

      <Field className="mt-3" label="Note (optional)" placeholder="e.g. includes overtime" value={note} onChange={(e) => setNote(e.target.value)} />

      <div className="mt-auto flex flex-col gap-2 pt-6">
        <Button type="submit" disabled={!valid}>{existing ? 'Save changes' : 'Save paycheck'}</Button>
        {existing && (
          <DeleteButton
            onDelete={() => {
              dispatch({ type: 'deleteIncome', id: existing.id })
              navigate('/activity')
            }}
          />
        )}
      </div>
    </form>
  )
}

function ExpenseForm() {
  const { id } = useParams()
  const state = useAppState()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const existing = state.transactions.find((t) => t.id === id)
  const balances = bucketBalances(state)

  const [amount, setAmount] = useState(existing ? centsToInput(existing.amountCents) : '')
  const [bucketId, setBucketId] = useState(existing?.bucketId ?? state.buckets[0]?.id ?? '')
  const [category, setCategory] = useState(existing?.category ?? '')
  const [newCategory, setNewCategory] = useState<string | null>(null)
  const [payee, setPayee] = useState(existing?.payee ?? '')
  const [date, setDate] = useState(existing?.date ?? todayIso())
  const [note, setNote] = useState(existing?.note ?? '')
  const cents = parseMoney(amount)
  const bucket = state.buckets.find((b) => b.id === bucketId)
  const currentBalance = (balances.get(bucketId) ?? 0) + (existing && existing.bucketId === bucketId ? existing.amountCents : 0)
  const after = cents !== null ? currentBalance - cents : currentBalance
  const valid = cents !== null && cents > 0 && bucketId !== '' && date !== ''

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!valid || cents === null) return
    const tx = { amountCents: cents, bucketId, category, payee: payee.trim(), date, note: note.trim() }
    if (existing) dispatch({ type: 'updateTransaction', tx: { ...existing, ...tx } })
    else dispatch({ type: 'addTransaction', tx })
    navigate(existing ? '/activity' : '/')
  }

  const addCategory = () => {
    const name = (newCategory ?? '').trim()
    if (name) {
      dispatch({ type: 'addCategory', name })
      setCategory(name)
    }
    setNewCategory(null)
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col">
      <label htmlFor="amt" className="mt-5 text-center text-[13px] text-muted">Amount spent</label>
      <input
        id="amt"
        inputMode="decimal"
        placeholder="$0.00"
        autoFocus={!existing}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="mt-1 w-full border-0 bg-transparent text-center font-display text-[44px] font-bold outline-none placeholder:text-[#B8BAB3]"
      />
      {amount !== '' && cents === null && <p className="text-center text-sm text-danger">Enter an amount like 60 or 12.40</p>}

      <h2 className="mb-2 mt-4 font-display text-[15px] font-semibold">From which bucket?</h2>
      <div role="radiogroup" aria-label="Bucket" className="grid grid-cols-2 gap-2">
        {state.buckets.map((b) => {
          const selected = b.id === bucketId
          const bal = (balances.get(b.id) ?? 0) + (existing && existing.bucketId === b.id ? existing.amountCents : 0)
          return (
            <button
              key={b.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setBucketId(b.id)}
              className={`rounded-xl px-3 py-2.5 text-left ${selected ? 'border-2' : 'border border-line bg-white'}`}
              style={selected ? { borderColor: b.color, background: `${b.color}14` } : undefined}
            >
              <span className="flex items-center gap-1.5 text-[13px] font-semibold"><Dot color={b.color} size={8} /><span className="truncate">{b.name}</span></span>
              <span className={`text-xs ${bal <= 0 ? 'text-danger' : 'text-muted'}`}>{formatMoney(bal, state.currency)} left</span>
            </button>
          )
        })}
      </div>
      {bucket && cents !== null && cents > 0 && (
        after >= 0 ? (
          <p className="mt-2 text-xs text-body">{bucket.name} will have <strong>{formatMoney(after, state.currency)}</strong> left after this.</p>
        ) : (
          <p role="alert" className="mt-2 flex items-start gap-1.5 rounded-lg bg-warn-bg px-2.5 py-2 text-xs text-[#7A4100]">
            <AlertIcon size={16} className="shrink-0 text-warn" />
            <span>This puts {bucket.name} {formatMoney(-after, state.currency)} below zero. You can save anyway or <Link to="/transfer" className="font-semibold text-brand underline">move money</Link> first.</span>
          </p>
        )
      )}

      <h2 className="mb-2 mt-4 font-display text-[15px] font-semibold">Category</h2>
      <div className="flex flex-wrap gap-2">
        {state.categories.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => setCategory(category === c ? '' : c)}
            className={`h-9 rounded-full px-3.5 text-[13px] ${category === c ? 'bg-ink font-semibold text-white' : 'border border-line bg-white font-medium'}`}
          >
            {c}
          </button>
        ))}
        {newCategory === null ? (
          <button type="button" onClick={() => setNewCategory('')} className="h-9 rounded-full border border-dashed border-[#A9ABA3] px-3.5 text-[13px] font-medium text-body">+ New</button>
        ) : (
          <span className="flex gap-1">
            <input
              autoFocus
              aria-label="New category name"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addCategory()
                }
              }}
              className="h-9 w-32 rounded-full border border-line px-3 text-[13px]"
            />
            <button type="button" onClick={addCategory} className="h-9 rounded-full bg-brand px-3 text-[13px] font-semibold text-white">Add</button>
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Field label="Payee" placeholder="e.g. Save-On-Foods" value={payee} onChange={(e) => setPayee(e.target.value)} />
        <Field label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </div>
      <Field className="mt-2.5" label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />

      <div className="mt-auto flex flex-col gap-2 pt-6">
        <Button type="submit" disabled={!valid}>{existing ? 'Save changes' : 'Save expense'}</Button>
        {existing && (
          <DeleteButton
            onDelete={() => {
              dispatch({ type: 'deleteTransaction', id: existing.id })
              navigate('/activity')
            }}
          />
        )}
      </div>
    </form>
  )
}
