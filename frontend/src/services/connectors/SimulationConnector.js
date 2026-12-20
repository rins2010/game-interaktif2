import { BaseConnector } from './BaseConnector.js'

// Fake viewers for testing without TikTok. Used by the dashboard.
export class SimulationConnector extends BaseConnector {
  constructor() {
    super('simulation')
  }
  start() {
    this.status = 'connected'
  }
  stop() {
    this.status = 'idle'
  }
  comment(user, text) {
    return this.emit({ type: 'comment', user, text })
  }
  gift(user, giftName, count = 1, diamonds = 1) {
    return this.emit({ type: 'gift', user, giftName, count, diamonds })
  }
  like(user, count = 10) {
    return this.emit({ type: 'like', user, count })
  }
  follow(user) {
    return this.emit({ type: 'follow', user })
  }
  share(user) {
    return this.emit({ type: 'share', user })
  }
}

export const simulation = new SimulationConnector()
simulation.start()
