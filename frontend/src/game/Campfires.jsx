import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CAMPFIRES } from './pois.js'
import { worldStore } from '../services/worldStore.js'

const clamp01 = (t) => Math.min(1, Math.max(0, t))

function Campfire({ poi, index }) {
  const flame = useRef()
  const light = useRef()

  useFrame(({ clock }) => {
    const t = worldStore.getState().timeOfDay
    const elevation = Math.sin(((t - 6) / 24) * Math.PI * 2)
    const night = 1 - clamp01((elevation + 0.12) / 0.37) // same curve the sky uses for "day"
    const k = 0.3 + 0.7 * night
    const e = clock.elapsedTime
    const fl = 0.85 + 0.15 * Math.sin(e * 13 + index * 2) + 0.05 * Math.sin(e * 29 + index)
    if (light.current) light.current.intensity = 45 * k * fl
    if (flame.current) flame.current.scale.set(1, 0.9 + 0.3 * fl, 1)
  })

  return (
    <group position={[poi.x, poi.y, poi.z]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.12, 0]} rotation={[0, (i * Math.PI) / 3, Math.PI / 2 - 0.25]} castShadow>
          <cylinderGeometry args={[0.08, 0.1, 0.9, 6]} />
          <meshStandardMaterial color="#5a3a1c" flatShading />
        </mesh>
      ))}
      <mesh ref={flame} position={[0, 0.45, 0]}>
        <coneGeometry args={[0.28, 0.8, 7]} />
        <meshBasicMaterial color="#ff9a2e" toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[0, 0.9, 0]} color="#ffa245" distance={16} decay={2} intensity={20} />
    </group>
  )
}

export default function Campfires() {
  return (
    <>
      {CAMPFIRES.map((p, i) => (
        <Campfire key={p.id} poi={p} index={i} />
      ))}
    </>
  )
}
