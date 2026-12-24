import { ClipboardCopy, Download, Pause, Play, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { AdminTitle, MetricCard, Metrics } from '@/components/dashboard/kit'
import { Button } from '@/components/ui/button'
import { Menu, MenuContent, MenuItem, MenuTrigger, Select } from '@/components/ui/controls'
import { simulatedEvent } from '@/data/mockAdmin'
import { getVideo } from '@/data/mockVideos'
import { cn, full } from '@/lib/utils'
import { EVENT_TYPES, useEvents, type EventType, type TrackedEvent } from '@/services/events'

const LABEL: Record<EventType, string> = { impression: 'Impression', click: 'Click', play: 'Play', watch_progress: 'Watch progress', completion: 'Completion', like: 'Like', dislike: 'Dislike', share: 'Share', save: 'Save', search: 'Search', skip: 'Skip' }
const TONE: Record<EventType, string> = {
  impression: 'text-muted', click: 'text-ink', play: 'text-ink', watch_progress: 'text-ink', search: 'text-ink',
  completion: 'text-good', like: 'text-good', save: 'text-good', share: 'text-good', dislike: 'text-bad', skip: 'text-warn',
}
const detail = (e: TrackedEvent) =>
  e.query ? `“${e.query}”` : e.watch_duration !== undefined ? `${e.watch_duration} s watched` : e.position ? `slot ${e.position}` : (e.surface?.replaceAll('_', ' ') ?? '')
const seedList = () => Array.from({ length: 26 }, (_, i) => simulatedEvent(Date.now() - i * 1400))
const HIDE_DOWNLOAD = !!import.meta.env.VITE_PREVIEW

export default function Events() {
  const mine = useEvents((s) => s.events)
  const [sim, setSim] = useState<TrackedEvent[]>(seedList)
  const [live, setLive] = useState(true)
  const [frozen, setFrozen] = useState<TrackedEvent[]>([])
  const [type, setType] = useState('')
  const [source, setSource] = useState('')
  const [user, setUser] = useState('')
  const [openId, setOpenId] = useState<string>()

  useEffect(() => {
    if (!live) return
    let id = 0
    const next = () => { id = window.setTimeout(() => { setSim((s) => [simulatedEvent(), ...s].slice(0, 400)); next() }, 350 + Math.random() * 1500) }
    next()
    return () => clearTimeout(id)
  }, [live])

  const all = useMemo(() => (live ? [...mine, ...sim].sort((a, b) => b.timestamp.localeCompare(a.timestamp)) : frozen), [mine, sim, live, frozen])
  const rows = all.filter((e) => (!type || e.event_type === type) && (!source || (source === 'you') !== e.event_id.startsWith('sim_')) && e.user_id.toLowerCase().includes(user.trim().toLowerCase()))
  const csv = () => {
    const head = ['event_id', 'user_id', 'event_type', 'content_id', 'watch_duration', 'progress', 'position', 'surface', 'query', 'timestamp'] as const
    return [head.join(','), ...rows.map((e) => head.map((h) => `"${String(e[h] ?? '').replaceAll('"', '""')}"`).join(','))].join('\n')
  }
  const last = all.filter((e) => Date.now() - Date.parse(e.timestamp) < 60_000).length
  return (
    <>
      <AdminTitle title="Event stream" note="Your own clicks in the app appear here as they happen, mixed with simulated users.">
        <Button size="sm" variant={live ? 'outline' : 'primary'} onClick={() => { if (live) setFrozen(all); setLive(!live) }}>{live ? <Pause /> : <Play />}{live ? 'Pause' : 'Resume'}</Button>
        <Button size="sm" variant="outline" onClick={() => { setSim(seedList()); setLive(true) }}><RefreshCw /> Refresh</Button>
        <Menu>
          <MenuTrigger asChild><Button size="sm" variant="outline"><Download /> Export</Button></MenuTrigger>
          <MenuContent>
            {!HIDE_DOWNLOAD && <MenuItem onSelect={() => {
              const a = document.createElement('a')
              a.href = URL.createObjectURL(new Blob([csv()], { type: 'text/csv' }))
              a.download = 'siphonx-events.csv'
              a.click()
              setTimeout(() => URL.revokeObjectURL(a.href), 1000)
            }}><Download /> Download CSV</MenuItem>}
            <MenuItem onSelect={() => navigator.clipboard.writeText(csv()).then(() => toast(`Copied ${rows.length} events`), () => toast('The browser blocked copying'))}><ClipboardCopy /> Copy as CSV</MenuItem>
          </MenuContent>
        </Menu>
      </AdminTitle>
      <Metrics className="grid-cols-1 sm:grid-cols-3">
        <MetricCard label="Last 60 seconds" value={full(last)} against={live ? 'events, updating live' : 'events, paused'} />
        <MetricCard label="From your session" value={full(mine.length)} against="kept in this browser" />
        <MetricCard label="Simulated" value={full(sim.length)} against="not real Kafka data" />
      </Metrics>
      <div className="mt-5 rounded-xl border border-line bg-panel">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <Select label="Event type" value={type} onChange={(e) => setType(e.target.value)}><option value="">All event types</option>{EVENT_TYPES.map((t) => <option key={t} value={t}>{LABEL[t]}</option>)}</Select>
          <Select label="Source" value={source} onChange={(e) => setSource(e.target.value)}><option value="">All sources</option><option value="you">Your session</option><option value="sim">Simulated</option></Select>
          <input id="event-user" value={user} onChange={(e) => setUser(e.target.value)} placeholder="Search user ID" aria-label="Search user ID" className="h-10 w-44 grow rounded-xl border border-line bg-bg px-3.5 text-base placeholder:text-faint sm:grow-0" />
          <p className="ml-auto pr-1 text-sm text-muted" aria-live="off">{full(rows.length)} events</p>
        </div>
        <div className="max-h-[560px] overflow-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead><tr className="text-left text-muted">{['Time', 'User', 'Event', 'Video', 'Detail', 'Source'].map((h) => <th key={h} scope="col" className="sticky top-0 z-10 border-b border-line bg-panel px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {rows.slice(0, 120).map((e) => {
                const you = !e.event_id.startsWith('sim_')
                const open = openId === e.event_id
                return [
                  <tr key={e.event_id} onClick={() => setOpenId(open ? undefined : e.event_id)} className={cn('cursor-pointer border-b border-line hover:bg-raised/60', you && 'bg-violet/10')}>
                    <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-muted"><button type="button" aria-expanded={open} aria-label="Show event details">{new Date(e.timestamp).toLocaleTimeString('en-GB')}</button></td>
                    <td className="px-4 py-2.5 font-mono text-[13px]">{e.user_id}</td>
                    <td className={cn('whitespace-nowrap px-4 py-2.5 font-medium', TONE[e.event_type])}>{LABEL[e.event_type]}</td>
                    <td className="max-w-64 truncate px-4 py-2.5" title={e.content_id}>{e.content_id ? (getVideo(e.content_id)?.title ?? e.content_id) : ''}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-muted">{detail(e)}</td>
                    <td className="whitespace-nowrap px-4 py-2.5">{you ? 'Your session' : <span className="text-muted">Simulated</span>}</td>
                  </tr>,
                  open && <tr key={`${e.event_id}-json`} className="border-b border-line bg-bg"><td colSpan={6} className="px-4 py-3"><pre className="overflow-x-auto font-mono text-[13px] leading-relaxed">{JSON.stringify(e, null, 2)}</pre></td></tr>,
                ]
              })}
            </tbody>
          </table>
          {!rows.length && <p className="px-4 py-14 text-center text-[15px] text-muted">{source === 'you' ? 'No events from you yet. Open the app, watch something, then come back.' : 'No events match these filters.'}</p>}
        </div>
      </div>
    </>
  )
}
