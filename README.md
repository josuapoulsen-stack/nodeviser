# Nodeviser

Fuldskærms-nodeviser til iPad (testet målrettet iPadOS 17.7, virker også på nyere).

## Filer
- `index.html` – hele appen i én fil (PDF.js er indbygget, så den virker offline). **Genereres** – redigér ikke direkte.
- `src/app.html` – kildekoden. Kør `sh build.sh` efter ændringer.
- `sw.js` – gør at appen åbner uden internet, når den først er installeret.
- `icon.png` – ikon på hjemmeskærmen.
- `test/` – test-PDF'er.

## Udgivelse
Læg `index.html`, `sw.js` og `icon.png` på en https-adresse (fx GitHub Pages).

## På iPad'en
1. Åbn adressen i **Safari** → Del-knappen → **Føj til hjemmeskærm**. Åbn appen fra hjemmeskærmen (så er den altid i fuldskærm).
2. Tryk **+ Tilføj PDF'er** → Gennemse → **Google Drive** (Drev-appen skal være installeret og slået til i Filer → Placeringer). Vælg gerne flere filer.
3. Sortér med ↑ ↓, og tryk **Start**.
4. Indstillinger → Skærm og lysstyrke → Autolås → **Aldrig** inden koncerten.

Under koncerten: tryk = næste side, stryg til højre = forrige side, pile nederst, ☰ = menu (hop til andet stykke).
