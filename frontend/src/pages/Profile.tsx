import { lazy, useMemo } from 'react'
import { Link } from 'react-router'
import { Avatar } from '@/components/layout/Avatar'
import { PAGE } from '@/components/layout/MainLayout'
import { button } from '@/components/ui/button'
import { Chip } from '@/components/ui/controls'
import { RecommendationRow } from '@/components/videos/RecommendationRow'
import { CATEGORIES, getVideo } from '@/data/mockVideos'
import { cn, minutes } from '@/lib/utils'
import { categoryTaste } from '@/services/recommendation'
import { useTaste } from '@/store/useTaste'
import { progressOf, useUser } from '@/store/userStore'
import { SafeScene } from '@/three/SafeScene'

const TasteOrbit = lazy(() => import('@/three/TasteOrbit').then((m) => ({ default: m.TasteOrbit })))

export default function Profile() {
  const { user, interests, setInterests, liked, saved, history, settings } = useUser()
  const taste = useTaste()
  const rows = useMemo(() => categoryTaste(taste), [taste])
  const total = history.reduce((s, h) => s + h.watched, 0)
  const facts = [
    ['Videos watched', history.length], ['Finished', history.filter((h) => progressOf(h) >= 0.9).length],
    ['Time watched', minutes(total)], ['Liked', liked.length], ['Saved', saved.length],
  ]
  return (
    <>
      <div className={PAGE}>
        <div className="grid overflow-hidden rounded-3xl border border-line bg-panel lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="p-6 sm:p-9">
            <Avatar name={user!.name} className="size-20 text-2xl" />
            <h1 className="mt-5 text-4xl font-semibold tracking-tight">{user!.name}</h1>
            <p className="mt-1.5 text-muted">{user!.email}</p>
            <p className="text-muted">Joined {new Date(user!.joined).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 min-[26rem]:grid-cols-3">
              {facts.map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-sm text-muted">{k}</dt><dd className="text-2xl font-semibold tabular-nums">{v}</dd></div>)}
            </dl>
            <Link to="/settings" className={cn(button(), 'mt-8')}>Edit settings</Link>
          </div>
          <div className="relative min-h-[470px] lg:min-h-[400px] border-line max-lg:border-t lg:border-l">
            <h2 className="absolute left-6 top-5 z-10 text-lg font-semibold">Your taste right now</h2>
            <p className="absolute left-6 top-12 z-10 max-w-[34ch] text-[15px] text-muted">Bigger and closer means more of it in your feed. It moves as you watch.</p>
            <SafeScene off={!settings.effects} fallback={
              <ul className="grid gap-2.5 px-6 pb-6 pt-28">{rows.map((r) => <li key={r.category} className="grid grid-cols-[120px_1fr] items-center gap-3 text-[15px]">{r.category}<span className="h-2 rounded-full bg-raised"><span className="block h-full rounded-full bg-violet" style={{ width: `${r.share * 100}%` }} /></span></li>)}</ul>
            }>
              <TasteOrbit rows={rows} />
            </SafeScene>
          </div>
        </div>
        <section className="mt-10">
          <h2 className="text-2xl font-semibold tracking-tight">Manage interests</h2>
          <p className="mt-1 max-w-[60ch] text-[15px] text-muted">Pick the topics you want more of. Your feed changes the next time you open Discover.</p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {CATEGORIES.map((c) => <Chip key={c} on={interests.includes(c)} onClick={() => setInterests(interests.includes(c) ? interests.filter((x) => x !== c) : [...interests, c])}>{c}</Chip>)}
          </div>
        </section>
      </div>
      <RecommendationRow title="Liked videos" videos={liked.map((l) => getVideo(l.id)!).filter(Boolean)} surface="profile_liked" seeAll="/library" />
    </>
  )
}
