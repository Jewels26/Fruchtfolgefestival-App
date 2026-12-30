// ─── FUNDSACHEN — Google Sheets als Backend ───
// Veranstalter tragen Fundgegenstände in das Sheet "Fundsachen" ein.
import { createLiveSource, rowsToObjects } from './sheet.js'

/** Daten: [{ id, gegenstand, abholort, gefunden }] */
export const fundsachenSource = createLiveSource({
  key: 'fundsachen',
  tab: 'Fundsachen',
  required: ['id', 'gegenstand'],
  empty: [],
  parse: rows => rowsToObjects(rows).filter(row => row.id && row.gegenstand),
})
