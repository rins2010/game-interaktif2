import { useRef } from 'react'
import { OrbitControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { npcSystem } from './npc/NpcSystem.js'
import { heightAt } from './terrain.js'
import { INITIAL_FOCUS } from './pois.js'

// Observer camera: viewers can orbit (mouse drag) and zoom (scroll), while the view
// drifts slowly towards wherever most NPCs are gathered. No player is followed.
export default function CameraRig() {
  const controls = useRef()

  useFrame(({ camera }, delta) => {
    const c = controls.current
    if (!c) return
    const f = npcSystem.focus
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 0.9)
    const dx = (f.x - c.target.x) * k
    const dy = (f.y + 1.2 - c.target.y) * k
    const dz = (f.z - c.target.z) * k
    // move target and camera together so the user's orbit angle/zoom is preserved
    c.target.x += dx
    c.target.y += dy
    c.target.z += dz
    camera.position.x += dx
    camera.position.y += dy
    camera.position.z += dz
    // never let the camera sink into terrain or water
    const minY = Math.max(1.2, heightAt(camera.position.x, camera.position.z) + 1.5)
    if (camera.position.y < minY) camera.position.y = minY
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={[INITIAL_FOCUS.x, INITIAL_FOCUS.y + 1.2, INITIAL_FOCUS.z]}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={6}
      maxDistance={70}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2.05}
    />
  )
}
