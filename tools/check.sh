#!/bin/sh
# Lists overflowing slides and cropped screenshots (needs Google Chrome).
CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
DIR="$(cd "$(dirname "$0")/.." && pwd -W 2>/dev/null || pwd)"
"$CHROME" --headless=new --disable-gpu --window-size=1600,1000 --virtual-time-budget=5000 --dump-dom "file:///$DIR/index.html?check" 2>/dev/null \
  | sed -n '/<pre id="check-report">/,/<\/pre>/p' | sed 's/<[^>]*>//g'
