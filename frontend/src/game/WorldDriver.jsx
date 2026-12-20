import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { worldStore } from '../services/worldStore.js'

// Advances the day/night clock, decays like-energy and expires special events.
// React-facing state is only published 4x per second to keep re-renders cheap.
export default function WorldDriver() {
  const hour = useRef(null)
  const published = useRef(null)
  const acc = useRef(0)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const s = worldStore.getState()

    // adopt time changes made from outside (dashboard slider, NIGHT/DAY commands)
    if (hour.current === null || Math.abs(s.timeOfDay - published.current) > 1e-6) {
      hour.current = s.timeOfDay
      published.current = s.timeOfDay
    }
    if (s.dayCycle) hour.current = (hour.current + (dt * 24) / s.dayLengthSec) % 24

    acc.current += dt
    if (acc.current >= 0.25) {
      const patch = {}
      if (s.dayCycle) {
        published.current = hour.current
        patch.timeOfDay = hour.current
      }
      if (s.likeEnergy > 0) patch.likeEnergy = Math.max(0, s.likeEnergy - 0.02 * acc.current)
      if (s.activeSpecial && Date.now() > s.activeSpecial.until) patch.activeSpecial = null
      if (Object.keys(patch).length) worldStore.setState(patch)
      acc.current = 0
    }
  })
  return null
}
