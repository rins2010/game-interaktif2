import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function Ocean() {
  const mesh = useRef()
  const { geometry, base } = useMemo(() => {
    const g = new THREE.PlaneGeometry(700, 700, 110, 110)
    g.rotateX(-Math.PI / 2)
    return { geometry: g, base: g.attributes.position.array.slice() }
  }, [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const pos = mesh.current.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3]
      const z = base[i * 3 + 2]
      pos.setY(i, Math.sin(x * 0.08 + t * 0.9) * 0.25 + Math.cos(z * 0.1 + t * 0.7) * 0.2)
    }
    pos.needsUpdate = true
  })

  return (
    <mesh ref={mesh} geometry={geometry} receiveShadow>
      <meshStandardMaterial
        color="#2aa7d6"
        transparent
        opacity={0.82}
        flatShading
        roughness={0.2}
        metalness={0.1}
      />
    </mesh>
  )
}
