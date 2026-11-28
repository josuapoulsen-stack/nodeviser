#!/bin/sh
# Samler src/app.html + PDF.js til én selvstændig fil: index.html
cd "$(dirname "$0")"
VERSION=$(date +%Y.%m.%d-%H%M)
awk -v ver="$VERSION" '
/\/\*@@PDFJS@@\*\// { while ((getline l < "vendor/pdf.min.js") > 0) print l; next }
/\/\*@@PDFWORKER@@\*\// { while ((getline l < "vendor/pdf.worker.min.js") > 0) print l; next }
{ gsub(/@@VERSION@@/, ver); print }' src/app.html > index.html
# Ny version => ny cache-nøgle i sw.js, så iPad'en henter opdateringen
sed -i "s/^var C = 'nodeviser-[^']*';/var C = 'nodeviser-$VERSION';/" sw.js
echo "index.html: $(wc -c < index.html) bytes, version $VERSION"
