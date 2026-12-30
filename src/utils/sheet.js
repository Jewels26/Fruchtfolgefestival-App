// ─── GOOGLE SHEET — gemeinsame Basis für alle Live-Daten ───
// Jeder Tab (Ankündigungen, Fundsachen, Essen, Getränke, Merch, Lineup) ist
// eine "Live-Quelle": wird regelmäßig abgerufen, der letzte gute Stand bleibt
// im Speicher UND in localStorage. Schlägt ein Abruf fehl, bleiben die Daten
// sichtbar und werden als `stale` markiert, statt zu verschwinden.

const SHEET_ID = '1lWX0SjkC4ABSQRJPEAcpqm9bGzGZaM9sbouZeTt5PNM'
const CACHE_PREFIX = 'fff:live:'
const REQUEST_TIMEOUT_MS = 15 * 1000
const DEFAULT_INTERVAL = 2 * 60 * 1000 // 2 Minuten

function csvUrl(tab) {
  return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`
}

/** CSV → Array von Zeilen. Kann Anführungszeichen, Kommas und Umbrüche in Feldern. */
export function parseRows(text) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    const next = text[i + 1]

    if (inQuotes) {
      if (c === '"' && next === '"') { field += '"'; i++ }
      else if (c === '"') { inQuotes = false }
      else { field += c }
    } else {
      if (c === '"') { inQuotes = true }
      else if (c === ',') { row.push(field); field = '' }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && next === '\n') i++
        row.push(field); rows.push(row); row = []; field = ''
      } else { field += c }
    }
  }

  if (field !== '' || row.length > 0) { row.push(field); rows.push(row) }
  return rows
}

/** Zeilen → Objekte, Kopfzeile (kleingeschrieben) bestimmt die Keys. */
export function rowsToObjects(rows) {
  const headers = (rows[0] ?? []).map(h => h.trim().toLowerCase())
  return rows.slice(1).map(values => {
    const obj = {}
    headers.forEach((h, i) => { obj[h] = (values[i] || '').trim() })
    return obj
  })
}

/** Kaputte Sheet-Formeln (#REF!, #NAME?, #WERT! …) nie als Inhalt anzeigen. */
export function isSheetError(value) {
  return /^#[A-ZÄÖÜ/0-9]+[!?]?$/.test((value || '').trim())
}

export function parsePrice(raw) {
  if (!raw || isSheetError(raw)) return null
  if (/spende/i.test(raw)) return 'Spendenbasis'
  const n = parseFloat(raw.replace(/[^\d,.-]/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

function readCache(key) {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_PREFIX + key))
    return typeof cached?.text === 'string' ? cached : null
  } catch {
    return null
  }
}

function writeCache(key, text, at) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ text, at }))
  } catch {
    // Speicher voll/gesperrt — dann gilt der Stand nur bis zum Neuladen
  }
}

/**
 * Baut eine Live-Quelle für einen Sheet-Tab.
 *   required  Spalten, die in der Kopfzeile stehen müssen. Pflicht, weil Google
 *             bei einem fehlenden Tab KEINEN Fehler schickt, sondern still den
 *             ersten Tab — sonst landen Ankündigungen z.B. in der Bandliste.
 *   parse     (rows) => Daten
 *   empty     Wert, solange es noch gar keine Daten gibt
 * Zustand: { data, updatedAt, stale, loading }
 */
export function createLiveSource({ key, tab, required, parse, empty, interval = DEFAULT_INTERVAL }) {
  function parseText(text) {
    const rows = parseRows(text)
    const headers = (rows[0] ?? []).map(h => h.trim().toLowerCase())
    const missing = required.filter(h => !headers.includes(h))
    if (missing.length) throw new Error(`Tab "${tab}" fehlt oder ohne Spalten: ${missing.join(', ')}`)
    return parse(rows)
  }

  let state = { data: empty, updatedAt: null, stale: false, loading: true }
  const cached = readCache(key)
  if (cached) {
    try {
      state = { data: parseText(cached.text), updatedAt: cached.at, stale: false, loading: false }
    } catch {
      // Cache passt nicht mehr zum Format — ignorieren, wird neu geladen
    }
  }

  const listeners = new Set()
  let lastText = cached?.text ?? null
  let inFlight = false
  let timer = null

  function setState(next) {
    state = next
    for (const cb of listeners) cb()
  }

  async function refresh() {
    if (inFlight) return
    inFlight = true
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    try {
      const res = await fetch(csvUrl(tab), { cache: 'no-store', signal: controller.signal })
      if (!res.ok) throw new Error(`Sheet-Abruf fehlgeschlagen: ${res.status}`)
      const text = await res.text()
      // Unveränderte Daten behalten ihre Referenz, damit nichts unnötig neu rendert
      const data = text === lastText && state.updatedAt ? state.data : parseText(text)
      const at = Date.now()
      lastText = text
      writeCache(key, text, at)
      setState({ data, updatedAt: at, stale: false, loading: false })
    } catch (err) {
      console.warn(`[sheet:${key}]`, err)
      setState({ ...state, stale: true, loading: false })
    } finally {
      clearTimeout(timeoutId)
      inFlight = false
    }
  }

  function onVisible() {
    if (document.visibilityState === 'visible') refresh()
  }

  function subscribe(cb) {
    listeners.add(cb)
    if (listeners.size === 1) {
      refresh()
      timer = setInterval(refresh, interval)
      window.addEventListener('online', refresh)
      document.addEventListener('visibilitychange', onVisible)
    }
    return () => {
      listeners.delete(cb)
      if (listeners.size === 0) {
        clearInterval(timer)
        window.removeEventListener('online', refresh)
        document.removeEventListener('visibilitychange', onVisible)
      }
    }
  }

  return { subscribe, getState: () => state }
}
