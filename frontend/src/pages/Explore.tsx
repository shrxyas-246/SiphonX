import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { PAGE, PageTitle } from '@/components/layout/MainLayout'
import { Button } from '@/components/ui/button'
import { Chip, Select } from '@/components/ui/controls'
import { CategoryTile } from '@/components/videos/CategoryTile'
import { VideoGrid } from '@/components/videos/VideoGrid'
import { CATEGORIES, VIDEOS, type Category } from '@/data/mockVideos'
import { track } from '@/services/events'
import { categoryTaste, trending } from '@/services/recommendation'
import { useTaste } from '@/store/useTaste'

const SORTS = { trending: 'Trending', latest: 'Latest', popular: 'Most popular' }
type Sort = keyof typeof SORTS
const STEP = 12

export default function Explore() {
  const [q, setQ] = useSearchParams()
  const category = CATEGORIES.find((c) => c === q.get('category'))
  const sort = (q.get('sort') as Sort) in SORTS ? (q.get('sort') as Sort) : 'trending'
  const [shown, setShown] = useState(STEP)
  const set = (k: string, v?: string) => {
    setShown(STEP)
    setQ((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); return n }, { replace: true })
  }
  const taste = useTaste()
  const [picks] = useState(() => categoryTaste(taste).slice(0, 4).map((r) => r.category))
  const pick = (c?: Category) => {
    const next = c === category ? undefined : c
    if (next) track('click', { surface: `category:${next}` })
    set('category', next)
  }
  const list = useMemo(() => {
    const base = sort === 'trending' ? trending(99) : [...VIDEOS].sort((a, b) => (sort === 'latest' ? a.addedDaysAgo - b.addedDaysAgo : b.views - a.views))
    return category ? base.filter((v) => v.category === category) : base
  }, [category, sort])

  return (
    <div className={PAGE}>
      <PageTitle title="Explore" />
      <h2 className="mb-4 text-xl font-semibold tracking-tight">Recommended categories</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {picks.map((c) => <CategoryTile key={c} category={c} on={c === category} onClick={() => pick(c)} />)}
      </div>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold tracking-tight">{category ?? 'All videos'} <span className="text-base font-normal text-muted">{list.length} videos</span></h2>
        <Select label="Sort by" value={sort} onChange={(e) => set('sort', e.target.value)}>
          {Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </Select>
      </div>
      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
        <Chip on={!category} onClick={() => pick()}>All</Chip>
        {CATEGORIES.map((c) => <Chip key={c} on={c === category} onClick={() => pick(c)}>{c}</Chip>)}
      </div>
      <div className="mt-6"><VideoGrid videos={list.slice(0, shown)} surface="explore" /></div>
      {shown < list.length && <div className="mt-10 grid place-items-center"><Button size="lg" onClick={() => setShown((s) => s + STEP)}>Load more</Button></div>}
    </div>
  )
}
