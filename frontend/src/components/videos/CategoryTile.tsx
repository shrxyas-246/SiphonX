import { VIDEOS, thumb, type Category } from '@/data/mockVideos'
import { useTilt } from '@/lib/useTilt'
import { cn } from '@/lib/utils'

const COVER: Record<Category, string> = {
  Technology: 'video_103', Education: 'video_106', Science: 'video_111', Gaming: 'video_117',
  Documentaries: 'video_121', Music: 'video_124', Sports: 'video_128', Entertainment: 'video_131',
}

/** Category tile with depth: the name floats above the picture as it leans. */
export function CategoryTile({ category, onClick, on, className }: { category: Category; onClick: () => void; on?: boolean; className?: string }) {
  const tilt = useTilt(13)
  const count = VIDEOS.filter((v) => v.category === category).length
  return (
    <button type="button" aria-pressed={on} onClick={onClick} {...tilt} className={cn('tilt relative block aspect-[16/10] rounded-2xl text-left', on && 'outline-3 outline-offset-3 outline-violet-hi', className)}>
      <span className="absolute inset-0 overflow-hidden rounded-2xl bg-raised">
        <img src={thumb(COVER[category])} alt="" loading="lazy" className="size-full scale-110 object-cover" style={{ transform: 'translate(calc(var(--ry,0) * -1px), calc(var(--rx,0) * 1px))' }} />
        <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
        <span className="sheen absolute inset-0" />
      </span>
      <span className="lift absolute inset-x-4 bottom-3.5 text-white" style={{ ['--z' as string]: '46px' }}>
        <span className="block text-lg font-semibold tracking-tight">{category}</span>
        <span className="text-[13px] text-white/80">{count} videos</span>
      </span>
    </button>
  )
}
