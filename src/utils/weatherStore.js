import { useSyncExternalStore } from 'react'
import { FESTIVAL_DAYS, TEST_WEEKEND_LEAD_DAYS, isTestMode, shiftIso, toIso } from './festivalConfig.js'

const LAT = 48.20
const LON = 11.27
const FORECAST_DAYS_AHEAD = 15 // Open-Meteo liefert heute + 15 Tage
const REFRESH_MS = 30 * 60 * 1000
const CACHE_KEY = 'fff:weather'

// Im Testmodus zeigt die Wetterkarte die Vorhersage fürs echte Testwochenende
// (siehe festivalConfig.js) statt für die noch fernen Festivaltage.
function getDays(testMode) {
  return FESTIVAL_DAYS.map(d => {
    const iso = testMode ? shiftIso(d.iso, -TEST_WEEKEND_LEAD_DAYS) : d.iso
    const [, month, day] = iso.split('-').map(Number)
    return { iso, label: `${d.label} ${day}.${month}.`, dayName: d.name }
  })
}

function wmoToDisplay(code) {
  if (code === 0)  return { condition: 'sonnig',         icon: '☀️' }
  if (code <= 2)   return { condition: 'leicht bewölkt', icon: '🌤️' }
  if (code === 3)  return { condition: 'bewölkt',         icon: '☁️' }
  if (code <= 48)  return { condition: 'nebelig',         icon: '🌫️' }
  if (code <= 55)  return { condition: 'nieselregen',     icon: '🌦️' }
  if (code <= 65)  return { condition: 'regen',           icon: '🌧️' }
  if (code <= 77)  return { condition: 'schnee',          icon: '❄️' }
  if (code <= 82)  return { condition: 'schauer',         icon: '🌧️' }
  return                  { condition: 'gewitter',        icon: '⛈️' }
}

function readCache(startIso) {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY))
    return cached?.days?.[0]?.date === startIso ? cached : null
  } catch {
    return null
  }
}

function writeCache(days, at) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ days, at }))
  } catch {
    // s. sheet.js — dann eben ohne Offline-Stand
  }
}

// ─── Shared module-level state ───
// status: 'loading' | 'ready' | 'too-early' | 'over' | 'unavailable'
// days ist NUR gesetzt, wenn es echte Vorhersagewerte gibt — nie Platzhalter.
let state = { status: 'loading', days: null, updatedAt: null, stale: false, availableFrom: null }
let loadedForTestMode = null
const listeners = new Set()

function setState(next) {
  state = { days: null, updatedAt: null, stale: false, availableFrom: null, ...next }
  for (const cb of listeners) cb()
}

async function loadWeather() {
  const testMode = isTestMode()
  loadedForTestMode = testMode
  const days = getDays(testMode)
  const start = days[0].iso
  const end = days[days.length - 1].iso
  const today = toIso(new Date())
  const availableFrom = shiftIso(end, -FORECAST_DAYS_AHEAD)

  if (today > end) return setState({ status: 'over' })
  if (today < availableFrom) return setState({ status: 'too-early', availableFrom })

  const cached = readCache(start)
  if (cached) setState({ status: 'ready', days: cached.days, updatedAt: cached.at })

  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${LAT}&longitude=${LON}` +
      `&daily=temperature_2m_max,precipitation_probability_max,windspeed_10m_max,weathercode` +
      `&timezone=Europe%2FBerlin` +
      `&start_date=${start}&end_date=${end}`
    )
    if (!res.ok) throw new Error(`Wetter-Abruf fehlgeschlagen: ${res.status}`)
    const { daily } = await res.json()
    const result = days.flatMap(({ iso, label, dayName }) => {
      const i = daily.time.indexOf(iso)
      if (i < 0 || daily.temperature_2m_max[i] == null || daily.weathercode[i] == null) return []
      return [{
        date: iso,
        label,
        dayName,
        temp: Math.round(daily.temperature_2m_max[i]),
        rain: daily.precipitation_probability_max[i] ?? 0,
        wind: Math.round(daily.windspeed_10m_max[i] ?? 0),
        ...wmoToDisplay(daily.weathercode[i]),
      }]
    })
    if (!result.length) throw new Error('Wetter-Antwort ohne Werte')
    if (testMode !== isTestMode()) return
    const at = Date.now()
    writeCache(result, at)
    setState({ status: 'ready', days: result, updatedAt: at })
  } catch (err) {
    console.warn('[weather]', err)
    if (testMode !== isTestMode()) return
    setState(cached
      ? { status: 'ready', days: cached.days, updatedAt: cached.at, stale: true }
      : { status: 'unavailable', stale: true })
  }
}

if (typeof window !== 'undefined') {
  loadWeather()
  setInterval(loadWeather, REFRESH_MS)
  window.addEventListener('online', loadWeather)
  // Testmodus kann sich zur Laufzeit ändern (Sheet-Flag, siehe festivalConfig.js)
  setInterval(() => {
    if (isTestMode() !== loadedForTestMode) loadWeather()
  }, 60 * 1000)
}

/** Echte Vorhersagetage oder null (fürs Patrick-Matching). */
export function getWeatherDays() {
  return state.days
}

function subscribe(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useWeather() {
  return useSyncExternalStore(subscribe, () => state)
}
