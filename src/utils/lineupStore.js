// ─── LINEUP — Google Sheets als Backend ───
// Die Orga pflegt das Lineup im Sheet-Tab "Lineup". Spalten:
//   Tag (FR/SA) | Name | Start | Ende | Genre | Herkunft | Foto | Late Night | Geheim
// Pflicht sind nur Tag und Name — Bands lassen sich also schon ankündigen,
// bevor die Zeiten stehen. Foto = Dateiname aus public/bands/.
// Late Night/Geheim: irgendein Eintrag (z.B. "x") heißt ja.
import { createLiveSource, isSheetError, rowsToObjects } from './sheet.js'
import { FESTIVAL_DAYS } from './festivalConfig.js'

const NEXT_DAY_BEFORE_HOUR = 6 // Slots vor 6 Uhr gehören noch zur Nacht davor
const DEFAULT_SLOT_MS = 60 * 60 * 1000 // falls "Ende" fehlt

const EMPTY = { FRI: [], SAT: [] }

function parseDay(raw) {
  const value = (raw || '').toLowerCase()
  if (value.startsWith('fr')) return 'FRI'
  if (value.startsWith('sa')) return 'SAT'
  return null
}

function parseTime(raw) {
  const match = /^(\d{1,2})(?:[:.](\d{2}))?(?::\d{2})?(?:\s*uhr)?$/i.exec((raw || '').trim())
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2] ?? 0)
  if (hour > 24 || minute > 59) return null
  return `${String(hour % 24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

function slug(name) {
  return name.toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function sortKey(time) {
  if (!time) return Infinity
  const [hour, minute] = time.split(':').map(Number)
  return (hour < NEXT_DAY_BEFORE_HOUR ? hour + 24 : hour) * 60 + minute
}

export function parseLineup(rows) {
  const lineup = { FRI: [], SAT: [] }
  for (const row of rowsToObjects(rows)) {
    const day = parseDay(row.tag)
    if (!day || !row.name || isSheetError(row.name)) continue
    lineup[day].push({
      id: slug(row.name),
      name: row.name,
      time: parseTime(row.start),
      endTime: parseTime(row.ende),
      genre: row.genre || null,
      origin: row.herkunft || null,
      photo: row.foto ? `/bands/${row.foto.replace(/^.*\//, '')}` : null,
      lateNight: Boolean(row['late night']),
      secret: Boolean(row.geheim),
    })
  }
  for (const bands of Object.values(lineup)) {
    bands.sort((a, b) => {
      const ka = sortKey(a.time)
      const kb = sortKey(b.time)
      return ka === kb ? 0 : ka - kb
    })
  }
  return lineup
}

/** Daten: { FRI: [Band], SAT: [Band] } */
export const lineupSource = createLiveSource({
  key: 'lineup',
  tab: 'Lineup',
  required: ['tag', 'name', 'start', 'ende'],
  empty: EMPTY,
  parse: parseLineup,
})

export function getLineup() {
  return lineupSource.getState().data
}

function slotDate(iso, time) {
  const date = new Date(`${iso}T${time}:00`)
  if (date.getHours() < NEXT_DAY_BEFORE_HOUR) date.setDate(date.getDate() + 1)
  return date
}

/** Alle Bands mit fester Zeit, flach, mit echten Datumswerten `start`/`end`. */
export function getScheduledBands(lineup = getLineup()) {
  return FESTIVAL_DAYS.flatMap(day =>
    lineup[day.key].filter(b => b.time).map(b => {
      const start = slotDate(day.iso, b.time)
      const end = b.endTime ? slotDate(day.iso, b.endTime) : new Date(start.getTime() + DEFAULT_SLOT_MS)
      return { ...b, day: day.key, start, end }
    })
  )
}
