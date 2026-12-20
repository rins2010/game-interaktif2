// Every source (simulation now, TikTok connector later) publishes RAW events here.
// Events are validated/normalized once, then delivered to subscribers (the world router).
import { normalizeEvent } from '../game/events/eventTypes.js'

const subscribers = new Set()

export function subscribeEvents(fn) {
  subscribers.add(fn)
  return () => subscribers.delete(fn)
}

export function publishEvent(raw) {
  const evt = normalizeEvent(raw)
  if (!evt) return null
  subscribers.forEach((fn) => {
    try {
      fn(evt)
    } catch (err) {
      console.error('[eventBus] handler failed', err)
    }
  })
  return evt
}
