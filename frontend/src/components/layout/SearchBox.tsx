import { Clock3, Search, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { VIDEOS } from '@/data/mockVideos'
import { cn } from '@/lib/utils'
import { searchVideos } from '@/services/recommendation'
import { useUser } from '@/store/userStore'

const TAGS = [...new Set(VIDEOS.flatMap((v) => v.tags))].map((t) => t.replaceAll('-', ' '))

/** Search input with recent searches and suggestions. Arrow keys work. */
export function SearchBox({ initial = '', autoFocus, large }: { initial?: string; autoFocus?: boolean; large?: boolean }) {
  const [q, setQ] = useState(initial)
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(-1)
  const box = useRef<HTMLFormElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  const go = useNavigate()
  const { searches, removeSearch } = useUser()
  useEffect(() => setQ(initial), [initial])
  useEffect(() => {
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    addEventListener('pointerdown', close)
    return () => removeEventListener('pointerdown', close)
  }, [])

  const list = useMemo(() => {
    const k = q.trim().toLowerCase()
    if (!k) return searches.slice(0, 6).map((text) => ({ text, recent: true }))
    const tags = TAGS.filter((t) => t.includes(k)).slice(0, 3)
    const titles = searchVideos(k).slice(0, 5).map((v) => v.title)
    return [...tags, ...titles].map((text) => ({ text, recent: false }))
  }, [q, searches])

  const run = (text: string) => {
    const k = text.trim()
    if (!k) return
    setQ(k)
    setOpen(false)
    setAt(-1)
    input.current?.blur()
    go(`/search?q=${encodeURIComponent(k)}`)
  }

  return (
    <form
      ref={box}
      role="search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault()
        run(at >= 0 && list[at] ? list[at].text : q)
      }}
    >
      <Search size={large ? 22 : 18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
      <input
        ref={input}
        id={large ? 'search-page' : 'search-top'}
        type="text"
        inputMode="search"
        autoFocus={autoFocus}
        value={q}
        placeholder="Search videos, topics or creators"
        aria-label="Search"
        role="combobox"
        aria-expanded={open && list.length > 0}
        aria-controls={id}
        aria-activedescendant={at >= 0 ? `${id}-${at}` : undefined}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
          setAt(-1)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(list.length - 1, a + 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(-1, a - 1)) }
          if (e.key === 'Escape') setOpen(false)
        }}
        className={cn('w-full border border-line bg-panel text-base text-ink placeholder:text-faint', large ? 'h-14 rounded-2xl pl-13 pr-12 text-lg' : 'h-11 rounded-full pl-11 pr-11')}
      />
      {q && (
        <button type="button" aria-label="Clear search" onClick={() => { setQ(''); input.current?.focus() }} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-raised hover:text-ink">
          <X size={16} />
        </button>
      )}
      {open && list.length > 0 && (
        <ul id={id} role="listbox" aria-label="Suggestions" className="absolute inset-x-0 top-full z-50 mt-2 rounded-2xl border border-line bg-panel p-1.5 shadow-2xl shadow-black/40">
          {list.map((s, i) => (
            <li key={s.text} id={`${id}-${i}`} role="option" aria-selected={i === at} className={cn('flex items-center rounded-xl', i === at && 'bg-raised')} onPointerEnter={() => setAt(i)}>
              <button type="button" tabIndex={-1} onClick={() => run(s.text)} className="flex min-h-11 grow items-center gap-3 px-3 text-left text-[15px]">
                {s.recent ? <Clock3 size={16} className="shrink-0 text-muted" /> : <Search size={16} className="shrink-0 text-muted" />}
                <span className="line-clamp-1">{s.text}</span>
              </button>
              {s.recent && (
                <button type="button" tabIndex={-1} aria-label={`Remove ${s.text} from recent searches`} onClick={() => removeSearch(s.text)} className="mr-1 grid size-9 place-items-center rounded-lg text-muted hover:text-ink"><X size={15} /></button>
              )}
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
