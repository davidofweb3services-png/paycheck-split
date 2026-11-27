import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { BackIcon, ChartIcon, CloseIcon, HomeIcon, ListIcon, PlusIcon, SettingsIcon } from './icons'
import type { Bucket } from '../lib/types'

export function Page({ children, nav = false }: { children: ReactNode; nav?: boolean }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <main className={`flex flex-1 flex-col px-5 pt-4 ${nav ? 'pb-28' : 'pb-6'}`}>{children}</main>
      {nav && <BottomNav />}
    </div>
  )
}

export function TopBar({ title, back = '/', close = false, right }: { title?: string; back?: string; close?: boolean; right?: ReactNode }) {
  return (
    <div className="-ml-3 flex min-h-11 items-center gap-1">
      <Link to={back} aria-label={close ? 'Close' : 'Back'} className="flex size-11 items-center justify-center rounded-full hover:bg-black/5">
        {close ? <CloseIcon /> : <BackIcon />}
      </Link>
      {title && <h1 className="font-display text-xl font-semibold">{title}</h1>}
      <div className="ml-auto">{right}</div>
    </div>
  )
}

function NavItem({ to, label, icon }: { to: string; label: string; icon: ReactNode }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        `flex min-w-14 flex-col items-center gap-0.5 text-[11px] ${isActive ? 'font-semibold text-brand' : 'text-muted'}`
      }
    >
      {icon}
      {label}
    </NavLink>
  )
}

export function BottomNav() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex h-[72px] max-w-md items-center justify-around">
        <NavItem to="/" label="Home" icon={<HomeIcon />} />
        <NavItem to="/reports" label="Reports" icon={<ChartIcon />} />
        <Link
          to="/add?type=income"
          aria-label="Add transaction"
          className="-mt-7 flex size-14 items-center justify-center rounded-full bg-brand text-white shadow-[0_4px_12px_rgba(15,118,110,0.35)] hover:bg-brand-dark"
        >
          <PlusIcon size={26} strokeWidth={2.4} />
        </Link>
        <NavItem to="/activity" label="Activity" icon={<ListIcon />} />
        <NavItem to="/settings" label="Settings" icon={<SettingsIcon />} />
      </div>
    </nav>
  )
}

export function Button({ variant = 'primary', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'outline' | 'danger' }) {
  const styles = {
    primary: 'h-13 rounded-2xl bg-brand px-5 text-base font-semibold text-white hover:bg-brand-dark disabled:bg-[#C9CCC5] disabled:text-muted',
    ghost: 'h-11 px-3 text-sm font-semibold text-brand hover:underline',
    outline: 'h-12 rounded-2xl border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-black/[0.03]',
    danger: 'h-12 rounded-2xl border border-[#F1B5B5] bg-white px-4 text-sm font-semibold text-danger hover:bg-red-50',
  }[variant]
  return <button className={`${styles} ${className}`} {...rest} />
}

export function ButtonLink({ to, children, className = '' }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={`flex h-13 items-center justify-center rounded-2xl bg-brand px-5 text-base font-semibold text-white hover:bg-brand-dark ${className}`}>
      {children}
    </Link>
  )
}

export function Field({ label, className = '', ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={`block rounded-xl border border-line bg-white px-3 py-2 text-xs text-muted focus-within:border-brand ${className}`}>
      {label}
      <input className="mt-0.5 block w-full border-0 bg-transparent p-0 text-[15px] font-medium text-ink outline-none" {...rest} />
    </label>
  )
}

export function Dot({ color, size = 10 }: { color: string; size?: number }) {
  return <span className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: color }} />
}

export function Progress({ value, color }: { value: number; color: string }) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className="h-1.5 flex-1 rounded-full bg-soft" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}

export function SplitBar({ buckets }: { buckets: Pick<Bucket, 'id' | 'percentBp' | 'color'>[] }) {
  return (
    <div className="flex h-2.5 overflow-hidden rounded-full bg-soft" aria-hidden="true">
      {buckets.map((b) => (
        <span key={b.id} style={{ width: `${b.percentBp / 100}%`, background: b.color }} />
      ))}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-soft bg-white ${className}`}>{children}</div>
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-5 flex items-baseline justify-between">
      <h2 className="font-display text-base font-semibold">{children}</h2>
      {action}
    </div>
  )
}
