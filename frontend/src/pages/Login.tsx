import { ArrowLeft } from 'lucide-react'
import { lazy, useState } from 'react'
import { useNavigate } from 'react-router'
import { Avatar } from '@/components/layout/Avatar'
import { Logo } from '@/components/layout/Logo'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/controls'
import { CATEGORIES, type Category } from '@/data/mockVideos'
import { DEMO_USERS, useUser } from '@/store/userStore'
import { SafeScene } from '@/three/SafeScene'

const Vortex = lazy(() => import('@/three/Vortex').then((m) => ({ default: m.Vortex })))

const field = 'h-12 w-full rounded-xl border border-white/20 bg-black/35 px-4 text-base text-white placeholder:text-white/50'

export default function Login() {
  const go = useNavigate()
  const { signIn, signUp } = useUser()
  const [step, setStep] = useState<'start' | 'details' | 'interests'>('start')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [picked, setPicked] = useState<Category[]>([])
  const [leaving, setLeaving] = useState(false)

  const enter = (then: () => void) => {
    setLeaving(true)
    setTimeout(() => { then(); go('/') }, 750)
  }
  const flip = (c: Category) => setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]))

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#070915] text-white">
      <SafeScene fallback={null}><Vortex boost={leaving} /></SafeScene>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070915] via-[#070915]/60 via-38% to-transparent to-65% max-lg:bg-gradient-to-t max-lg:via-[#070915]/90 max-lg:via-58% max-lg:to-90%" />
      <div className={`relative flex min-h-dvh flex-col px-5 py-6 transition-opacity duration-500 sm:px-12 ${leaving ? 'opacity-0' : ''}`}>
        <Logo />
        <div className="my-auto w-full max-w-[440px] py-10 max-lg:mb-4 max-lg:mt-auto">
          {step === 'start' && (
            <>
              <h1 className="text-[clamp(38px,5vw,58px)] font-semibold leading-[1.02] tracking-[-0.035em]">Thousands of videos in. The right few out.</h1>
              <p className="mt-4 max-w-[38ch] text-lg text-white/75">SiphonX learns from what you watch, skip and save, then builds a feed that is yours.</p>
              <p className="mt-9 text-[15px] text-white/75">Try it as a demo learner</p>
              <div className="mt-3 grid gap-2.5">
                {DEMO_USERS.map((d) => (
                  <button key={d.user.id} type="button" onClick={() => enter(() => signIn(d))} className="flex items-center gap-3.5 rounded-2xl border border-white/15 bg-white/8 p-3 text-left backdrop-blur-md transition-colors hover:border-white/40 hover:bg-white/15">
                    <Avatar name={d.user.name} className="size-11" />
                    <span><span className="block font-medium">Continue as {d.user.name.split(' ')[0]}</span><span className="text-sm text-white/70">{d.user.note}</span></span>
                  </button>
                ))}
              </div>
              <Button variant="primary" size="lg" className="mt-4 w-full" onClick={() => setStep('details')}>Create a new account</Button>
            </>
          )}
          {step === 'details' && (
            <form onSubmit={(e) => { e.preventDefault(); setStep('interests') }}>
              <button type="button" onClick={() => setStep('start')} className="mb-6 flex items-center gap-2 text-[15px] text-white/75 hover:text-white"><ArrowLeft size={18} /> Back</button>
              <h1 className="text-4xl font-semibold tracking-tight">Create your account</h1>
              <p className="mt-2 text-white/70">This is a demo. Your details stay in this browser and no password is needed.</p>
              <label className="mt-7 block text-[15px]" htmlFor="signup-name">Name</label>
              <input id="signup-name" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={`${field} mt-1.5`} />
              <label className="mt-4 block text-[15px]" htmlFor="signup-email">Email</label>
              <input id="signup-email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={`${field} mt-1.5`} />
              <Button type="submit" variant="primary" size="lg" className="mt-6 w-full">Next: choose topics</Button>
            </form>
          )}
          {step === 'interests' && (
            <>
              <button type="button" onClick={() => setStep('details')} className="mb-6 flex items-center gap-2 text-[15px] text-white/75 hover:text-white"><ArrowLeft size={18} /> Back</button>
              <h1 className="text-4xl font-semibold tracking-tight">What do you like to watch?</h1>
              <p className="mt-2 text-white/70">Pick at least two. We use them for your first feed, before you have watched anything.</p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                {CATEGORIES.map((c) => (
                  <Chip key={c} on={picked.includes(c)} onClick={() => flip(c)} className={picked.includes(c) ? 'bg-white text-black' : 'border-white/25 text-white hover:bg-white/15 hover:text-white'}>{c}</Chip>
                ))}
              </div>
              <Button variant="primary" size="lg" className="mt-7 w-full" disabled={picked.length < 2} onClick={() => enter(() => signUp(name.trim(), email.trim(), picked))}>
                {picked.length < 2 ? `Pick ${2 - picked.length} more` : 'Build my feed'}
              </Button>
            </>
          )}
        </div>
      </div>
    </main>
  )
}
