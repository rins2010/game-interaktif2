// NPC life simulation. Plain JS (no React) so it can run thousands of agents cheaply
// and be driven by a single update(dt) call per frame.
import { heightAt, isWalkableHeight, walkableAt, ISLAND_R } from '../terrain.js'
import { POIS, CAMPFIRES, INITIAL_FOCUS, ringPoint } from '../pois.js'

export const MAX_NPCS = 600

const TAU = Math.PI * 2
const rand = (a, b) => a + Math.random() * (b - a)
const pick = (arr) => arr[(Math.random() * arr.length) | 0]
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const wrap = (a) => {
  a = (a + Math.PI) % TAU
  if (a < 0) a += TAU
  return a - Math.PI
}
function weightedPick(entries) {
  let sum = 0
  for (const e of entries) sum += Math.max(0, e[1])
  let r = Math.random() * sum
  for (const e of entries) {
    r -= Math.max(0, e[1])
    if (r <= 0) return e[0]
  }
  return entries[0][0]
}

const SHIRTS = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6', '#e67e22', '#1abc9c', '#ecf0f1', '#ff7aa8', '#16a085']
const SKINS = ['#ffdbb0', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#5c3a21']
const PANTS = ['#2c3e50', '#34495e', '#5d4037', '#455a64', '#263238']

// What NPCs do when they reach each kind of place
const POI_ACTIVITY = { campfire: 'sit', beach: 'idle', meadow: 'look', viewpoint: 'idle' }
const POI_WEIGHT = { campfire: 3, beach: 2, meadow: 1.5, viewpoint: 0.7 }

function pickPoi() {
  return weightedPick(POIS.map((p) => [p, POI_WEIGHT[p.type] || 1]))
}

function randomLand() {
  for (let i = 0; i < 40; i++) {
    const x = (Math.random() * 2 - 1) * ISLAND_R * 0.95
    const z = (Math.random() * 2 - 1) * ISLAND_R * 0.95
    if (walkableAt(x, z)) return { x, z }
  }
  return ringPoint(pickPoi(), 0.2, 1)
}

class NpcSystem {
  constructor() {
    this.npcs = []
    this.nextId = 1
    this.colorVersion = 0
    this.listeners = new Set()
    this.mood = null // 'celebration' | 'panic' | null
    this.moodLeft = 0
    this.celebrationPoi = CAMPFIRES[0] || POIS[0] || null
    this.time = 0
    this.focus = { x: INITIAL_FOCUS.x, y: INITIAL_FOCUS.y, z: INITIAL_FOCUS.z }
    this.focusIdx = -1
    this._focusTimer = 0
  }

  onChange(fn) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  _emit() {
    this.listeners.forEach((fn) => fn(this.npcs.length))
  }

  get count() {
    return this.npcs.length
  }

  // ---- population ----------------------------------------------------------
  populate(n) {
    for (let i = 0; i < n && this.npcs.length < MAX_NPCS; i++) {
      // ~55% start around a gathering place, the rest scattered over the island
      const p = Math.random() < 0.55 && POIS.length ? ringPoint(pick(POIS), 0.3, 1.1) : randomLand()
      this._add(p.x, p.z, { appear: 1, timer: rand(0, 6) })
    }
    this.colorVersion++
    this._emit()
  }

  // Viewers' gifts etc. make new NPCs arrive from the beaches, popping in one by one.
  spawn(n = 1) {
    const beaches = POIS.filter((p) => p.type === 'beach')
    let added = 0
    for (let i = 0; i < n && this.npcs.length < MAX_NPCS; i++) {
      const poi = beaches.length ? pick(beaches) : pick(POIS)
      const p = ringPoint(poi, 0.2, 1.1)
      this._add(p.x, p.z, { appear: -rand(0, 0.8), timer: rand(0.5, 2) })
      added++
    }
    if (added) {
      this.colorVersion++
      this._emit()
    }
    return added
  }

  despawn(n = 1) {
    let removed = 0
    for (let i = 0; i < n && this.npcs.length > 0; i++) {
      const idx = (Math.random() * this.npcs.length) | 0
      this.npcs[idx].dead = true
      this.npcs.splice(idx, 1)
      removed++
    }
    if (removed) {
      this.colorVersion++
      this._emit()
    }
    return removed
  }

  _add(x, z, opts = {}) {
    const heading = rand(-Math.PI, Math.PI)
    const npc = {
      id: this.nextId++,
      x, z, y: heightAt(x, z),
      heading, faceHeading: heading,
      state: 'idle', timer: opts.timer ?? rand(0, 5),
      tx: x, tz: z, after: null, partner: null, run: false, walkT: 0,
      avoidDir: 0, avoidT: 0, blocks: 0,
      speed: rand(1.0, 1.7), curSpeed: 0,
      scale: rand(0.92, 1.08), appear: opts.appear ?? 1,
      phase: rand(0, TAU), cheerPhase: rand(0, TAU),
      gait: 0, sit: 0, cheer: 0, gesture: 0,
      headYaw: 0, headTarget: 0, headTimer: 0,
      shirt: pick(SHIRTS), skin: pick(SKINS), pants: pick(PANTS),
      dead: false,
    }
    this.npcs.push(npc)
    return npc
  }

  // ---- world moods (special events) ---------------------------------------
  setMood(name, seconds) {
    this.mood = name
    this.moodLeft = seconds
    for (const n of this.npcs) this._reset(n, rand(0, 1.2)) // staggered reaction
  }

  // ---- per-frame update ----------------------------------------------------
  update(dt, activity = 0.3) {
    this.time += dt
    if (this.mood) {
      this.moodLeft -= dt
      if (this.moodLeft <= 0) {
        this.mood = null
        for (const n of this.npcs) this._reset(n, rand(0, 3))
      }
    }
    for (let i = 0; i < this.npcs.length; i++) this._step(this.npcs[i], dt, activity)

    this._focusTimer -= dt
    if (this._focusTimer <= 0) {
      this._focusTimer = 0.5
      this._updateFocus()
    }
  }

  _step(n, dt, activity) {
    if (n.appear < 1) n.appear = Math.min(1, n.appear + dt * 2)
    const st = n.state
    const moving = st === 'walk' || st === 'flee'

    if (moving) {
      this._walk(n, dt, activity)
    } else {
      n.timer -= dt
      const diff = wrap(n.faceHeading - n.heading)
      n.heading += clamp(diff, -3 * dt, 3 * dt)
      if (st === 'look') {
        n.headTimer -= dt
        if (n.headTimer <= 0) {
          n.headTimer = rand(0.9, 1.8)
          n.headTarget = rand(-1.1, 1.1)
          if (Math.random() < 0.4) n.faceHeading = n.heading + rand(-1.6, 1.6)
        }
      }
      if (n.timer <= 0) this._decide(n, activity)
    }

    // smooth pose blends (read by the renderer)
    if (n.state !== 'look') n.headTarget = n.state === 'chat' ? Math.sin(this.time * 0.7 + n.phase) * 0.25 : 0
    const k = Math.min(1, dt * 5)
    n.headYaw += (n.headTarget - n.headYaw) * k
    const nowMoving = n.state === 'walk' || n.state === 'flee'
    n.gait += ((nowMoving ? (n.run ? 1.5 : 1) : 0) - n.gait) * Math.min(1, dt * 8)
    if (nowMoving) n.phase += dt * n.curSpeed * 4
    n.sit += ((n.state === 'sit' ? 1 : 0) - n.sit) * Math.min(1, dt * 4)
    n.cheer += ((n.state === 'cheer' ? 1 : 0) - n.cheer) * Math.min(1, dt * 6)
    n.gesture += ((n.state === 'chat' ? 1 : 0) - n.gesture) * Math.min(1, dt * 4)
    if (n.cheer > 0.01) n.cheerPhase += dt * 9
  }

  _walk(n, dt, activity) {
    n.walkT += dt
    if (n.walkT > 45) return this._reset(n, rand(0.5, 2)) // safety: never walk forever
    const dx = n.tx - n.x
    const dz = n.tz - n.z
    const d = Math.hypot(dx, dz)
    if (d < 0.35) return this._arrive(n)

    // when blocked by water/rock, steer around the obstacle for a moment instead of giving up
    let desired = Math.atan2(dx, dz)
    if (n.avoidT > 0) {
      n.avoidT -= dt
      desired += n.avoidDir
    }
    const diff = wrap(desired - n.heading)
    const turn = (n.run ? 6 : 4) * dt
    n.heading += clamp(diff, -turn, turn)

    const speed = n.speed * (0.7 + 0.6 * activity) * (n.run ? 2.2 : 1)
    n.curSpeed = speed
    const align = 1 - Math.min(1, Math.abs(diff) / 1.4)
    if (align > 0) {
      const step = speed * dt * align
      const nx = n.x + Math.sin(n.heading) * step
      const nz = n.z + Math.cos(n.heading) * step
      const h = heightAt(nx, nz)
      if (isWalkableHeight(h)) {
        n.x = nx
        n.z = nz
        n.y = h
      } else {
        if (++n.blocks > 14) return this._reset(n, rand(0.5, 2)) // truly stuck: rethink
        if (!n.avoidDir) n.avoidDir = Math.random() < 0.5 ? -1 : 1
        n.avoidT = 1.2
      }
    }
  }

  _reset(n, delay) {
    n.state = 'idle'
    n.timer = delay
    n.after = null
    n.partner = null
    n.run = false
    n.faceHeading = n.heading
  }

  _arrive(n) {
    if (n.state === 'flee') {
      if (this.mood === 'panic') this._flee(n)
      else this._reset(n, rand(1, 3))
      return
    }
    const a = n.after
    n.run = false
    if (!a) return this._reset(n, rand(1, 3))
    n.state = a.state
    n.timer = a.dur
    n.after = null
    if (a.poi) {
      if (a.poi.type === 'beach' || a.poi.type === 'viewpoint') n.faceHeading = a.poi.faceAngle
      else n.faceHeading = Math.atan2(a.poi.x - n.x, a.poi.z - n.z)
    }
    if (a.partner && !a.partner.dead) {
      const p = a.partner
      n.faceHeading = Math.atan2(p.x - n.x, p.z - n.z)
      n.partner = p
      // make the conversation mutual if the partner is just standing around
      if (p.state === 'idle' || p.state === 'look') {
        p.state = 'chat'
        p.timer = a.dur
        p.after = null
        p.partner = n
        p.faceHeading = Math.atan2(n.x - p.x, n.z - p.z)
      }
    }
  }

  // ---- decision making -------------------------------------------------------
  _decide(n, a) {
    if (this.mood === 'celebration' && this.celebrationPoi) {
      this._goPoi(n, this.celebrationPoi, 'cheer', this.moodLeft + rand(0, 2), true)
      return
    }
    if (this.mood === 'panic') {
      this._flee(n)
      return
    }
    const kind = weightedPick([
      ['idle', 1.6 * (1.3 - a)],
      ['look', 1.2],
      ['wander', 1 + 1.5 * a],
      ['poi', 1.2 + 0.8 * a],
      ['chat', 0.9],
    ])
    switch (kind) {
      case 'idle':
        n.state = 'idle'
        n.timer = rand(2, 6) / (0.6 + 0.8 * a)
        n.faceHeading = n.heading + rand(-0.5, 0.5)
        break
      case 'look':
        n.state = 'look'
        n.timer = rand(3, 6)
        n.headTimer = 0
        break
      case 'wander':
        if (!this._wander(n)) this._reset(n, rand(1, 3))
        break
      case 'poi': {
        const poi = pickPoi()
        if (poi) this._goPoi(n, poi, POI_ACTIVITY[poi.type] || 'idle', rand(8, 24))
        else this._reset(n, rand(1, 3))
        break
      }
      case 'chat':
        if (!this._goChat(n) && !this._wander(n)) this._reset(n, rand(1, 3))
        break
    }
  }

  _startWalk(n, x, z, after, run = false) {
    n.tx = x
    n.tz = z
    n.after = after
    n.state = 'walk'
    n.run = run
    n.walkT = 0
    n.partner = null
    n.avoidDir = 0
    n.avoidT = 0
    n.blocks = 0
  }

  _wander(n) {
    for (let i = 0; i < 8; i++) {
      const ang = Math.random() * TAU
      const dist = rand(6, 18)
      const x = n.x + Math.sin(ang) * dist
      const z = n.z + Math.cos(ang) * dist
      if (walkableAt(x, z)) {
        this._startWalk(n, x, z, { state: 'idle', dur: rand(2, 6) })
        return true
      }
    }
    return false
  }

  _goPoi(n, poi, then, dur, run = false) {
    const p = then === 'sit' ? ringPoint(poi, 0.6, 1.0) : ringPoint(poi, 0.3, 1.0)
    this._startWalk(n, p.x, p.z, { state: then, dur, poi }, run)
  }

  _goChat(n) {
    let best = null
    let bestD = 30
    for (let i = 0; i < 8; i++) {
      const o = this.npcs[(Math.random() * this.npcs.length) | 0]
      if (!o || o === n || o.dead || o.state === 'flee') continue
      const d = Math.hypot(o.x - n.x, o.z - n.z)
      if (d < bestD) {
        bestD = d
        best = o
      }
    }
    if (!best) return false
    const ang = Math.random() * TAU
    const x = best.x + Math.sin(ang) * 1.15
    const z = best.z + Math.cos(ang) * 1.15
    if (!walkableAt(x, z)) return false
    this._startWalk(n, x, z, { state: 'chat', dur: rand(6, 14), partner: best })
    return true
  }

  _flee(n) {
    for (let i = 0; i < 10; i++) {
      const ang = Math.random() * TAU
      const dist = rand(25, 40)
      const x = n.x + Math.sin(ang) * dist
      const z = n.z + Math.cos(ang) * dist
      if (walkableAt(x, z)) {
        this._startWalk(n, x, z, null, true)
        n.state = 'flee'
        return
      }
    }
    const p = randomLand()
    this._startWalk(n, p.x, p.z, null, true)
    n.state = 'flee'
  }

  // ---- camera focus: where is the life on the island? -----------------------
  _updateFocus() {
    const n = this.npcs.length
    if (!n || !POIS.length) return
    const R2 = 14 * 14
    const counts = new Array(POIS.length).fill(0)
    const stride = n > 300 ? Math.ceil(n / 300) : 1
    for (let i = 0; i < n; i += stride) {
      const m = this.npcs[i]
      for (let j = 0; j < POIS.length; j++) {
        const dx = m.x - POIS[j].x
        const dz = m.z - POIS[j].z
        if (dx * dx + dz * dz < R2) counts[j]++
      }
    }
    let best = 0
    for (let j = 1; j < counts.length; j++) if (counts[j] > counts[best]) best = j
    // hysteresis: don't jump around between similar clusters
    if (this.focusIdx < 0 || counts[best] > counts[this.focusIdx] * 1.3 + 2) this.focusIdx = best

    let sx = 0, sz = 0, c = 0
    const poi = POIS[this.focusIdx]
    for (let i = 0; i < n; i += stride) {
      const m = this.npcs[i]
      const dx = m.x - poi.x
      const dz = m.z - poi.z
      if (dx * dx + dz * dz < R2) {
        sx += m.x
        sz += m.z
        c++
      }
    }
    if (c === 0) {
      for (let i = 0; i < n; i += stride) {
        sx += this.npcs[i].x
        sz += this.npcs[i].z
        c++
      }
    }
    this.focus.x = sx / c
    this.focus.z = sz / c
    this.focus.y = heightAt(this.focus.x, this.focus.z)
  }
}

export const npcSystem = new NpcSystem()
