// ─── PATRICK MATCHER — REGRESSIONSTEST ───
// Plain-Node-Skript (kein Testframework nötig). Läuft via:
//   node scripts/patrickMatcher.test.mjs
// oder: npm run test:patrick
//
// Prüft zwei Dinge:
// 1. Keyword-Kollisionen: zwei Response-Einträge, deren normalisiertes
//    Wort-Set identisch ist, konkurrieren bei jedem Treffer um denselben
//    Score — der spätere Eintrag ist dann für dieses Keyword unerreichbar,
//    weil bei Gleichstand immer der frühere gewinnt (siehe matchPatrick).
// 2. Konkretes Frage->Antwort-Verhalten für zuvor gefundene Bugs, neu
//    ergänzte Synonyme und die Wiederholungssperre bei Zufallsantworten.
//
// Lädt patrickMatcher.js NICHT direkt, weil das transitiv weatherStore.js
// importiert, das beim Modul-Load sofort einen echten Netzwerk-Fetch an
// open-meteo.com auslöst (Nebeneffekt, ungeeignet für einen Test). Stattdessen
// wird der Quelltext gelesen, der weatherStore-Import durch einen steuerbaren
// Stub ersetzt, und das Ergebnis als temporäre Kopie neben dem Original
// importiert (damit die relativen Importe weiter auflösen) und danach
// wieder gelöscht.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getScheduledBands, parseLineup } from '../src/utils/lineupStore.js'
import { FESTIVAL_CONFIG } from '../src/utils/festivalConfig.js'
import { isSheetError, parseRows } from '../src/utils/sheet.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SRC_UTILS = path.join(__dirname, '..', 'src', 'utils')
const MATCHER_PATH = path.join(SRC_UTILS, 'patrickMatcher.js')

let seq = 0

const TEST_LINEUP = {
  FRI: [{ name: 'Heckspoiler', time: '21:30' }],
  SAT: [{ name: 'Poolhead', time: '18:45' }],
}

function patchSource(src, weatherDays, lineup) {
  const weatherImportPattern = /import\s*\{\s*getWeatherDays\s*\}\s*from\s*['"]\.\/weatherStore(?:\.js)?['"]/
  if (!weatherImportPattern.test(src)) {
    throw new Error('weatherStore-Import in patrickMatcher.js nicht gefunden — Test-Regex anpassen.')
  }
  let out = src.replace(
    weatherImportPattern,
    `function getWeatherDays() { return ${JSON.stringify(weatherDays ?? null)} }`
  )

  const lineupImport = "import { getLineup } from './lineupStore.js'"
  if (!out.includes(lineupImport)) {
    throw new Error('lineupStore-Import in patrickMatcher.js nicht gefunden — Test anpassen.')
  }
  out = out.replace(lineupImport, () => `function getLineup() { return ${JSON.stringify(lineup)} }`)

  if (!out.includes('export const RESPONSES = [')) {
    if (!out.includes('const RESPONSES = [')) {
      throw new Error('RESPONSES-Deklaration in patrickMatcher.js nicht gefunden — Test-Regex anpassen.')
    }
    out = out.replace('const RESPONSES = [', 'export const RESPONSES = [')
  }
  if (!out.includes('export function normalize(')) {
    out = out.replace('function normalize(str) {', 'export function normalize(str) {')
  }
  if (!out.includes('export function wordsOf(')) {
    out = out.replace('function wordsOf(norm) {', 'export function wordsOf(norm) {')
  }
  return out
}

// weatherDays: null (kein Feed geladen, Normalfall) oder ein Array von
// Tagesobjekten im Shape, das describeWeatherDay() erwartet.
// lineup: Standard ist ein kleines, festes Test-Lineup.
async function loadMatcher(weatherDays, lineup = TEST_LINEUP) {
  const src = fs.readFileSync(MATCHER_PATH, 'utf8')
  const patched = patchSource(src, weatherDays, lineup)
  const tempPath = path.join(SRC_UTILS, `__patrickMatcher.test.${process.pid}.${seq++}.mjs`)
  fs.writeFileSync(tempPath, patched)
  try {
    const url = 'file://' + tempPath.replace(/\\/g, '/')
    return await import(url)
  } finally {
    fs.rmSync(tempPath, { force: true })
  }
}

let passed = 0
let failed = 0
const failures = []

function check(label, condition) {
  if (condition) {
    passed++
  } else {
    failed++
    failures.push(label)
    console.error(`  FAIL  ${label}`)
  }
}

async function main() {
  // ─── 1. Kollisions-Audit ──────────────────────────────────────────────
  console.log('=== Keyword-Kollisionen ===')
  const { RESPONSES, normalize, wordsOf } = await loadMatcher(null)

  const sigMap = new Map()
  RESPONSES.forEach((r, i) => {
    r.keywords.forEach(kw => {
      const sig = [...wordsOf(normalize(kw))].sort().join('|')
      if (!sigMap.has(sig)) sigMap.set(sig, [])
      sigMap.get(sig).push(i)
    })
  })
  let collisions = 0
  for (const [sig, idxs] of sigMap) {
    const uniq = [...new Set(idxs)]
    if (uniq.length > 1) {
      collisions++
      console.error(`  FAIL  Keyword-Set "${sig}" gehört zu mehreren Einträgen: ${uniq.join(', ')}`)
    }
  }
  check('keine doppelt vergebenen Keyword-Sets', collisions === 0)

  // Hygiene: jeder Eintrag braucht text ODER eine nicht-leere texts-Liste
  const broken = RESPONSES
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => !r.text && !(Array.isArray(r.texts) && r.texts.length > 0))
  check('jeder Eintrag hat text oder texts', broken.length === 0)

  // ─── 2. Verhaltens-Regression (kein Wetter-Feed geladen) ──────────────
  console.log('\n=== Verhalten (Öffnungszeiten, Kollisions-Fixes, Synonyme) ===')
  const { matchPatrick, pickSuggestedQuestions } = await loadMatcher(null)

  const findEntry = predicate => RESPONSES.find(predicate)
  const oeffnungszeiten = findEntry(r => r.keywords.includes('wann fängt'))
  const gelaendeKarte = findEntry(r => r.keywords.includes('geländeplan'))
  const zahlenKarte = findEntry(r => r.keywords.includes('kartenzahlung'))
  const holzwurmTribut = findEntry(r => r.keywords.includes('holzwurm'))
  const deko = findEntry(r => r.keywords.includes('dekoration'))
  const kinder = findEntry(r => r.keywords.includes('kinderfreundlich'))
  const camping = findEntry(r => r.keywords.includes('zeltplatz'))
  const namensbedeutung = findEntry(r => r.keywords.includes('wieso heißt'))
  const trinken = findEntry(r => r.keywords.includes('alkohol'))

  for (const q of ["wann fängt's an?", "wann geht's los?", 'Wann gehts los?', 'Wann startet das Festival?', 'wann ist der anfang']) {
    const r = matchPatrick(q)
    check(`"${q}" -> Öffnungszeiten`, r?.text === oeffnungszeiten.text)
  }

  check('"wo ist die karte" -> Gelände-Karte (nicht Zahlen)',
    gelaendeKarte.texts.includes(matchPatrick('wo ist die karte')?.text))
  check('"kann ich mit karte zahlen" -> Zahlen',
    matchPatrick('kann ich mit karte zahlen')?.text === zahlenKarte.text)
  check('"kartenzahlung möglich" -> Zahlen',
    matchPatrick('kartenzahlung möglich')?.text === zahlenKarte.text)

  check('"holzwurm" -> Easter-Egg-Tribut (nicht Deko)',
    holzwurmTribut.texts.includes(matchPatrick('holzwurm')?.text))
  check('"wer macht die deko" -> Deko',
    matchPatrick('wer macht die deko')?.text === deko.text)

  check('"ist das festival kinderfreundlich" -> Kinder',
    matchPatrick('ist das festival kinderfreundlich')?.text === kinder.text)
  check('"wo ist der zeltplatz" -> Camping',
    matchPatrick('wo ist der zeltplatz')?.text === camping.text)
  check('"wo ist der campingplatz" -> Camping',
    matchPatrick('wo ist der campingplatz')?.text === camping.text)
  check('"wieso heißt es fruchtfolge festival" -> Namensbedeutung',
    matchPatrick('wieso heißt es fruchtfolge festival')?.text === namensbedeutung.text)
  check('"ist alkohol erlaubt" -> Getränke',
    matchPatrick('ist alkohol erlaubt')?.text === trinken.text)

  // pickSuggestedQuestions(999) gibt den kompletten Pool zurück (count > Pool-Größe
  // bricht die Schleife einfach früher ab) — so testen wir jede Frage im Pool, nicht
  // nur eine zufällige 4er-Stichprobe.
  const allSuggested = pickSuggestedQuestions(999)
  check('Vorschlagsfragen-Pool hat mehr als 4 Fragen (sonst keine Varianz)',
    allSuggested.length > 4)
  check('jede Frage im Vorschlagsfragen-Pool liefert eine Antwort',
    allSuggested.every(q => matchPatrick(q) !== null))

  for (const q of ['', '   ', '???', 'asdkjaslkdj']) {
    check(`"${q}" -> null, kein Crash`, matchPatrick(q) === null)
  }

  // ─── 3. Wetter (mit injiziertem Feed) ──────────────────────────────────
  console.log('\n=== Wetter-Synonyme ===')
  const fixtureDay = { dayName: 'TestFreitag', temp: 28, rain: 10, condition: 'sonnig', icon: '☀️' }
  const { matchPatrick: matchWithWeather } = await loadMatcher([fixtureDay])

  check('"regnet es morgen" matcht mit geladenem Wetter-Feed',
    matchWithWeather('regnet es morgen')?.text.includes('TestFreitag'))
  check('"regnet es morgen" -> null ohne geladenen Wetter-Feed (fällt nirgends sonst rein)',
    matchPatrick('regnet es morgen') === null)

  // ─── 4. Wiederholungssperre ────────────────────────────────────────────
  console.log('\n=== Wiederholungssperre bei Zufallsantworten ===')

  function noImmediateRepeat(fn, rounds = 40) {
    let prev = null
    for (let i = 0; i < rounds; i++) {
      const cur = fn()
      if (cur !== null && cur === prev) return false
      prev = cur
    }
    return true
  }

  const servusEntry = findEntry(r => r.keywords.includes('servus'))
  check('texts-Array (z.B. "servus") wiederholt sich nie direkt',
    servusEntry.texts.length > 1 && noImmediateRepeat(() => matchPatrick('servus')?.text))

  check('Band-Zeit-Varianten ("wann spielt poolhead") wiederholen sich nie direkt',
    noImmediateRepeat(() => matchPatrick('wann spielt poolhead')?.text))

  check('Wetter-Varianten wiederholen sich nie direkt',
    noImmediateRepeat(() => matchWithWeather('wetter')?.text))

  // ─── 5. Lineup aus dem Sheet ───────────────────────────────────────────
  console.log('\n=== Lineup aus dem Sheet ===')
  const { matchPatrick: matchEmpty } = await loadMatcher(null, { FRI: [], SAT: [] })
  check('ohne neues Lineup nennt Patrick keine alte Spielzeit als aktuell',
    Boolean(matchEmpty('wann spielt poolhead')?.text) && !/\d{2}:\d{2}/.test(matchEmpty('wann spielt poolhead')?.text))

  const lineup = parseLineup(parseRows([
    '"Tag","Name","Start","Ende","Genre","Herkunft","Foto","Late Night","Geheim"',
    '"SA","Nachtband","23:30:00","00:30:00","","","","x",""',
    '"Samstag","Spätband","00:30","","","","","",""',
    '"FR","Frühe Band","16.30","17 Uhr","Punk","DE","ordner/Frueh.jpg","",""',
    '"FR","Ohne Zeit","","","","","","",""',
    '"FR","#REF!","18:00","","","","","",""',
    '"Mo","Falscher Tag","18:00","","","","","",""',
  ].join('\n')))
  check('Bands landen am richtigen Tag, kaputte Zeilen fallen raus',
    lineup.FRI.map(b => b.name).join() === 'Frühe Band,Ohne Zeit' && lineup.SAT.map(b => b.name).join() === 'Nachtband,Spätband')
  check('Zeiten und Foto werden vereinheitlicht',
    lineup.FRI[0].time === '16:30' && lineup.FRI[0].endTime === '17:00' && lineup.FRI[0].photo === '/bands/Frueh.jpg')
  const slots = getScheduledBands(lineup)
  const late = slots.find(b => b.name === 'Nachtband')
  const later = slots.find(b => b.name === 'Spätband')
  check('Slot über Mitternacht endet am Folgetag', late.end - late.start === 60 * 60 * 1000)
  check('Slot nach Mitternacht zählt zur Nacht davor', later.start.getTime() === late.end.getTime())
  check('Bands ohne Zeit lösen keine Erinnerung aus', !slots.some(b => b.name === 'Ohne Zeit'))
  check('Sheet-Fehler werden erkannt, normale Namen nicht',
    ['#REF!', '#NAME?', '#N/A', '#DIV/0!'].every(isSheetError) && !['Pommes', '#1 Burger'].some(isSheetError))

  // ─── 6. "Folgt"-Hinweise ───────────────────────────────────────────────
  console.log('\n=== Speisekarte & Merch noch offen ===')
  for (const q of ["Was gibt's zu essen?", 'gibts pommes', 'ist was vegan']) {
    check(`"${q}" -> Hinweis genau dann, wenn Speisekarte offen`,
      /Speisekarte .* steht no ned fest/.test(matchPatrick(q)?.text) === !FESTIVAL_CONFIG.menuReady)
  }
  check('"gibts shirts" -> Hinweis genau dann, wenn Merch offen',
    /in Arbeit/.test(matchPatrick('gibts shirts')?.text) === !FESTIVAL_CONFIG.merchReady)

  for (const [q, ready] of [['zanzibar', 'zanzibarReady'], ['glücks-pfeffi', 'pfeffiReady']]) {
    check(`"${q}" -> Hinweis genau dann, wenn noch offen`,
      /no ned fest|macht grad Pause/.test(matchPatrick(q)?.text) === !FESTIVAL_CONFIG[ready])
  }
  for (const q of ['was kostet ein bier', 'gibts cola', 'gibts longdrink']) {
    check(`"${q}" -> Hinweis genau dann, wenn Getränkekarte offen`,
      /Getränkekarte .* folgt no/.test(matchPatrick(q)?.text) === !FESTIVAL_CONFIG.drinksReady)
  }
  if (!FESTIVAL_CONFIG.timesReady) {
    for (const q of ["Wann fängt's an?", 'wann ist schluss', 'feldküche öffnungszeiten', 'Gibt es Camping?']) {
      check(`"${q}" nennt keine Uhrzeit`, !/\d ?uhr/i.test(matchPatrick(q)?.text ?? '14 Uhr'))
    }
  }

  // ─── Ergebnis ───────────────────────────────────────────────────────────
  console.log(`\n${passed} OK, ${failed} FAIL`)
  if (failed > 0) {
    console.error('\nFehlgeschlagen:')
    failures.forEach(f => console.error(`  - ${f}`))
    process.exitCode = 1
  }
}

main().catch(err => {
  console.error('Test-Skript abgebrochen:', err)
  process.exitCode = 1
})
