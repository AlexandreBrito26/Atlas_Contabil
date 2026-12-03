import type { ReactNode } from 'react'

export function Num({ label, value, onChange, step = 0.01, suffix }: { label: string; value: number; onChange: (n: number) => void; step?: number; suffix?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="num">
        <input type="number" inputMode="decimal" step={step} min={0} value={Number.isFinite(value) ? value : 0}
          onChange={(e) => { const n = parseFloat(e.target.value); onChange(Number.isFinite(n) && n >= 0 ? n : 0) }} />
        {suffix && <em>{suffix}</em>}
      </div>
    </label>
  )
}

export function Text({ label, value, onChange, type = 'text', placeholder }: { label: string; value: string; onChange: (s: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

export function Select<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}

export function Card({ title, children, actions }: { title?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="card">
      {(title || actions) && <header>{title && <h3>{title}</h3>}{actions}</header>}
      {children}
    </section>
  )
}

export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: 'good' | 'warn' | 'bad' }) {
  return (
    <div className={`stat ${tone ?? ''}`}>
      <span>{label}</span>
      <b>{value}</b>
      {hint && <small>{hint}</small>}
    </div>
  )
}

export function Badge({ children, kind }: { children: ReactNode; kind: string }) {
  return <span className={`badge ${kind}`}>{children}</span>
}
