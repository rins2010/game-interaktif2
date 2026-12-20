export const EventType = {
  COMMENT: 'comment',
  GIFT: 'gift',
  LIKE: 'like',
  FOLLOW: 'follow',
  SHARE: 'share',
}

const clampInt = (v, min, max, fallback) => {
  const n = Math.floor(Number(v))
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

let seq = 0

// Validates a raw event from any source and returns a clean, bounded event (or null).
export function normalizeEvent(raw) {
  if (!raw || typeof raw !== 'object') return null
  const type = String(raw.type || '').toLowerCase()
  if (!Object.values(EventType).includes(type)) return null
  const user = String(raw.user || 'viewer').slice(0, 32)

  let data = {}
  if (type === EventType.COMMENT) data = { text: String(raw.text || '').slice(0, 200) }
  if (type === EventType.GIFT) {
    data = {
      name: String(raw.giftName || raw.name || 'gift').slice(0, 40),
      count: clampInt(raw.count, 1, 999, 1),
      diamonds: clampInt(raw.diamonds, 0, 1000000, 1),
    }
  }
  if (type === EventType.LIKE) data = { count: clampInt(raw.count, 1, 1000, 1) }

  return { id: `${Date.now().toString(36)}-${++seq}`, type, user, ts: Date.now(), data }
}
