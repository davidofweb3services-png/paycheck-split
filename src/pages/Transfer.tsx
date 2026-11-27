import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Field, Page, TopBar } from '../components/ui'
import { bucketBalances } from '../lib/balances'
import { todayIso } from '../lib/defaults'
import { formatMoney, parseMoney } from '../lib/money'
import { useAppState, useDispatch } from '../lib/store'

export default function Transfer() {
  const state = useAppState()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const balances = bucketBalances(state)
  const [from, setFrom] = useState(state.buckets.find((b) => b.isBuffer)?.id ?? state.buckets[0]?.id ?? '')
  const [to, setTo] = useState(state.buckets.find((b) => b.id !== from)?.id ?? '')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const cents = parseMoney(amount)
  const valid = cents !== null && cents > 0 && from !== to && from !== '' && to !== ''

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!valid || cents === null) return
    dispatch({ type: 'addTransfer', transfer: { fromBucketId: from, toBucketId: to, amountCents: cents, date: todayIso(), note: note.trim() } })
    navigate('/')
  }

  const select = (label: string, value: string, set: (v: string) => void) => (
    <label className="block rounded-xl border border-line bg-white px-3 py-2 text-xs text-muted">
      {label}
      <select value={value} onChange={(e) => set(e.target.value)} className="mt-0.5 block w-full bg-transparent text-[15px] font-medium text-ink outline-none">
        {state.buckets.map((b) => (
          <option key={b.id} value={b.id}>{b.name} ({formatMoney(balances.get(b.id) ?? 0, state.currency)})</option>
        ))}
      </select>
    </label>
  )

  return (
    <Page>
      <TopBar title="Move money" close />
      <form onSubmit={submit} className="flex flex-1 flex-col">
        <label htmlFor="amt" className="mt-5 text-center text-[13px] text-muted">Amount to move</label>
        <input id="amt" inputMode="decimal" placeholder="$0.00" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 w-full border-0 bg-transparent text-center font-display text-[44px] font-bold outline-none placeholder:text-[#B8BAB3]" />
        <div className="mt-4 flex flex-col gap-2.5">
          {select('From', from, setFrom)}
          {select('To', to, setTo)}
          <Field label="Note (optional)" placeholder="e.g. surprise car repair" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        {from === to && <p role="alert" className="mt-2 text-xs text-danger">Pick two different buckets.</p>}
        <div className="mt-auto pt-6">
          <Button type="submit" className="w-full" disabled={!valid}>Move {cents ? formatMoney(cents, state.currency) : 'money'}</Button>
        </div>
      </form>
    </Page>
  )
}
