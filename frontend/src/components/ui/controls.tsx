import { ChevronDown, X } from 'lucide-react'
import { Dialog as D, DropdownMenu as M, Slider as SL, Switch as SW } from 'radix-ui'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Switch(p: ComponentProps<typeof SW.Root>) {
  return (
    <SW.Root {...p} className="relative h-7 w-12 shrink-0 rounded-full bg-[color-mix(in_oklab,var(--raised),var(--ink)_18%)] transition-colors data-[state=checked]:bg-violet">
      <SW.Thumb className="block size-5 translate-x-1 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-6" />
    </SW.Root>
  )
}

export function Slider({ className, label, ...p }: ComponentProps<typeof SL.Root> & { label: string }) {
  return (
    <SL.Root {...p} className={cn('relative flex h-6 w-full touch-none select-none items-center', className)}>
      <SL.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-white/25">
        <SL.Range className="absolute h-full rounded-full bg-violet-hi" />
      </SL.Track>
      <SL.Thumb aria-label={label} className="block size-4 rounded-full bg-white shadow-md outline-offset-4" />
    </SL.Root>
  )
}

export const Menu = M.Root
export const MenuTrigger = M.Trigger
export function MenuContent({ className, ...p }: ComponentProps<typeof M.Content>) {
  return (
    <M.Portal>
      <M.Content sideOffset={8} align="end" collisionPadding={12} {...p} className={cn('z-50 min-w-52 rounded-2xl border border-line bg-panel p-1.5 text-ink shadow-2xl shadow-black/40', className)} />
    </M.Portal>
  )
}
const item = 'flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 text-[15px] outline-none data-[highlighted]:bg-raised [&_svg]:size-[18px] [&_svg]:text-muted'
export function MenuItem({ className, ...p }: ComponentProps<typeof M.Item>) {
  return <M.Item {...p} className={cn(item, className)} />
}
export const MenuLine = () => <M.Separator className="my-1.5 h-px bg-line" />

export function Dialog({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children: ReactNode }) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <D.Content {...(description ? {} : { 'aria-describedby': undefined })} className="fixed left-1/2 top-1/2 z-50 max-h-[88vh] w-[min(92vw,460px)] -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-3xl border border-line bg-panel p-6 text-ink shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <D.Title className="text-xl font-semibold">{title}</D.Title>
            <D.Close aria-label="Close" className="-mr-2 -mt-1 grid size-9 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink"><X size={18} /></D.Close>
          </div>
          {description && <D.Description className="mt-2 text-[15px] text-muted">{description}</D.Description>}
          <div className="mt-5">{children}</div>
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}

export function Select({ label, className, children, ...p }: ComponentProps<'select'> & { label: string }) {
  return (
    <span className={cn('relative inline-flex', className)}>
      <select aria-label={label} {...p} className="h-10 w-full appearance-none rounded-xl border border-line bg-panel pl-3.5 pr-9 text-[15px] text-ink">{children}</select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
    </span>
  )
}

export function Chip({ on, className, ...p }: ComponentProps<'button'> & { on: boolean }) {
  return (
    <button type="button" aria-pressed={on} {...p} className={cn('h-10 shrink-0 rounded-full border px-4 text-[15px] transition-colors', on ? 'border-transparent bg-ink text-bg' : 'border-line text-muted hover:bg-raised hover:text-ink', className)} />
  )
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-3xl border border-dashed border-line px-6 py-16 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1.5 max-w-sm text-[15px] text-muted">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
