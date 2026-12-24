import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Play } from 'lucide-react'
import { lazy, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { CategoryTile } from '@/components/videos/CategoryTile'
import { RecommendationRow, Row } from '@/components/videos/RecommendationRow'
import { CATEGORIES, getVideo, thumb, type MockVideo } from '@/data/mockVideos'
import { minutes } from '@/lib/utils'
import { track } from '@/services/events'
import { newest, recommend, similarTo, trending } from '@/services/recommendation'
import { useTaste } from '@/store/useTaste'
import { progressOf, useUser } from '@/store/userStore'
import { SafeScene } from '@/three/SafeScene'

const HeroWall = lazy(() => import('@/three/HeroWall').then((m) => ({ default: m.HeroWall })))

function Hero({ videos }: { videos: MockVideo[] }) {
  const [i, setI] = useState(0)
  const go = useNavigate()
  const n = videos.length
  const v = videos[((i % n) + n) % n]
  const saved = useUser((s) => s.saved.some((x) => x.id === v.id))
  const toggleSave = useUser((s) => s.toggleSave)
  const effects = useUser((s) => s.settings.effects)
  const open = () => {
    track('click', { content_id: v.id, position: ((i % n) + n) % n + 1, surface: 'hero' })
    go(`/watch/${v.id}`)
  }
  useEffect(() => {
    const id = setTimeout(() => track('impression', { content_id: v.id, position: ((i % n) + n) % n + 1, surface: 'hero' }), 1000)
    return () => clearTimeout(id)
  }, [v.id, i, n])

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured for you"
      className="dark-zone relative overflow-hidden bg-bg text-ink max-lg:pb-6"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') setI(i + 1)
        if (e.key === 'ArrowLeft') setI(i - 1)
      }}
    >
      <div className="relative h-[clamp(230px,52vw,430px)] lg:h-[clamp(480px,66vh,700px)]">
        <SafeScene off={!effects} fallback={<img src={thumb(v.id)} alt="" className="size-full object-cover" />}>
          <HeroWall videos={videos} index={i} onIndex={setI} onOpen={open} />
        </SafeScene>
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[58%] bg-gradient-to-r from-bg from-15% via-bg/80 via-50% to-transparent max-lg:hidden" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-bg to-transparent max-lg:hidden" />
      <div className="pointer-events-none px-4 sm:px-6 lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-[46%] lg:max-w-[620px] lg:flex-col lg:justify-center lg:px-8">
        <div className="pointer-events-auto" aria-live="polite">
          <h1 className="line-clamp-3 text-[clamp(30px,3.6vw,54px)] font-semibold leading-[1.03] tracking-[-0.03em]">{v.title}</h1>
          <p className="mt-3.5 line-clamp-3 max-w-[46ch] text-base text-muted lg:max-w-[40ch] lg:text-[17px]">{v.description}</p>
          <p className="mt-3 text-[15px]"><span className="font-medium">{v.creator}</span><span className="text-muted">, {v.category}, {v.level.toLowerCase()}, {minutes(v.duration)}</span></p>
        </div>
        <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-2.5">
          <Button variant="primary" size="lg" onClick={open}><Play fill="currentColor" /> Watch now</Button>
          <Button size="lg" aria-pressed={saved} onClick={() => toast(toggleSave(v.id, 'hero') ? 'Saved to your library' : 'Removed from your library')}>{saved ? <BookmarkCheck /> : <Bookmark />} {saved ? 'Saved' : 'Save'}</Button>
          <span className="ml-1 flex items-center gap-1">
            <Button variant="ghost" size="round" aria-label="Previous featured video" onClick={() => setI(i - 1)}><ChevronLeft /></Button>
            <Button variant="ghost" size="round" aria-label="Next featured video" onClick={() => setI(i + 1)}><ChevronRight /></Button>
          </span>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  const go = useNavigate()
  const taste = useTaste()
  const { history, liked, user, settings } = useUser()
  // The feed is built once per visit, so tiles do not jump while you like or save.
  const first = useRef(taste)
  const { hero, forYou } = useMemo(() => {
    const r = recommend(first.current, 18)
    return { hero: r.slice(0, 6), forYou: r.slice(6, 18) }
  }, [])
  const going = history.filter((h) => { const p = progressOf(h); return p > 0.02 && p < 0.9 }).map((h) => getVideo(h.id)!).filter(Boolean)
  const seed = getVideo(liked[0]?.id ?? history[0]?.id ?? '')
  const because = useMemo(() => (seed ? similarTo(seed.id, 10).filter((x) => x.score > 0.15).map((x) => x.video) : []), [seed])

  return (
    <>
      <Hero videos={hero} />
      <div className="mx-auto max-w-[1700px]">
        <RecommendationRow title="Recommended for you" note={settings.useActivity ? `Picked from what ${user!.name.split(' ')[0]} watches, likes and saves` : 'Based on your chosen topics only'} videos={forYou} surface="home_recommended" seeAll="/explore" />
        <RecommendationRow title="Continue watching" videos={going} surface="home_continue" seeAll="/history" />
        <RecommendationRow title="Trending now" videos={trending(12)} surface="home_trending" seeAll="/explore?sort=trending" />
        {seed && <RecommendationRow title={`Because you ${liked.length ? 'liked' : 'watched'} “${seed.title}”`} videos={because} surface="home_because" />}
        <RecommendationRow title="Recently added" videos={newest(12)} surface="home_new" seeAll="/explore?sort=latest" />
        <Row title="Explore categories" seeAll="/explore">
          {CATEGORIES.map((c) => <CategoryTile key={c} category={c} onClick={() => go(`/explore?category=${c}`)} className="w-[240px] shrink-0 snap-start" />)}
        </Row>
      </div>
    </>
  )
}
