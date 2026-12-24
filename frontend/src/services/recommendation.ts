/**
 * A small stand-in for the real recommendation engine. It runs in the browser
 * on mock data, using plain arithmetic: no trained model is involved.
 * It keeps the same two stages as the architecture doc, so the FastAPI version
 * can replace it later:
 *   1. retrieve() collects candidates from several sources
 *   2. rank() scores and orders them for one user
 */
import { VIDEOS, getVideo, type Category, type MockVideo } from '@/data/mockVideos'
import { SIGNAL_WEIGHT } from './events'

export interface TasteInput {
  interests: Category[]
  saved: string[]
  liked: string[]
  disliked: string[]
  history: { id: string; share: number }[]
}

export const SOURCES = ['Similar content', 'Similar viewers', 'Trending', 'New'] as const
export type Source = (typeof SOURCES)[number]

export interface Candidate {
  video: MockVideo
  source: Source
  score: number
}

export interface Ranked {
  video: MockVideo
  sources: Source[]
  retrieval: number
  score: number
  parts: { name: string; value: number }[]
}

const cosine = (a: Map<string, number>, b: Map<string, number>) => {
  let dot = 0
  let na = 0
  let nb = 0
  a.forEach((v, k) => { dot += v * (b.get(k) ?? 0); na += v * v })
  b.forEach((v) => (nb += v * v))
  return na && nb ? dot / Math.sqrt(na * nb) : 0
}

const vector = (v: MockVideo) => new Map<string, number>([...v.tags.map((t) => [t, 1] as [string, number]), [`c:${v.category}`, 1]])
const VECTORS = new Map(VIDEOS.map((v) => [v.id, vector(v)]))
const maxViews = Math.max(...VIDEOS.map((v) => v.views))

/** Adds up everything the user did into one weight per topic. */
export function tasteOf(u: TasteInput) {
  const t = new Map<string, number>()
  const add = (id: string, w: number) => VECTORS.get(id)?.forEach((x, k) => t.set(k, (t.get(k) ?? 0) + x * w))
  u.interests.forEach((c) => t.set(`c:${c}`, (t.get(`c:${c}`) ?? 0) + 3))
  u.saved.forEach((id) => add(id, SIGNAL_WEIGHT.save))
  u.liked.forEach((id) => add(id, SIGNAL_WEIGHT.like))
  u.disliked.forEach((id) => add(id, SIGNAL_WEIGHT.dislike))
  u.history.forEach((h) => add(h.id, h.share >= 0.9 ? SIGNAL_WEIGHT.completion : h.share * 2))
  t.forEach((v, k) => v <= 0 && t.delete(k))
  return t
}

/** Share of interest per category, 0 to 1, strongest first. */
export function categoryTaste(u: TasteInput) {
  const t = tasteOf(u)
  const rows = [...new Set(VIDEOS.map((v) => v.category))].map((c) => ({ category: c, weight: t.get(`c:${c}`) ?? 0 }))
  const top = Math.max(...rows.map((r) => r.weight), 1)
  return rows.map((r) => ({ category: r.category, share: r.weight / top })).sort((a, b) => b.share - a.share)
}

export const similarTo = (id: string, n = 8) =>
  VIDEOS.filter((v) => v.id !== id)
    .map((v) => ({ video: v, score: cosine(VECTORS.get(id)!, VECTORS.get(v.id)!) }))
    .sort((a, b) => b.score - a.score || b.video.views - a.video.views)
    .slice(0, n)

const trendScore = (v: MockVideo) => (v.views / maxViews) ** 0.5 / (1 + v.addedDaysAgo / 30)
const freshScore = (v: MockVideo) => Math.exp(-v.addedDaysAgo / 14)

export function retrieve(u: TasteInput, only?: Source): Candidate[] {
  const taste = tasteOf(u)
  const done = new Set(u.history.filter((h) => h.share >= 0.9).map((h) => h.id))
  const blocked = new Set(u.disliked)
  const pool = VIDEOS.filter((v) => !done.has(v.id) && !blocked.has(v.id))
  const top = (source: Source, score: (v: MockVideo) => number, n: number): Candidate[] =>
    only && only !== source
      ? []
      : pool.map((video) => ({ video, source, score: Math.min(1, score(video)) })).filter((c) => c.score > 0.05).sort((a, b) => b.score - a.score).slice(0, n)
  const seeds = [...new Set([...u.liked, ...u.saved])].slice(0, 5)
  return [
    ...top('Similar content', (v) => cosine(taste, VECTORS.get(v.id)!), 12),
    // Mock of "people who liked this also liked": closeness to each liked or saved video.
    ...top('Similar viewers', (v) => (seeds.includes(v.id) ? 0 : Math.max(0, ...seeds.map((s) => cosine(VECTORS.get(s)!, VECTORS.get(v.id)!)))) * 0.9, 10),
    ...top('Trending', trendScore, 8),
    ...top('New', freshScore, 6),
  ]
}

export const RANK_WEIGHTS = { topic: 0.5, interest: 0.2, popular: 0.15, fresh: 0.15, seen: -0.25 }

export function rank(u: TasteInput, candidates: Candidate[]): Ranked[] {
  const taste = tasteOf(u)
  const merged = new Map<string, Ranked>()
  for (const c of candidates) {
    const m = merged.get(c.video.id)
    if (m) {
      m.sources.push(c.source)
      m.retrieval = Math.max(m.retrieval, c.score)
      continue
    }
    const started = u.history.find((h) => h.id === c.video.id)
    const parts = [
      { name: 'Topic match', value: RANK_WEIGHTS.topic * cosine(taste, VECTORS.get(c.video.id)!) },
      { name: 'Chosen interest', value: u.interests.includes(c.video.category) ? RANK_WEIGHTS.interest : 0 },
      { name: 'Popularity', value: RANK_WEIGHTS.popular * (c.video.views / maxViews) ** 0.5 },
      { name: 'Freshness', value: RANK_WEIGHTS.fresh * freshScore(c.video) },
      { name: 'Already started', value: started ? RANK_WEIGHTS.seen * Math.min(1, started.share + 0.3) : 0 },
    ]
    merged.set(c.video.id, {
      video: c.video, sources: [c.source], retrieval: c.score, parts,
      score: Math.max(0, parts.reduce((s, x) => s + x.value, 0)),
    })
  }
  return [...merged.values()].sort((a, b) => b.score - a.score)
}

/** Keeps one topic from filling the whole row: at most two in a row per category. */
export function spread(list: Ranked[]) {
  const rest = [...list]
  const out: Ranked[] = []
  while (rest.length) {
    const [a, b] = out.slice(-2)
    const i = a && b && a.video.category === b.video.category ? rest.findIndex((r) => r.video.category !== b.video.category) : 0
    out.push(...rest.splice(Math.max(0, i), 1))
  }
  return out
}

export const recommend = (u: TasteInput, n = 12) => spread(rank(u, retrieve(u))).slice(0, n).map((r) => r.video)
export const trending = (n = 12) => [...VIDEOS].sort((a, b) => trendScore(b) - trendScore(a)).slice(0, n)
export const newest = (n = 12) => [...VIDEOS].sort((a, b) => a.addedDaysAgo - b.addedDaysAgo).slice(0, n)

export function searchVideos(q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return VIDEOS.map((video) => {
    const title = video.title.toLowerCase()
    const other = `${video.creator} ${video.category} ${video.tags.join(' ')} ${video.level}`.toLowerCase()
    const score = words.reduce((s, w) => s + (title.includes(w) ? 3 : 0) + (other.includes(w) ? 2 : 0) + (video.description.toLowerCase().includes(w) ? 1 : 0), 0)
    return { video, score, all: words.every((w) => `${title} ${other} ${video.description.toLowerCase()}`.includes(w)) }
  })
    .filter((r) => r.all)
    .sort((a, b) => b.score - a.score || b.video.views - a.video.views)
    .map((r) => r.video)
}

export { getVideo }
