import { cn } from '@/lib/utils'

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#6d4aff" />
        <path d="M6.5 9.5C11 9.5 12 16 16 16M6.5 22.5C11 22.5 12 16 16 16" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M17.5 11.2 26 16l-8.5 4.8z" fill="#3ddcf5" />
      </svg>
      {!compact && <span className="text-[19px] font-semibold tracking-tight">SiphonX</span>}
    </span>
  )
}
