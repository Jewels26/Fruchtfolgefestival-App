// ─── ESSEN & GETRÄNKE — Google Sheets als Backend ───
// Veranstalter pflegen Preise/Verfügbarkeit im Sheet-Tab "Essen".
// Zeilen mit gleichem Name + gleicher Verfügbarkeit werden zu einem
// Menüpunkt zusammengefasst, die Tags dabei vereinigt. Weicht die
// Verfügbarkeit einer Tag-Variante ab (z. B. Vegan aus, Fleisch an),
// bleiben es zwei getrennte Einträge mit demselben Namen.

import { createLiveSource, isSheetError, parsePrice, rowsToObjects } from './sheet.js'

const TAG_ORDER = ['FLEISCH', 'VEGGIE', 'VEGAN']

// Kalkulationstabelle nennt Varianten z. B. "Bratwurstsemmel Schwein" /
// "Bratwurstsemmel Vegan" — dieses letzte Wort fällt für den Anzeigenamen weg,
// die Einordnung übernimmt ohnehin die Tags-Spalte.
const VARIANT_SUFFIXES = ['schwein', 'rind', 'huhn', 'pute', 'fleisch', 'vegan', 'veggie', 'vegetarisch']

function baseName(rawName) {
  const words = rawName.trim().split(/\s+/)
  const last = words[words.length - 1]?.toLowerCase()
  if (words.length > 1 && VARIANT_SUFFIXES.includes(last)) {
    return words.slice(0, -1).join(' ')
  }
  return rawName.trim()
}

function menuRows(rows) {
  return rowsToObjects(rows).filter(row => row.id && row.name && !isSheetError(row.name))
}

/** Daten: { [stand]: [{ id, name, price, tags, available, note }] } */
export const essenSource = createLiveSource({
  key: 'essen',
  tab: 'Essen',
  required: ['id', 'name', 'stand'],
  empty: {},
  parse: rows => groupByStand(menuRows(rows)),
})

function groupByStand(rows) {
  // Gruppenschlüssel: Stand + Name + Verfügbarkeit
  const groups = new Map()

  for (const row of rows) {
    const stand = row.stand?.trim()
    const name = baseName(row.name || '')
    if (!stand || !name) continue

    const available = row['verfügbarkeit']?.trim().toLowerCase() !== 'aus'
    const key = `${stand}||${name}||${available}`

    if (!groups.has(key)) {
      groups.set(key, {
        id: key,
        name,
        price: parsePrice(row.preis),
        tags: new Set(),
        available,
        stand,
        note: null,
      })
    }
    const group = groups.get(key)
    if (row.zusatz?.trim()) group.note = row.zusatz.trim()
    for (const tag of (row.tags || '').split(',')) {
      const t = tag.trim().toUpperCase()
      if (!t) continue
      // "Spendenbasis" landet manchmal in der Tags- statt der Preis-Spalte —
      // dann trotzdem als Preis behandeln statt als Ernährungs-Tag zu verwerfen.
      if (/SPENDE/.test(t)) {
        if (group.price == null) group.price = 'Spendenbasis'
      } else {
        group.tags.add(t)
      }
    }
  }

  const byStand = {}
  for (const group of groups.values()) {
    const item = {
      id: group.id,
      name: group.name,
      price: group.price,
      available: group.available,
      tags: TAG_ORDER.filter(t => group.tags.has(t)),
      note: group.note,
    }
    ;(byStand[group.stand] ||= []).push(item)
  }
  return byStand
}

export function formatPrice(price) {
  if (price == null) return null
  if (typeof price === 'string') return price
  return price.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
}

// ─── Getränke (Festivalbar) — eigener Tab, kein "Stand" nötig, da nur ein Stand ───
/** Daten: [{ id, name, price, tags, available, note }] */
export const getraenkeSource = createLiveSource({
  key: 'getraenke',
  tab: 'Getraenke',
  required: ['id', 'name', 'preis'],
  empty: [],
  parse: rows => menuRows(rows).map(row => ({
    id: row.id,
    name: row.name,
    price: parsePrice(row.preis),
    available: row['verfügbarkeit']?.toLowerCase() !== 'aus',
    tags: (row.tags || '').split(',').map(t => t.trim().toUpperCase()).filter(Boolean),
    note: row.zusatz || null,
  })),
})
