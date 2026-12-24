import { LogOut, Moon, Sun } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { PAGE, PageTitle } from '@/components/layout/MainLayout'
import { Button, button } from '@/components/ui/button'
import { Chip, Switch } from '@/components/ui/controls'
import { cn } from '@/lib/utils'
import { useUser, type Settings as S } from '@/store/userStore'

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid gap-x-10 gap-y-3 border-t border-line py-7 md:grid-cols-[200px_minmax(0,1fr)]">
    <h2 className="text-lg font-semibold">{title}</h2>
    <div className="grid gap-5">{children}</div>
  </section>
)
const Line = ({ id, label, note, children, wrap }: { id?: string; label: string; note: string; children: ReactNode; wrap?: boolean }) => (
  <div className={cn('flex items-center justify-between gap-x-6 gap-y-3', wrap && 'max-sm:flex-wrap')}>
    <div><label htmlFor={id} className="font-medium">{label}</label><p className="text-[15px] text-muted">{note}</p></div>
    {children}
  </div>
)

export default function Settings() {
  const { settings, setSetting, user, signOut } = useUser()
  const go = useNavigate()
  const toggle = (k: { [K in keyof S]: S[K] extends boolean ? K : never }[keyof S], label: string, note: string) => (
    <Line id={k} label={label} note={note}><Switch id={k} checked={settings[k]} onCheckedChange={(v) => setSetting(k, v)} /></Line>
  )
  return (
    <div className={cn(PAGE, 'max-w-[960px]')}>
      <PageTitle title="Settings" />
      <Group title="Appearance">
        <Line wrap label="Theme" note="Dark is made for watching. Light is easier in a bright room.">
          <span className="flex gap-2" role="group" aria-label="Theme">
            <Chip on={settings.theme === 'dark'} onClick={() => setSetting('theme', 'dark')} className="flex items-center gap-2"><Moon size={16} /> Dark</Chip>
            <Chip on={settings.theme === 'light'} onClick={() => setSetting('theme', 'light')} className="flex items-center gap-2"><Sun size={16} /> Light</Chip>
          </span>
        </Line>
        {toggle('effects', '3D effects', 'The curved wall, leaning cards and taste map. Turn off on slower laptops.')}
      </Group>
      <Group title="Playback">
        {toggle('autoplayNext', 'Play the next video', 'Starts eight seconds after a video ends.')}
        {toggle('previewOnHover', 'Preview on hover', 'Plays a short clip when the mouse rests on a video.')}
      </Group>
      <Group title="Notifications">
        {toggle('notifyNew', 'New videos', 'Show new uploads under the bell.')}
        {toggle('notifyWeekly', 'Weekly summary', 'One message on Monday with what you missed.')}
      </Group>
      <Group title="Privacy">
        {toggle('saveHistory', 'Save watch history', 'Keeps your place in videos you started.')}
        {toggle('useActivity', 'Use my activity for recommendations', 'When off, your feed uses only the topics you picked.')}
      </Group>
      <Group title="Account">
        <Line label="Topics you like" note="Choose them on your profile."><Link to="/profile" className={button()}>Manage interests</Link></Line>
        <Line label={user!.name} note={user!.email}><Button variant="danger" onClick={() => { signOut(); go('/login') }}><LogOut /> Log out</Button></Line>
      </Group>
    </div>
  )
}
