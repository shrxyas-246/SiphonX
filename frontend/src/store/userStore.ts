import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { getVideo, type Category } from '@/data/mockVideos'
import { setEventUser, track } from '@/services/events'

export interface WatchEntry {
  id: string
  /** Where playback stopped, in seconds. */
  position: number
  /** Seconds really watched (seeking does not count). */
  watched: number
  at: string
}

export interface User {
  id: string
  name: string
  email: string
  joined: string
  note: string
}

export interface Settings {
  theme: 'dark' | 'light'
  effects: boolean
  autoplayNext: boolean
  previewOnHover: boolean
  notifyNew: boolean
  notifyWeekly: boolean
  saveHistory: boolean
  useActivity: boolean
}

interface Activity {
  interests: Category[]
  saved: { id: string; at: string }[]
  liked: { id: string; at: string }[]
  disliked: string[]
  history: WatchEntry[]
  searches: string[]
}

interface State extends Activity {
  user: User | null
  settings: Settings
  signIn: (demo: DemoUser) => void
  signUp: (name: string, email: string, interests: Category[]) => void
  signOut: () => void
  setInterests: (c: Category[]) => void
  toggleSave: (id: string, surface?: string) => boolean
  toggleLike: (id: string, surface?: string) => boolean
  toggleDislike: (id: string, surface?: string) => boolean
  recordWatch: (id: string, position: number, watched: number) => void
  restoreHistory: (h: WatchEntry[]) => void
  removeHistory: (id: string) => void
  clearHistory: () => void
  addSearch: (q: string) => void
  removeSearch: (q: string) => void
  clearSearches: () => void
  setSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void
}

const ago = (days: number, hours = 0) => new Date(Date.now() - days * 86_400_000 - hours * 3_600_000).toISOString()
const seen = (id: string, share: number, days: number, hours = 0): WatchEntry => {
  const d = getVideo(id)!.duration
  return { id, position: Math.round(d * Math.min(share, 1)), watched: Math.round(d * share), at: ago(days, hours) }
}

export interface DemoUser {
  user: User
  activity: () => Activity
}

/** The two example learners from the PRD, with some made-up activity. */
export const DEMO_USERS: DemoUser[] = [
  {
    user: { id: 'user_001', name: 'Asha Menon', email: 'asha@example.com', joined: '2026-11-02', note: 'Learning Python from scratch' },
    activity: () => ({
      interests: ['Education', 'Technology', 'Science'],
      saved: [{ id: 'video_108', at: ago(1) }, { id: 'video_101', at: ago(2) }, { id: 'video_117', at: ago(6) }, { id: 'video_120', at: ago(9) }],
      liked: [{ id: 'video_107', at: ago(1, 2) }, { id: 'video_106', at: ago(3) }, { id: 'video_110', at: ago(5) }],
      disliked: [],
      history: [
        seen('video_107', 0.62, 0, 3), seen('video_106', 1, 1, 1), seen('video_102', 0.34, 1, 4), seen('video_110', 0.97, 2, 2),
        seen('video_109', 0.48, 4), seen('video_124', 0.12, 5), seen('video_112', 1, 6),
      ],
      searches: ['python basics', 'sorting', 'planets'],
    }),
  },
  {
    user: { id: 'user_002', name: 'Rahul Verma', email: 'rahul@example.com', joined: '2026-10-18', note: 'Moving from Python into machine learning' },
    activity: () => ({
      interests: ['Technology', 'Gaming', 'Music'],
      saved: [{ id: 'video_105', at: ago(0, 5) }, { id: 'video_104', at: ago(1) }, { id: 'video_113', at: ago(4) }, { id: 'video_126', at: ago(7) }],
      liked: [{ id: 'video_101', at: ago(1) }, { id: 'video_116', at: ago(3) }, { id: 'video_125', at: ago(8) }],
      disliked: ['video_129'],
      history: [
        seen('video_101', 0.71, 0, 2), seen('video_108', 0.93, 1), seen('video_116', 0.55, 2), seen('video_103', 1, 3),
        seen('video_125', 0.95, 4), seen('video_111', 0.22, 6),
      ],
      searches: ['vector search', 'transformers', 'game design'],
    }),
  },
]

const empty: Activity = { interests: [], saved: [], liked: [], disliked: [], history: [], searches: [] }
const now = () => new Date().toISOString()

export const useUser = create<State>()(
  persist(
    (set, get) => ({
      user: null,
      ...empty,
      settings: {
        theme: 'dark', effects: true, autoplayNext: true, previewOnHover: true,
        notifyNew: true, notifyWeekly: false, saveHistory: true, useActivity: true,
      },
      signIn: (d) => {
        setEventUser(d.user.id)
        set({ user: d.user, ...d.activity() })
      },
      signUp: (name, email, interests) => {
        const user = { id: `user_${Math.floor(100 + Math.random() * 899)}`, name, email, joined: now().slice(0, 10), note: 'New here' }
        setEventUser(user.id)
        set({ ...empty, user, interests })
      },
      signOut: () => {
        setEventUser('guest')
        set({ user: null, ...empty })
      },
      setInterests: (interests) => set({ interests }),
      toggleSave: (id, surface) => {
        const on = !get().saved.some((x) => x.id === id)
        set((s) => ({ saved: on ? [{ id, at: now() }, ...s.saved] : s.saved.filter((x) => x.id !== id) }))
        if (on) track('save', { content_id: id, surface })
        return on
      },
      toggleLike: (id, surface) => {
        const on = !get().liked.some((x) => x.id === id)
        set((s) => ({
          liked: on ? [{ id, at: now() }, ...s.liked] : s.liked.filter((x) => x.id !== id),
          disliked: s.disliked.filter((x) => x !== id),
        }))
        if (on) track('like', { content_id: id, surface })
        return on
      },
      toggleDislike: (id, surface) => {
        const on = !get().disliked.includes(id)
        set((s) => ({
          disliked: on ? [id, ...s.disliked] : s.disliked.filter((x) => x !== id),
          liked: s.liked.filter((x) => x.id !== id),
        }))
        if (on) track('dislike', { content_id: id, surface })
        return on
      },
      recordWatch: (id, position, watched) => {
        if (!get().settings.saveHistory) return
        set((s) => {
          const old = s.history.find((h) => h.id === id)
          return {
            history: [{ id, position: Math.round(position), watched: Math.round((old?.watched ?? 0) + watched), at: now() }, ...s.history.filter((h) => h.id !== id)],
          }
        })
      },
      restoreHistory: (history) => set({ history }),
      removeHistory: (id) => set((s) => ({ history: s.history.filter((h) => h.id !== id) })),
      clearHistory: () => set({ history: [] }),
      addSearch: (q) => set((s) => ({ searches: [q, ...s.searches.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 10) })),
      removeSearch: (q) => set((s) => ({ searches: s.searches.filter((x) => x !== q) })),
      clearSearches: () => set({ searches: [] }),
      setSetting: (k, v) => set((s) => ({ settings: { ...s.settings, [k]: v } })),
    }),
    {
      name: 'siphonx-user',
      version: 1,
      storage: createJSONStorage(() => ({
        getItem: (k) => { try { return localStorage.getItem(k) } catch { return null } },
        setItem: (k, v) => { try { localStorage.setItem(k, v) } catch { /* storage blocked: keep going in memory */ } },
        removeItem: (k) => { try { localStorage.removeItem(k) } catch { /* same */ } },
      })),
      onRehydrateStorage: () => (s) => { if (s?.user) setEventUser(s.user.id) },
    },
  ),
)

export const progressOf = (h: WatchEntry | undefined) => {
  const v = h && getVideo(h.id)
  return v ? Math.min(1, h.position / v.duration) : 0
}
