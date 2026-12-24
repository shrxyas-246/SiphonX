/**
 * All event tracking lives in this one file. Pages and components only call
 * track(); they never talk to an API themselves.
 *
 * Today events are kept in the browser. When the backend is ready, replace
 * mockTransport with one that sends them to POST /api/v1/interactions.
 */
import { create } from 'zustand'

export const EVENT_TYPES = [
  'impression', 'click', 'play', 'watch_progress', 'completion', 'like', 'dislike', 'share', 'save', 'search', 'skip',
] as const
export type EventType = (typeof EVENT_TYPES)[number]

export interface TrackedEvent {
  event_id: string
  user_id: string
  event_type: EventType
  content_id?: string
  /** Seconds of video actually watched since the last event. */
  watch_duration?: number
  /** Share of the video watched so far, 0 to 1. */
  progress?: number
  /** Slot in the row or grid, counted from 1. */
  position?: number
  /** Where on the site it happened. */
  surface?: string
  query?: string
  timestamp: string
}

/** Rules from the PRD (section 5). Change them here only. */
export const RULES = {
  impressionVisibleMs: 1000,
  watchCountsAfterSec: 10,
  completionShare: 0.9,
  skipBeforeSec: 5,
  progressMilestones: [0.25, 0.5, 0.75],
}

/** How strongly each action says "more like this". Impressions are weakest. */
export const SIGNAL_WEIGHT: Record<EventType, number> = {
  impression: 0.02, click: 0.5, play: 0.8, watch_progress: 1.2, completion: 3, like: 4, dislike: -4, share: 2.5, save: 3, search: 0, skip: -1.5,
}

type Transport = (batch: TrackedEvent[]) => Promise<void>
const mockTransport: Transport = async () => {}
const transport: Transport = mockTransport

const KEY = 'siphonx-events'
const load = (): TrackedEvent[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}

export const useEvents = create<{ events: TrackedEvent[] }>(() => ({ events: load() }))

let currentUser = 'guest'
export const setEventUser = (id: string) => (currentUser = id)

const queue: TrackedEvent[] = []
let timer: number | undefined

/** Sends waiting events in one batch instead of one request per action. */
export function flush() {
  clearTimeout(timer)
  timer = undefined
  if (!queue.length) return
  void transport(queue.splice(0))
  try {
    localStorage.setItem(KEY, JSON.stringify(useEvents.getState().events))
  } catch {
    /* Storage can be full or blocked. Events stay in memory. */
  }
}

export function track(event_type: EventType, data: Omit<Partial<TrackedEvent>, 'event_type'> = {}) {
  const e: TrackedEvent = {
    event_id: crypto.randomUUID?.() ?? `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    user_id: currentUser,
    event_type,
    ...data,
    timestamp: new Date().toISOString(),
  }
  useEvents.setState((s) => ({ events: [e, ...s.events].slice(0, 600) }))
  queue.push(e)
  timer ??= window.setTimeout(flush, 2000)
  return e
}

export function clearEvents() {
  useEvents.setState({ events: [] })
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* nothing to clear */
  }
}

addEventListener('pagehide', flush)
