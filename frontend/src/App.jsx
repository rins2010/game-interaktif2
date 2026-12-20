import { Navigate, Route, Routes } from 'react-router-dom'
import GameCanvas from './game/GameCanvas.jsx'
import Dashboard from './dashboard/Dashboard.jsx'

export default function App() {
  return (
    <Routes>
      {/* OBS Browser Source: game only, no UI */}
      <Route path="/game" element={<div className="h-full w-full"><GameCanvas /></div>} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
