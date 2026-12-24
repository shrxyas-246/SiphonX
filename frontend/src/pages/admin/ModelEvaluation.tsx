import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AdminTitle, axis, C, ChartPanel, DataTable, Panel, Segments, Tip } from '@/components/dashboard/kit'
import { AB_TEST, GATE, MODELS } from '@/data/mockAdmin'
import { cn, full, percent } from '@/lib/utils'

/** Difference in click rate with a 95% range (two-proportion, normal approximation). */
function compare({ a, b }: typeof AB_TEST) {
  const pa = a.clicks / a.shown
  const pb = b.clicks / b.shown
  const half = 1.96 * Math.sqrt((pa * (1 - pa)) / a.shown + (pb * (1 - pb)) / b.shown)
  return { pa, pb, diff: pb - pa, low: pb - pa - half, high: pb - pa + half }
}

export default function ModelEvaluation() {
  const [k, setK] = useState<'5' | '10' | '20'>('10')
  const n = Number(k) as 5 | 10 | 20
  const live = MODELS.find((m) => m.status === 'Live')!
  const next = MODELS.find((m) => m.status === 'Candidate')!
  const checks = GATE.map((g) => ({ ...g, ok: g.pass(next, live) }))
  const passed = checks.every((c) => c.ok)
  const t = compare(AB_TEST)
  const pts = (x: number) => `${x > 0 ? '+' : ''}${(x * 100).toFixed(2)}`
  const data = [['Precision', 'precision'], ['Recall', 'recall'], ['NDCG', 'ndcg']].map(([name, key]) => ({ name: `${name}@${k}`, ...Object.fromEntries(MODELS.map((m) => [m.version, m[key as 'recall'][n]])) }))
  const colors = [C.orange, C.cyan, C.violet]
  return (
    <>
      <AdminTitle title="Model evaluation" note="Should the new model replace the live one? It has to pass every check first. All numbers are sample data." />
      <div className="grid gap-5 min-[72rem]:grid-cols-[minmax(0,1fr)_420px]">
        <Panel title={`${next.version} against ${live.version}`} note={`${next.name} is the candidate, ${live.name.toLowerCase()} is live`}>
          <p className="mb-4 text-2xl font-semibold tracking-tight">{passed ? `${next.version} passes all ${checks.length} checks` : `${next.version} fails ${checks.filter((c) => !c.ok).length} of ${checks.length} checks`}</p>
          <div className="overflow-x-auto">
            <DataTable wide left={2} head={['Check', 'Rule', live.version, next.version, 'Result']} rows={checks.map((c) => [
              <span className="whitespace-nowrap font-medium">{c.name}</span>, <span className="text-muted">{c.rule}</span>, c.value(live), c.value(next),
              <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap font-medium', c.ok ? 'text-good' : 'text-bad')}>{c.ok ? <Check size={16} /> : <X size={16} />}{c.ok ? 'Pass' : 'Fail'}</span>,
            ])} />
          </div>
        </Panel>
        <Panel title="A/B test: click rate" note={`${full(AB_TEST.a.shown + AB_TEST.b.shown)} recommendations shown, split in two groups`}>
          <div className="grid grid-cols-2 gap-4">
            {[[AB_TEST.a, t.pa, 'live'], [AB_TEST.b, t.pb, 'candidate']].map(([g, p, s]) => {
              const x = g as typeof AB_TEST.a
              return <div key={x.model}><p className="text-sm text-muted">{x.model}, {s as string}</p><p className="mt-1 text-3xl font-semibold tracking-tight">{percent(p as number, 2)}</p><p className="mt-1 text-sm text-muted">{full(x.clicks)} of {full(x.shown)}</p></div>
            })}
          </div>
          <p className="mt-5 border-t border-line pt-4 text-[15px]">The click rate of {AB_TEST.b.model} differs by <span className="font-semibold">{pts(t.diff)} percentage points</span>. The likely range is {pts(t.low)} to {pts(t.high)}. {t.low > 0 ? 'It stays above zero, so the gain is unlikely to be chance.' : 'It includes zero, so this could be chance.'}</p>
        </Panel>
        <ChartPanel className="min-[72rem]:col-span-2" title="Ranking quality by version" note="Higher is better. K is how many of the top results are counted" legend={MODELS.map((m, i) => [`${m.version} ${m.name}`, colors[i]])}
          head={['Metric', ...MODELS.map((m) => m.version)]} rows={data.map((d) => [d.name, ...MODELS.map((m) => Number(d[m.version as 'name']).toFixed(3))])}>
          <div className="mb-3 flex items-center gap-3 text-sm text-muted">K <Segments label="K" value={k} options={['5', '10', '20'] as const} onChange={setK} /></div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data} margin={{ left: -12, right: 8, top: 20 }} barGap={2} barCategoryGap="28%">
              <CartesianGrid vertical={false} stroke={C.grid} />
              <XAxis dataKey="name" {...axis} tickMargin={8} /><YAxis {...axis} domain={[0, 0.4]} tickFormatter={(v) => v.toFixed(1)} />
              <Tooltip content={<Tip format={(v) => v.toFixed(3)} />} cursor={{ fill: 'var(--raised)', opacity: 0.5 }} />
              {MODELS.map((m, i) => <Bar key={m.version} dataKey={m.version} name={m.version} fill={colors[i]} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}><LabelList dataKey={m.version} position="top" fill="var(--muted)" fontSize={13} formatter={(v) => (Math.round(Number(v) * 100) / 100).toFixed(2)} /></Bar>)}
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
        <Panel className="min-[72rem]:col-span-2" title="All versions">
          <div className="overflow-x-auto">
            <DataTable wide left={3} head={['Version', 'Model', 'Status', 'Precision@10', 'Recall@10', 'NDCG@10', 'Coverage', 'Diversity', 'Latency']} rows={[...MODELS].reverse().map((m) => [
              <span className="font-medium">{m.version}</span>, <span className="whitespace-nowrap">{m.name}</span>, m.status, m.precision[10].toFixed(3), m.recall[10].toFixed(3), m.ndcg[10].toFixed(3), `${Math.round(m.coverage * 100)}%`, m.diversity.toFixed(2), `${m.latencyMs} ms`,
            ])} />
          </div>
        </Panel>
      </div>
    </>
  )
}
