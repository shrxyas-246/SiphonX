import { Play, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PAGE, PageTitle } from '@/components/layout/MainLayout'
import { Button, button } from '@/components/ui/button'
import { Empty, Select } from '@/components/ui/controls'
import { CATEGORIES, getVideo, thumb, type MockVideo } from '@/data/mockVideos'
import { useTilt } from '@/lib/useTilt'
import { clock, cn, dayInline } from '@/lib/utils'
import { progressOf, useUser } from '@/store/userStore'

type Shelf = 'watchlist' | 'liked' | 'saved'
const NAMES: Record<Shelf, string> = { watchlist: 'Watchlist', liked: 'Liked videos', saved: 'All saved' }

function Item({ video, at, onRemove }: { video: MockVideo; at: string; onRemove: () => void }) {
  const go = useNavigate()
  const tilt = useTilt(7)
  return (
    <li className="min-w-0">
      <div className="tilt group relative rounded-2xl" {...tilt}>
        <button type="button" aria-label={`Play ${video.title}`} onClick={() => go(`/watch/${video.id}`)} className="relative block aspect-video w-full overflow-hidden rounded-2xl bg-raised">
          <img src={thumb(video.id)} alt="" loading="lazy" className="size-full object-cover" />
          <span className="sheen absolute inset-0" />
          <span className="absolute inset-0 grid place-items-center opacity-0 transition-opacity group-hover:opacity-100"><span className="grid size-14 place-items-center rounded-full bg-white/95 text-black"><Play size={24} fill="currentColor" className="ml-0.5" /></span></span>
          <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[13px] tabular-nums text-white">{clock(video.duration)}</span>
        </button>
      </div>
      <div className="mt-3 flex items-start gap-2">
        <div className="min-w-0 grow"><p className="line-clamp-2 text-[15px] font-medium leading-snug">{video.title}</p><p className="mt-1 text-[13px] text-muted">{video.creator}, added {dayInline(at)}</p></div>
        <Button variant="ghost" size="icon" aria-label={`Remove ${video.title} from library`} title="Remove" onClick={onRemove}><Trash2 /></Button>
      </div>
    </li>
  )
}

export default function Library() {
  const { saved, liked, history, toggleSave, toggleLike } = useUser()
  const [shelf, setShelf] = useState<Shelf>('watchlist')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('new')
  const shelves = useMemo(() => {
    const started = new Set(history.filter((h) => progressOf(h) >= 0.9).map((h) => h.id))
    return { watchlist: saved.filter((s) => !started.has(s.id)), liked, saved }
  }, [saved, liked, history])
  const rows = shelves[shelf]
    .map((r) => ({ ...r, video: getVideo(r.id)! }))
    .filter((r) => r.video && (!category || r.video.category === category))
    .sort((a, b) => (sort === 'new' ? b.at.localeCompare(a.at) : sort === 'old' ? a.at.localeCompare(b.at) : a.video.title.localeCompare(b.video.title)))
  const remove = (v: MockVideo) => {
    const act = shelf === 'liked' ? toggleLike : toggleSave
    act(v.id, 'library')
    toast(`Removed “${v.title}”`, { action: { label: 'Undo', onClick: () => act(v.id, 'library') } })
  }
  return (
    <div className={PAGE}>
      <PageTitle title="My library" />
      <div className="grid gap-4 sm:grid-cols-3" role="group" aria-label="Shelves">
        {(Object.keys(NAMES) as Shelf[]).map((k) => {
          const covers = shelves[k].slice(0, 3).reverse()
          return (
            <button key={k} type="button" aria-pressed={k === shelf} onClick={() => setShelf(k)} className={cn('rounded-3xl border p-5 pt-7 text-left transition-colors max-sm:grid max-sm:grid-cols-[104px_1fr] max-sm:items-center max-sm:gap-9 max-sm:p-4', k === shelf ? 'border-violet-hi bg-panel' : 'border-line hover:bg-panel')}>
              <span className="deck relative mx-auto block aspect-video w-[72%] max-sm:w-full">
                {Array.from({ length: 3 }, (_, i) => covers[i - (3 - covers.length)]).map((c, i) => c
                  ? <img key={i} src={thumb(c.id)} alt="" className="absolute inset-0 size-full rounded-xl object-cover shadow-xl shadow-black/50" />
                  : <span key={i} className="absolute inset-0 rounded-xl border border-line bg-raised" />)}
              </span>
              <span className="mt-7 block max-sm:mt-0"><span className="block text-lg font-semibold">{NAMES[k]}</span><span className="text-[15px] text-muted">{shelves[k].length} {shelves[k].length === 1 ? 'video' : 'videos'}{k === 'watchlist' ? ' left to watch' : ''}</span></span>
            </button>
          )
        })}
      </div>
      <div className="mt-10 mb-6 flex flex-wrap items-center gap-2.5">
        <h2 className="mr-auto text-2xl font-semibold tracking-tight">{NAMES[shelf]}</h2>
        <Select label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
        <Select label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}><option value="new">Newest first</option><option value="old">Oldest first</option><option value="az">Title A to Z</option></Select>
      </div>
      {rows.length ? (
        <ul className="grid grid-cols-1 gap-x-5 gap-y-8 min-[32.5rem]:grid-cols-2 lg:grid-cols-3 min-[87rem]:grid-cols-4">{rows.map((r) => <Item key={r.id} video={r.video} at={r.at} onRemove={() => remove(r.video)} />)}</ul>
      ) : category ? (
        <Empty title={`No ${category} videos here`} action={<Button onClick={() => setCategory('')}>Show all categories</Button>}>Pick another category to see the rest of this shelf.</Empty>
      ) : (
        <Empty title={shelf === 'liked' ? 'No liked videos yet' : 'Nothing saved yet'} action={<Link to="/explore" className={button({ variant: 'primary' })}>Find something to watch</Link>}>{shelf === 'liked' ? 'Press Like on a video and it shows up here.' : 'Press Save on any video to keep it for later.'}</Empty>
      )}
    </div>
  )
}
