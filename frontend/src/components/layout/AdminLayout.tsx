import { Activity, ArrowLeft, Database, FlaskConical, LayoutDashboard, ListOrdered, Users } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { cn } from '@/lib/utils'
import { Logo } from './Logo'

const PAGES = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/events', label: 'Event stream', icon: Activity },
  { to: '/admin/retrieval', label: 'Retrieval', icon: Database },
  { to: '/admin/ranking', label: 'Ranking', icon: ListOrdered },
  { to: '/admin/users', label: 'User insights', icon: Users },
  { to: '/admin/evaluation', label: 'Model evaluation', icon: FlaskConical },
]

export function AdminLayout() {
  const { pathname } = useLocation()
  useEffect(() => { scrollTo(0, 0) }, [pathname])
  return (
    <div className="admin min-h-dvh lg:flex">
      <aside className="border-line bg-panel max-lg:sticky max-lg:top-0 max-lg:z-30 max-lg:border-b lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-58 lg:shrink-0 lg:flex-col lg:border-r lg:p-4">
        <div className="flex items-center justify-between px-4 pt-3 lg:px-2 lg:pb-6 lg:pt-1">
          <Link to="/admin" aria-label="SiphonX admin"><Logo /></Link>
          <Link to="/" className="flex items-center gap-1.5 text-sm text-muted hover:text-ink lg:hidden"><ArrowLeft size={16} /> Back to app</Link>
        </div>
        <nav aria-label="Admin" className="no-scrollbar flex gap-1 overflow-x-auto px-3 py-2.5 lg:grid lg:p-0">
          {PAGES.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/admin'} className={({ isActive }) => cn('flex h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-[15px]', isActive ? 'bg-raised font-medium text-ink' : 'text-muted hover:bg-raised/60 hover:text-ink')}><Icon size={17} />{label}</NavLink>
          ))}
        </nav>
        <div className="mt-auto grid gap-3 px-2 max-lg:hidden">
          <p className="text-[13px] leading-snug text-muted">Sample data. Nothing here comes from a real Kafka topic or a trained model yet.</p>
          <Link to="/" className="flex items-center gap-2 text-[15px] text-muted hover:text-ink"><ArrowLeft size={17} /> Back to app</Link>
        </div>
      </aside>
      <main className="min-w-0 grow px-4 pb-16 pt-6 sm:px-7">
        <p className="mb-4 text-sm text-muted lg:hidden">Sample data. Nothing here comes from a real Kafka topic or a trained model yet.</p>
        <div className="mx-auto max-w-[1360px]"><Outlet /></div>
      </main>
    </div>
  )
}
