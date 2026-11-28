#!/bin/sh
# Samler src/app.html + PDF.js til én selvstændig fil: index.html
cd "$(dirname "$0")"
awk '
/\/\*@@PDFJS@@\*\// { while ((getline l < "vendor/pdf.min.js") > 0) print l; next }
/\/\*@@PDFWORKER@@\*\// { while ((getline l < "vendor/pdf.worker.min.js") > 0) print l; next }
{ print }' src/app.html > index.html
echo "index.html: $(wc -c < index.html) bytes"
