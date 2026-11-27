import { useMemo, useState, type ChangeEvent } from 'react'
import { FileIcon } from '../components/icons'
import { Button, ButtonLink, Card, Page, TopBar } from '../components/ui'
import { buildDrafts, guessMapping, headerSignature, parseCsvText, type ParsedCsv } from '../lib/csv'
import { newId } from '../lib/defaults'
import { formatMoney } from '../lib/money'
import { useAppState, useDispatch } from '../lib/store'
import type { CsvMapping } from '../lib/types'

const MAX_BYTES = 5 * 1024 * 1024

export default function ImportCsv() {
  const state = useAppState()
  const dispatch = useDispatch()
  const [fileName, setFileName] = useState('')
  const [parsed, setParsed] = useState<ParsedCsv | null>(null)
  const [mapping, setMapping] = useState<CsvMapping | null>(null)
  const [remember, setRemember] = useState(true)
  const [defaultBucket, setDefaultBucket] = useState(state.buckets[0]?.id ?? '')
  const [choices, setChoices] = useState<Record<string, { include?: boolean; bucketId?: string }>>({})
  const [error, setError] = useState('')
  const [done, setDone] = useState<number | null>(null)

  const drafts = useMemo(() => (parsed && mapping ? buildDrafts(parsed, mapping, state.transactions) : []), [parsed, mapping, state.transactions])
  const included = (d: (typeof drafts)[number]) => !d.error && (choices[d.key]?.include ?? (!d.duplicate && !d.isCredit))
  const selectedCount = drafts.filter(included).length

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    setError('')
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > MAX_BYTES) {
      setError('That file is over 5 MB. Export a shorter date range from your bank.')
      return
    }
    const text = await file.text()
    const p = parseCsvText(text)
    if (p.headers.length < 2 || p.rows.length === 0) {
      setError('This does not look like a CSV with a header row. Nothing was imported.')
      return
    }
    setFileName(file.name)
    setParsed(p)
    setChoices({})
    setMapping(state.csvMappings[headerSignature(p.headers)] ?? guessMapping(p.headers))
  }

  const doImport = () => {
    if (!parsed || !mapping) return
    const batch = newId()
    const txs = drafts.filter(included).map((d) => ({
      amountCents: d.amountCents,
      date: d.date,
      payee: d.payee,
      bucketId: choices[d.key]?.bucketId ?? defaultBucket,
      category: '',
      note: '',
      importBatchId: batch,
    }))
    dispatch({ type: 'addTransactions', txs })
    if (remember) dispatch({ type: 'saveCsvMapping', signature: headerSignature(parsed.headers), mapping })
    setDone(txs.length)
  }

  const step = done !== null ? 3 : parsed ? 2 : 1
  const mappingOk = mapping && mapping.date && mapping.amount && mapping.description

  return (
    <Page>
      <TopBar title="Import from CSV" />
      <ol className="mt-2 flex gap-1.5 text-xs">
        {['Upload', 'Map & review', 'Done'].map((label, i) => (
          <li key={label} className="flex-1">
            <span className={`block h-1 rounded ${i < step ? 'bg-brand' : 'bg-[#DADAD3]'}`} />
            <span className={`mt-1 block ${i + 1 === step ? 'font-semibold' : 'text-muted'}`}>{i + 1} {label}</span>
          </li>
        ))}
      </ol>

      {done !== null ? (
        <div className="mt-10 text-center">
          <p className="font-display text-2xl font-bold">{done} transactions imported</p>
          <p className="mt-2 text-sm text-muted">They were subtracted from their buckets. You can edit any of them in Activity.</p>
          <ButtonLink to="/" className="mt-6">Back to dashboard</ButtonLink>
        </div>
      ) : (
        <>
          <label className="mt-4 flex cursor-pointer items-center gap-2.5 rounded-xl border border-soft bg-white px-3 py-2.5 hover:border-brand">
            <FileIcon className="text-brand" />
            <span className="flex-1">
              <span className="block text-sm font-semibold">{fileName || 'Choose a CSV file from your bank'}</span>
              <span className="text-xs text-muted">{parsed ? `${parsed.rows.length} rows found` : 'Most banks offer CSV under "Download transactions"'}</span>
            </span>
            <span className="text-[13px] font-semibold text-brand">{parsed ? 'Change' : 'Browse'}</span>
            <input type="file" accept=".csv,text/csv" onChange={onFile} className="sr-only" />
          </label>
          {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}

          {parsed && mapping && (
            <>
              <h2 className="mb-2 mt-4 font-display text-[15px] font-semibold">Match the columns</h2>
              <Card className="px-3 py-1">
                {(['date', 'description', 'amount'] as const).map((key) => (
                  <label key={key} className="flex h-11 items-center justify-between border-b border-[#F0F0EB] text-sm capitalize">
                    {key}
                    <select
                      value={mapping[key]}
                      onChange={(e) => setMapping({ ...mapping, [key]: e.target.value })}
                      className="h-[34px] max-w-[60%] rounded-lg border border-line bg-white px-2 text-[13px] font-medium normal-case"
                    >
                      <option value="">Choose a column</option>
                      {parsed.headers.map((h) => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </label>
                ))}
                <label className="flex h-11 items-center justify-between border-b border-[#F0F0EB] text-sm">
                  Spending is shown as
                  <select
                    value={mapping.spendingIsNegative ? 'neg' : 'pos'}
                    onChange={(e) => setMapping({ ...mapping, spendingIsNegative: e.target.value === 'neg' })}
                    className="h-[34px] rounded-lg border border-line bg-white px-2 text-[13px] font-medium"
                  >
                    <option value="neg">Negative numbers</option>
                    <option value="pos">Positive numbers</option>
                  </select>
                </label>
                <label className="flex h-11 items-center justify-between text-sm">
                  Default bucket
                  <select value={defaultBucket} onChange={(e) => setDefaultBucket(e.target.value)} className="h-[34px] max-w-[60%] rounded-lg border border-line bg-white px-2 text-[13px] font-medium">
                    {state.buckets.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </label>
              </Card>
              <label className="mt-2 flex items-center gap-2 text-[13px] text-body">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-[18px] accent-brand" />
                Remember this mapping for next time
              </label>

              {mappingOk && (
                <>
                  <div className="mb-2 mt-4 flex items-baseline justify-between">
                    <h2 className="font-display text-[15px] font-semibold">Preview</h2>
                    <span className="text-xs text-muted">{selectedCount} of {drafts.length} selected</span>
                  </div>
                  <ul className="max-h-[420px] overflow-y-auto rounded-2xl border border-soft bg-white text-[13px]">
                    {drafts.map((d) => {
                      const on = included(d)
                      return (
                        <li key={d.key} className={`flex items-center gap-2.5 border-b border-[#F0F0EB] px-3 py-2.5 last:border-0 ${d.duplicate ? 'bg-[#FFF8EC]' : ''}`}>
                          <input
                            type="checkbox"
                            aria-label={`Include ${d.payee || 'row'}`}
                            disabled={Boolean(d.error)}
                            checked={on}
                            onChange={(e) => setChoices({ ...choices, [d.key]: { ...choices[d.key], include: e.target.checked } })}
                            className="size-[18px] shrink-0 accent-brand"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">
                              {d.payee || '(no description)'}
                              {d.duplicate && <span className="ml-1.5 rounded-lg bg-[#FCE7C3] px-1.5 py-0.5 text-[11px] font-semibold text-[#8A4B00]">Likely duplicate</span>}
                              {d.isCredit && !d.error && <span className="ml-1.5 rounded-lg bg-brand-tint px-1.5 py-0.5 text-[11px] font-semibold text-brand">Money in</span>}
                            </p>
                            {d.error ? (
                              <p className="text-xs text-danger">{d.error}, skipped</p>
                            ) : (
                              <p className="flex items-center gap-1 text-xs text-muted">
                                {d.date} ·
                                <select
                                  aria-label="Bucket"
                                  value={choices[d.key]?.bucketId ?? defaultBucket}
                                  onChange={(e) => setChoices({ ...choices, [d.key]: { ...choices[d.key], bucketId: e.target.value } })}
                                  className="max-w-[140px] bg-transparent text-xs"
                                >
                                  {state.buckets.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                                </select>
                              </p>
                            )}
                          </div>
                          {!d.error && <strong className={`shrink-0 ${d.isCredit ? 'text-brand' : ''}`}>{d.isCredit ? '+' : '−'}{formatMoney(d.amountCents, state.currency)}</strong>}
                        </li>
                      )
                    })}
                  </ul>
                  <p className="mt-2 text-xs text-muted">Money coming in (like paychecks) is unticked by default. Log paychecks with the + button so they get split.</p>
                </>
              )}

              <div className="mt-auto pt-6">
                <Button className="w-full" disabled={!mappingOk || selectedCount === 0} onClick={doImport}>
                  Import {selectedCount} transaction{selectedCount === 1 ? '' : 's'}
                </Button>
              </div>
            </>
          )}
        </>
      )}
    </Page>
  )
}
