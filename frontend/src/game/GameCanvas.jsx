import { Canvas } from '@react-three/fiber'
import SkyEnvironment from './SkyEnvironment.jsx'
import Island from './Island.jsx'
import Ocean from './Ocean.jsx'
import Vegetation from './Vegetation.jsx'
import Campfires from './Campfires.jsx'
import Clouds from './Clouds.jsx'
import Npcs from './npc/Npcs.jsx'
import WorldDriver from './WorldDriver.jsx'
import CameraRig from './CameraRig.jsx'
import { INITIAL_FOCUS } from './pois.js'

// URL options: /game?time=21 (pin the time of day), /game?cycle=0 (stop the day/night cycle)
export default function GameCanvas() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{
        position: [INITIAL_FOCUS.x, INITIAL_FOCUS.y + 14, INITIAL_FOCUS.z + 26],
        fov: 55,
        near: 0.1,
        far: 1200,
      }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <WorldDriver />
      <SkyEnvironment />
      <Island />
      <Ocean />
      <Vegetation />
      <Campfires />
      <Clouds />
      <Npcs />
      <CameraRig />
    </Canvas>
  )
}
