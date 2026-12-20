import { useMemo } from 'react'
import * as THREE from 'three'
import { Sky, Stars } from '@react-three/drei'
import { useWorld } from '../hooks/useWorld.js'

const clamp01 = (t) => Math.min(1, Math.max(0, t))
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/**
 * timeOfDay: 0-24 hours. 6 = sunrise, 12 = noon, 18 = sunset.
 * Driven by the world store (day/night cycle, dashboard slider, NIGHT / DAY commands).
 */
export default function SkyEnvironment() {
  const timeOfDay = useWorld((s) => s.timeOfDay)
  const angle = ((timeOfDay - 6) / 24) * Math.PI * 2
  const sun = useMemo(() => new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0.25).normalize(), [angle])
  const elevation = sun.y
  const day = smooth(-0.12, 0.25, elevation)

  const horizon = useMemo(
    () => new THREE.Color('#0b1430').lerp(new THREE.Color('#b8e2f5'), day),
    [day],
  )
  const lightColor = useMemo(
    () => new THREE.Color('#8fa8ff').lerp(new THREE.Color('#fff3d6'), day),
    [day],
  )

  const lightPos = useMemo(() => {
    const v = elevation > -0.05 ? sun.clone() : sun.clone().negate()
    return v.multiplyScalar(120).toArray()
  }, [sun, elevation])

  const sunPos = useMemo(() => sun.clone().multiplyScalar(400).toArray(), [sun])
  const moonPos = useMemo(() => sun.clone().negate().multiplyScalar(400).toArray(), [sun])

  return (
    <>
      <color attach="background" args={[horizon]} />
      <fog attach="fog" args={[horizon, 140, 420]} />

      <Sky distance={900} sunPosition={sunPos} turbidity={6} rayleigh={1.5} mieCoefficient={0.005} mieDirectionalG={0.8} />
      {day < 0.6 && <Stars radius={500} depth={40} count={3000} factor={5} fade speed={0} />}

      {elevation > -0.1 && (
        <mesh position={sunPos}>
          <sphereGeometry args={[14, 24, 24]} />
          <meshBasicMaterial color="#fff6c8" toneMapped={false} fog={false} />
        </mesh>
      )}
      {elevation < 0.1 && (
        <mesh position={moonPos}>
          <sphereGeometry args={[10, 24, 24]} />
          <meshBasicMaterial color="#e8ecff" toneMapped={false} fog={false} />
        </mesh>
      )}

      <hemisphereLight args={['#bfe6ff', '#6b8f5a', 0.35 + 0.55 * day]} />
      <directionalLight
        position={lightPos}
        color={lightColor}
        intensity={0.35 + 2.0 * day}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-75}
        shadow-camera-right={75}
        shadow-camera-top={75}
        shadow-camera-bottom={-75}
        shadow-camera-near={1}
        shadow-camera-far={320}
        shadow-bias={-0.0004}
      />
    </>
  )
}
