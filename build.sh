#!/usr/bin/env bash
# Bouwt index.html uit de bronbestanden in src/. Gebruik: ./build.sh
set -e
cd "$(dirname "$0")"
{
  cat src/head.html
  echo '<script>'; cat lib/mp4-muxer.js; echo '</script>'
  echo '<script>'; echo '{'
  cat src/engine.js src/modules.js src/ui.js
  echo '}'; echo '</script>'
  echo '<script>if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(()=>{})</script>'
  echo '</body></html>'
} > index.html
echo "index.html gebouwd"
