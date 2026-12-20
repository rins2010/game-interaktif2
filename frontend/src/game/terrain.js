// Procedural island height function. Pure math, shared by terrain, vegetation, POIs and NPCs.
export const WORLD_SIZE = 240
export const ISLAND_R = 80
export const SEA_FLOOR = -2.5

const clamp01 = (t) => Math.min(1, Math.max(0, t))
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// [centerX, centerZ, height, radius]
const PEAKS = [
  [-14, -8, 12, 20],
  [16, -22, 8, 16],
  [24, 12, 5, 12],
  [-30, 18, 4, 11],
]

export function heightAt(x, z) {
  const a = Math.atan2(z, x)
  const wobble = 1 + 0.13 * Math.sin(3 * a + 1.3) + 0.08 * Math.sin(5 * a + 0.4) + 0.05 * Math.sin(9 * a + 2)
  const r = Math.hypot(x, z) / (ISLAND_R * wobble)
  const island = Math.max(0, 1 - r)

  let h = Math.pow(island, 0.7) * 9 + SEA_FLOOR
  const inland = smooth(0.2, 0.5, island)

  h += inland * (0.7 * Math.sin(x * 0.21) * Math.cos(z * 0.19) + 0.35 * Math.sin(x * 0.53 + z * 0.41))
  for (const [cx, cz, ph, pr] of PEAKS) {
    const d2 = ((x - cx) ** 2 + (z - cz) ** 2) / (pr * pr)
    h += ph * Math.exp(-d2) * inland
  }
  return h
}

// Where NPCs may stand: above the waterline, below the steep mountain tops.
export const isWalkableHeight = (h) => h > 0.55 && h < 6.8
export const walkableAt = (x, z) => isWalkableHeight(heightAt(x, z))
