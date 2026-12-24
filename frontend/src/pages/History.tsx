import { Play, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PAGE, PageTitle } from '@/components/layout/MainLayout'
import { Button, button } from '@/components/ui/button'
import { Dialog, Empty } from '@/components/ui/controls'
import { getVideo, thumb } from '@/data/mockVideos'
import { clock, cn, dayLabel, minutes } from '@/lib/utils'
import { progressOf, useUser } from '@/store/userStore'

export default function History() {
  const { history, removeHistory, clearHistory, restoreHistory, settings } = useUser()
  const [q, setQ] = useState('')
  const [ask, setAsk] = useState(false)
  const go = useNavigate()
  const rows = history
    .map((h) => ({ ...h, video: getVideo(h.id)! }))
    .filter((h) => h.video && `${h.video.title} ${h.video.creator} ${h.video.category}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => b.at.localeCompare(a.at))
  const days = [...new Set(rows.map((r) => dayLabel(r.at)))]
  const remove = (id: string) => {
    const before = history
    removeHistory(id)
    toast('Removed from history', { action: { label: 'Undo', onClick: () => restoreHistory(before) } })
  }
  return (
    <div className={cn(PAGE, 'max-w-[1100px]')}>
      <PageTitle title="History">
        {history.length > 0 && (
          <div className="flex grow justify-end gap-2.5">
            <label className="relative max-w-72 grow">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input id="history-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search history" aria-label="Search history" className="h-10 w-full rounded-xl border border-line bg-panel pl-10 pr-3 text-base placeholder:text-faint" />
            </label>
            <Button variant="danger" onClick={() => setAsk(true)}><Trash2 /> <span className="max-sm:sr-only">Clear history</span></Button>
          </div>
        )}
      </PageTitle>
      {!settings.saveHistory && <p className="mb-6 rounded-2xl border border-line bg-panel px-5 py-3.5 text-[15px] text-muted">New videos are not being added. Turn on “Save watch history” in <Link to="/settings" className="text-violet-ink underline">Settings</Link>.</p>}
      {days.map((d) => (
        <section key={d} className="mb-9">
          <h2 className="mb-2 text-lg font-semibold">{d}</h2>
          <ul className="divide-y divide-line border-y border-line">
            {rows.filter((r) => dayLabel(r.at) === d).map((r) => {
              const p = progressOf(r)
              const done = p >= 0.9
              return (
                <li key={r.id} className="grid grid-cols-[112px_minmax(0,1fr)_auto] sm:grid-cols-[200px_minmax(0,1fr)_auto] items-center gap-4 py-4 sm:gap-6">
                  <button type="button" aria-label={`Watch ${r.video.title}`} onClick={() => go(`/watch/${r.id}`)} className="relative aspect-video overflow-hidden rounded-xl bg-raised">
                    <img src={thumb(r.id)} alt="" loading="lazy" className="size-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-white/25"><span className="block h-full bg-violet-hi" style={{ width: `${p * 100}%` }} /></span>
                  </button>
                  <div className="min-w-0">
                    <p className="line-clamp-2 font-medium leading-snug">{r.video.title}</p>
                    <p className="mt-1 text-sm text-muted">{r.video.creator}</p>
                    <p className="mt-1 text-sm text-muted">{done ? 'Finished' : `Stopped at ${clock(r.position)} of ${clock(r.video.duration)}`}, watched for {minutes(r.watched)}</p>
                  </div>
                  <div className="flex gap-1 max-sm:flex-col">
                    <Button size="sm" onClick={() => go(`/watch/${r.id}`)} className="max-sm:size-10 max-sm:p-0"><Play fill="currentColor" /><span className="max-sm:sr-only">{done ? 'Watch again' : 'Continue'}</span></Button>
                    <Button variant="ghost" size="icon" className="size-9 max-sm:size-10" aria-label={`Remove ${r.video.title} from history`} onClick={() => remove(r.id)}><Trash2 /></Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      {!rows.length && (q ? <Empty title={`No history matches “${q}”`} action={<Button onClick={() => setQ('')}>Clear search</Button>}>Try a shorter word or a creator name.</Empty>
        : <Empty title="You haven’t watched anything yet" action={<Link to="/" className={button({ variant: 'primary' })}>Go to Discover</Link>}>Videos you start will be listed here, so you can pick up where you stopped.</Empty>)}
      <Dialog open={ask} onOpenChange={setAsk} title="Clear all watch history?" description="Your recommendations will rely on likes, saves and chosen topics until you watch more.">
        <div className="flex justify-end gap-2">
          <Button onClick={() => setAsk(false)}>Keep history</Button>
          <Button variant="danger" onClick={() => { const before = history; clearHistory(); setAsk(false); toast('History cleared', { action: { label: 'Undo', onClick: () => restoreHistory(before) } }) }}>Clear history</Button>
        </div>
      </Dialog>
    </div>
  )
}
