import { ArrowDownRight, ArrowUpRight, ChartColumn, Table2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Chart colours, checked for colour-blind safety on the dark and light panels. */
export const C = { violet: 'var(--c1)', cyan: 'var(--c2)', orange: 'var(--c3)', pink: 'var(--c4)', grid: 'var(--line)', text: 'var(--muted)' }

export function Panel({ title, note, action, className, children }: { title?: string; note?: string; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn('min-w-0 rounded-xl border border-line bg-panel p-5', className)}>
      {title && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="font-semibold">{title}</h2>{note && <p className="mt-0.5 text-sm text-muted">{note}</p>}</div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** A chart with a switch to read the same numbers as a table. */
export function ChartPanel({ title, note, head, rows, legend, className, children }: { title: string; note?: string; head: string[]; rows: (string | number)[][]; legend?: [string, string][]; className?: string; children: ReactNode }) {
  const [table, setTable] = useState(false)
  return (
    <Panel title={title} note={note} className={className} action={
      <button type="button" aria-pressed={table} onClick={() => setTable(!table)} aria-label={table ? `Show ${title} as a chart` : `Show ${title} as a table`} title={table ? 'Show chart' : 'Show table'} className="-mr-1.5 -mt-1 grid size-9 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink">{table ? <ChartColumn size={17} /> : <Table2 size={17} />}</button>
    }>
      {legend && !table && <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">{legend.map(([n, c]) => <li key={n} className="flex items-center gap-2"><span className="size-2.5 rounded-[3px]" style={{ background: c }} />{n}</li>)}</ul>}
      {table ? <div className="max-h-72 overflow-auto"><DataTable head={head} rows={rows} /></div> : children}
    </Panel>
  )
}

export function DataTable({ head, rows, left = 1, wide }: { head: string[]; rows: ReactNode[][]; left?: number; wide?: boolean }) {
  return (
    <table className={cn('w-full border-collapse text-sm', wide && 'min-w-[600px]')}>
      <thead><tr>{head.map((h, i) => <th key={h} scope="col" className={cn('sticky top-0 whitespace-nowrap border-b border-line bg-panel px-3 py-2.5 font-medium text-muted first:pl-0 last:pr-0', i < left ? 'text-left' : 'text-right')}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, k) => <tr key={k} className="border-b border-line last:border-0">{r.map((c, i) => <td key={i} className={cn('px-3 py-2.5 first:pl-0 last:pr-0', i < left ? 'text-left' : 'text-right tabular-nums')}>{c}</td>)}</tr>)}</tbody>
    </table>
  )
}

export function MetricCard({ label, value, change, against }: { label: string; value: string; change?: number; against?: string }) {
  const up = (change ?? 0) >= 0
  return (
    <div className="bg-panel p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1.5 text-[28px] font-semibold leading-none tracking-tight">{value}</p>
      <p className="mt-2.5 flex items-center gap-1 text-sm text-muted">
        {change === undefined ? against : <><span className={cn('flex items-center font-medium', up ? 'text-good' : 'text-bad')}>{up ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}{Math.abs(change * 100).toFixed(1)}%</span> {against}</>}
      </p>
    </div>
  )
}

export const Metrics = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn('grid gap-px overflow-hidden rounded-xl border border-line bg-line', className)}>{children}</div>

export function Tip({ active, payload, label, format = String }: { active?: boolean; payload?: { name?: string; value?: number | string; color?: string; fill?: string; dataKey?: string }[]; label?: string | number; format?: (n: number, name?: string) => string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink shadow-xl">
      {label !== undefined && <p className="mb-1 font-medium">{label}</p>}
      {payload.map((p) => <p key={p.name ?? p.dataKey} className="flex items-center gap-2"><span className="size-2 rounded-[2px]" style={{ background: p.color ?? p.fill }} /><span className="text-muted">{p.name}</span><span className="ml-auto pl-4 tabular-nums">{format(Number(p.value), p.name)}</span></p>)}
    </div>
  )
}
export const axis = { stroke: 'transparent', tick: { fill: 'var(--muted)', fontSize: 13 }, tickLine: false, axisLine: false } as const

export function AdminTitle({ title, note, children }: { title: string; note: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-2xl font-semibold tracking-tight">{title}</h1><p className="mt-1 max-w-[70ch] text-[15px] text-muted">{note}</p></div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function Segments<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-lg border border-line bg-panel p-1">
      {options.map((o) => <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)} className={cn('h-8 rounded-md px-3 text-sm font-medium', o === value ? 'bg-raised text-ink' : 'text-muted hover:text-ink')}>{o}</button>)}
    </div>
  )
}

export function ShareBar({ value, color = C.violet, label }: { value: number; color?: string; label?: string }) {
  return <span role="img" aria-label={label} className="block h-2 w-full overflow-hidden rounded-full bg-raised"><span className="block h-full rounded-full" style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, background: color }} /></span>
}
