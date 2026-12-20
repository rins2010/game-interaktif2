// Maps a chat comment to a world command. First word only, case-insensitive, optional ! / # prefix.
export const COMMANDS = {
  RAIN: { action: 'weather', value: 'rain' },
  SNOW: { action: 'weather', value: 'snow' },
  SUNNY: { action: 'weather', value: 'sunny' },
  NIGHT: { action: 'time', value: 22 },
  DAY: { action: 'time', value: 12 },
  SPAWN: { action: 'spawn', value: 1 },
  PARTY: { action: 'special', value: 'celebration' },
  PANIC: { action: 'special', value: 'panic' },
  // Visual versions of these arrive in Stage 3; for now the NPCs already react to them.
  METEOR: { action: 'special', value: 'meteor' },
  EARTHQUAKE: { action: 'special', value: 'earthquake' },
  FLOOD: { action: 'special', value: 'flood' },
  TORNADO: { action: 'special', value: 'tornado' },
  ZOMBIE: { action: 'special', value: 'zombie' },
}

export function parseCommand(text) {
  const word = String(text || '').trim().toUpperCase().replace(/^[!/#]/, '').split(/\s+/)[0]
  return Object.prototype.hasOwnProperty.call(COMMANDS, word) ? COMMANDS[word] : null
}
