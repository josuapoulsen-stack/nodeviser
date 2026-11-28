#!/bin/sh
# Samler src/app.html + PDF.js til én selvstændig fil: index.html
# Google API-nøglen (til Drev-links) læses fra google-api-key.txt hvis den findes.
# Nøglen er offentlig i den færdige side – den SKAL være begrænset i Google Cloud til
# HTTP-henvisning josuapoulsen-stack.github.io/* og kun Google Drive API.
cd "$(dirname "$0")"
VERSION=$(date +%Y.%m.%d-%H%M)
KEY=""
[ -f google-api-key.txt ] && KEY=$(tr -d ' \r\n' < google-api-key.txt)
awk -v ver="$VERSION" -v key="$KEY" '
/\/\*@@PDFJS@@\*\// { while ((getline l < "vendor/pdf.min.js") > 0) print l; next }
/\/\*@@FFLATE@@\*\// { while ((getline l < "vendor/fflate.min.js") > 0) print l; next }
/\/\*@@PDFWORKER@@\*\// { while ((getline l < "vendor/pdf.worker.min.js") > 0) print l; next }
{ gsub(/@@VERSION@@/, ver); if (key != "") gsub(/@@GOOGLE_API_KEY@@/, key); print }' src/app.html > index.html
# Ny version => ny cache-nøgle i sw.js, så iPad'en henter opdateringen
sed -i "s/^var C = 'nodeviser-[^']*';/var C = 'nodeviser-$VERSION';/" sw.js
echo "index.html: $(wc -c < index.html) bytes, version $VERSION, API-nøgle: $([ -n "$KEY" ] && echo ja || echo NEJ)"
