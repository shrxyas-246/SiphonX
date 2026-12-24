import { Bookmark, BookmarkCheck, Copy, Share2, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Avatar } from '@/components/layout/Avatar'
import { PAGE } from '@/components/layout/MainLayout'
import { Button } from '@/components/ui/button'
import { Dialog, Empty } from '@/components/ui/controls'
import { VideoRowItem } from '@/components/videos/VideoCard'
import { VideoPlayer } from '@/components/videos/VideoPlayer'
import { getVideo, VIDEOS, type MockVideo } from '@/data/mockVideos'
import { cn, daysAgo, full } from '@/lib/utils'
import { track } from '@/services/events'
import { recommend, similarTo } from '@/services/recommendation'
import { useTaste } from '@/store/useTaste'
import { progressOf, useUser } from '@/store/userStore'

function WatchPage({ video }: { video: MockVideo }) {
  const go = useNavigate()
  const taste = useTaste()
  const firstTaste = useRef(taste)
  const [share, setShare] = useState(false)
  const [more, setMore] = useState(false)
  const { saved, liked, disliked, toggleSave, toggleLike, toggleDislike } = useUser()
  const isSaved = saved.some((x) => x.id === video.id)
  const isLiked = liked.some((x) => x.id === video.id)
  const isDisliked = disliked.includes(video.id)
  const [startAt] = useState(() => {
    const h = useUser.getState().history.find((x) => x.id === video.id)
    return h && progressOf(h) < 0.9 ? h.position : 0
  })
  const { related, forYou, next } = useMemo(() => {
    const related = similarTo(video.id, 5).map((x) => x.video)
    const forYou = recommend(firstTaste.current, 14).filter((v) => v.id !== video.id && !related.includes(v)).slice(0, 6)
    return { related: related.slice(1), forYou, next: related[0] }
  }, [video])
  const onNext = useCallback(() => {
    track('click', { content_id: next.id, position: 1, surface: 'watch_next' })
    go(`/watch/${next.id}`)
  }, [go, next])
  const creatorVideos = VIDEOS.filter((v) => v.creator === video.creator).length
  const link = `https://siphonx.example/watch/${video.id}`

  return (
    <div className={cn(PAGE, 'grid gap-x-8 gap-y-10 min-[69rem]:grid-cols-[minmax(0,1fr)_370px]')}>
      <div className="min-w-0">
        <VideoPlayer video={video} next={next} onNext={onNext} startAt={startAt} />
        <h1 className="relative mt-7 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{video.title}</h1>
        <div className="relative mt-4 flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="mr-auto flex items-center gap-3">
            <Avatar name={video.creator} className="size-11" />
            <div><p className="font-medium">{video.creator}</p><p className="text-sm text-muted">{creatorVideos} {creatorVideos === 1 ? 'video' : 'videos'} on SiphonX</p></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="flex">
              <Button aria-pressed={isLiked} onClick={() => toggleLike(video.id, 'watch')} className={cn('rounded-r-none', isLiked && 'bg-violet text-white hover:bg-violet-hi')}><ThumbsUp fill={isLiked ? 'currentColor' : 'none'} /> {isLiked ? 'Liked' : 'Like'}</Button>
              <Button aria-pressed={isDisliked} aria-label="Dislike" title="Dislike" onClick={() => toggleDislike(video.id, 'watch') && toast('Got it. You will see less like this.')} className={cn('rounded-l-none border-l border-line px-3', isDisliked && 'bg-violet text-white hover:bg-violet-hi')}><ThumbsDown fill={isDisliked ? 'currentColor' : 'none'} /></Button>
            </span>
            <Button aria-pressed={isSaved} onClick={() => toast(toggleSave(video.id, 'watch') ? 'Saved to your library' : 'Removed from your library')}>{isSaved ? <BookmarkCheck /> : <Bookmark />} {isSaved ? 'Saved' : 'Save'}</Button>
            <Button onClick={() => setShare(true)}><Share2 /> Share</Button>
          </div>
        </div>
        <div className="mt-6 rounded-2xl border border-line bg-panel p-5">
          <p className="text-[15px] font-medium">{full(video.views)} views, added {daysAgo(video.addedDaysAgo).toLowerCase()}</p>
          <p className="mt-2 max-w-[75ch] text-[15px] leading-relaxed text-muted">{video.description}</p>
          {more && (
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-[15px]">
              <dt className="text-muted">Category</dt><dd><Link className="text-violet-ink hover:underline" to={`/explore?category=${video.category}`}>{video.category}</Link></dd>
              <dt className="text-muted">Level</dt><dd>{video.level}</dd>
              <dt className="text-muted">Topics</dt><dd className="flex flex-wrap gap-x-3">{video.tags.map((t) => <Link key={t} className="text-violet-ink hover:underline" to={`/search?q=${encodeURIComponent(t.replaceAll('-', ' '))}`}>{t.replaceAll('-', ' ')}</Link>)}</dd>
            </dl>
          )}
          <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="mt-3 text-[15px] font-medium text-violet-ink hover:underline">{more ? 'Show less' : 'Show details'}</button>
        </div>
      </div>
      <aside className="relative z-10 grid content-start gap-8" aria-label="More videos">
        <section><h2 className="mb-2 px-1.5 text-lg font-semibold">Next video</h2><VideoRowItem video={next} position={1} surface="watch_next" /></section>
        <section><h2 className="mb-2 px-1.5 text-lg font-semibold">Related</h2>{related.map((v, i) => <VideoRowItem key={v.id} video={v} position={i + 1} surface="watch_related" />)}</section>
        <section><h2 className="mb-2 px-1.5 text-lg font-semibold">Recommended for you</h2>{forYou.map((v, i) => <VideoRowItem key={v.id} video={v} position={i + 1} surface="watch_recommended" />)}</section>
      </aside>
      <Dialog open={share} onOpenChange={setShare} title="Share this video" description="The link is an example until SiphonX has a public address.">
        <div className="flex gap-2">
          <input id="share-link" readOnly value={link} aria-label="Video link" onFocus={(e) => e.target.select()} className="h-11 min-w-0 grow rounded-xl border border-line bg-bg px-3.5 text-base" />
          <Button variant="primary" className="h-11" onClick={async () => {
            track('share', { content_id: video.id, surface: 'watch' })
            try { await navigator.clipboard.writeText(link); toast('Link copied') } catch { toast('Select the link and copy it by hand') }
          }}><Copy /> Copy link</Button>
        </div>
      </Dialog>
    </div>
  )
}

export default function Watch() {
  const video = getVideo(useParams().id ?? '')
  if (!video) return <div className={PAGE}><Empty title="This video is not in the catalogue" action={<Link to="/explore" className="font-medium text-violet-ink">Browse all videos</Link>}>It may have been removed, or the link is wrong.</Empty></div>
  return <WatchPage key={video.id} video={video} />
}
