/**
 * Made-up numbers for the admin pages. A fixed seed keeps them the same on
 * every load, and every total is added up from the same rows, so the cards,
 * charts and tables always agree with each other.
 */
import { CATEGORIES, VIDEOS, type Category } from './mockVideos'
import type { EventType, TrackedEvent } from '@/services/events'
import { recommend, type TasteInput } from '@/services/recommendation'
import { DEMO_USERS, progressOf } from '@/store/userStore'
import { rng } from '@/lib/random'

export interface Day {
  date: string
  active: number
  shown: number
  watching: number
  liked: number
  skipped: number
  plays: number
  watchSeconds: number
}

const r = rng(2026)
const today = new Date()
export const DAYS: Day[] = Array.from({ length: 60 }, (_, i) => {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (59 - i))
  const weekend = [0, 6].includes(d.getDay()) ? 1.22 : 1
  const active = Math.round((168 + i * 2.1) * weekend * (0.94 + r() * 0.12))
  const plays = Math.round(active * (3.1 + r() * 0.6))
  return {
    date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    active,
    shown: Math.round(active * (38 + r() * 7)),
    watching: Math.round(plays * (2.5 + r() * 0.4)),
    liked: Math.round(plays * (0.21 + r() * 0.05)),
    skipped: Math.round(plays * (0.17 + r() * 0.05)),
    plays,
    watchSeconds: Math.round(plays * (372 + r() * 70 + i * 0.7)),
  }
})
export const TOTAL_USERS = 500

export const CATEGORY_STATS = CATEGORIES.map((category) => {
  const plays = Math.round(900 + r() * 2600)
  return { category, plays, finished: Math.round(plays * (0.31 + r() * 0.34)) }
}).sort((a, b) => b.finished / b.plays - a.finished / a.plays)

/* ---------- Simulated users ---------- */

export interface SimUser {
  id: string
  name: string
  taste: TasteInput
  minutesPerDay: number[]
  sessionsPerWeek: number
}

const NAMES = ['Meera Iyer', 'Kabir Shah', 'Lena Hoff', 'Tomás Rey', 'Aiko Mori', 'Dev Patel', 'Sara Lind', 'Omar Aziz', 'Nina Kovac', 'Jon Bell', 'Priya Nair', 'Leo Marsh', 'Ines Duarte', 'Arjun Das', 'Maya Cole', 'Felix Braun', 'Zoya Khan', 'Eli Stone']
const fromDemo = (i: number): SimUser => {
  const a = DEMO_USERS[i].activity()
  return {
    id: DEMO_USERS[i].user.id, name: DEMO_USERS[i].user.name,
    taste: { interests: a.interests, saved: a.saved.map((s) => s.id), liked: a.liked.map((s) => s.id), disliked: a.disliked, history: a.history.map((h) => ({ id: h.id, share: progressOf(h) })) },
    minutesPerDay: Array.from({ length: 14 }, () => Math.round(12 + r() * 46)), sessionsPerWeek: 6 + i,
  }
}
export const SIM_USERS: SimUser[] = [
  fromDemo(0),
  fromDemo(1),
  ...NAMES.map((name, i): SimUser => {
    const interests = [...CATEGORIES].sort(() => r() - 0.5).slice(0, 2 + Math.floor(r() * 2)) as Category[]
    const pool = [...VIDEOS].sort((a, b) => (interests.includes(b.category) ? 1 : 0) - (interests.includes(a.category) ? 1 : 0) + (r() - 0.5) * 0.9)
    const history = pool.slice(0, 6 + Math.floor(r() * 7)).map((v) => ({ id: v.id, share: Math.min(1, 0.15 + r() * 1.05) }))
    const good = history.filter((h) => h.share > 0.6).map((h) => h.id)
    return {
      id: `user_${String(i + 3).padStart(3, '0')}`, name, minutesPerDay: Array.from({ length: 14 }, () => Math.max(0, Math.round(r() * 55 - 6))), sessionsPerWeek: 2 + Math.floor(r() * 9),
      taste: { interests, history, liked: good.slice(0, 3), saved: good.slice(2, 5), disliked: history.filter((h) => h.share < 0.2).map((h) => h.id).slice(0, 1) },
    }
  }),
]

/** Which videos the recommender picks most often across all simulated users. */
export const MOST_RECOMMENDED = (() => {
  const n = new Map<string, number>()
  SIM_USERS.forEach((u) => recommend(u.taste, 10).forEach((v) => n.set(v.id, (n.get(v.id) ?? 0) + 1)))
  return [...n].map(([id, users]) => ({ video: VIDEOS.find((v) => v.id === id)!, users })).sort((a, b) => b.users - a.users || b.video.views - a.video.views).slice(0, 6)
})()

/* ---------- Simulated live events ---------- */

const MIX: [EventType, number][] = [['impression', 46], ['click', 14], ['play', 12], ['watch_progress', 13], ['completion', 4], ['like', 4], ['save', 3], ['skip', 2.5], ['dislike', 0.7], ['share', 0.8]]
let n = 0
export function simulatedEvent(at = Date.now()): TrackedEvent {
  let k = Math.random() * MIX.reduce((s, m) => s + m[1], 0)
  const event_type = MIX.find((m) => (k -= m[1]) <= 0)?.[0] ?? 'impression'
  const v = VIDEOS[Math.floor(Math.random() * VIDEOS.length)]
  const timed = ['watch_progress', 'completion', 'skip'].includes(event_type)
  return {
    event_id: `sim_${(++n).toString().padStart(6, '0')}`,
    user_id: SIM_USERS[Math.floor(Math.random() * SIM_USERS.length)].id,
    event_type,
    content_id: v.id,
    ...(timed ? { watch_duration: event_type === 'skip' ? Math.floor(Math.random() * 5) : event_type === 'completion' ? Math.round(v.duration * 0.25) : 15 + Math.floor(Math.random() * 240) } : {}),
    ...(event_type === 'impression' ? { position: 1 + Math.floor(Math.random() * 12) } : {}),
    timestamp: new Date(at).toISOString(),
  }
}

/* ---------- Model evaluation (sample numbers) ---------- */

export interface ModelRun {
  version: string
  name: string
  status: 'Live' | 'Candidate' | 'Retired'
  precision: Record<5 | 10 | 20, number>
  recall: Record<5 | 10 | 20, number>
  ndcg: Record<5 | 10 | 20, number>
  coverage: number
  diversity: number
  latencyMs: number
}
export const MODELS: ModelRun[] = [
  { version: 'V1', name: 'Popularity baseline', status: 'Retired', precision: { 5: 0.112, 10: 0.094, 20: 0.071 }, recall: { 5: 0.081, 10: 0.137, 20: 0.206 }, ndcg: { 5: 0.118, 10: 0.131, 20: 0.158 }, coverage: 0.22, diversity: 0.31, latencyMs: 9 },
  { version: 'V2', name: 'Collaborative filtering', status: 'Live', precision: { 5: 0.196, 10: 0.163, 20: 0.121 }, recall: { 5: 0.149, 10: 0.241, 20: 0.352 }, ndcg: { 5: 0.207, 10: 0.229, 20: 0.268 }, coverage: 0.58, diversity: 0.49, latencyMs: 34 },
  { version: 'V3', name: 'Improved ranking', status: 'Candidate', precision: { 5: 0.224, 10: 0.185, 20: 0.134 }, recall: { 5: 0.171, 10: 0.274, 20: 0.389 }, ndcg: { 5: 0.241, 10: 0.262, 20: 0.301 }, coverage: 0.61, diversity: 0.52, latencyMs: 61 },
]
export const GATE = [
  { name: 'NDCG@10', rule: 'at least 5% better than live', pass: (c: ModelRun, l: ModelRun) => c.ndcg[10] >= l.ndcg[10] * 1.05, value: (m: ModelRun) => m.ndcg[10].toFixed(3) },
  { name: 'Recall@10', rule: 'not lower than live', pass: (c: ModelRun, l: ModelRun) => c.recall[10] >= l.recall[10], value: (m: ModelRun) => m.recall[10].toFixed(3) },
  { name: 'Coverage', rule: 'not lower than live', pass: (c: ModelRun, l: ModelRun) => c.coverage >= l.coverage, value: (m: ModelRun) => `${Math.round(m.coverage * 100)}%` },
  { name: 'Diversity', rule: 'not lower than live', pass: (c: ModelRun, l: ModelRun) => c.diversity >= l.diversity, value: (m: ModelRun) => m.diversity.toFixed(2) },
  { name: 'Ranking latency', rule: 'under 80 ms', pass: (c: ModelRun) => c.latencyMs < 80, value: (m: ModelRun) => `${m.latencyMs} ms` },
]
export const AB_TEST = { a: { model: 'V2', shown: 48_210, clicks: 3_953 }, b: { model: 'V3', shown: 47_988, clicks: 4_271 } }
