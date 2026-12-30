import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { lineupSource } from '../utils/lineupStore'
import { useLiveSource } from '../utils/useLiveSource'
import { FESTIVAL_CONFIG, FESTIVAL_DAYS } from '../utils/festivalConfig'
import StaleNote from '../components/ui/StaleNote'
import { asset } from '../utils/assetPath'
import './LineupScreen.css'

// ─── HERO CARD ───
function ArtistCard({ band }) {
  // Tippfehler im Foto-Dateinamen (Sheet) → Platzhalter statt kaputtem Bild
  const [failedPhoto, setFailedPhoto] = useState(null)
  const showPhoto = band.photo && band.photo !== failedPhoto
  return (
    <div id={band.id} className={`artist-card card ${band.secret ? 'artist-card--secret' : ''}`}>

      {/* Foto-Bereich */}
      <div className="artist-photo">
        {showPhoto ? (
          <img src={asset(band.photo)} alt={band.name} className="artist-photo-img" loading="lazy" decoding="async" onError={() => setFailedPhoto(band.photo)} />
        ) : (
          <div className="artist-photo-placeholder">
            {band.secret
              ? <span className="artist-secret-icon">?</span>
              : <span className="artist-photo-icon">♪</span>
            }
          </div>
        )}

        {/* Zeit Badge oben links */}
        {band.time && <span className="artist-time-badge">{band.time}</span>}

        {/* Bandname unten im Bild */}
        <div className="artist-name-overlay">
          <h2 className="artist-name">
            {band.secret ? '??? LATE NIGHT SPECIAL' : band.name}
          </h2>
        </div>
      </div>

      {/* Info-Bereich */}
      <div className="artist-info">
        <div className="artist-info-top">
          <div className="artist-meta">
            <div className="artist-details">
              {band.lateNight && (
                <span className="late-night-label">LATE NIGHT SPECIAL</span>
              )}
              <div className="artist-badges">
                {band.genre && band.genre !== 'tbd.' && (
                  <span className="badge">{band.genre}</span>
                )}
                {band.genre === 'tbd.' && (
                  <span className="badge badge--tbd">offen.</span>
                )}
                {band.origin && (
                  <span className="badge badge--origin">{band.origin}</span>
                )}
                {band.secret && (
                  <span className="badge badge--secret">ÜBERRASCHUNG</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}

// ─── MAIN SCREEN ───
export default function LineupScreen() {
  const [searchParams] = useSearchParams()
  const dayParam = searchParams.get('day')?.toUpperCase()
  const bandParam = searchParams.get('band')

  const { data: lineup, stale, updatedAt } = useLiveSource(lineupSource)
  const announced = FESTIVAL_DAYS.some(d => lineup[d.key].length > 0)

  const [activeDay, setActiveDay] = useState(
    FESTIVAL_DAYS.some(d => d.key === dayParam) ? dayParam : 'FRI'
  )
  const bands = lineup[activeDay]

  useEffect(() => {
    if (!bandParam) return
    const el = document.getElementById(bandParam)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [bandParam, activeDay])

  return (
    <div className="screen lineup-screen fade-in">

      <h1 className="screen-title">LINEUP</h1>
      <div className="screen-title-underline" />

      {announced ? (
        <>
          <StaleNote stale={stale} updatedAt={updatedAt} />

          {/* Day Selector */}
          <div className="day-selector">
            {FESTIVAL_DAYS.map(day => (
              <button
                key={day.key}
                className={`day-btn ${activeDay === day.key ? 'day-btn--active' : ''}`}
                onClick={() => setActiveDay(day.key)}
              >
                <span className="day-btn-label">{day.label}</span>
                <span className="day-btn-date">{day.short}</span>
              </button>
            ))}
          </div>

          {/* Band Cards */}
          <div className="artist-list">
            {bands.length === 0 && <p className="lineup-teaser-text">Für diesen Tag steht noch keine Band fest.</p>}
            {bands.map(band => (
              <ArtistCard key={band.id} band={band} />
            ))}
          </div>
        </>
      ) : (
        <div className="card lineup-teaser">
          <p className="lineup-teaser-title">LINEUP {FESTIVAL_CONFIG.year} FOLGT</p>
          <p className="lineup-teaser-text">
            Am {FESTIVAL_CONFIG.dateText} geht's wieder los. Sobald die Bands feststehen, findest du sie hier.
          </p>
        </div>
      )}
    </div>
  )
}
