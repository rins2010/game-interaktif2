import { publishEvent } from '../eventBus.js'

/**
 * Connector interface. A connector is anything that produces viewer events.
 * Stage 6 adds a TikTok LIVE connector that implements the same shape
 * (start / stop / status, and calls this.emit(rawEvent) for every incoming event).
 *
 * Raw event formats accepted by emit():
 *   { type: 'comment', user, text }
 *   { type: 'gift',    user, giftName, count, diamonds }
 *   { type: 'like',    user, count }
 *   { type: 'follow',  user }
 *   { type: 'share',   user }
 */
export class BaseConnector {
  constructor(name) {
    this.name = name
    this.status = 'idle' // 'idle' | 'connecting' | 'connected' | 'error'
  }
  start() {}
  stop() {}
  emit(raw) {
    return publishEvent(raw)
  }
}
