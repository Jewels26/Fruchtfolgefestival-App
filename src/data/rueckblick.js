// ─── RÜCKBLICK — Fotos & Videos vom letzten Festival ───
// Auswahl aus https://fruchtfolge.live/festivals/2026/ (Bildtexte von dort).
// Dateien: public/rueckblick/<Jahr>/<file>.webp + <file>-klein.webp (300px).
// Sie werden NICHT vorab gecacht, sondern erst beim Ansehen (vite.config.js).

export const RUECKBLICK = {
  year: 2026,
  photoCredit: 'Steve Drogemüller, Alex Meine',
  allPhotosUrl: 'https://fruchtfolge.live/festivals/2026/',
  aftermovieUrl: 'https://www.instagram.com/reel/DgdC_v9uvw5/',
  recapYoutubeId: 'EMNAgwQKryo',
  recapPoster: '22', // Foto als Vorschaubild, damit vor dem Antippen nichts von YouTube lädt
  photos: [
    { file: '01', width: 1200, height: 960, caption: null, alt: "Beleuchtetes Eingangstor mit leuchtendem FFF-Logo in der blauen Stunde, dahinter das Festivalgelände" },
    { file: '02', width: 1200, height: 800, caption: null, alt: "Besucher entspannen in Liegestühlen vor dem Essensstand Fressi am Nachmittag" },
    { file: '03', width: 1200, height: 800, caption: null, alt: "Publikum steht in der Sonne vor Pavillons und schaut gespannt Richtung Bühne" },
    { file: '04', width: 1200, height: 801, caption: null, alt: "Lachender Barkeeper hinter dem Tresen der Zanzibar mit Schilfdach und vielen Flaschen" },
    { file: '05', width: 1200, height: 800, caption: "Fritz Sauerkraut", alt: "Fritz Sauerkraut lächelnd am roten Keyboard unter violettem Bühnenlicht" },
    { file: '06', width: 1200, height: 800, caption: "Powasser & Moskau78", alt: "Powasser & Moskau78 gemeinsam auf der Bühne mit Gitarre, Keyboard und Schlagzeug" },
    { file: '07', width: 1200, height: 800, caption: "Akarinde", alt: "Totale der Bühne mit AKaRinde allein an der Akustikgitarre in grünem Licht" },
    { file: '08', width: 1200, height: 801, caption: null, alt: "Gäste und Team vor der Holzbude FFFressi mit Speisetafel für Bratwurstsemmel, Hotdog und Falafel" },
    { file: '09', width: 1200, height: 960, caption: "Wuolja", alt: "Gitarrist von Wuolja mit Gibson-Gitarre in blauen Lichtstrahlen" },
    { file: '10', width: 1200, height: 800, caption: "Heckspoiler", alt: "Bassist von Heckspoiler im weißen Top am Mikrofon, umgeben von blauem Nebel" },
    { file: '11', width: 1200, height: 800, caption: null, alt: "Andrang am Merch-Stand am Nachmittag, daneben Pavillon und Wegweiser zum Camping" },
    { file: '12', width: 1200, height: 800, caption: "DNVZ", alt: "Rapper von DNVZ mit leuchtender LED-Brille am Mikrofon in violettem Licht" },
    { file: '13', width: 1200, height: 800, caption: "Dessert Oracle", alt: "Dessert Oracle auf der Bühne: maskierter Gitarrist am Mikrofon, dahinter Schlagzeuger und Bassist in Gewändern" },
    { file: '14', width: 1200, height: 960, caption: "Orchid Tribe", alt: "Gitarrist von Orchid Tribe mit Sonnenbrille singt lauthals ins Mikrofon, dahinter der Bassist" },
    { file: '15', width: 1200, height: 800, caption: "Räckler", alt: "Räckler komplett auf der Bühne: Gitarrist am Mikrofon, Schlagzeuger und Bassist im Sonnenlicht" },
    { file: '16', width: 800, height: 1200, caption: "Fromage vom Arsch", alt: "Gitarrist von Fromage vom Arsch mit Sonnenbrille spielt eine gelbe Gitarre in Form eines Käsestücks" },
    { file: '17', width: 800, height: 1200, caption: "Fromage vom Arsch", alt: "Tänzer im Käsekostüm springt barfuß vor dem lachenden Publikum in die Luft" },
    { file: '18', width: 1200, height: 801, caption: "Träsh", alt: "Sängerin und Gitarristin von Träsh schreit ins Mikrofon, die orange Explorer-Gitarre in der Hand" },
    { file: '19', width: 1200, height: 800, caption: "Odysseus", alt: "Bassist von Odysseus mit gelbem Bass auf der Bühne im blauen Licht und Nebel" },
    { file: '20', width: 1200, height: 800, caption: "Poolhead", alt: "Sänger von Poolhead mit weißer Gitarre am Mikrofon vor dem Bandbanner, dahinter der lachende Schlagzeuger" },
    { file: '21', width: 1200, height: 960, caption: "Señorez Cabronez", alt: "Gitarrist von Señorez Cabronez in goldenem Ganzkörperanzug und Katzenmaske vor dem Band-Banner" },
    { file: '22', width: 1200, height: 960, caption: "Señorez Cabronez", alt: "Blick über das Publikum auf die Bühne von Señorez Cabronez mit Banner, Lichtkegeln und kostümierter Band" },
    { file: '23', width: 1200, height: 800, caption: null, alt: "Besucher mit Regenschirm und Regenjacken am nächtlich beleuchteten Merch-Stand" },
    { file: '24', width: 1200, height: 800, caption: null, alt: "Besucher im Regenponcho reißt jubelnd die Arme hoch vor dem beleuchteten Merch-Stand" },
    { file: '25', width: 1200, height: 801, caption: null, alt: "Feiernde Menge mit erhobenen Händen und aufblasbaren Tieren nachts auf dem matschigen Festivalgelände" },
    { file: '26', width: 960, height: 1200, caption: "Skraeckoedlan", alt: "Langhaariger Sänger von Skraeckoedlan mit E-Gitarre am Mikrofon vor dem blau-violetten Band-Banner" },
    { file: '27', width: 1200, height: 800, caption: "Skraeckoedlan", alt: "Publikum als Silhouetten vor der grün beleuchteten, verrauchten Bühne beim Konzert von Skraeckoedlan" },
    { file: '28', width: 1200, height: 800, caption: "Stonesquared", alt: "Schwarzweißfoto: Gitarrist und Schlagzeuger von Stonesquared vor dem Band-Banner im Bühnennebel" },
    { file: '29', width: 1200, height: 801, caption: null, alt: "Publikum in rotem Licht und Rauch vor der Bühne bei Nacht, im Hintergrund das Banner von Skraeckoedlan" },
    { file: '30', width: 1200, height: 800, caption: null, alt: "Besucher reckt jubelnd die Arme im bunt leuchtenden Eingangstor mit FFF-Logo" },
  ],
}
