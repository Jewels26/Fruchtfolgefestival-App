// ─── MERCH — Google Sheets als Backend ───
// Veranstalter pflegen Größen/Preise/Ausverkauft-Status im Sheet-Tab "Merch".
// Spalten (fix per Position, nicht per Name — Hoodie und Shirt haben beide
// eine Spalte "Ausverkauft", die Namen sind also nicht eindeutig):
//   A Groessen Hoodie | B Preis Hoodie | C Ausverkauft
//   D Groessen Shirt  | E Preis Shirt  | F Ausverkauft
//   G Preis Becher (keine Größen/kein Ausverkauft-Status — ein Becher ist ein Becher)

import { createLiveSource, parsePrice } from './sheet.js'

/** Daten: { hoodie: [{ size, price, soldOut }], shirt: [...], becherPrice } */
export const merchSource = createLiveSource({
  key: 'merch',
  tab: 'Merch',
  required: ['groessen hoodie', 'groessen shirt'],
  empty: { hoodie: [], shirt: [], becherPrice: null },
  parse: parseMerch,
})

function parseMerch(rows) {
  const hoodie = []
  const shirt = []
  let becherPrice = null

  for (const row of rows.slice(1)) {
    const [hoodieSize, hoodiePrice, hoodieSoldOut, shirtSize, shirtPrice, shirtSoldOut, becher] = row

    if (hoodieSize?.trim()) {
      hoodie.push({
        size: hoodieSize.trim(),
        price: parsePrice(hoodiePrice),
        soldOut: Boolean(hoodieSoldOut?.trim()),
      })
    }
    if (shirtSize?.trim()) {
      shirt.push({
        size: shirtSize.trim(),
        price: parsePrice(shirtPrice),
        soldOut: Boolean(shirtSoldOut?.trim()),
      })
    }
    // Becher hat keine Größen/Zeilen wie Hoodie/Shirt — nur ein Preis irgendwo in Spalte G.
    if (becherPrice == null && becher?.trim()) {
      becherPrice = parsePrice(becher)
    }
  }

  return { hoodie, shirt, becherPrice }
}
