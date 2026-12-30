import { useState, useEffect } from 'react'
import { getScheduledBands, lineupSource } from '../../utils/lineupStore'
import { useLiveSource } from '../../utils/useLiveSource'
import { usePatrick } from '../../context/usePatrick'
import { getRandomPlayMessage } from '../../utils/playMessages'
import { FESTIVAL_CONFIG, getNow } from '../../utils/festivalConfig'
import './NowPlayingBar.css'

function findNowPlaying(lineup) {
  const now = getNow()
  return getScheduledBands(lineup).find(b => now >= b.start && now < b.end) || null
}

function isFestivalActive() {
  const now = getNow()
  return now >= FESTIVAL_CONFIG.gatesOpen && now <= FESTIVAL_CONFIG.festivalEnd
}

export default function NowPlayingBar() {
  const { data: lineup } = useLiveSource(lineupSource)
  const [, tick] = useState(0)
  const { triggerPatrick } = usePatrick()

  useEffect(() => {
    const interval = setInterval(() => {
      tick(n => n + 1)
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  if (!isFestivalActive()) return null
  const nowPlaying = findNowPlaying(lineup)
  if (!nowPlaying) return null

  function handlePlayClick() {
    triggerPatrick(getRandomPlayMessage(nowPlaying.secret ? 'da Überraschungs-Act' : nowPlaying.name))
  }

  return (
    <div className="now-playing-bar">
      <div className="now-playing-inner">
        <span className="pulse-dot" />
        <div className="now-playing-text">
          <span className="now-playing-label">LÄUFT GERADE</span>
          <span className="now-playing-band">{nowPlaying.secret ? '???' : nowPlaying.name}</span>
        </div>
        <div className="now-playing-meta">
          <span className="now-playing-stage">HAUPTBÜHNE</span>
          <span className="now-playing-time">{nowPlaying.time}</span>
        </div>
        <button className="now-playing-play" aria-label="Details" onClick={handlePlayClick}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="5,3 19,12 5,21"/>
          </svg>
        </button>
      </div>
    </div>
  )
}
