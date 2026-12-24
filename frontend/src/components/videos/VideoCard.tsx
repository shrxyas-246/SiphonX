import { Bookmark, BookmarkCheck, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useRef, type ComponentProps } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { thumb, type MockVideo } from '@/data/mockVideos'
import { useTilt } from '@/lib/useTilt'
import { clock, cn, compact, daysAgo, prefersCalm } from '@/lib/utils'
import { track } from '@/services/events'
import { progressOf, useUser } from '@/store/userStore'
import { useImpression } from './useImpression'

/** The preview needs the 3D code, so it is downloaded on the first hover. */
let preview: typeof import('@/three/hoverPreview') | undefined
const startPreview = async (host: HTMLElement, video: MockVideo, stillThere: () => boolean) => {
  preview ??= await import('@/three/hoverPreview')
  if (stillThere()) preview.startPreview(host, video)
}
const stopPreview = (host?: HTMLElement) => preview?.stopPreview(host)

interface Props {
  video: MockVideo
  position: number
  surface: string
  className?: string
}

const Quick = ({ on, className, ...p }: ComponentProps<'button'> & { on?: boolean }) => (
  <button type="button" aria-pressed={on} {...p} className={cn('grid size-9 place-items-center rounded-full bg-black/65 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-black', on && 'bg-violet hover:bg-violet hover:text-white', className)} />
)

/** A video tile. Leans toward the mouse and plays a live preview when you rest on it. */
export function VideoCard({ video, position, surface, className }: Props) {
  const go = useNavigate()
  const tilt = useTilt(8)
  const root = useImpression<HTMLElement>(video.id, position, surface)
  const media = useRef<HTMLDivElement>(null)
  const timer = useRef<number>(undefined)
  const inside = useRef(false)
  const saved = useUser((s) => s.saved.some((x) => x.id === video.id))
  const liked = useUser((s) => s.liked.some((x) => x.id === video.id))
  const disliked = useUser((s) => s.disliked.includes(video.id))
  const progress = useUser((s) => progressOf(s.history.find((h) => h.id === video.id)))
  const { toggleSave, toggleLike, toggleDislike } = useUser.getState()

  const open = () => {
    inside.current = false
    stopPreview()
    track('click', { content_id: video.id, position, surface })
    go(`/watch/${video.id}`)
  }
  const enter = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || prefersCalm() || !useUser.getState().settings.previewOnHover) return
    inside.current = true
    timer.current = window.setTimeout(() => media.current && void startPreview(media.current, video, () => inside.current), 420)
  }
  const leave = (e: React.PointerEvent<HTMLElement>) => {
    inside.current = false
    clearTimeout(timer.current)
    if (media.current) stopPreview(media.current)
    tilt.onPointerLeave(e)
  }

  return (
    <article ref={root} className={cn('group min-w-0', className)}>
      <div className="tilt relative rounded-2xl" onPointerEnter={enter} onPointerMove={tilt.onPointerMove} onPointerLeave={leave}>
        <button type="button" onClick={open} aria-label={`Watch ${video.title}`} className="relative block aspect-video w-full overflow-hidden rounded-2xl bg-raised">
          <div ref={media} className="absolute inset-0">
            <img src={thumb(video.id)} alt="" loading="lazy" draggable={false} className="size-full object-cover" />
          </div>
          <span className="sheen pointer-events-none absolute inset-0" />
          <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[13px] font-medium tabular-nums text-white">{clock(video.duration)}</span>
          {progress > 0 && (
            <span className="absolute inset-x-0 bottom-0 h-1 bg-white/25" role="img" aria-label={`${Math.round(progress * 100)}% watched`}>
              <span className="block h-full bg-violet-hi" style={{ width: `${progress * 100}%` }} />
            </span>
          )}
        </button>
        <div className="lift absolute right-2 top-2 flex gap-1.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 max-sm:hidden">
          <Quick on={liked} aria-label={`Like ${video.title}`} title="Like" onClick={() => toggleLike(video.id, surface)}><ThumbsUp size={16} /></Quick>
          <Quick on={disliked} aria-label={`Not for me: ${video.title}`} title="Not for me" onClick={() => toggleDislike(video.id, surface) && toast('Got it. You will see less like this.')}><ThumbsDown size={16} /></Quick>
          <Quick on={saved} aria-label={`Save ${video.title} to library`} title="Save to library" onClick={() => toast(toggleSave(video.id, surface) ? 'Saved to your library' : 'Removed from your library')}>{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}</Quick>
        </div>
      </div>
      <h3 className="mt-3 line-clamp-2 text-[15px] font-medium leading-snug">
        <button type="button" onClick={open} tabIndex={-1} className="text-left hover:text-violet-ink">{video.title}</button>
      </h3>
      <p className="mt-1 text-[13px] text-muted">{video.creator}</p>
      <p className="text-[13px] text-muted">{compact(video.views)} views, {daysAgo(video.addedDaysAgo).toLowerCase()}</p>
    </article>
  )
}

/** Compact version used beside the player. */
export function VideoRowItem({ video, position, surface }: Omit<Props, 'className'>) {
  const go = useNavigate()
  const root = useImpression<HTMLButtonElement>(video.id, position, surface)
  return (
    <button
      ref={root}
      type="button"
      onClick={() => { track('click', { content_id: video.id, position, surface }); go(`/watch/${video.id}`) }}
      className="group grid w-full grid-cols-[150px_minmax(0,1fr)] gap-3 rounded-2xl p-1.5 text-left transition-colors hover:bg-raised/70"
    >
      <span className="relative aspect-video overflow-hidden rounded-xl bg-raised">
        <img src={thumb(video.id)} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <span className="absolute bottom-1.5 right-1.5 rounded bg-black/75 px-1.5 text-[13px] tabular-nums text-white">{clock(video.duration)}</span>
      </span>
      <span className="min-w-0 py-0.5">
        <span className="line-clamp-2 text-[15px] font-medium leading-snug">{video.title}</span>
        <span className="mt-1 block text-[13px] text-muted">{video.creator}</span>
        <span className="block text-[13px] text-muted">{compact(video.views)} views</span>
      </span>
    </button>
  )
}
