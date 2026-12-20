import { useSyncExternalStore } from 'react'
import { worldStore } from '../services/worldStore.js'

// Selector must return a primitive or a stable reference (e.g. s => s.npcCount).
export function useWorld(selector = (s) => s) {
  const get = () => selector(worldStore.getState())
  return useSyncExternalStore(worldStore.subscribe, get, get)
}
