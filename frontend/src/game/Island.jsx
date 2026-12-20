import { useMemo } from 'react'
import * as THREE from 'three'
import { heightAt, WORLD_SIZE } from './terrain'

const SEGMENTS = 120

function colorFor(h) {
  if (h < -0.5) return '#b9a56e'
  if (h < 1.0) return '#f0dc9f'
  if (h < 2.2) return '#8fcf5a'
  if (h < 5) return '#5fb34f'
  if (h < 8) return '#4f9a48'
  if (h < 10) return '#8a8d86'
  if (h < 13) return '#9a9ca4'
  return '#f4f7fa'
}

export default function Island() {
  const geometry = useMemo(() => {
    let g = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, SEGMENTS, SEGMENTS)
    g.rotateX(-Math.PI / 2)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)))

    // Non-indexed so every triangle gets its own flat color (low-poly look)
    g = g.toNonIndexed()
    const pos = g.attributes.position
    const colors = new Float32Array(pos.count * 3)
    const c = new THREE.Color()
    for (let t = 0; t < pos.count; t += 3) {
      const h = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3
      c.set(colorFor(h))
      c.offsetHSL(0, 0, (Math.random() - 0.5) * 0.05)
      for (let k = 0; k < 3; k++) {
        colors[(t + k) * 3] = c.r
        colors[(t + k) * 3 + 1] = c.g
        colors[(t + k) * 3 + 2] = c.b
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    g.computeVertexNormals()
    return g
  }, [])

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial vertexColors flatShading roughness={0.95} />
    </mesh>
  )
}
