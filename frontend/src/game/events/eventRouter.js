// Turns normalized viewer events into changes in the world.
// To add a new reaction: add a rule below. Nothing here knows about TikTok.
import { npcSystem } from '../npc/NpcSystem.js'
import { worldStore, logEvent, addLikes } from '../../services/worldStore.js'
import { parseCommand } from './commandParser.js'

// Special events: how long they last and how NPCs react ('celebration' = gather & cheer, 'panic' = run away)
export const SPECIALS = {
  celebration: { duration: 45, npc: 'celebration' },
  panic: { duration: 15, npc: 'panic' },
  meteor: { duration: 15, npc: 'panic' },
  earthquake: { duration: 12, npc: 'panic' },
  flood: { duration: 20, npc: 'panic' },
  tornado: { duration: 18, npc: 'panic' },
  zombie: { duration: 25, npc: 'panic' },
}

// Gift name (lowercase) -> reaction. Unknown gifts fall back to a rule based on their diamond value.
export const GIFT_RULES = {
  rose: { spawn: 1 },
  tiktok: { spawn: 1 },
  gg: { spawn: 2 },
  'finger heart': { spawn: 2 },
  lion: { spawn: 10, special: 'celebration' },
  universe: { spawn: 30, special: 'celebration' },
}

function resolveGiftRule({ name, diamonds }) {
  const rule = GIFT_RULES[name.toLowerCase()]
  if (rule) return rule
  return {
    spawn: Math.min(30, Math.max(1, Math.round(diamonds / 5))),
    special: diamonds >= 500 ? 'celebration' : null,
  }
}

// Per-kind cooldowns so a flood of comments cannot spam the world
const COOLDOWN_MS = { weather: 4000, time: 4000, special: 8000, spawn: 1500 }
const lastRun = {}
function ready(kind) {
  const now = Date.now()
  if (now - (lastRun[kind] || 0) < COOLDOWN_MS[kind]) return false
  lastRun[kind] = now
  return true
}

export function triggerSpecial(name, by = 'system') {
  const def = SPECIALS[name]
  if (!def) return false
  worldStore.setState({ activeSpecial: { name, until: Date.now() + def.duration * 1000, by } })
  npcSystem.setMood(def.npc, def.duration)
  return true
}

function applyCommand(cmd, user) {
  if (!ready(cmd.action)) return 'cooldown'
  switch (cmd.action) {
    case 'weather':
      worldStore.setState({ weather: cmd.value })
      return `cuaca → ${cmd.value}`
    case 'time':
      worldStore.setState({ timeOfDay: cmd.value })
      return `waktu → ${cmd.value}:00`
    case 'spawn':
      return `+${npcSystem.spawn(cmd.value)} NPC`
    case 'special':
      return triggerSpecial(cmd.value, user) ? `kejadian → ${cmd.value}` : 'tidak dikenal'
    default:
      return ''
  }
}

function describe(evt) {
  switch (evt.type) {
    case 'comment': return `"${evt.data.text}"`
    case 'gift': return `${evt.data.count}× ${evt.data.name}`
    case 'like': return `${evt.data.count} like`
    default: return evt.type
  }
}

export function handleWorldEvent(evt) {
  let result = ''
  switch (evt.type) {
    case 'comment': {
      const cmd = parseCommand(evt.data.text)
      result = cmd ? applyCommand(cmd, evt.user) : ''
      break
    }
    case 'gift': {
      const rule = resolveGiftRule(evt.data)
      const added = npcSystem.spawn(Math.min(40, rule.spawn * evt.data.count))
      result = `+${added} NPC`
      if (rule.special && ready('special')) {
        triggerSpecial(rule.special, evt.user)
        result += ` · ${rule.special}`
      }
      break
    }
    case 'like':
      addLikes(evt.data.count)
      result = `energi ${Math.round(worldStore.getState().likeEnergy * 100)}%`
      break
    case 'follow':
      result = `+${npcSystem.spawn(1)} NPC`
      break
    case 'share':
      addLikes(10)
      result = 'energi naik'
      break
  }
  logEvent({ id: evt.id, ts: evt.ts, type: evt.type, user: evt.user, text: describe(evt), result })
}
