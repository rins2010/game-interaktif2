import { useState } from 'react'
import GameCanvas from '../game/GameCanvas.jsx'
import { useWorld } from '../hooks/useWorld.js'
import { worldStore } from '../services/worldStore.js'
import { simulation } from '../services/connectors/SimulationConnector.js'
import { npcSystem } from '../game/npc/NpcSystem.js'

function Card({ title, children }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</h3>
      {children}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
      <div className="text-xs uppercase tracking-wider text-slate-400">{label}</div>
      <div className="text-xl font-bold">{value}</div>
    </div>
  )
}

function Btn({ children, onClick, tone = 'slate' }) {
  const tones = {
    slate: 'bg-slate-800 hover:bg-slate-700',
    cyan: 'bg-cyan-600 hover:bg-cyan-500',
    amber: 'bg-amber-600 hover:bg-amber-500',
    rose: 'bg-rose-700 hover:bg-rose-600',
  }
  return (
    <button onClick={onClick} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tones[tone]}`}>
      {children}
    </button>
  )
}

const fmtTime = (t) => {
  const h = Math.floor(t)
  const m = Math.floor((t - h) * 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

const TYPE_COLOR = { comment: 'text-sky-400', gift: 'text-amber-400', like: 'text-pink-400', follow: 'text-emerald-400', share: 'text-violet-400' }

// Preview + monitoring + simulation. The simulation buttons publish the same events a TikTok connector will.
export default function Dashboard() {
  const npcCount = useWorld((s) => s.npcCount)
  const timeOfDay = useWorld((s) => s.timeOfDay)
  const dayCycle = useWorld((s) => s.dayCycle)
  const weather = useWorld((s) => s.weather)
  const energy = useWorld((s) => s.likeEnergy)
  const special = useWorld((s) => s.activeSpecial)
  const events = useWorld((s) => s.events)
  const stats = useWorld((s) => s.stats)

  const [user, setUser] = useState('Viewer123')
  const [text, setText] = useState('RAIN')

  return (
    <div className="min-h-full bg-slate-950 p-4 text-slate-100">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">
          CHAT CONTROLS <span className="text-cyan-400">THE WORLD</span>
        </h1>
        <a href="/game" target="_blank" rel="noreferrer" className="rounded-lg bg-cyan-500 px-3 py-1.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400">
          Buka /game (OBS)
        </a>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <section className="flex flex-col gap-4">
          <div className="aspect-video overflow-hidden rounded-xl border border-slate-800">
            <GameCanvas />
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Jumlah NPC" value={npcCount} />
            <Stat label="Waktu" value={fmtTime(timeOfDay)} />
            <Stat label="Cuaca" value={weather} />
            <Stat label="Aktivitas" value={`${Math.round((0.25 + 0.75 * energy) * 100)}%`} />
          </div>
          {special && (
            <div className="rounded-xl border border-amber-700 bg-amber-950/50 px-4 py-2 text-sm text-amber-300">
              Kejadian khusus aktif: <b>{special.name}</b> (oleh {special.by})
            </div>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          <Card title="Koneksi LIVE">
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Simulasi: aktif</div>
              <div className="flex items-center gap-2 text-slate-400"><span className="h-2.5 w-2.5 rounded-full bg-slate-600" /> TikTok LIVE: belum terhubung (Stage 6)</div>
            </div>
          </Card>

          <Card title="Simulasi penonton">
            <div className="flex flex-col gap-2">
              <input value={user} onChange={(e) => setUser(e.target.value)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm" placeholder="Username" />
              <div className="flex gap-2">
                <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && simulation.comment(user, text)} className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm" placeholder="Komentar / perintah" />
                <Btn tone="cyan" onClick={() => simulation.comment(user, text)}>Kirim</Btn>
              </div>
              <div className="flex flex-wrap gap-2">
                <Btn onClick={() => simulation.gift(user, 'Rose', 1, 1)}>Gift Rose (+1 NPC)</Btn>
                <Btn tone="amber" onClick={() => simulation.gift(user, 'Lion', 1, 29999)}>Gift Lion (+10, pesta)</Btn>
                <Btn onClick={() => simulation.like(user, 50)}>50 Like</Btn>
                <Btn onClick={() => simulation.follow(user)}>Follow</Btn>
                <Btn tone="rose" onClick={() => simulation.comment(user, 'PANIC')}>Panik</Btn>
              </div>
              <p className="text-xs text-slate-500">Perintah: RAIN, SNOW, SUNNY, NIGHT, DAY, SPAWN, PARTY, PANIC, METEOR, FLOOD, ...</p>
            </div>
          </Card>

          <Card title="Kondisi dunia">
            <div className="flex flex-col gap-3 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={dayCycle} onChange={(e) => worldStore.setState({ dayCycle: e.target.checked })} />
                Siklus siang-malam otomatis
              </label>
              <label className="flex items-center gap-3">
                <span className="w-12 text-slate-400">Jam</span>
                <input type="range" min="0" max="24" step="0.25" value={timeOfDay} onChange={(e) => worldStore.setState({ timeOfDay: parseFloat(e.target.value) })} className="flex-1" />
              </label>
              <label className="flex items-center gap-3">
                <span className="w-12 text-slate-400">Cuaca</span>
                <select value={weather} onChange={(e) => worldStore.setState({ weather: e.target.value })} className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1">
                  <option value="sunny">sunny</option>
                  <option value="rain">rain</option>
                  <option value="snow">snow</option>
                </select>
              </label>
              <p className="text-xs text-slate-500">Efek visual cuaca menyusul di Stage 3; kondisinya sudah tersimpan.</p>
              <div className="flex gap-2">
                <Btn onClick={() => npcSystem.spawn(5)}>+5 NPC</Btn>
                <Btn onClick={() => npcSystem.despawn(5)}>-5 NPC</Btn>
              </div>
            </div>
          </Card>

          <Card title={`Event masuk (${stats.total})`}>
            <div className="max-h-64 space-y-1 overflow-y-auto text-sm">
              {events.length === 0 && <p className="text-slate-500">Belum ada event. Coba tombol simulasi di atas.</p>}
              {events.map((e) => (
                <div key={e.id} className="flex flex-wrap items-baseline gap-x-2">
                  <span className={`text-xs font-semibold uppercase ${TYPE_COLOR[e.type]}`}>{e.type}</span>
                  <span className="font-medium">{e.user}</span>
                  <span className="text-slate-300">{e.text}</span>
                  {e.result && <span className="text-xs text-slate-500">→ {e.result}</span>}
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  )
}
