import type { MockVideo } from '@/data/mockVideos'
import { VideoCard } from './VideoCard'

export function VideoGrid({ videos, surface }: { videos: MockVideo[]; surface: string }) {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-8 min-[32.5rem]:grid-cols-2 lg:grid-cols-3 min-[87rem]:grid-cols-4">
      {videos.map((v, i) => <VideoCard key={v.id} video={v} position={i + 1} surface={surface} />)}
    </div>
  )
}
