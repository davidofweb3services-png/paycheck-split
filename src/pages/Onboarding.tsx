import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Page, SplitBar } from '../components/ui'
import { TEMPLATES } from '../lib/defaults'
import { formatPercent } from '../lib/money'
import { useDispatch } from '../lib/store'

export default function Onboarding() {
  const [picked, setPicked] = useState('six')
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const go = (customize: boolean) => {
    dispatch({ type: 'applyTemplate', templateId: picked })
    if (customize) {
      navigate('/buckets?onboarding=1')
    } else {
      dispatch({ type: 'finishOnboarding' })
      navigate('/')
    }
  }

  return (
    <Page>
      <div className="flex gap-1.5" aria-hidden="true">
        <span className="h-1 flex-1 rounded bg-brand" />
        <span className="h-1 flex-1 rounded bg-[#DADAD3]" />
      </div>
      <p className="mt-6 text-sm font-semibold text-brand">Paycheck Split</p>
      <h1 className="mt-1 font-display text-[26px] font-bold leading-tight">How should each paycheck be split?</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Pick a starting point. You can rename buckets and change percentages any time. Your data stays on this device.
      </p>

      <fieldset className="mt-5 flex flex-col gap-3">
        <legend className="sr-only">Split template</legend>
        {TEMPLATES.map((t) => {
          const selected = picked === t.id
          const buckets = t.buckets.map((b, i) => ({ ...b, id: String(i) }))
          return (
            <label
              key={t.id}
              className={`block cursor-pointer rounded-2xl bg-white p-3.5 ${selected ? 'border-2 border-brand' : 'border border-line'}`}
            >
              <div className="flex items-center gap-2.5">
                <input type="radio" name="tpl" checked={selected} onChange={() => setPicked(t.id)} className="size-5 accent-brand" />
                <span className="text-[15px] font-semibold">{t.name}</span>
                {t.id === 'six' && (
                  <span className="ml-auto rounded-full bg-brand-tint px-2 py-0.5 text-[11px] font-semibold text-brand">Recommended</span>
                )}
              </div>
              {t.id !== 'blank' ? (
                <>
                  <div className="mt-3">
                    <SplitBar buckets={buckets} />
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-body">
                    {t.buckets.map((b) => (
                      <span key={b.name}>
                        {b.name} {formatPercent(b.percentBp)}
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <p className="ml-7.5 mt-1.5 text-xs text-body">One bucket to start; add your own next</p>
              )}
            </label>
          )
        })}
      </fieldset>

      <div className="mt-auto flex flex-col gap-1 pt-6">
        <Button onClick={() => go(false)}>Continue</Button>
        <Button variant="ghost" onClick={() => go(true)}>
          Customize first
        </Button>
      </div>
    </Page>
  )
}
