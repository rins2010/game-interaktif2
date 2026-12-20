import { useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { heightAt, ISLAND_R } from './terrain'
import { POIS } from './pois.js'

function makeRng(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function scatter(rand, count, minH, maxH) {
  const out = []
  const spread = ISLAND_R * 1.1
  let tries = 0
  while (out.length < count && tries < count * 80) {
    tries++
    const x = (rand() * 2 - 1) * spread
    const z = (rand() * 2 - 1) * spread
    const h = heightAt(x, z)
    if (h < minH || h > maxH) continue
    // keep gathering places (campfires, meadows) free of trees
    if (POIS.some((p) => (p.type === 'campfire' || p.type === 'meadow') && Math.hypot(x - p.x, z - p.z) < p.radius + 1.5)) continue
    out.push({ x, y: h, z, r: rand(), r2: rand(), r3: rand() })
  }
  return out
}

// One draw call per kind of object. `fill(dummy, i)` positions instance i.
function Instanced({ geometry, color, count, fill, roughness = 0.9 }) {
  const ref = useRef()
  useLayoutEffect(() => {
    if (!ref.current || count === 0) return
    const d = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      d.position.set(0, 0, 0)
      d.scale.set(1, 1, 1)
      d.rotation.set(0, 0, 0)
      fill(d, i)
      d.updateMatrix()
      ref.current.setMatrixAt(i, d.matrix)
    }
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [count, fill])

  if (count === 0) return null
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, count]} castShadow receiveShadow>
      <meshStandardMaterial color={color} flatShading roughness={roughness} />
    </instancedMesh>
  )
}

const LEAVES_PER_PALM = 7

function Palms() {
  const palms = useMemo(() => {
    return scatter(makeRng(11), 70, 0.5, 2.2).map((p) => {
      const H = 3.5 + p.r * 2.2
      const tx = (p.r2 - 0.5) * 0.35
      const tz = (p.r3 - 0.5) * 0.35
      const yaw = p.r * Math.PI * 2
      const top = new THREE.Vector3(0, H, 0).applyEuler(new THREE.Euler(tx, yaw, tz, 'YXZ'))
      return { ...p, H, tx, tz, yaw, top }
    })
  }, [])

  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.12, 0.22, 1, 6).translate(0, 0.5, 0), [])
  const leafGeo = useMemo(() => new THREE.BoxGeometry(2.6, 0.08, 0.7).translate(1.3, 0, 0), [])

  const fillTrunk = useCallback(
    (d, i) => {
      const p = palms[i]
      d.position.set(p.x, p.y - 0.1, p.z)
      d.rotation.set(p.tx, p.yaw, p.tz, 'YXZ')
      d.scale.set(1, p.H, 1)
    },
    [palms],
  )

  const fillLeaf = useCallback(
    (d, i) => {
      const p = palms[Math.floor(i / LEAVES_PER_PALM)]
      const k = i % LEAVES_PER_PALM
      d.position.set(p.x + p.top.x, p.y - 0.1 + p.top.y, p.z + p.top.z)
      d.rotation.set(0, p.yaw + (k * Math.PI * 2) / LEAVES_PER_PALM + p.r2 * 0.4, -(0.35 + 0.25 * p.r3), 'YZX')
      d.scale.setScalar(0.9 + 0.4 * p.r)
    },
    [palms],
  )

  return (
    <>
      <Instanced geometry={trunkGeo} color="#8b5a2b" count={palms.length} fill={fillTrunk} />
      <Instanced geometry={leafGeo} color="#2fa84f" count={palms.length * LEAVES_PER_PALM} fill={fillLeaf} roughness={0.8} />
    </>
  )
}

function Pines() {
  const trees = useMemo(() => scatter(makeRng(23), 90, 2.4, 7.5), [])
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.15, 0.22, 1.4, 6).translate(0, 0.7, 0), [])
  const cone1 = useMemo(() => new THREE.ConeGeometry(1.3, 2.2, 7).translate(0, 2.3, 0), [])
  const cone2 = useMemo(() => new THREE.ConeGeometry(0.95, 1.8, 7).translate(0, 3.6, 0), [])

  const fill = useCallback(
    (d, i) => {
      const t = trees[i]
      d.position.set(t.x, t.y - 0.1, t.z)
      d.rotation.set(0, t.r2 * 6.28, 0)
      d.scale.setScalar(0.8 + t.r * 0.9)
    },
    [trees],
  )

  return (
    <>
      <Instanced geometry={trunkGeo} color="#6b4423" count={trees.length} fill={fill} />
      <Instanced geometry={cone1} color="#2e7d4f" count={trees.length} fill={fill} />
      <Instanced geometry={cone2} color="#3b9a62" count={trees.length} fill={fill} />
    </>
  )
}

function Bushes() {
  const bushes = useMemo(() => scatter(makeRng(37), 160, 1.8, 6.5), [])
  const geo = useMemo(() => new THREE.IcosahedronGeometry(0.7, 0), [])
  const fill = useCallback(
    (d, i) => {
      const b = bushes[i]
      d.position.set(b.x, b.y + 0.25, b.z)
      d.rotation.set(0, b.r2 * 6.28, 0)
      d.scale.set(0.8 + b.r * 0.9, 0.6 + b.r3 * 0.5, 0.8 + b.r2 * 0.9)
    },
    [bushes],
  )
  return <Instanced geometry={geo} color="#3f9f4a" count={bushes.length} fill={fill} />
}

function Rocks() {
  const rocks = useMemo(() => scatter(makeRng(59), 80, -0.2, 11), [])
  const geo = useMemo(() => new THREE.DodecahedronGeometry(0.8, 0), [])
  const fill = useCallback(
    (d, i) => {
      const r = rocks[i]
      d.position.set(r.x, r.y + 0.1, r.z)
      d.rotation.set(r.r * 3, r.r2 * 6, r.r3 * 3)
      const s = 0.5 + r.r2 * 1.6
      d.scale.set(s, s * (0.6 + r.r3 * 0.5), s)
    },
    [rocks],
  )
  return <Instanced geometry={geo} color="#8d8f96" count={rocks.length} fill={fill} roughness={1} />
}

export default function Vegetation() {
  return (
    <>
      <Palms />
      <Pines />
      <Bushes />
      <Rocks />
    </>
  )
}
