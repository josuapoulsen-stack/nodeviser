# Millimeter Peters Rytmeboks

(Tidligere „Nodeviser". Adressen er uændret.)

Fuldskærms-nodeviser til iPad (testet målrettet iPadOS 17.7, virker også på nyere).

## Filer
- `index.html` – hele appen i én fil (PDF.js er indbygget, så den virker offline). **Genereres** – redigér ikke direkte.
- `src/app.html` – kildekoden. Kør `sh build.sh` efter ændringer.
- `sw.js` – gør at appen åbner uden internet, når den først er installeret.
- `icon.png` – ikon på hjemmeskærmen.
- `test/` – test-PDF'er.

## Adresser
- **App (iPad):** https://josuapoulsen-stack.github.io/nodeviser/
- **Offline-fil, seneste version:** https://github.com/josuapoulsen-stack/nodeviser/releases/latest/download/Nodeviser.html

## Udgivelse
`sh build.sh` → commit → push til `main`. GitHub Pages opdaterer appen, og en GitHub Action
(`.github/workflows/release.yml`) laver automatisk release'en „seneste" med `Nodeviser.html` til download.

## Offline
- **iPad:** Hjemmeskærms-appen gemmer sig selv på iPad'en (service worker i `sw.js`). Med internet hentes nyeste
  version; uden internet (eller ved langsomt net, efter 2,5 sek.) bruges den gemte. I bunden af appen står
  „✓ Klar til brug uden internet" og versionsnummeret. Åbn appen én gang med internet efter en opdatering.
- **Computer:** Download `Nodeviser.html` og dobbeltklik – hele appen er i én fil.

## På iPad'en
1. Åbn adressen i **Safari** → Del-knappen → **Føj til hjemmeskærm**. Åbn appen fra hjemmeskærmen (så er den altid i fuldskærm).
2. Tryk **+ Tilføj PDF'er** → Gennemse → **Google Drive** (Drev-appen skal være installeret og slået til i Filer → Placeringer). Vælg gerne flere filer.
3. Sortér med ↑ ↓, og tryk **Start**.
4. Indstillinger → Skærm og lysstyrke → Autolås → **Aldrig** inden koncerten.

Under koncerten: tryk = næste side, stryg til højre = forrige side, pile nederst, ☰ = menu (hop til andet stykke).
