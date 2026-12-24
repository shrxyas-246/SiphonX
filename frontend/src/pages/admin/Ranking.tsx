import { ArrowDown, ArrowUp, Minus, Play } from 'lucide-react'
import { useState } from 'react'
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import { AdminTitle, axis, C, Panel, Segments, ShareBar } from '@/components/dashboard/kit'
import { UserPicker, usePerson } from '@/components/dashboard/UserPicker'
import { Button } from '@/components/ui/button'
import { thumb } from '@/data/mockVideos'
import { cn } from '@/lib/utils'
import { rank, RANK_WEIGHTS, retrieve, type Ranked, type TasteInput } from '@/services/recommendation'

function run(taste: TasteInput) {
  const list = rank(taste, retrieve(taste))
  const before = new Map([...list].sort((a, b) => b.retrieval - a.retrieval).map((r, i) => [r.video.id, i + 1]))
  return list.map((r, i) => ({ ...r, position: i + 1, was: before.get(r.video.id)! }))
}
type Row = Ranked & { position: number; was: number }
const FORMULA = [['Topic match', RANK_WEIGHTS.topic], ['Chosen interest', RANK_WEIGHTS.interest], ['Popularity', RANK_WEIGHTS.popular], ['Freshness', RANK_WEIGHTS.fresh], ['Already started', RANK_WEIGHTS.seen]] as const

const Move = ({ r }: { r: Row }) => {
  const d = r.was - r.position
  return <span className={cn('inline-flex items-center gap-1 tabular-nums', d > 0 ? 'text-good' : d < 0 ? 'text-bad' : 'text-muted')}>{d > 0 ? <ArrowUp size={14} /> : d < 0 ? <ArrowDown size={14} /> : <Minus size={14} />}{d ? Math.abs(d) : 'same'}</span>
}

function Dot({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const r = payload?.[0]?.payload
  return active && r ? <div className="max-w-64 rounded-lg border border-line bg-bg px-3 py-2 text-sm shadow-xl"><p className="font-medium">{r.video.title}</p><p className="mt-1 text-muted">Retrieval {r.retrieval.toFixed(3)}</p><p className="text-muted">Ranking {r.score.toFixed(3)}, position {r.position}</p></div> : null
}

export default function Ranking() {
  const [id, setId] = useState('you')
  const person = usePerson(id)
  const [result, setResult] = useState(() => ({ rows: run(person.taste), person }))
  const [view, setView] = useState<'List' | 'Compare scores'>('List')
  const [picked, setPicked] = useState(result.rows[0]?.video.id)
  const detail = result.rows.find((r) => r.video.id === picked) ?? result.rows[0]
  const biggest = Math.max(...result.rows.flatMap((r) => r.parts.map((p) => Math.abs(p.value))), 0.01)
  const stale = result.person.id !== person.id
  return (
    <>
      <AdminTitle title="Ranking" note="Stage 2. Give every candidate a score for one user and put them in order. This is a weighted sum in your browser, not a trained model.">
        <UserPicker value={id} onChange={setId} />
        <Button variant="primary" onClick={() => { const rows = run(person.taste); setResult({ rows, person }); setPicked(rows[0]?.video.id) }}><Play fill="currentColor" /> Run ranking</Button>
      </AdminTitle>
      {stale && <p className="mb-4 rounded-xl border border-line bg-panel px-4 py-3 text-[15px]">Results below are for {result.person.id}. Press “Run ranking” to see {person.id}.</p>}
      <div className="grid gap-5 min-[72rem]:grid-cols-[minmax(0,1fr)_360px]">
        <Panel title={`Ranked for ${result.person.id}`} note={`${result.rows.length} candidates. Pick one to see why it scored that way`} action={<Segments label="View" value={view} options={['List', 'Compare scores'] as const} onChange={setView} />}>
          {view === 'List' ? (
            <div className="max-h-[780px] overflow-auto">
              <table className="w-full min-w-[560px] border-collapse text-sm">
                <thead><tr className="text-muted">{['#', 'Video', 'Retrieval', 'Ranking', 'Moved'].map((h, i) => <th key={h} scope="col" className={cn('sticky top-0 z-10 border-b border-line bg-panel px-3 py-2.5 font-medium', i < 2 ? 'text-left' : 'text-right')}>{h}</th>)}</tr></thead>
                <tbody>
                  {result.rows.map((r) => (
                    <tr key={r.video.id} onClick={() => setPicked(r.video.id)} className={cn('cursor-pointer border-b border-line last:border-0 hover:bg-raised/60', r.video.id === detail?.video.id && 'bg-raised')}>
                      <td className="px-3 py-2 font-medium tabular-nums">{r.position}</td>
                      <td className="px-3 py-2"><button type="button" aria-pressed={r.video.id === detail?.video.id} className="flex items-center gap-3 text-left"><img src={thumb(r.video.id)} alt="" className="aspect-video w-14 shrink-0 rounded object-cover" /><span className="line-clamp-2">{r.video.title}</span></button></td>
                      <td className="px-3 py-2 text-right tabular-nums text-muted">{r.retrieval.toFixed(3)}</td>
                      <td className="px-3 py-2 text-right font-medium tabular-nums">{r.score.toFixed(3)}</td>
                      <td className="px-3 py-2 text-right"><Move r={r} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <p className="mb-2 text-sm text-muted">Each dot is one video. Dots high on the left were weak candidates that ranking moved up.</p>
              <ResponsiveContainer width="100%" height={460}>
                <ScatterChart margin={{ left: 0, right: 16, top: 10, bottom: 22 }}>
                  <CartesianGrid stroke={C.grid} />
                  <XAxis type="number" dataKey="retrieval" name="Retrieval" {...axis} domain={[0, 1]} tickMargin={8} label={{ value: 'Retrieval score', position: 'insideBottom', offset: -14, fill: 'var(--muted)', fontSize: 13 }} />
                  <YAxis type="number" dataKey="score" name="Ranking" {...axis} label={{ value: 'Ranking score', angle: -90, position: 'insideLeft', offset: 14, fill: 'var(--muted)', fontSize: 13 }} />
                  <Tooltip content={<Dot />} cursor={false} />
                  <Scatter data={result.rows} fill={C.violet} stroke="var(--panel)" strokeWidth={2} isAnimationActive={false} onClick={(d) => setPicked((d as unknown as Row).video.id)} className="cursor-pointer" />
                </ScatterChart>
              </ResponsiveContainer>
            </>
          )}
        </Panel>
        <div className="grid content-start gap-5">
          {detail && (
            <Panel title="Why this position">
              <img src={thumb(detail.video.id)} alt="" className="aspect-video w-full rounded-lg object-cover" />
              <p className="mt-3 font-medium leading-snug">{detail.video.title}</p>
              <p className="mt-0.5 text-sm text-muted">Position {detail.position}, found by {detail.sources.join(', ').toLowerCase()}</p>
              <ul className="mt-5 grid gap-3">
                {detail.parts.map((p) => (
                  <li key={p.name}><p className="mb-1 flex justify-between text-[15px]"><span>{p.name}</span><span className="tabular-nums">{p.value > 0 ? '+' : ''}{p.value.toFixed(3)}</span></p><ShareBar value={Math.abs(p.value) / biggest} color={p.value < 0 ? C.pink : C.violet} label={p.value.toFixed(3)} /></li>
                ))}
              </ul>
              <p className="mt-4 flex justify-between border-t border-line pt-3 font-semibold"><span>Ranking score</span><span className="tabular-nums">{detail.score.toFixed(3)}</span></p>
            </Panel>
          )}
          <Panel title="Weights used" note="Set in services/recommendation.ts">
            <ul className="grid gap-1.5 text-[15px]">{FORMULA.map(([n, w]) => <li key={n} className="flex justify-between"><span className="text-muted">{n}</span><span className="tabular-nums">{w > 0 ? '+' : ''}{w.toFixed(2)}</span></li>)}</ul>
          </Panel>
        </div>
      </div>
    </>
  )
}
