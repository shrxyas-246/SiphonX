import { useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AdminTitle, axis, C, ChartPanel, MetricCard, Metrics, Panel, Segments, ShareBar, Tip } from '@/components/dashboard/kit'
import { CATEGORY_STATS, DAYS, MOST_RECOMMENDED, SIM_USERS, TOTAL_USERS, type Day } from '@/data/mockAdmin'
import { thumb, VIDEOS } from '@/data/mockVideos'
import { clock, compact, full, percent } from '@/lib/utils'

const sum = (d: Day[], f: (x: Day) => number) => d.reduce((s, x) => s + f(x), 0)
const events = (x: Day) => x.shown + x.plays + x.watching + x.liked + x.skipped

export default function Overview() {
  const [range, setRange] = useState<'7 days' | '30 days'>('30 days')
  const n = range === '7 days' ? 7 : 30
  const now = DAYS.slice(-n)
  const before = DAYS.slice(-2 * n, -n)
  const change = (f: (d: Day[]) => number) => f(now) / f(before) - 1
  const avgWatch = (d: Day[]) => sum(d, (x) => x.watchSeconds) / sum(d, (x) => x.plays)
  const avgActive = (d: Day[]) => sum(d, (x) => x.active) / d.length
  const against = `vs previous ${range}`
  return (
    <>
      <AdminTitle title="Overview" note="How people use SiphonX and what the recommender is showing them.">
        <Segments label="Period" value={range} options={['7 days', '30 days'] as const} onChange={setRange} />
      </AdminTitle>
      <Metrics className="sm:grid-cols-2 min-[72rem]:grid-cols-3">
        <MetricCard label="Total users" value={full(TOTAL_USERS)} against="simulated accounts" />
        <MetricCard label="Active users, daily average" value={full(Math.round(avgActive(now)))} change={change(avgActive)} against={against} />
        <MetricCard label="Total events" value={compact(sum(now, events))} change={change((d) => sum(d, events))} against={against} />
        <MetricCard label="Videos" value={full(VIDEOS.length)} against="in the catalogue" />
        <MetricCard label="Recommendations shown" value={compact(sum(now, (x) => x.shown))} change={change((d) => sum(d, (x) => x.shown))} against={against} />
        <MetricCard label="Average watch time" value={clock(avgWatch(now))} change={change(avgWatch)} against={against} />
      </Metrics>
      <div className="mt-5 grid gap-5 min-[72rem]:grid-cols-2">
        <ChartPanel title="Daily active users" head={['Day', 'Active users']} rows={now.map((d) => [d.date, d.active])}>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={now} margin={{ left: -14, right: 8, top: 6 }}>
              <CartesianGrid vertical={false} stroke={C.grid} />
              <XAxis dataKey="date" {...axis} minTickGap={36} tickMargin={8} />
              <YAxis {...axis} domain={[0, 400]} tickCount={5} />
              <Tooltip content={<Tip format={full} />} cursor={{ stroke: C.text, strokeWidth: 1 }} />
              <Area dataKey="active" name="Active users" stroke={C.violet} strokeWidth={2} fill={C.violet} fillOpacity={0.12} activeDot={{ r: 5, stroke: 'var(--panel)', strokeWidth: 2 }} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartPanel>
        <ChartPanel title="Events over time" note="Impressions are left out because they would hide the rest" legend={[['Watching', C.violet], ['Plays', C.cyan], ['Likes and saves', C.orange], ['Skips', C.pink]]}
          head={['Day', 'Watching', 'Plays', 'Likes and saves', 'Skips']} rows={now.map((d) => [d.date, full(d.watching), full(d.plays), full(d.liked), full(d.skipped)])}>
          <ResponsiveContainer width="100%" height={228}>
            <BarChart data={now} margin={{ left: -6, right: 8, top: 6 }} barCategoryGap="24%">
              <CartesianGrid vertical={false} stroke={C.grid} />
              <XAxis dataKey="date" {...axis} minTickGap={36} tickMargin={8} />
              <YAxis {...axis} domain={[0, 6000]} tickCount={4} tickFormatter={(v) => full(v)} />
              <Tooltip content={<Tip format={full} />} cursor={{ fill: 'var(--raised)', opacity: 0.6 }} />
              {([['watching', 'Watching', C.violet], ['plays', 'Plays', C.cyan], ['liked', 'Likes and saves', C.orange], ['skipped', 'Skips', C.pink]] as const).map(([k, name, c], i) => (
                <Bar key={k} dataKey={k} name={name} stackId="a" fill={c} stroke="var(--panel)" strokeWidth={1} maxBarSize={24} radius={i === 3 ? [4, 4, 0, 0] : 0} isAnimationActive={false} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
        <Panel title="Content engagement" note="Share of plays watched to the end, by category">
          <ul className="grid gap-3.5">
            {CATEGORY_STATS.map((c) => (
              <li key={c.category} className="grid grid-cols-[118px_minmax(0,1fr)_52px] items-center gap-3 text-[15px]">
                {c.category}<ShareBar value={c.finished / c.plays} label={`${percent(c.finished / c.plays, 0)} finished`} /><span className="text-right tabular-nums">{percent(c.finished / c.plays, 0)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Most recommended videos" note={`How many of ${SIM_USERS.length} sample users get each video in their top 10`}>
          <ul className="grid gap-3">
            {MOST_RECOMMENDED.map(({ video, users }) => (
              <li key={video.id} className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-3.5">
                <img src={thumb(video.id)} alt="" className="aspect-video w-full rounded-md object-cover" />
                <div className="min-w-0"><p className="truncate text-[15px]">{video.title}</p><p className="text-sm text-muted">{video.category}</p></div>
                <span className="text-[15px] tabular-nums">{users}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  )
}
