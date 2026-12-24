#!/bin/bash
# Build a 1200x630 sharing image from the supplied portrait, preserving proportions.
set -euo pipefail
cd "$(dirname "$0")"
temp="$(mktemp -d)"; trap 'rm -rf "$temp"' EXIT
python - "$temp" <<'PY'
from fontTools.ttLib import TTFont
from pathlib import Path
import sys
for file in ('CrimsonText-Regular','CrimsonText-Italic','DMSans-var'):
 f=TTFont('fonts/'+file+'.woff'); f.flavor=None; f.save(str(Path(sys.argv[1])/(file+'.ttf')))
PY
magick -size 1200x630 xc:'#10181e' \
  -fill none -stroke '#69747a' -strokewidth 1 -draw 'roundrectangle 62,62 132,122 7,7' \
  -stroke none -fill '#ede8df' -font "$temp/CrimsonText-Italic.ttf" -pointsize 32 -annotate +78+103 'FO' \
  -font "$temp/CrimsonText-Regular.ttf" -pointsize 61 -annotate +62+213 'Dr Faithful Chiagoziem' -annotate +62+277 'Onwuegbuche' \
  -fill '#c4c8c8' -font "$temp/DMSans-var.ttf" -pointsize 24 -annotate +65+344 'Machine Learning Research Engineer' -annotate +65+383 'AI Security & FinTech · Lecturer' \
  -fill '#f07b4f' -pointsize 23 -annotate +65+458 'faithfulo.com' \
  -fill '#273036' -draw 'roundrectangle 832,85 1150,557 7,7' \
  \( web-assets/portrait.webp -resize 324x460 -background '#e7e0dc' -gravity center -extent 324x460 \) -gravity northwest -geometry +820+75 -composite \
  -strip -quality 90 social-share.jpg
