import { useMemo } from 'react'
import type { TasteInput } from '@/services/recommendation'
import { progressOf, useUser } from './userStore'

/** The signed-in user's activity, in the shape the recommender needs. */
export function useTaste(): TasteInput {
  const { interests, saved, liked, disliked, history, settings } = useUser()
  return useMemo(
    () =>
      settings.useActivity
        ? { interests, saved: saved.map((s) => s.id), liked: liked.map((s) => s.id), disliked, history: history.map((h) => ({ id: h.id, share: progressOf(h) })) }
        : { interests, saved: [], liked: [], disliked, history: [] },
    [interests, saved, liked, disliked, history, settings.useActivity],
  )
}
