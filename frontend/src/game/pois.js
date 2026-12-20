// Points of interest: places where NPCs like to gather. Generated once from the terrain (seeded, deterministic).
import { heightAt, ISLAND_R, walkableAt } from './terrain.js'

function makeRng(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = makeRng(2024)
export const POIS = []

function isFlat(x, z, tol) {
  const h = heightAt(x, z)
  const d = 1.8
  return (
    Math.abs(heightAt(x + d, z) - h) <= tol &&
    Math.abs(heightAt(x - d, z) - h) <= tol &&
    Math.abs(heightAt(x, z + d) - h) <= tol &&
    Math.abs(heightAt(x, z - d) - h) <= tol
  )
}

function addSpots(type, count, minH, maxH, minSep, tol, radius) {
  let added = 0
  let tries = 0
  while (added < count && tries < 6000) {
    tries++
    const x = (rand() * 2 - 1) * ISLAND_R
    const z = (rand() * 2 - 1) * ISLAND_R
    const h = heightAt(x, z)
    if (h < minH || h > maxH) continue
    if (!isFlat(x, z, tol)) continue
    if (POIS.some((p) => Math.hypot(p.x - x, p.z - z) < minSep)) continue
    // faceAngle: heading that looks away from the island center (towards the sea / the view)
    POIS.push({ id: `${type}-${added}`, type, x, y: h, z, radius, faceAngle: Math.atan2(x, z) })
    added++
  }
}

addSpots('campfire', 3, 1.6, 3.2, 26, 0.5, 2.8)
addSpots('beach', 4, 0.75, 1.0, 26, 0.45, 4)
addSpots('meadow', 2, 2.8, 4.8, 22, 0.6, 6)
addSpots('viewpoint', 1, 5.0, 6.5, 22, 1.2, 3)

if (POIS.length === 0) {
  // Extremely unlikely fallback: scan a grid for any walkable spot.
  outer: for (let x = -60; x <= 60; x += 4) {
    for (let z = -60; z <= 60; z += 4) {
      if (walkableAt(x, z)) {
        POIS.push({ id: 'meadow-0', type: 'meadow', x, y: heightAt(x, z), z, radius: 6, faceAngle: Math.atan2(x, z) })
        break outer
      }
    }
  }
}

export const CAMPFIRES = POIS.filter((p) => p.type === 'campfire')
export const INITIAL_FOCUS = CAMPFIRES[0] || POIS[0] || { x: 0, y: 2, z: 30 }

// A random walkable point on a ring around a POI (radius given as fractions of poi.radius).
export function ringPoint(poi, minFrac, maxFrac) {
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * Math.PI * 2
    const r = poi.radius * (minFrac + Math.random() * (maxFrac - minFrac))
    const x = poi.x + Math.sin(a) * r
    const z = poi.z + Math.cos(a) * r
    if (walkableAt(x, z)) return { x, z }
  }
  return { x: poi.x, z: poi.z }
}
