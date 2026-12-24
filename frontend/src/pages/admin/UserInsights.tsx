import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AdminTitle, axis, C, ChartPanel, MetricCard, Metrics, Panel, ShareBar, Tip } from '@/components/dashboard/kit'
import { DAYS, SIM_USERS } from '@/data/mockAdmin'
import { getVideo, thumb } from '@/data/mockVideos'
import { clock, cn } from '@/lib/utils'
import { categoryTaste } from '@/services/recommendation'

export default function UserInsights() {
  const [q, setQ] = useState('')
  const [id, setId] = useState(SIM_USERS[0].id)
  const u = SIM_USERS.find((x) => x.id === id)!
  const found = SIM_USERS.filter((x) => `${x.id} ${x.name}`.toLowerCase().includes(q.trim().toLowerCase()))
  const taste = useMemo(() => categoryTaste(u.taste), [u])
  const watched = u.taste.history.map((h) => ({ ...h, video: getVideo(h.id)! }))
  const avg = watched.reduce((s, h) => s + h.video.duration * h.share, 0) / watched.length
  const days = u.minutesPerDay.map((m, i) => ({ date: DAYS[DAYS.length - 14 + i].date, minutes: m }))
  return (
    <>
      <AdminTitle title="User insights" note="Look up one simulated user and see what the recommender knows about them." />
      <div className="grid gap-5 min-[62.5rem]:grid-cols-[260px_minmax(0,1fr)]">
        <Panel className="self-start p-3">
          <label className="relative block"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input id="user-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search user ID or name" aria-label="Search user ID or name" className="h-10 w-full rounded-lg border border-line bg-bg pl-9 pr-3 text-base placeholder:text-faint" /></label>
          <ul className="mt-2 max-h-52 overflow-auto min-[62.5rem]:max-h-[690px]">
            {found.map((x) => <li key={x.id}><button type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)} className={cn('w-full rounded-lg px-3 py-2 text-left', x.id === id ? 'bg-raised' : 'hover:bg-raised/60')}><span className="block font-mono text-[13px]">{x.id}</span><span className="text-sm text-muted">{x.name}</span></button></li>)}
            {!found.length && <li className="px-3 py-6 text-sm text-muted">No user matches “{q}”.</li>}
          </ul>
        </Panel>
        <div className="grid min-w-0 content-start gap-5">
          <Metrics className="grid-cols-2 min-[78rem]:grid-cols-4">
            <MetricCard label="Videos watched" value={String(watched.length)} against={`${watched.filter((h) => h.share >= 0.9).length} finished`} />
            <MetricCard label="Average watch" value={clock(avg)} against="per video" />
            <MetricCard label="Liked" value={String(u.taste.liked.length)} against={`${u.taste.saved.length} saved`} />
            <MetricCard label="Visits" value={String(u.sessionsPerWeek)} against="per week" />
          </Metrics>
          <div className="grid gap-5 min-[78rem]:grid-cols-2">
            <ChartPanel title="Minutes watched per day" note="Last 14 days" head={['Day', 'Minutes']} rows={days.map((d) => [d.date, d.minutes])}>
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={days} margin={{ left: -22, right: 4, top: 6 }}>
                  <CartesianGrid vertical={false} stroke={C.grid} />
                  <XAxis dataKey="date" {...axis} minTickGap={28} tickMargin={8} /><YAxis {...axis} />
                  <Tooltip content={<Tip format={(n) => `${n} min`} />} cursor={{ fill: 'var(--raised)', opacity: 0.6 }} />
                  <Bar dataKey="minutes" name="Watched" fill={C.violet} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>
            <Panel title="Preferred categories" note="Relative to their strongest one">
              <ul className="grid gap-3">{taste.map((t) => <li key={t.category} className="grid grid-cols-[118px_minmax(0,1fr)_44px] items-center gap-3 text-[15px]">{t.category}<ShareBar value={t.share} label={`${Math.round(t.share * 100)}%`} /><span className="text-right tabular-nums text-muted">{Math.round(t.share * 100)}%</span></li>)}</ul>
            </Panel>
          </div>
          <Panel title="Watch history">
            <ul className="grid gap-x-8 min-[78rem]:grid-cols-2">
              {watched.map((h) => (
                <li key={h.id} className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-3.5 border-b border-line py-3">
                  <img src={thumb(h.id)} alt="" className="aspect-video w-full rounded-md object-cover" />
                  <div className="min-w-0"><p className="truncate text-[15px]">{h.video.title}</p><p className="text-sm text-muted">{h.video.category}{u.taste.liked.includes(h.id) ? ', liked' : u.taste.disliked.includes(h.id) ? ', disliked' : ''}</p></div>
                  <span className="text-sm tabular-nums text-muted">{h.share >= 0.9 ? 'Finished' : `${Math.round(h.share * 100)}%`}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  )
}
