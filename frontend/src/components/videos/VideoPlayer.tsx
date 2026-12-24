import { Armchair, Maximize, Minimize, Pause, Play, RotateCcw, SkipForward, Volume1, Volume2, VolumeX } from 'lucide-react'
import { lazy, useCallback, useEffect, useRef, useState } from 'react'
import { Slider } from '@/components/ui/controls'
import { thumb, type MockVideo } from '@/data/mockVideos'
import { clock, cn } from '@/lib/utils'
import { RULES, track } from '@/services/events'
import { useUser } from '@/store/userStore'
import { supportsWebGL } from '@/lib/webgl'
import { SafeScene } from '@/three/SafeScene'

// The 3D code is downloaded only when a player opens.
const ScenePlayer = lazy(() => import('@/three/ScenePlayer').then((m) => ({ default: m.ScenePlayer })))

interface Props {
  video: MockVideo
  next: MockVideo
  onNext: () => void
  startAt: number
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]

export function VideoPlayer({ video, next, onNext, startAt }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const time = useRef(startAt)
  const ambient = useRef<HTMLCanvasElement>(null)
  const [playing, setPlaying] = useState(false)
  const [now, setNow] = useState(startAt)
  const [volume, setVolume] = useState(80)
  const [muted, setMuted] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [full, setFull] = useState(false)
  const [cinema, setCinema] = useState(false)
  const [ended, setEnded] = useState(false)
  const [count, setCount] = useState(8)
  const [idle, setIdle] = useState(false)
  const autoplayNext = useUser((s) => s.settings.autoplayNext)
  const canDraw = supportsWebGL()

  // What was really watched. Seeking moves the clock but does not count.
  const seen = useRef({ total: 0, unsent: 0, milestone: 0, started: false, done: false })

  const report = useCallback(
    (type: 'watch_progress' | 'completion' | 'skip') => {
      const s = seen.current
      track(type, { content_id: video.id, watch_duration: Math.round(s.unsent), progress: Number(Math.min(1, s.total / video.duration).toFixed(2)), surface: 'watch' })
      useUser.getState().recordWatch(video.id, time.current, s.unsent)
      s.unsent = 0
    },
    [video],
  )

  const leaving = useCallback(() => {
    const s = seen.current
    if (!s.started) return
    if (s.total < RULES.skipBeforeSec) report('skip')
    else if (s.unsent >= 1) report('watch_progress')
    s.started = false
  }, [report])

  useEffect(() => {
    addEventListener('pagehide', leaving)
    return () => {
      removeEventListener('pagehide', leaving)
      leaving()
    }
  }, [leaving])

  const play = useCallback(() => {
    if (time.current >= video.duration - 0.2) time.current = 0
    setEnded(false)
    setPlaying(true)
    if (!seen.current.started) {
      seen.current.started = true
      track('play', { content_id: video.id, surface: 'watch' })
    }
  }, [video])
  const pause = useCallback(() => {
    setPlaying(false)
    if (seen.current.unsent >= RULES.watchCountsAfterSec) report('watch_progress')
  }, [report])
  const toggle = useCallback(() => (playing ? pause() : play()), [playing, pause, play])

  // The clock. Runs only while playing.
  useEffect(() => {
    if (!playing) return
    let id = 0
    let last = performance.now()
    let shown = 0
    const tick = (t: number) => {
      const step = (Math.min(250, t - last) / 1000) * speed
      last = t
      time.current = Math.min(video.duration, time.current + step)
      const s = seen.current
      s.total += step
      s.unsent += step
      const share = s.total / video.duration
      const m = RULES.progressMilestones[s.milestone]
      if (m && share >= m) {
        s.milestone++
        report('watch_progress')
      }
      if (!s.done && share >= RULES.completionShare) {
        s.done = true
        report('completion')
      }
      if (t - shown > 200) {
        shown = t
        setNow(time.current)
      }
      if (time.current >= video.duration) {
        setNow(video.duration)
        setPlaying(false)
        setEnded(true)
        setCount(8)
        if (s.unsent >= 1) report('watch_progress')
        return
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [playing, speed, video, report])

  // Count down to the next video.
  useEffect(() => {
    if (!ended || !autoplayNext) return
    if (count <= 0) { onNext(); return }
    const id = setTimeout(() => setCount((c) => c - 1), 1000)
    return () => clearTimeout(id)
  }, [ended, autoplayNext, count, onNext])

  const seek = useCallback((t: number) => {
    time.current = Math.max(0, Math.min(video.duration - 0.05, t))
    setEnded(false)
    setNow(time.current)
  }, [video])

  const fullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void box.current?.requestFullscreen?.().catch(() => setFull((f) => !f))
  }, [])
  useEffect(() => {
    const f = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select,[role=slider],[role=menu],[role=dialog]') || e.ctrlKey || e.metaKey) return
      const k = e.key.toLowerCase()
      if (k === ' ' && (e.target as HTMLElement).closest('button,a')) return
      if (k === ' ' || k === 'k') { e.preventDefault(); toggle() }
      else if (k === 'arrowright') seek(time.current + 10)
      else if (k === 'arrowleft') seek(time.current - 10)
      else if (k === 'm') setMuted((m) => !m)
      else if (k === 'f') fullscreen()
      else if (k === 'c') setCinema((c) => !c)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [toggle, seek, fullscreen])

  // Hide the controls after a moment without mouse movement.
  const quiet = useRef<number>(undefined)
  const wake = () => {
    setIdle(false)
    clearTimeout(quiet.current)
    quiet.current = window.setTimeout(() => setIdle(true), 2600)
  }
  const hide = playing && idle
  const Vol = muted || volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2
  const btn = 'grid size-10 shrink-0 place-items-center rounded-full text-white transition-colors hover:bg-white/20'

  return (
    <div className="relative z-0">
      {/* Light from the video spills onto the page around the player. */}
      <canvas ref={ambient} width={32} height={18} aria-hidden className={cn('ambient pointer-events-none absolute -inset-x-[7%] -inset-y-[9%] h-[118%] w-[114%] -z-10 opacity-70 mix-blend-screen blur-[56px] saturate-150 transition-opacity duration-700', cinema && 'opacity-0')} />
      <div
        ref={box}
        onPointerMove={wake}
        onPointerLeave={() => setIdle(true)}
        className={cn('relative aspect-video overflow-hidden rounded-3xl bg-black shadow-2xl shadow-black/50', full && 'rounded-none', full && !document.fullscreenElement && 'fixed inset-0 z-50 aspect-auto', hide && 'cursor-none')}
      >
        <SafeScene fallback={<img src={thumb(video.id)} alt="" className="size-full object-cover" />}><ScenePlayer video={video} time={time} cinema={cinema} ambient={ambient} /></SafeScene>
        <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} className="absolute inset-0 grid place-items-center outline-none">
          {!playing && !ended && (
            <span className="grid size-20 place-items-center rounded-full bg-white/95 text-black shadow-2xl transition-transform hover:scale-105 max-sm:size-14 max-sm:-translate-y-5"><Play className="ml-1 size-8 max-sm:size-6" fill="currentColor" /></span>
          )}
        </button>

        {ended && (
          <div className="absolute inset-0 grid place-items-center bg-black/75 p-4 text-white backdrop-blur-sm">
            <div className="grid w-full max-w-md gap-4 text-center">
              <p className="text-[15px] text-white/75">{autoplayNext ? `Next video in ${count}` : 'Up next'}</p>
              <div className="mx-auto grid grid-cols-[150px_minmax(0,1fr)] items-center gap-4 text-left max-sm:grid-cols-1 max-sm:text-center">
                <img src={thumb(next.id)} alt="" className="aspect-video w-full rounded-xl object-cover max-sm:hidden" />
                <p className="text-lg font-semibold leading-snug">{next.title}</p>
              </div>
              <div className="flex justify-center gap-2">
                <button type="button" onClick={onNext} className="flex h-11 items-center gap-2 rounded-xl bg-white px-5 font-medium text-black"><Play size={17} fill="currentColor" /> Play now</button>
                <button type="button" onClick={() => { seen.current = { total: 0, unsent: 0, milestone: 0, started: false, done: false }; time.current = 0; play() }} className="flex h-11 items-center gap-2 rounded-xl bg-white/15 px-5 font-medium hover:bg-white/25"><RotateCcw size={17} /> Watch again</button>
              </div>
            </div>
          </div>
        )}

        <div className={cn('absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-3 pb-2.5 pt-14 text-white transition-opacity duration-300 sm:px-5', (hide || ended) && 'pointer-events-none opacity-0')}>
          <Slider label="Seek" min={0} max={video.duration} step={1} value={[now]} onValueChange={([v]) => seek(v)} aria-valuetext={`${clock(now)} of ${clock(video.duration)}`} />
          <div className="mt-1 flex items-center gap-1 sm:gap-1.5">
            <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} className={btn}>{playing ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}</button>
            <button type="button" onClick={onNext} aria-label={`Next video: ${next.title}`} title="Next video" className={btn}><SkipForward size={20} fill="currentColor" /></button>
            <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Unmute' : 'Mute'} title="Preview clips have no sound" className={cn(btn, 'max-sm:hidden')}><Vol size={20} /></button>
            <Slider label="Volume" className="w-20 max-md:hidden" min={0} max={100} value={[muted ? 0 : volume]} onValueChange={([v]) => { setVolume(v); setMuted(v === 0) }} />
            <span className="whitespace-nowrap px-2 text-sm tabular-nums">{clock(now)} <span className="text-white/65">/ {clock(video.duration)}</span></span>
            <span className="grow" />
            <select aria-label="Playback speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="h-9 rounded-lg bg-transparent px-1.5 text-sm font-medium hover:bg-white/20 [&>option]:text-black">
              {SPEEDS.map((s) => <option key={s} value={s}>{s}x</option>)}
            </select>
            {canDraw && <button type="button" aria-pressed={cinema} onClick={() => setCinema((c) => !c)} title="Cinema mode (C)" className={cn('flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors', cinema ? 'bg-violet' : 'bg-white/15 hover:bg-white/25')}><Armchair size={18} /><span className="max-sm:sr-only">Cinema</span></button>}
            <button type="button" onClick={fullscreen} aria-label={full ? 'Exit full screen' : 'Full screen'} title="Full screen (F)" className={btn}>{full ? <Minimize size={20} /> : <Maximize size={20} />}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
