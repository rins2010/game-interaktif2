# Chat Controls The World

A tropical 3D island inhabited entirely by NPCs. Viewers (TikTok LIVE, later) change the world through
comments, gifts and likes. There is no player character: the camera is an observer.

## Run
```bash
cd frontend
npm install
npm run dev
```
- http://localhost:5173/dashboard : preview, NPC count, incoming events, world controls, simulation
- http://localhost:5173/game : game only (OBS Browser Source)
- `/game?time=21` pins the time of day, `/game?cycle=0` stops the day/night cycle

## Structure (frontend/src)
- `game/` rendering and simulation: terrain, ocean, vegetation, sky, campfires, `npc/` (NpcSystem + instanced renderer)
- `game/events/` event types, comment command parser, event router (events -> world changes)
- `services/` world store, event bus, connectors (`SimulationConnector` now, TikTok in Stage 6)
- `hooks/useWorld.js` React access to the world store
- `dashboard/` control panel

## Event flow
connector -> `publishEvent(raw)` -> validation (`eventTypes.js`) -> `handleWorldEvent` (`eventRouter.js`) -> NPC system / world store

Note: /game and /dashboard are separate browser pages, so the dashboard simulation does not yet reach an open
/game page. That is what the WebSocket backend (Stage 4) is for.
