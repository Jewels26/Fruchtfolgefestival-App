# Fruchtfolgefestival App 🌾

Die offizielle Begleiter-App für das **Fruchtfolgefestival** — ein kleines, ehrenamtlich organisiertes Musikfestival auf einem Bauernhof in Lindach bei Fürstenfeldbruck. Die App läuft als Web-App direkt im Browser und begleitet Besucher*innen vor und während des Festivals: Lineup, Gelände, Essen & Trinken, wichtige Infos — und einen Chat-Assistenten mit eigenem Charakter.

**Live:** https://app.fruchtfolge.live

## Was die App kann

- **Home** — Countdown bis zum Einlass, aktueller Festival-Status (bevorstehend / läuft / vorbei), Live-Wetter für die Festivaltage und Ankündigungen der Veranstalter.
- **Lineup** — Bandübersicht nach Festivaltag, mit Fotos, Genre, Herkunft und Spielzeiten. Ein „Late Night Special“-Slot bleibt bis zuletzt geheim.
- **Map** — Geländeplan mit Legende (Bühne, Essen, Toiletten, Erste Hilfe); aktuell als Platzhalter bis der finale CAD-Export vorliegt.
- **Food & Drinks** — Alle Stände (Feldküche, Festivalbar, Zanzibar, Kassette) inklusive Speisekarte, veganen/vegetarischen Kennzeichnungen und Beschreibungen.
- **Info** — Notfallnummer, Öffnungszeiten, Ticket- und Feedback-Links, Verhaltenskodex des Festivals, ein Lost & Found sowie ein Spenden-Hinweis.
- **Patrick** 🤖 — ein Chatbot-Maskottchen im niederbayerischen Dialekt, das Fragen zu Anreise, Bands, Essen, Wetter, Camping, Sicherheit und Festival-Insidern über ein keyword-basiertes Antwortsystem beantwortet. Er meldet sich außerdem automatisch kurz vor Bandauftritten und bei neuen Ankündigungen.

## Technik im Überblick

- **React 19** + **React Router 7** (SPA mit Client-Side-Routing, eigener Basename für GitHub Pages)
- **Vite** als Build-Tool und Dev-Server
- Kein eigenes Backend: Ankündigungen, Fundsachen, Stände, Merch und Lineup kommen aus einem **Google Sheet** (CSV-Export, alle 2 Minuten). Der letzte gute Stand bleibt offline sichtbar (`src/utils/sheet.js`)
- Live-Wetterdaten über die kostenlose **Open-Meteo API**
- Theme-Einstellung und letzter Datenstand werden in `localStorage` gehalten
- Produktion läuft auf **Netlify**; `npm run deploy` veröffentlicht nur die Entwicklungsversion auf GitHub Pages

## Projektstruktur

```
src/
├── components/
│   ├── layout/     # AppShell, Header, BottomNav, NowPlayingBar
│   └── ui/         # Patrick (Chat-Widget)
├── context/        # ThemeContext, PatrickContext
├── data/           # Festival-ABC, Lineup-Archiv
├── screens/        # Home, Lineup, Map, Food, Info
├── styles/         # Design-Tokens & globale Styles
└── utils/          # Google-Sheet-Fetcher, Wetter-Store, Patrick-Antwort-Logik
```

## Entwicklung

```bash
npm install       # Abhängigkeiten installieren
npm run dev        # lokalen Dev-Server starten
npm run build       # Produktions-Build erzeugen
npm run lint        # ESLint ausführen
npm run deploy       # Build nach GitHub Pages veröffentlichen
```

## Neues Festivaljahr

1. Datum, Jahr und Ticket-Link in `src/utils/festivalConfig.js` anpassen. Alles andere leitet sich daraus ab.
2. Im Sheet-Tab **Pfeffi**: `festival_start` und `festival_end` auf das neue Datum setzen, `total_issued`, `hour_issued` und `hour_budget` auf 0, `hour_slot` leeren.
3. Im Sheet den Tab **Lineup** pflegen (siehe unten). Vorher das alte Lineup nach `src/data/lineup.js` übernehmen, es dient als Rückblick.
4. `menuReady` und `merchReady` in `festivalConfig.js` auf `false` lassen, bis Speisekarte und Merch im Sheet stehen, dann auf `true` setzen.
5. Jahresabhängige Texte in `src/data/festivalABC.js` und `src/utils/patrickMatcher.js` prüfen (Anreise, Preise, Fruchtfolge).

### Sheet-Tab „Lineup“

Die Spaltennamen müssen genau so heißen. Pflicht sind nur Tag und Name.

| Tag | Name | Start | Ende | Genre | Herkunft | Foto | Late Night | Geheim |
|---|---|---|---|---|---|---|---|---|
| FR | Beispielband | 19:00 | 19:45 | Punk | DE | Beispielband.jpg | | |

- **Tag:** `FR` oder `SA`. Slots nach Mitternacht gehören zum Tag davor.
- **Foto:** Dateiname eines Bildes in `public/bands/`.
- **Late Night / Geheim:** `x` für ja. „Geheim“ versteckt nur die Anzeige; das Sheet selbst ist öffentlich lesbar, also den echten Namen dort erst nach der Enthüllung eintragen.

Solange der Tab fehlt oder leer ist, zeigt die App das letzte Lineup als Rückblick.

## Über das Festival

Das Fruchtfolgefestival wird vom gemeinnützigen Verein **Fruchtfolgefestival Förderfreunde e.V.** komplett ehrenamtlich organisiert. Jedes Jahr steht eine andere landwirtschaftliche Fruchtfolge im Fokus, die sich auch im Festival-Logo widerspiegelt — 2026 ist es Klee. Das Festival versteht sich explizit als offener, diskriminierungsfreier Ort für Vielfalt.
