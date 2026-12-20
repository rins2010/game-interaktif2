import { subscribeEvents } from '../services/eventBus.js'
import { worldStore } from '../services/worldStore.js'
import { handleWorldEvent } from './events/eventRouter.js'
import { npcSystem } from './npc/NpcSystem.js'

export const INITIAL_NPCS = 36
let started = false

// Wires everything together once: NPC count -> store, event bus -> router, first population.
export function initWorld() {
  if (started) return
  started = true
  npcSystem.onChange((count) => worldStore.setState({ npcCount: count }))
  subscribeEvents(handleWorldEvent)
  npcSystem.populate(INITIAL_NPCS)
}
