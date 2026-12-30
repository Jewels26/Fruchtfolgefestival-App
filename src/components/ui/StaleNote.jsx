import './StaleNote.css'

function formatStamp(ts) {
  const date = new Date(ts)
  const time = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
  if (date.toDateString() === new Date().toDateString()) return time
  return `${date.toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })} ${time}`
}

/** Hinweis, dass gerade der letzte gespeicherte Stand gezeigt wird. Unsichtbar, solange alles aktuell ist. */
export default function StaleNote({ stale, updatedAt }) {
  if (!stale) return null
  return (
    <p className="stale-note" role="status">
      {updatedAt ? `Keine Verbindung · Stand: ${formatStamp(updatedAt)}` : 'Keine Verbindung · aktuelle Daten fehlen gerade'}
    </p>
  )
}
