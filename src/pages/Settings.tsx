import { useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Page, SectionTitle } from '../components/ui'
import { backupJson, downloadFile, restoreBackup, transactionsCsv } from '../lib/exporters'
import { todayIso } from '../lib/defaults'
import { useAppState, useDispatch } from '../lib/store'

const CURRENCIES = ['CAD', 'USD', 'NGN', 'GBP', 'EUR']

export default function Settings() {
  const state = useAppState()
  const dispatch = useDispatch()
  const [message, setMessage] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)

  const onRestore = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const restored = restoreBackup(await file.text())
      dispatch({ type: 'replaceAll', state: restored })
      setMessage('Backup restored.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not read that file.')
    }
    e.target.value = ''
  }

  return (
    <Page nav>
      <h1 className="font-display text-xl font-semibold">Settings</h1>

      <SectionTitle>Budget</SectionTitle>
      <Card className="divide-y divide-[#F0F0EB]">
        <Link to="/buckets" className="flex h-12 items-center justify-between px-3.5 text-sm font-medium hover:bg-black/[0.02]">Edit buckets and split<span className="text-muted">›</span></Link>
        <Link to="/transfer" className="flex h-12 items-center justify-between px-3.5 text-sm font-medium hover:bg-black/[0.02]">Move money between buckets<span className="text-muted">›</span></Link>
        <label className="flex h-12 items-center justify-between px-3.5 text-sm font-medium">
          Currency
          <select value={state.currency} onChange={(e) => dispatch({ type: 'setCurrency', currency: e.target.value })} className="h-9 rounded-lg border border-line bg-white px-2 text-sm">
            {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </Card>

      <SectionTitle>Your data</SectionTitle>
      <p className="mb-2 text-xs leading-relaxed text-muted">
        Everything is saved only in this browser on this device. Clearing browser data deletes it, so download a backup now and then.
      </p>
      <div className="flex flex-col gap-2">
        <Button variant="outline" onClick={() => downloadFile(`paycheck-split-${todayIso()}.csv`, transactionsCsv(state), 'text/csv')}>
          Export transactions (CSV, opens in Excel)
        </Button>
        <Button variant="outline" onClick={() => downloadFile(`paycheck-split-backup-${todayIso()}.json`, backupJson(state), 'application/json')}>
          Download full backup
        </Button>
        <label className="flex h-12 cursor-pointer items-center justify-center rounded-2xl border border-line bg-white text-sm font-semibold hover:bg-black/[0.03]">
          Restore from backup
          <input type="file" accept=".json,application/json" onChange={onRestore} className="sr-only" />
        </label>
        {message && <p role="status" className="text-sm text-brand">{message}</p>}
      </div>

      <SectionTitle>Danger zone</SectionTitle>
      {confirmReset ? (
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => setConfirmReset(false)}>Cancel</Button>
          <Button variant="danger" className="flex-1" onClick={() => dispatch({ type: 'reset' })}>Delete everything</Button>
        </div>
      ) : (
        <Button variant="danger" onClick={() => setConfirmReset(true)}>Delete all data</Button>
      )}

      <p className="mt-6 text-center text-xs text-muted">Paycheck Split v1.0 · data stays on your device</p>
    </Page>
  )
}
