#!/bin/sh
# Mac and Linux: serves this folder to this computer only, then opens the page. Stop it with Ctrl+C.
cd "$(dirname -- "$0")" || exit 1
if command -v node >/dev/null 2>&1; then exec node scripts/serve.mjs; fi
if command -v python3 >/dev/null 2>&1; then
  url=http://localhost:8137/
  (sleep 1; if command -v open >/dev/null 2>&1; then open "$url"; elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$url"; fi) &
  echo "Kaleidoscope is running at $url"
  echo "Press Ctrl+C to stop it."
  exec python3 -m http.server 8137 --bind 127.0.0.1
fi
echo "Install Node.js (nodejs.org) or Python 3 first, then run this again." >&2
exit 1
