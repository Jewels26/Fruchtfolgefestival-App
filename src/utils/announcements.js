// ─── ANNOUNCEMENTS — Google Sheets als Backend ───
// Veranstalter pflegen Ankündigungen im ersten Sheet-Tab.
// Patrick reagiert auf neue Einträge (siehe PatrickContext.jsx).
import { createLiveSource, rowsToObjects } from './sheet.js'

/** Daten: [{ id, title, body, patrick }] */
export const announcementsSource = createLiveSource({
  key: 'announcements',
  tab: 'Tabellenblatt1',
  required: ['id', 'title', 'body'],
  empty: [],
  parse: rows => rowsToObjects(rows).filter(row => row.id && (row.title || row.body)),
})
