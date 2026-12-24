import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...c: ClassValue[]) => twMerge(clsx(c))

export const compact = (n: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
export const full = (n: number) => new Intl.NumberFormat('en').format(n)
export const percent = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`

/** 754 -> "12:34" */
export function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}

/** 754 -> "13 min" */
export const minutes = (seconds: number) => (seconds < 90 ? `${Math.round(seconds)} sec` : `${Math.round(seconds / 60)} min`)

export const daysAgo = (d: number) =>
  d < 1 ? 'Today' : d === 1 ? 'Yesterday' : d < 7 ? `${d} days ago` : d < 30 ? plural(Math.floor(d / 7), 'week') : plural(Math.floor(d / 30), 'month')
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'} ago`

export function dayLabel(iso: string) {
  const d = new Date(iso)
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((start(new Date()) - start(d)) / 86_400_000)
  if (diff <= 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** Same, for the middle of a sentence: "today", "yesterday", "Friday 18 December". */
export const dayInline = (iso: string) => dayLabel(iso).replace(/^(Today|Yesterday)$/, (w) => w.toLowerCase())

export const prefersCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm')
