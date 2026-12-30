import { useSyncExternalStore } from 'react'

/** Abonniert eine Live-Quelle (siehe sheet.js): { data, updatedAt, stale, loading } */
export function useLiveSource(source) {
  return useSyncExternalStore(source.subscribe, source.getState)
}
