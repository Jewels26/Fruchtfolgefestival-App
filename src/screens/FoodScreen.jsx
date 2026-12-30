import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { IconFeldkueche, IconFestivalbar, IconZanzibar, IconWahrsagerzelt, IconMerch } from './FoodIcons'
import { essenSource, getraenkeSource, formatPrice } from '../utils/essen'
import { merchSource } from '../utils/merch'
import { useLiveSource } from '../utils/useLiveSource'
import StaleNote from '../components/ui/StaleNote'
import { asset } from '../utils/assetPath'
import { FESTIVAL_CONFIG } from '../utils/festivalConfig'
import './FoodScreen.css'

// Merch läuft über einen eigenen Sheet-Tab (Größen/Preise/Ausverkauft je Produkt) —
// Fotos und Produktnamen bleiben fest im Code, nur die Sheet-Daten sind dynamisch.
const MERCH_STAND = {
  id: 'merch',
  name: 'Merch',
  location: 'Festivalgelände',
  icon: 'merch',
  description: 'Fruchtfolge zum Anziehen — direkt am Stand, solange der Vorrat reicht.',
  mapMarker: { area: 'festivalground', num: 12 },
}

const MERCH_PRODUCTS = [
  { key: 'shirt', name: 'Shirt', photo: 'Merch_Shirt.jpg' },
  { key: 'hoodie', name: 'Hoodie', photo: 'Merch_Hoodie.jpg' },
  // Kein Größen-/Ausverkauft-Konzept wie bei Shirt/Hoodie — ein Becher ist ein Becher.
  { key: 'becher', name: 'Festivalbecher', photo: 'Merch_Becher.jpg', noSizes: true, pfandNote: true },
]

// Anker fürs Scrollen von der Festivalbar-/Zanzibar-Notiz direkt zum Becher-
// Produkt (nicht nur zum Merch-Stand allgemein — siehe merchProductAnchorId).
function merchProductAnchorId(key) {
  return `merch-product-${key}`
}
const MERCH_BECHER_ANCHOR_ID = merchProductAnchorId('becher')

// Eigener Stand-Eintrag statt Teil von STANDS, damit er ganz ans Ende der
// Liste kann (nach dem Merch-Stand) — siehe FoodScreen() unten.
const ZAUBERERZELT_STAND = {
  id: 'wahrsagerzelt',
  name: 'Zauberzelt',
  category: 'attraction',
  location: 'Festivalgelände',
  icon: 'wahrsagerzelt',
  mapMarker: { area: 'festivalground', num: 13 },
  description: 'Für alle Nerds und Neugierigen — hier gibt\'s Abenteuer und Charakterentwicklung.',
  highlight: true,
  disabled: !FESTIVAL_CONFIG.zauberzeltReady,
  items: [],
}

// Fallback-Items — sichtbar solange das Sheet noch lädt oder für den
// jeweiligen Stand (noch) keine Zeilen enthält.
const STANDS = [
  {
    id: 'food-stand',
    name: 'Feldküche',
    category: 'food',
    location: 'Festivalgelände',
    icon: 'feldkueche',
    mapMarker: { area: 'festivalground', num: 4 },
    hours: FESTIVAL_CONFIG.timesReady ? 'Fr 16–22 Uhr · Sa 12–22 Uhr' : null,
    description: 'Frisch vom Grill und aus der Fritteuse — für alle was dabei.',
    items: [
      { name: 'Bratwurstsemmel', tags: ['FLEISCH', 'VEGGIE', 'VEGAN'] },
      { name: 'Hotdog', note: 'Röstzwiebeln, Pickles, Käse, Jalapeños', tags: ['FLEISCH'] },
      { name: 'Chilidog', note: '+ Chili sin Carne', tags: ['VEGAN'] },
      { name: 'Falafelsandwich', tags: ['VEGAN'] },
      { name: 'Pommes', tags: ['VEGAN'] },
      { name: 'Chili Cheese Fries', note: 'Chili sin Carne & Käse', tags: ['VEGGIE'] },
      { name: 'Maiskolben', tags: ['VEGAN'] },
      { name: 'Frisches Obst', tags: ['VEGAN'] },
    ],
    condiments: 'leckere Soßen von Münchner Kindl',
    comingSoon: FESTIVAL_CONFIG.menuReady ? null : `Speisekarte ${FESTIVAL_CONFIG.year} folgt`,
  },
  {
    id: 'bar',
    name: 'Festivalbar',
    category: 'drinks',
    location: 'Festivalgelände',
    icon: 'festivalbar',
    mapMarker: { area: 'festivalground', num: 3 },
    sheetTab: 'getraenke',
    comingSoon: FESTIVAL_CONFIG.drinksReady ? null : `Getränkekarte ${FESTIVAL_CONFIG.year} folgt`,
    description: 'Kalt, laut, gesellig — die Hauptbar des Festivals.',
    cupNote: true,
    items: [
      { name: 'Leitungswasser', price: 0, tags: [] },
      { name: 'Pfeffi', price: 1, tags: [] },
      { name: 'Sprudelwasser', price: 2, tags: [] },
      { name: 'Spezi', price: 3, tags: [] },
      { name: 'Limo', price: 3, tags: [] },
      { name: 'Hopfenschorle', price: 3, tags: [] },
      { name: 'Club Mate', price: 3, tags: [] },
      { name: 'Radler', price: 3, tags: [] },
      { name: 'Alkoholfreies Bier', price: 3, tags: [] },
      { name: 'Helles', price: 4, tags: [] },
      { name: 'Weinschorle', price: 5, tags: [] },
      { name: 'Diskoschorle', price: 6, tags: [] },
      { name: 'Longdrinks', price: 7, tags: [] },
    ],
  },
  {
    id: 'zanzibar',
    name: 'Zanzibar',
    disabled: !FESTIVAL_CONFIG.zanzibarReady,
    category: 'drinks',
    location: 'Festivalgelände',
    icon: 'zanzibar',
    mapMarker: { area: 'festivalground', num: 11 },
    description: 'Bring deine übrigen Schnapsflaschen von daheim mit und spende sie unserer Zanzibar — ausgeschenkt wird gegen eine frei gewählte Spende, was reinkommt bleibt im Festival.',
    highlight: true,
    items: [
      { name: 'Eigener Alkohol', note: 'Übrige Schnapsflaschen von Zuhause spenden. Abgabe der Flaschen am Einlass', tags: [] },
      { name: 'Barkeeper-Magie', note: '1–2 Barkeeper mixen aus dem was da ist', tags: [] },
      { name: 'Softdrinks', note: 'Zukauf an der Festivalbar nötig', tags: [] },
    ],
    note: 'Softdrinks müssen an der Festivalbar dazugekauft werden. Für den Rest gilt: ihr entscheidet, was es euch wert ist. 🤘',
    cupNote: true,
    // Zanzibar läuft nicht über das Preis-Sheet — BYO-Konzept, keine Verkaufspreise.
    sheetManaged: false,
  },
]

function itemsForStand(stand, byStand, getraenkeItems) {
  if (stand.sheetManaged === false) return stand.items
  if (stand.sheetTab === 'getraenke') {
    return getraenkeItems.length > 0 ? getraenkeItems : stand.items
  }
  const sheetItems = byStand[stand.name]
  return sheetItems && sheetItems.length > 0 ? sheetItems : stand.items
}

function StandIcon({ type }) {
  if (type === 'feldkueche')  return <IconFeldkueche size={48} />
  if (type === 'festivalbar') return <IconFestivalbar size={48} />
  if (type === 'zanzibar')       return <IconZanzibar size={48} />
  if (type === 'wahrsagerzelt')  return <IconWahrsagerzelt size={48} />
  if (type === 'merch')          return <IconMerch size={48} />
  return null
}

// Standort-Pin: verlinkt zur Karte und lässt dort die passende Nummer aufleuchten,
// wenn der Stand einen Marker hat. Sonst reiner Text.
function StandLocation({ location, mapMarker }) {
  const navigate = useNavigate()

  if (!mapMarker) {
    return <span className="stand-location">📍 {location}</span>
  }

  return (
    <button
      className="stand-location stand-location--link"
      onClick={e => {
        e.stopPropagation()
        navigate(`/map?area=${mapMarker.area}&highlight=${mapMarker.num}`)
      }}
    >
      📍 {location}
    </button>
  )
}

// Kurzer Hinweis auf den Becher-statt-Pfand-Ansatz, verlinkt zu den Details
// (Festival ABC) und zum Merch-Stand. An Festivalbar und Zanzibar identisch,
// deshalb als gemeinsame Komponente.
function CupNote({ onGoToMerch }) {
  const navigate = useNavigate()
  return (
    <p className="stand-note">
      Für Longdrinks und Diskoschorle braucht ihr einen Becher (siehe{' '}
      <button className="stand-note-link" onClick={() => navigate('/info?abc=pfand')}>P wie Pfand</button>
      ) — kauft dazu gerne unseren{' '}
      <button className="stand-note-link" onClick={onGoToMerch}>Merch-Becher</button>. 🥤
    </p>
  )
}

function tagClass(tag) {
  if (tag === 'VEGAN')   return 'badge--vegan'
  if (tag === 'VEGGIE')  return 'badge--veggie'
  if (tag === 'FLEISCH') return 'badge--meat'
  return ''
}

function StandCard({ stand, items, onGoToMerch }) {
  const [open, setOpen] = useState(false)

  // Noch offen, ob/wie es den Stand im neuen Jahr gibt: ausgegraut, nicht aufklappbar
  if (stand.disabled) {
    return (
      <div className="card stand-card stand-card--disabled">
        <div className="stand-header">
          <div className="stand-icon-wrap">
            <StandIcon type={stand.icon} />
          </div>
          <div className="stand-meta">
            <h2 className="stand-name">{stand.name}</h2>
            <span className="stand-location">Für {FESTIVAL_CONFIG.year} noch offen</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`card stand-card ${stand.highlight ? 'stand-card--highlight' : ''}`}>
      <div className="stand-header" onClick={() => setOpen(o => !o)}>
        <div className="stand-icon-wrap">
          <StandIcon type={stand.icon} />
        </div>
        <div className="stand-meta">
          <h2 className="stand-name">{stand.name}</h2>
          <StandLocation location={stand.location} mapMarker={stand.mapMarker} />
          {stand.hours && <span className="stand-hours">🕒 {stand.hours}</span>}
        </div>
        <span className={`stand-toggle ${open ? 'stand-toggle--open' : ''}`}>›</span>
      </div>

      {stand.description && <p className="stand-description">{stand.description}</p>}

      {open && (
        <div className="stand-items fade-in">
          <div className="stand-divider" />
          {stand.comingSoon ? (
            <p className="merch-sizes-empty">{stand.comingSoon}</p>
          ) : <ul className="stand-item-list">
            {items.map((item, i) => (
              <li key={item.id ?? i} className={`stand-item ${item.available === false ? 'stand-item--unavailable' : ''}`}>
                <div className="stand-item-left">
                  <span className="stand-item-name">{item.name}</span>
                  {item.note && <span className="stand-item-note">{item.note}</span>}
                </div>
                <div className="stand-item-right">
                  {formatPrice(item.price) && <span className="stand-item-price">{formatPrice(item.price)}</span>}
                  <div className="stand-item-tags">
                    {item.tags.map(tag => (
                      <span key={tag} className={`badge ${tagClass(tag)}`}>{tag}</span>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ul>}
          {!stand.comingSoon && stand.condiments && <p className="stand-condiments">+ {stand.condiments}</p>}
          {stand.note       && <p className="stand-note">{stand.note}</p>}
          {!stand.comingSoon && stand.cupNote && <CupNote onGoToMerch={onGoToMerch} />}
        </div>
      )}
    </div>
  )
}

function Lightbox({ src, alt, onClose }) {
  // Portal direkt an document.body — sonst würde das fixed-positionierte Overlay
  // durch die transform-Animation von .screen.fade-in auf dessen Box begrenzt.
  return createPortal(
    <div className="lightbox" onClick={onClose}>
      <button className="lightbox-close" onClick={onClose} aria-label="Schließen">✕</button>
      <img src={src} alt={alt} className="lightbox-img" />
    </div>,
    document.body
  )
}

function MerchProduct({ product, sizes, singlePrice, onOpenPhoto }) {
  const navigate = useNavigate()
  const price = product.noSizes ? singlePrice : sizes.find(s => s.price != null)?.price

  return (
    <div className="merch-product" id={merchProductAnchorId(product.key)}>
      <img
        src={asset(product.photo)}
        alt={product.name}
        className="merch-photo"
        loading="lazy"
        decoding="async"
        onClick={() => onOpenPhoto(asset(product.photo), product.name)}
      />
      <div className="merch-product-header">
        <span className="merch-product-name">{product.name}</span>
        {formatPrice(price) && <span className="merch-product-price">{formatPrice(price)}</span>}
      </div>
      {product.noSizes ? (
        price == null && <p className="merch-sizes-empty">Preis folgt in Kürze</p>
      ) : sizes.length > 0 ? (
        <div className="merch-sizes">
          {sizes.map(s => (
            <span key={s.size} className={`merch-size-chip ${s.soldOut ? 'merch-size-chip--soldout' : ''}`}>
              {s.size}
            </span>
          ))}
        </div>
      ) : (
        <p className="merch-sizes-empty">Größen &amp; Preise folgen in Kürze</p>
      )}
      {product.pfandNote && (
        <p className="merch-product-note">
          Für Longdrinks, Diskoschorle & Zanzibar-Drinks (siehe{' '}
          <button className="stand-note-link" onClick={() => navigate('/info?abc=pfand')}>P wie Pfand</button>)
        </p>
      )}
    </div>
  )
}

// open/onToggle kommen von FoodScreen statt aus lokalem State, damit der
// CupNote-Link bei Bar/Zanzibar das Merch-Panel gezielt aufklappen kann.
function MerchCard({ merchSizes, open, onToggle }) {
  const [lightbox, setLightbox] = useState(null)

  return (
    <div className="card stand-card">
      <div className="stand-header" onClick={onToggle}>
        <div className="stand-icon-wrap">
          <StandIcon type={MERCH_STAND.icon} />
        </div>
        <div className="stand-meta">
          <h2 className="stand-name">{MERCH_STAND.name}</h2>
          <StandLocation location={MERCH_STAND.location} mapMarker={MERCH_STAND.mapMarker} />
        </div>
        <span className={`stand-toggle ${open ? 'stand-toggle--open' : ''}`}>›</span>
      </div>

      <p className="stand-description">{MERCH_STAND.description}</p>

      {open && (
        <div className="stand-items fade-in">
          <div className="stand-divider" />
          {!FESTIVAL_CONFIG.merchReady ? (
            // Gleicher Anker wie das Becher-Produkt, damit der Link von der Bar ankommt
            <p className="merch-sizes-empty" id={MERCH_BECHER_ANCHOR_ID}>
              Merch für {FESTIVAL_CONFIG.year} ist in Arbeit
            </p>
          ) : <div className="merch-products">
            {MERCH_PRODUCTS.map(product => (
              <MerchProduct
                key={product.key}
                product={product}
                sizes={merchSizes[product.key] ?? []}
                singlePrice={merchSizes.becherPrice}
                onOpenPhoto={(src, alt) => setLightbox({ src, alt })}
              />
            ))}
          </div>}
        </div>
      )}

      {lightbox && (
        <Lightbox src={lightbox.src} alt={lightbox.alt} onClose={() => setLightbox(null)} />
      )}
    </div>
  )
}

export default function FoodScreen() {
  const essen = useLiveSource(essenSource)
  const getraenke = useLiveSource(getraenkeSource)
  const merch = useLiveSource(merchSource)
  const byStand = essen.data
  const getraenkeItems = getraenke.data
  const merchSizes = merch.data
  // Ein gemeinsamer Hinweis: gezeigt wird der älteste Stand der nicht aktuellen Quellen
  const staleSources = [essen, getraenke, merch].filter(s => s.stale)
  const oldestStand = staleSources.every(s => s.updatedAt)
    ? Math.min(...staleSources.map(s => s.updatedAt))
    : null

  const [merchOpen, setMerchOpen] = useState(false)
  // Setzt merchOpen und merkt sich, dass danach noch gescrollt werden muss —
  // das Scrollen selbst passiert erst im Effect unten, sobald das (jetzt
  // aufgeklappte) Merch-Panel tatsächlich seine volle Höhe im DOM hat.
  const pendingScrollToMerch = useRef(false)

  function goToMerch() {
    // Schon offen? Dann sofort scrollen — sonst ändert sich merchOpen nicht,
    // und der Effect unten (der ans merchOpen-Update gekoppelt ist) feuert nie.
    if (merchOpen) {
      document.getElementById(MERCH_BECHER_ANCHOR_ID)?.scrollIntoView({ behavior: 'smooth' })
      return
    }
    pendingScrollToMerch.current = true
    setMerchOpen(true)
  }

  useEffect(() => {
    if (!merchOpen || !pendingScrollToMerch.current) return
    pendingScrollToMerch.current = false
    requestAnimationFrame(() => {
      document.getElementById(MERCH_BECHER_ANCHOR_ID)?.scrollIntoView({ behavior: 'smooth' })
    })
  }, [merchOpen])

  return (
    <div className="screen food-screen fade-in">
      <h1 className="screen-title">STÄNDE</h1>
      <div className="screen-title-underline" />

      <StaleNote stale={staleSources.length > 0} updatedAt={oldestStand} />

      <div className="stand-list">
        {STANDS.map(stand => (
          <StandCard
            key={stand.id}
            stand={stand}
            items={itemsForStand(stand, byStand, getraenkeItems)}
            onGoToMerch={goToMerch}
          />
        ))}
        <MerchCard merchSizes={merchSizes} open={merchOpen} onToggle={() => setMerchOpen(o => !o)} />
        <StandCard stand={ZAUBERERZELT_STAND} items={ZAUBERERZELT_STAND.items} />
      </div>
    </div>
  )
}
