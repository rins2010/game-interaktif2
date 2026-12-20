// Tiny external store (no extra dependency). React subscribes via hooks/useWorld.js,
// the render loop reads it directly with getState().
const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()
const t = parseFloat(params.get('time'))
const hasTime = Number.isFinite(t)

let state = {
  timeOfDay: hasTime ? ((t % 24) + 24) % 24 : 14, // 0-24h. ?time=21 pins the time and disables the cycle
  dayCycle: !hasTime && params.get('cycle') !== '0',
  dayLengthSec: 300, // real seconds for a full 24h cycle
  weather: 'sunny', // visuals arrive in Stage 3; the state is already controllable
  likeEnergy: 0, // 0..1, raised by LIKE events, decays over time; makes NPCs more active
  npcCount: 0,
  activeSpecial: null, // { name, until, by }
  events: [], // newest first, max 60
  stats: { total: 0, comment: 0, gift: 0, like: 0, follow: 0, share: 0 },
}

const listeners = new Set()

export const worldStore = {
  getState: () => state,
  setState(patch) {
    state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }
    listeners.forEach((l) => l())
  },
  subscribe(l) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}

export function logEvent(entry) {
  worldStore.setState((s) => ({
    events: [entry, ...s.events].slice(0, 60),
    stats: { ...s.stats, total: s.stats.total + 1, [entry.type]: (s.stats[entry.type] || 0) + 1 },
  }))
}

export function addLikes(count) {
  worldStore.setState((s) => ({ likeEnergy: Math.min(1, s.likeEnergy + count * 0.02) }))
}
