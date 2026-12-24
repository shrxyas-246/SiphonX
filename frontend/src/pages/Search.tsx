import { Clock3, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { PAGE } from '@/components/layout/MainLayout'
import { SearchBox } from '@/components/layout/SearchBox'
import { Button } from '@/components/ui/button'
import { Empty, Select } from '@/components/ui/controls'
import { VideoGrid } from '@/components/videos/VideoGrid'
import { CATEGORIES } from '@/data/mockVideos'
import { track } from '@/services/events'
import { recommend, searchVideos } from '@/services/recommendation'
import { useTaste } from '@/store/useTaste'
import { useUser } from '@/store/userStore'

export default function Search() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const [category, setCategory] = useState('')
  const [level, setLevel] = useState('')
  const [length, setLength] = useState('')
  const [sort, setSort] = useState('best')
  const { searches, addSearch, removeSearch, clearSearches } = useUser()
  const taste = useTaste()

  useEffect(() => {
    if (!q) return
    addSearch(q)
    track('search', { query: q, surface: 'search' })
  }, [q, addSearch])

  const found = useMemo(() => {
    const r = searchVideos(q).filter((v) =>
      (!category || v.category === category) && (!level || v.level === level) &&
      (!length || (length === 'short' ? v.duration < 720 : length === 'medium' ? v.duration >= 720 && v.duration <= 1500 : v.duration > 1500)))
    if (sort === 'new') r.sort((a, b) => a.addedDaysAgo - b.addedDaysAgo)
    if (sort === 'views') r.sort((a, b) => b.views - a.views)
    return r
  }, [q, category, level, length, sort])
  const filtered = category || level || length
  const reset = () => { setCategory(''); setLevel(''); setLength('') }

  return (
    <div className={PAGE}>
      <h1 className="sr-only">Search</h1>
      <div className="max-w-3xl"><SearchBox large initial={q} autoFocus={!q} /></div>
      {q ? (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <p className="mr-auto text-[15px] text-muted" aria-live="polite"><span className="font-medium text-ink">{found.length} {found.length === 1 ? 'result' : 'results'}</span> for “{q}”</p>
            <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
            <Select label="Level" value={level} onChange={(e) => setLevel(e.target.value)}><option value="">Any level</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></Select>
            <Select label="Length" value={length} onChange={(e) => setLength(e.target.value)}><option value="">Any length</option><option value="short">Under 12 min</option><option value="medium">12 to 25 min</option><option value="long">Over 25 min</option></Select>
            <Select label="Sort results" value={sort} onChange={(e) => setSort(e.target.value)}><option value="best">Best match</option><option value="new">Newest</option><option value="views">Most viewed</option></Select>
          </div>
          <div className="mt-7">
            {found.length ? <VideoGrid videos={found} surface="search" /> : filtered ? (
              <Empty title="Your filters hide every result" action={<Button variant="primary" onClick={reset}>Clear filters</Button>}>Try a wider category, level or length.</Empty>
            ) : (
              <Empty title={`Nothing matches “${q}”`} action={<Button onClick={() => setParams({})}>Clear search</Button>}>Check the spelling, or try a broader word such as “python”, “space” or “film”.</Empty>
            )}
          </div>
        </>
      ) : (
        <>
          {searches.length > 0 && (
            <section className="mt-8 max-w-3xl">
              <div className="flex items-center justify-between"><h2 className="text-xl font-semibold">Recent searches</h2><Button variant="ghost" size="sm" onClick={clearSearches}>Clear all</Button></div>
              <ul className="mt-2 divide-y divide-line border-y border-line">
                {searches.map((s) => (
                  <li key={s} className="flex items-center">
                    <button type="button" onClick={() => setParams({ q: s })} className="flex min-h-12 grow items-center gap-3 text-left hover:text-violet-ink"><Clock3 size={17} className="text-muted" /> {s}</button>
                    <Button variant="ghost" size="icon" aria-label={`Remove ${s}`} onClick={() => removeSearch(s)}><X /></Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="mt-10"><h2 className="mb-5 text-xl font-semibold">You might be looking for</h2><VideoGrid videos={recommend(taste, 8)} surface="search_suggested" /></section>
        </>
      )}
    </div>
  )
}
