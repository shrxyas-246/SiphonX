import { Bell, Gauge, LogOut, Settings, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Menu, MenuContent, MenuItem, MenuLine, MenuTrigger } from '@/components/ui/controls'
import { thumb } from '@/data/mockVideos'
import { daysAgo } from '@/lib/utils'
import { newest } from '@/services/recommendation'
import { useUser } from '@/store/userStore'
import { Avatar } from './Avatar'
import { Logo } from './Logo'
import { SearchBox } from './SearchBox'

const NEWS = newest(4)

export function Navbar() {
  const { user, signOut, settings } = useUser()
  const [read, setRead] = useState(false)
  const go = useNavigate()
  const onSearch = useLocation().pathname === '/search'
  return (
    <header className="sticky top-0 z-30 flex h-17 items-center gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur-lg sm:px-6">
      <Link to="/" aria-label="SiphonX, go to Discover" className="flex shrink-0 sm:hidden"><Logo compact /></Link>
      <div className="min-w-0 max-w-xl grow">{!onSearch && <SearchBox />}</div>
      <div className="ml-auto flex items-center gap-1.5">
        <Menu onOpenChange={(o) => o && setRead(true)}>
          <MenuTrigger aria-label={read || !settings.notifyNew ? 'Notifications' : 'Notifications, 4 new'} className="relative grid size-11 place-items-center rounded-full text-muted hover:bg-raised hover:text-ink">
            <Bell size={20} />
            {!read && settings.notifyNew && <span className="absolute right-2.5 top-2.5 size-2.5 rounded-full border-2 border-bg bg-cyan" />}
          </MenuTrigger>
          <MenuContent className="w-88 max-w-[92vw]">
            <p className="px-3 pb-2 pt-2 font-semibold">New videos</p>
            {settings.notifyNew ? NEWS.map((v) => (
              <MenuItem key={v.id} onSelect={() => go(`/watch/${v.id}`)} className="items-start py-2">
                <img src={thumb(v.id)} alt="" className="aspect-video w-22 shrink-0 rounded-lg object-cover" />
                <span className="min-w-0">
                  <span className="line-clamp-2 leading-snug">{v.title}</span>
                  <span className="mt-0.5 block text-[13px] text-muted">{v.creator}, {daysAgo(v.addedDaysAgo).toLowerCase()}</span>
                </span>
              </MenuItem>
            )) : <p className="px-3 pb-3 text-[15px] text-muted">Notifications are off. Turn them on in Settings.</p>}
          </MenuContent>
        </Menu>
        {user && (
          <Menu>
            <MenuTrigger aria-label="Account menu" className="rounded-full p-0.5"><Avatar name={user.name} /></MenuTrigger>
            <MenuContent>
              <div className="px-3 py-2"><p className="font-semibold">{user.name}</p><p className="text-[13px] text-muted">{user.email}</p></div>
              <MenuLine />
              <MenuItem onSelect={() => go('/profile')}><UserRound /> Profile</MenuItem>
              <MenuItem onSelect={() => go('/settings')}><Settings /> Settings</MenuItem>
              <MenuItem onSelect={() => go('/admin')}><Gauge /> Admin dashboard</MenuItem>
              <MenuLine />
              <MenuItem onSelect={() => { signOut(); go('/login') }}><LogOut /> Log out</MenuItem>
            </MenuContent>
          </Menu>
        )}
      </div>
    </header>
  )
}
