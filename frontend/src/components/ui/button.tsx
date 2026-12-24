import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export const button = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors disabled:opacity-50 [&_svg]:size-[18px] [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-violet text-white hover:bg-violet-hi',
        solid: 'bg-ink text-bg hover:opacity-90',
        soft: 'bg-raised text-ink hover:bg-[color-mix(in_oklab,var(--raised),var(--ink)_9%)]',
        outline: 'border border-line bg-transparent text-ink hover:bg-raised',
        ghost: 'text-muted hover:bg-raised hover:text-ink',
        danger: 'border border-bad/40 text-bad hover:bg-bad/10',
      },
      size: { md: 'h-10 rounded-xl px-4 text-[15px]', lg: 'h-12 rounded-2xl px-6 text-base', sm: 'h-9 rounded-lg px-3 text-sm', icon: 'size-10 rounded-xl', round: 'size-11 rounded-full' },
    },
    defaultVariants: { variant: 'soft', size: 'md' },
  },
)

export function Button({ className, variant, size, ...p }: ComponentProps<'button'> & VariantProps<typeof button>) {
  return <button type="button" className={cn(button({ variant, size }), className)} {...p} />
}
