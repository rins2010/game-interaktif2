import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'

const SPAN = 320

export default function Clouds({ count = 12 }) {
  const group = useRef()

  const clouds = useMemo(() => {
    let s = 7
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    return Array.from({ length: count }, () => ({
      x: (rnd() * 2 - 1) * SPAN,
      y: 55 + rnd() * 35,
      z: (rnd() * 2 - 1) * SPAN,
      speed: 1.2 + rnd() * 1.5,
      blobs: Array.from({ length: 5 }, (_, i) => ({
        pos: [(i - 2) * 5 + rnd() * 3, rnd() * 3, (rnd() - 0.5) * 6],
        scale: [5 + rnd() * 4, 3 + rnd() * 2, 4 + rnd() * 3],
      })),
    }))
  }, [count])

  useFrame((_, dt) => {
    group.current.children.forEach((c, i) => {
      c.position.x += clouds[i].speed * dt
      if (c.position.x > SPAN) c.position.x = -SPAN
    })
  })

  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]}>
          {c.blobs.map((b, j) => (
            <mesh key={j} position={b.pos} scale={b.scale}>
              <icosahedronGeometry args={[1, 1]} />
              <meshStandardMaterial color="#ffffff" flatShading roughness={1} transparent opacity={0.92} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
