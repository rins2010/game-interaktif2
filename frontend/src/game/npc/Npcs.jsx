import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { npcSystem, MAX_NPCS } from './NpcSystem.js'
import { worldStore } from '../../services/worldStore.js'

// Reused scratch objects (no allocations per frame)
const P = new THREE.Object3D()
const C = new THREE.Object3D()
const E = new THREE.Object3D()
const M = new THREE.Matrix4()
const HM = new THREE.Matrix4()
const COL = new THREE.Color()
const WHITE = new THREE.Color('#ffffff')

const easeOutBack = (a) => 1 + 2.70158 * Math.pow(a - 1, 3) + 1.70158 * Math.pow(a - 1, 2)

// Each NPC = body + head + eyes + 2 legs + 2 arms, all instanced: 5 draw calls for the whole crowd.
export default function Npcs() {
  const body = useRef()
  const head = useRef()
  const eyes = useRef()
  const legs = useRef()
  const arms = useRef()
  const colorVer = useRef(-1)

  const geo = useMemo(
    () => ({
      body: new THREE.CapsuleGeometry(0.22, 0.45, 4, 8),
      head: new THREE.SphereGeometry(0.2, 12, 10),
      eyes: new THREE.BoxGeometry(0.24, 0.06, 0.06),
      leg: new THREE.BoxGeometry(0.13, 0.6, 0.15).translate(0, -0.3, 0),
      arm: new THREE.BoxGeometry(0.09, 0.5, 0.1).translate(0, -0.25, 0),
    }),
    [],
  )

  // allocate per-instance color buffers once, for the max capacity
  useLayoutEffect(() => {
    const cap = (mesh, n) => {
      if (!mesh.current) return
      for (let i = 0; i < n; i++) mesh.current.setColorAt(i, WHITE)
    }
    cap(body, MAX_NPCS)
    cap(head, MAX_NPCS)
    cap(legs, MAX_NPCS * 2)
    cap(arms, MAX_NPCS * 2)
    colorVer.current = -1
  }, [])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const energy = worldStore.getState().likeEnergy
    npcSystem.update(dt, 0.25 + 0.75 * energy) // likes make the island livelier

    const list = npcSystem.npcs
    const n = list.length
    const mb = body.current, mh = head.current, me = eyes.current, ml = legs.current, ma = arms.current
    if (!mb || !mh || !me || !ml || !ma) return

    if (colorVer.current !== npcSystem.colorVersion) {
      colorVer.current = npcSystem.colorVersion
      for (let i = 0; i < n; i++) {
        const o = list[i]
        mb.setColorAt(i, COL.set(o.shirt))
        mh.setColorAt(i, COL.set(o.skin))
        ml.setColorAt(i * 2, COL.set(o.pants))
        ml.setColorAt(i * 2 + 1, COL.set(o.pants))
        ma.setColorAt(i * 2, COL.set(o.shirt))
        ma.setColorAt(i * 2 + 1, COL.set(o.shirt))
      }
      for (const m of [mb, mh, ml, ma]) if (m.instanceColor) m.instanceColor.needsUpdate = true
    }

    const put = (mesh, idx, px, py, pz, rx, ry, rz) => {
      C.position.set(px, py, pz)
      C.rotation.set(rx, ry, rz)
      C.updateMatrix()
      M.multiplyMatrices(P.matrix, C.matrix)
      mesh.setMatrixAt(idx, M)
    }

    for (let i = 0; i < n; i++) {
      const o = list[i]
      const a = Math.min(1, Math.max(0, o.appear))
      const s = a <= 0 ? 0.0001 : o.scale * easeOutBack(a)
      const bob = o.gait > 0.05 ? Math.abs(Math.sin(o.phase)) * 0.05 * o.gait : 0
      const jump = o.cheer > 0.01 ? Math.abs(Math.sin(o.cheerPhase)) * 0.3 * o.cheer : 0

      P.position.set(o.x, o.y + bob + jump - 0.38 * o.sit * o.scale, o.z)
      P.rotation.set(0, o.heading, 0)
      P.scale.setScalar(s)
      P.updateMatrix()

      put(mb, i, 0, 0.98, 0, 0, 0, 0)

      // head (turns independently when looking around) + eyes to show where it faces
      C.position.set(0, 1.6, 0)
      C.rotation.set(0, o.headYaw, 0)
      C.updateMatrix()
      HM.multiplyMatrices(P.matrix, C.matrix)
      mh.setMatrixAt(i, HM)
      E.position.set(0, 0.03, 0.18)
      E.updateMatrix()
      M.multiplyMatrices(HM, E.matrix)
      me.setMatrixAt(i, M)

      const swing = Math.sin(o.phase) * 0.75 * o.gait
      for (let side = 0; side < 2; side++) {
        const sx = side === 0 ? -1 : 1
        const sw = side === 0 ? swing : -swing
        // legs: walking swing, or folded forward when sitting
        const legX = sw * (1 - o.sit) + -1.45 * o.sit
        put(ml, i * 2 + side, sx * 0.1, 0.62, 0, legX, 0, 0)

        // arms: counter-swing, cheering (raised, waving) and talking gesture (right arm)
        let armX = -sw * 0.8
        if (o.cheer > 0.01) armX = armX * (1 - o.cheer) + (-2.7 + Math.sin(o.cheerPhase * 1.5 + side * 2) * 0.4) * o.cheer
        if (o.gesture > 0.01 && side === 1) armX = armX * (1 - o.gesture) + (-0.9 + Math.sin(npcSystem.time * 4 + o.phase) * 0.4) * o.gesture
        put(ma, i * 2 + side, sx * 0.3, 1.32, 0, armX, 0, sx * 0.1)
      }
    }

    mb.count = n
    mh.count = n
    me.count = n
    ml.count = n * 2
    ma.count = n * 2
    for (const m of [mb, mh, me, ml, ma]) m.instanceMatrix.needsUpdate = true
  })

  const common = { frustumCulled: false }
  return (
    <group>
      <instancedMesh ref={body} args={[geo.body, undefined, MAX_NPCS]} castShadow {...common}>
        <meshStandardMaterial color="#ffffff" flatShading roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={head} args={[geo.head, undefined, MAX_NPCS]} castShadow {...common}>
        <meshStandardMaterial color="#ffffff" flatShading roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={eyes} args={[geo.eyes, undefined, MAX_NPCS]} {...common}>
        <meshBasicMaterial color="#1b1b1b" />
      </instancedMesh>
      <instancedMesh ref={legs} args={[geo.leg, undefined, MAX_NPCS * 2]} {...common}>
        <meshStandardMaterial color="#ffffff" flatShading roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={arms} args={[geo.arm, undefined, MAX_NPCS * 2]} {...common}>
        <meshStandardMaterial color="#ffffff" flatShading roughness={0.9} />
      </instancedMesh>
    </group>
  )
}
