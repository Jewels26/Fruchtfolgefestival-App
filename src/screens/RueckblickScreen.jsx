import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { RUECKBLICK } from '../data/rueckblick'
import { asset } from '../utils/assetPath'
import './RueckblickScreen.css'

const { year, photos } = RUECKBLICK

function photoSrc(file, small = false) {
  return asset(`rueckblick/${year}/${file}${small ? '-klein' : ''}.webp`)
}

// Das YouTube-Video lädt erst nach dem Antippen — vorher geht keine Anfrage an YouTube.
function RecapVideo() {
  const [playing, setPlaying] = useState(false)

  return (
    <div className="card rueckblick-video">
      <h2 className="rueckblick-heading">RECAP: TAG 1 &amp; TAG 2</h2>
      <div className="rueckblick-video-frame">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${RUECKBLICK.recapYoutubeId}?autoplay=1&playsinline=1&rel=0`}
            title={`Fruchtfolgefestival ${year} – Recap`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button className="rueckblick-video-start" onClick={() => setPlaying(true)} aria-label="Recap-Video abspielen (lädt von YouTube)">
            <img src={photoSrc(RUECKBLICK.recapPoster)} alt="" />
            <span className="rueckblick-video-play" aria-hidden="true">▶</span>
          </button>
        )}
      </div>
      <p className="rueckblick-note">Beim Abspielen werden Daten an YouTube übertragen.</p>
    </div>
  )
}

// Vollbild-Galerie: natives seitliches Wischen über CSS Scroll-Snap,
// Pfeile und Tastatur für den Desktop.
function Gallery({ startIndex, onClose }) {
  const stripRef = useRef(null)
  const [index, setIndex] = useState(startIndex)

  useEffect(() => {
    const strip = stripRef.current
    strip.scrollLeft = startIndex * strip.clientWidth
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prevOverflow }
  }, [startIndex])

  function step(dir) {
    const strip = stripRef.current
    strip.scrollBy({ left: dir * strip.clientWidth, behavior: 'smooth' })
  }

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function handleScroll(e) {
    setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
  }

  return createPortal(
    <div className="gallery" role="dialog" aria-modal="true" aria-label={`Fotos ${year}`}>
      <div className="gallery-bar">
        <span>{index + 1} / {photos.length}</span>
        <button className="gallery-btn" onClick={onClose} aria-label="Schließen" autoFocus>✕</button>
      </div>
      <div className="gallery-strip" ref={stripRef} onScroll={handleScroll}>
        {photos.map((p, i) => (
          <div className="gallery-slide" key={p.file}>
            {/* Nur das aktuelle Bild und seine Nachbarn laden, spart Datenvolumen */}
            {Math.abs(i - index) <= 1 && (
              <img src={photoSrc(p.file)} width={p.width} height={p.height} alt={p.alt} draggable={false} />
            )}
          </div>
        ))}
      </div>
      <div className="gallery-bar">
        <button className="gallery-btn" onClick={() => step(-1)} disabled={index === 0} aria-label="Vorheriges Foto">‹</button>
        <span className="gallery-caption">{photos[index]?.caption}</span>
        <button className="gallery-btn" onClick={() => step(1)} disabled={index === photos.length - 1} aria-label="Nächstes Foto">›</button>
      </div>
    </div>,
    document.body
  )
}

export default function RueckblickScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  // Offenes Foto steht in der URL, damit die Zurück-Taste (Android) nur die Galerie schließt
  const openIndex = photos.findIndex(p => p.file === searchParams.get('foto'))

  function closeGallery() {
    if (location.state?.fromGrid) navigate(-1)
    else navigate('/rueckblick', { replace: true })
  }

  return (
    <div className="screen rueckblick-screen fade-in">
      <h1 className="screen-title">RÜCKBLICK {year}</h1>
      <div className="screen-title-underline" />

      <a className="card rueckblick-aftermovie" href={RUECKBLICK.aftermovieUrl} target="_blank" rel="noopener noreferrer">
        <span className="rueckblick-aftermovie-icon" aria-hidden="true">🎬</span>
        <span className="rueckblick-aftermovie-text">
          <span className="rueckblick-heading">AFTERMOVIE {year}</span>
          <span className="rueckblick-note">Öffnet das Video auf Instagram</span>
        </span>
        <span aria-hidden="true">↗</span>
      </a>

      <RecapVideo />

      <h2 className="rueckblick-heading">FOTOS</h2>
      <div className="rueckblick-grid">
        {photos.map(p => (
          <button
            key={p.file}
            className="rueckblick-thumb"
            onClick={() => navigate(`/rueckblick?foto=${p.file}`, { state: { fromGrid: true } })}
          >
            <img src={photoSrc(p.file, true)} width="300" height="300" alt={p.alt} loading="lazy" decoding="async" />
          </button>
        ))}
      </div>
      <p className="rueckblick-note">Fotos: {RUECKBLICK.photoCredit}</p>
      <a className="rueckblick-all" href={RUECKBLICK.allPhotosUrl} target="_blank" rel="noopener noreferrer">
        Alle Fotos auf fruchtfolge.live ↗
      </a>

      {openIndex >= 0 && <Gallery startIndex={openIndex} onClose={closeGallery} />}
    </div>
  )
}
