import { Bookmark, Compass, History, House, Search, Settings, UserRound } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { cn } from '@/lib/utils'
import { Logo } from './Logo'

const MAIN = [
  { to: '/', label: 'Discover', icon: House },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/library', label: 'My library', icon: Bookmark },
  { to: '/history', label: 'History', icon: History },
]
const ACCOUNT = [
  { to: '/profile', label: 'Profile', icon: UserRound },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const Item = ({ to, label, icon: Icon }: (typeof MAIN)[number]) => (
  <NavLink
    to={to}
    end={to === '/'}
    title={label}
    className={({ isActive }) =>
      cn('flex h-11 items-center gap-3.5 rounded-xl px-3 text-[15px] font-medium transition-colors max-xl:justify-center max-xl:px-0', isActive ? 'bg-raised text-ink [&_svg]:text-violet-ink' : 'text-muted hover:bg-raised/60 hover:text-ink')
    }
  >
    <Icon size={20} />
    <span className="max-xl:sr-only">{label}</span>
  </NavLink>
)

/** Left menu: full on wide screens, icons only on medium, bottom bar on phones. */
export function Sidebar() {
  return (
    <>
      <nav aria-label="Main" className="sticky top-0 flex h-dvh w-60 shrink-0 flex-col border-r border-line bg-bg px-3 py-5 max-xl:w-[72px] max-sm:hidden">
        <Link to="/" aria-label="SiphonX, go to Discover" className="mb-7 px-2 max-xl:grid max-xl:place-items-center max-xl:px-0">
          <Logo className="max-xl:hidden" />
          <Logo compact className="xl:hidden" />
        </Link>
        <div className="grid gap-1">{MAIN.map((m) => <Item key={m.to} {...m} />)}</div>
        <div className="mt-auto grid gap-1 border-t border-line pt-3">{ACCOUNT.map((m) => <Item key={m.to} {...m} />)}</div>
      </nav>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
        {MAIN.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cn('grid h-15 place-items-center content-center gap-1 text-[12px]', isActive ? 'text-ink [&_svg]:text-violet-ink' : 'text-muted')}>
            <Icon size={20} />
            {label.replace('My library', 'Library')}
          </NavLink>
        ))}
      </nav>
    </>
  )
}
