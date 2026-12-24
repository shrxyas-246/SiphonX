import { cn } from '@/lib/utils'

export function Avatar({ name, className }: { name: string; className?: string }) {
  const hue = [...name].reduce((s, c) => s + c.charCodeAt(0) * 7, 0) % 90
  return (
    <span aria-hidden className={cn('grid size-10 shrink-0 place-items-center rounded-full text-[15px] font-semibold text-white', className)} style={{ background: `linear-gradient(140deg, oklch(0.58 0.2 ${255 + hue / 2}), oklch(0.5 0.17 ${210 + hue / 2}))` }}>
      {name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
    </span>
  )
}
