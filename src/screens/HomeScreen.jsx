import { Fragment, useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { asset } from '../utils/assetPath'
import { usePatrick } from '../context/usePatrick'
import { useWeather } from '../utils/weatherStore'
import { FESTIVAL_CONFIG, getNow } from '../utils/festivalConfig'
import { RUECKBLICK } from '../data/rueckblick'
import StaleNote from '../components/ui/StaleNote'
import './HomeScreen.css'

// ─── COUNTDOWN HOOK ───
function useCountdown(target) {
  const calc = useCallback(() => {
    const diff = target - getNow().getTime()
    if (diff <= 0) return null
    return {
      days:    Math.floor(diff / 86400000),
      hours:   Math.floor((diff / 3600000) % 24),
      minutes: Math.floor((diff / 60000) % 60),
      seconds: Math.floor((diff / 1000) % 60),
    }
  }, [target])
  const [t, setT] = useState(calc)
  useEffect(() => {
    const id = setInterval(() => setT(calc()), 1000)
    return () => clearInterval(id)
  }, [calc])
  return t
}

function getFestivalState() {
  const now = getNow().getTime()
  if (now < FESTIVAL_CONFIG.gatesOpen)    return 'before'
  if (now <= FESTIVAL_CONFIG.festivalEnd) return 'during'
  return 'after'
}

// ─── SUBCOMPONENTS ───

function CountdownCard({ t }) {
  const pad = n => String(n).padStart(2, '0')
  return (
    <div className="card countdown-card">
      <span className="countdown-est">EST. {FESTIVAL_CONFIG.est}</span>
      <p className="countdown-label-top">BIS DIE TORE ÖFFNEN</p>
      <div className="countdown-digits">
        {[['days','TAGE'],['hours','STD'],['minutes','MIN'],['seconds','SEK']].map(([key, label], i) => (
          <Fragment key={key}>
            {i > 0 && <span className="countdown-sep">:</span>}
            <div className="countdown-unit">
              <span className="countdown-num">{pad(t[key])}</span>
              <span className="countdown-unit-label">{label}</span>
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  )
}

function WeatherCard({ w, dayLabel }) {
  return (
    <div className="card weather-card">
      <p className="weather-forecast-label">{dayLabel ?? 'VORHERSAGE'}</p>
      <div className="weather-body">
        <div className="weather-left">
          <span className="weather-temp">{w.temp}°C</span>
          <span className="weather-condition">{w.condition.toUpperCase()}</span>
        </div>
        <div className="weather-right">
          <div className="weather-details">
            <span>REGEN: {w.rain}%</span>
            <span>WIND: {w.wind}KM/H</span>
          </div>
          <span className="weather-icon" role="img">{w.icon}</span>
        </div>
      </div>
    </div>
  )
}

// Ohne echte Vorhersage gibt's einen ehrlichen Hinweis statt erfundener Werte.
function WeatherHint({ weather }) {
  if (weather.status !== 'too-early' && weather.status !== 'unavailable') return null
  const from = weather.availableFrom && new Date(`${weather.availableFrom}T12:00:00`)
    .toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })
  return (
    <div className="card weather-card">
      <p className="weather-forecast-label">WETTER</p>
      <p className="weather-hint">
        {weather.status === 'too-early'
          ? `Die Vorhersage fürs Festival gibt's hier ab dem ${from}.`
          : 'Die Vorhersage lässt sich gerade nicht laden.'}
      </p>
    </div>
  )
}

function PfeffiEntryCard({ onClick }) {
  return (
    <button className="card pfeffi-entry-card" onClick={onClick} disabled={!FESTIVAL_CONFIG.pfeffiReady}>
      <span className="pfeffi-entry-icon">🍀</span>
      <span className="pfeffi-entry-text">
        <span className="pfeffi-entry-title">GLÜCKS-PFEFFI</span>
        <span className="pfeffi-entry-sub">
          {FESTIVAL_CONFIG.pfeffiReady ? 'Jetzt dein Glück versuchen' : 'Macht gerade Pause'}
        </span>
      </span>
      {FESTIVAL_CONFIG.pfeffiReady && <span className="pfeffi-entry-arrow">›</span>}
    </button>
  )
}

function RueckblickEntryCard({ onClick }) {
  return (
    <button className="card rueckblick-entry-card" onClick={onClick}>
      <img src={asset(`rueckblick/${RUECKBLICK.year}/01-klein.webp`)} alt="" className="rueckblick-entry-img" />
      <span className="pfeffi-entry-text">
        <span className="pfeffi-entry-title">RÜCKBLICK {RUECKBLICK.year}</span>
        <span className="pfeffi-entry-sub">Aftermovie & Fotos</span>
      </span>
      <span className="pfeffi-entry-arrow">›</span>
    </button>
  )
}

function AnnouncementCard({ item }) {
  return (
    <div className="card announcement-card">
      <h3 className="announcement-title">{item.title}</h3>
      <p className="announcement-body">{item.body}</p>
    </div>
  )
}

// ─── MAIN SCREEN ───
export default function HomeScreen() {
  const navigate    = useNavigate()
  const state       = getFestivalState()
  const t           = useCountdown(FESTIVAL_CONFIG.gatesOpen)
  const weather     = useWeather()
  const { announcementsState } = usePatrick()
  const announcements = announcementsState.data

  return (
    <div className="screen home-screen fade-in">

      {/* ── Logo Hero ── */}
      <div className="home-logo-hero">
        <img src={asset('logo.png')} alt="Fruchtfolge Festival" className="home-logo-img" />
      </div>

      {/* ── Countdown / Festival State ── */}
      {state === 'before' && t && <CountdownCard t={t} />}
      {state === 'before' && !t && (
        <div className="card state-card">
          <p className="state-primary">DIE TORE SIND OFFEN 🤘</p>
        </div>
      )}
      {state === 'during' && (
        <div className="card state-card">
          <p className="state-primary">DAS FESTIVAL LÄUFT</p>
          <p className="state-secondary">{FESTIVAL_CONFIG.dateText.toUpperCase()} {FESTIVAL_CONFIG.year}</p>
        </div>
      )}
      {state === 'after' && (
        <div className="card state-card">
          <p className="state-primary" style={{color:'var(--color-heading)'}}>BIS NÄCHSTES JAHR</p>
          <p className="state-secondary">DANKE FÜR ALLES 🌾</p>
        </div>
      )}

      {/* ── Rückblick — während des Festivals ausgeblendet, da zählt das Jetzt ── */}
      {state !== 'during' && <RueckblickEntryCard onClick={() => navigate('/rueckblick')} />}

      {/* ── Glücks-Pfeffi Einstieg ── */}
      <PfeffiEntryCard onClick={() => navigate('/pfeffi')} />

      {/* ── Wetter ── */}
      {weather.days
        ? weather.days.map(day => (
            <WeatherCard key={day.date} w={day} dayLabel={day.label} />
          ))
        : <WeatherHint weather={weather} />
      }
      {weather.days && <StaleNote stale={weather.stale} updatedAt={weather.updatedAt} />}

      {/* ── Announcements ── */}
      {announcements.length > 0 && (
        <div className="announcements-section">
          <div className="announcements-header">
            <span className="announcements-tag">ANKÜNDIGUNGEN</span>
          </div>
          <StaleNote stale={announcementsState.stale} updatedAt={announcementsState.updatedAt} />
          {announcements.map(item => (
            <AnnouncementCard key={item.id} item={item} />
          ))}
        </div>
      )}

    </div>
  )
}
