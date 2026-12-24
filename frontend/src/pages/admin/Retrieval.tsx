import { Play } from 'lucide-react'
import { useState } from 'react'
import { AdminTitle, C, DataTable, MetricCard, Metrics, Panel, ShareBar } from '@/components/dashboard/kit'
import { UserPicker, usePerson } from '@/components/dashboard/UserPicker'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/controls'
import { thumb, VIDEOS } from '@/data/mockVideos'
import { retrieve, SOURCES, tasteOf, type Candidate, type Source, type TasteInput } from '@/services/recommendation'

const COLOR: Record<Source, string> = { 'Similar content': C.violet, 'Similar viewers': C.cyan, Trending: C.orange, New: C.pink }
const HOW: Record<Source, string> = {
  'Similar content': 'Topics that match the user’s activity', 'Similar viewers': 'Close to videos they liked or saved',
  Trending: 'Popular and recent', New: 'Added in the last few weeks',
}
/** Times the function over many runs, because one run is too fast for the browser clock. */
function run(taste: TasteInput) {
  const t0 = performance.now()
  let candidates: Candidate[] = []
  for (let i = 0; i < 50; i++) candidates = retrieve(taste)
  return { candidates, ms: (performance.now() - t0) / 50, at: new Date() }
}

export default function Retrieval() {
  const [id, setId] = useState('you')
  const person = usePerson(id)
  const [source, setSource] = useState<Source | ''>('')
  const [result, setResult] = useState(() => ({ ...run(person.taste), person }))
  const go = (p = person) => setResult({ ...run(p.taste), person: p })
  const { candidates } = result
  const unique = new Set(candidates.map((c) => c.video.id)).size
  const topics = [...tasteOf(result.person.taste)].sort((a, b) => b[1] - a[1]).slice(0, 7)
  const rows = candidates.filter((c) => !source || c.source === source).sort((a, b) => b.score - a.score)
  const stale = result.person.id !== person.id
  return (
    <>
      <AdminTitle title="Retrieval" note="Stage 1. Narrow the whole catalogue down to a short list worth ranking. Scores come from plain tag matching in your browser, not a vector database.">
        <UserPicker value={id} onChange={setId} />
        <Button variant="primary" onClick={() => go()}><Play fill="currentColor" /> Run retrieval</Button>
      </AdminTitle>
      {stale && <p className="mb-4 rounded-xl border border-line bg-panel px-4 py-3 text-[15px]">Results below are for {result.person.id}. Press “Run retrieval” to see {person.id}.</p>}
      <Metrics className="sm:grid-cols-2 min-[72rem]:grid-cols-4">
        <MetricCard label="User" value={result.person.id} against={result.person.name} />
        <MetricCard label="Candidates found" value={String(candidates.length)} against={`from ${VIDEOS.length} videos in the catalogue`} />
        <MetricCard label="After removing duplicates" value={String(unique)} against="passed on to ranking" />
        <MetricCard label="Retrieval time" value={`${result.ms < 0.1 ? '<0.1' : result.ms.toFixed(1)} ms`} against="measured in this browser" />
      </Metrics>
      <div className="mt-5 grid gap-5 min-[72rem]:grid-cols-[340px_minmax(0,1fr)]">
        <div className="grid content-start gap-5">
          <Panel title="Where candidates came from">
            <ul className="grid gap-4">
              {SOURCES.map((s) => {
                const n = candidates.filter((c) => c.source === s).length
                return <li key={s}><p className="flex justify-between text-[15px]"><span>{s}</span><span className="tabular-nums">{n}</span></p><p className="mb-1.5 text-sm text-muted">{HOW[s]}</p><ShareBar value={n / Math.max(1, candidates.length)} color={COLOR[s]} label={`${n} candidates`} /></li>
              })}
            </ul>
          </Panel>
          <Panel title="What the query looked like" note="Strongest topics in this user’s activity">
            {topics.length ? <ul className="grid gap-2.5">{topics.map(([k, w]) => <li key={k} className="grid grid-cols-[minmax(0,1fr)_110px] items-center gap-3 text-[15px]"><span className="truncate">{k.replace('c:', '').replaceAll('-', ' ')}</span><ShareBar value={w / topics[0][1]} label={`weight ${w.toFixed(1)}`} /></li>)}</ul>
              : <p className="text-[15px] text-muted">No activity yet, so only Trending and New are used.</p>}
          </Panel>
        </div>
        <Panel title="Candidates" note="Highest similarity first" action={<Select label="Filter by source" value={source} onChange={(e) => setSource(e.target.value as Source | '')}><option value="">All sources</option>{SOURCES.map((s) => <option key={s}>{s}</option>)}</Select>}>
          <div className="max-h-[640px] overflow-auto">
            <DataTable left={3} head={['Video', 'ID', 'Source', 'Score']} rows={rows.map((c) => [
              <span className="flex min-w-52 items-center gap-3"><img src={thumb(c.video.id)} alt="" className="aspect-video w-14 shrink-0 rounded object-cover" /><span className="line-clamp-2">{c.video.title}</span></span>,
              <span className="whitespace-nowrap font-mono text-[13px] text-muted">{c.video.id}</span>,
              <span className="flex items-center gap-2 whitespace-nowrap"><span className="size-2.5 rounded-[3px]" style={{ background: COLOR[c.source] }} />{c.source}</span>,
              c.score.toFixed(3),
            ])} />
          </div>
        </Panel>
      </div>
    </>
  )
}
