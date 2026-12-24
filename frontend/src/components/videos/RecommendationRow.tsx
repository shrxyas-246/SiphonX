import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import type { MockVideo } from '@/data/mockVideos'
import { VideoCard } from './VideoCard'

export function Row({ title, note, seeAll, children }: { title: string; note?: string; seeAll?: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const [ends, setEnds] = useState([true, false])
  const check = () => {
    const el = track.current
    if (el) setEnds([el.scrollLeft < 8, el.scrollLeft + el.clientWidth > el.scrollWidth - 8])
  }
  useEffect(() => {
    check()
    const ro = new ResizeObserver(check)
    if (track.current) ro.observe(track.current)
    return () => ro.disconnect()
  }, [children])
  const move = (d: number) => track.current?.scrollBy({ left: d * track.current.clientWidth * 0.85, behavior: 'smooth' })
  return (
    <section className="mt-11" aria-label={title}>
      <div className="flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>
          {note && <p className="mt-0.5 text-[15px] text-muted">{note}</p>}
        </div>
        <div className="flex items-center gap-1">
          {seeAll && <Link to={seeAll} className="whitespace-nowrap rounded-lg px-3 py-2 text-[15px] font-medium text-violet-ink hover:bg-raised">See all</Link>}
          <Button variant="ghost" size="icon" aria-label={`Scroll ${title} back`} disabled={ends[0]} onClick={() => move(-1)} className="max-sm:hidden"><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" aria-label={`Scroll ${title} forward`} disabled={ends[1]} onClick={() => move(1)} className="max-sm:hidden"><ChevronRight /></Button>
        </div>
      </div>
      <div ref={track} onScroll={check} className="no-scrollbar -my-5 flex snap-x scroll-px-4 gap-5 overflow-x-auto px-4 py-9 sm:scroll-px-6 sm:px-6 lg:scroll-px-8 lg:px-8">
        {children}
      </div>
    </section>
  )
}

export function RecommendationRow({ title, note, seeAll, videos, surface }: { title: string; note?: string; seeAll?: string; videos: MockVideo[]; surface: string }) {
  if (!videos.length) return null
  return (
    <Row title={title} note={note} seeAll={seeAll}>
      {videos.map((v, i) => <VideoCard key={v.id} video={v} position={i + 1} surface={surface} className="w-[260px] shrink-0 snap-start sm:w-[290px]" />)}
    </Row>
  )
}
