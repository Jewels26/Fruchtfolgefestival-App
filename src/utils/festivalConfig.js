// ─── FESTIVAL-ZEITRAUM — einzige Quelle für Datum & Jahr ───
// Fürs nächste Festival NUR diesen Block anpassen: Countdown, Wetter, Lineup,
// Patrick, Info-Tab und Glücks-Pfeffi leiten alles hiervon ab.
// Einzige Ausnahme: festival_start/festival_end im Pfeffi-Sheet (siehe
// apps-script/pfeffi.gs) müssen von Hand mitgezogen werden.
const DAYS = [
  { key: 'FRI', label: 'FR', name: 'Freitag', iso: '2027-09-03' },
  { key: 'SAT', label: 'SA', name: 'Samstag', iso: '2027-09-04' },
]
const LAST_DAY_ISO = '2027-09-05' // Sonntag: nur noch Abbau, Camping-Abreise

// `short` = "3.9."
export const FESTIVAL_DAYS = DAYS.map(d => {
  const [, month, day] = d.iso.split('-').map(Number)
  return { ...d, short: `${day}.${month}.` }
})

export const FESTIVAL_CONFIG = {
  year: Number(DAYS[0].iso.slice(0, 4)),
  est: 2025,
  dateText: '3. & 4. September',
  gatesOpen:   new Date(`${DAYS[0].iso}T16:00:00`),
  festivalEnd: new Date(`${LAST_DAY_ISO}T11:00:00`),
  ticketUrl: 'https://fruchtfolgefestival.sumupstore.com/produkt/blind-bird-ticket-2027',
  // Was fürs neue Jahr noch offen ist, steht auf false: App, ABC und Patrick zeigen
  // dann einen Hinweis bzw. eine ausgegraute Karte statt alter Daten.
  menuReady: false,
  drinksReady: false,
  mapReady: false,        // Geländeplan ist noch der von 2026
  merchReady: false,
  timesReady: false,      // Einlass, Ende, Feldküche, Camping
  pfeffiReady: false,
  zanzibarReady: false,
  zauberzeltReady: false,
}

/** Date → "YYYY-MM-DD" in lokaler Zeit */
export function toIso(date) {
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** "YYYY-MM-DD" um n Tage verschieben */
export function shiftIso(iso, days) {
  const date = new Date(`${iso}T12:00:00`)
  date.setDate(date.getDate() + days)
  return toIso(date)
}

// ─── TEST-MODUS ───
// Fürs Helferteam vorab testbar machen, obwohl das echte Festival noch nicht
// läuft — ohne dass jemand einen neuen Link/App-Stand installieren muss.
// Steuerung läuft über eine Zeile in einem eigenen Google-Sheet-Tab
// ("Testmodus", Zeile "test_mode" = TRUE/FALSE als Checkbox), den die App
// per öffentlichem CSV-Export pollt (gleicher Mechanismus wie Ankündigungen/
// Essen, siehe announcements.js) — kein Apps-Script-Deployment nötig.
// Sobald aktiv, tut getNow() so, als wäre DIESES Wochenende das Festival-
// Wochenende — Countdown, "Jetzt läuft" & Patricks Sprüche laufen dadurch
// ganz natürlich in Echtzeit. Funktioniert nur, weil der Testlauf exakt
// zwei Wochen (= gleicher Wochentag) vor dem echten Festival stattfindet;
// bei Bedarf TEST_WEEKEND_LEAD_DAYS anpassen (Vielfaches von 7).
// getNow() ist die einzige Stelle, die "aktuelle Zeit" kennen soll — alle
// zeitabhängigen Features rufen sie statt new Date() auf.

export const TEST_WEEKEND_LEAD_DAYS = 14
const TEST_MODE_OFFSET_MS = TEST_WEEKEND_LEAD_DAYS * 24 * 60 * 60 * 1000

const REMOTE_FLAG_SHEET_ID = '1lWX0SjkC4ABSQRJPEAcpqm9bGzGZaM9sbouZeTt5PNM' // gleiches Sheet wie sheet.js/pfeffi.gs
const REMOTE_FLAG_TAB = 'Testmodus'
const REMOTE_FLAG_ROW_LABEL = 'test_mode'
const REMOTE_FLAG_POLL_MS = 60 * 1000 // 1 Minute
const REMOTE_FLAG_CACHE_KEY = 'fff_testmodus_cache'

const REMOTE_FLAG_CSV_URL =
  `https://docs.google.com/spreadsheets/d/${REMOTE_FLAG_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(REMOTE_FLAG_TAB)}`

const TRUTHY_VALUES = new Set(['TRUE', 'WAHR', '1', 'JA']) // Sheets-Locale kann DE oder EN sein

let testModeActive = typeof window !== 'undefined' && localStorage.getItem(REMOTE_FLAG_CACHE_KEY) === '1'

function setTestModeActive(active) {
  testModeActive = active
  if (typeof window !== 'undefined') {
    localStorage.setItem(REMOTE_FLAG_CACHE_KEY, active ? '1' : '0')
  }
}

/** Parst die Key/Value-Zeilen (Spalte A = Label, B = Wert) des Testmodus-Tabs. */
function parseFlagCSV(text) {
  for (const line of text.split(/\r?\n/)) {
    const [rawLabel, rawValue] = line.split(',')
    const label = (rawLabel || '').trim().replace(/^"|"$/g, '')
    if (label.toLowerCase() !== REMOTE_FLAG_ROW_LABEL) continue
    const value = (rawValue || '').trim().replace(/^"|"$/g, '').toUpperCase()
    return TRUTHY_VALUES.has(value)
  }
  return false
}

async function pollRemoteTestMode() {
  try {
    const res = await fetch(REMOTE_FLAG_CSV_URL, { cache: 'no-store' })
    if (!res.ok) return
    setTestModeActive(parseFlagCSV(await res.text()))
  } catch {
    // Netzwerkfehler: letzten bekannten Stand (localStorage) beibehalten
  }
}

if (typeof window !== 'undefined') {
  pollRemoteTestMode()
  setInterval(pollRemoteTestMode, REMOTE_FLAG_POLL_MS)
}

export function isTestMode() {
  return testModeActive
}

export function getNow() {
  if (!isTestMode()) return new Date()
  return new Date(Date.now() + TEST_MODE_OFFSET_MS)
}
