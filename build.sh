#!/usr/bin/env bash
# Bouwt index.html uit de bronbestanden in src/. Gebruik: ./build.sh
set -e
cd "$(dirname "$0")"
{
  cat src/head.html
  echo '<script id="wsrc" type="text/plain">'; cat src/core.js src/modules.js src/flat.js src/extra.js src/worker.js; echo '</script>'
  echo '<script>'; cat lib/mp4-muxer.js; echo '</script>'
  echo '<script>'; cat lib/mp4box.min.js; echo '</script>'
  echo '<script>'; echo '{'
  cat src/core.js src/modules.js src/flat.js src/extra.js src/engine.js src/native.js src/plugin.js src/ui.js src/jiggle.js src/tabs.js src/camera.js src/ownvideo.js
  echo '}'; echo '</script>'
  echo '<script>if("serviceWorker" in navigator&&location.protocol==="https:"&&!window.Capacitor)navigator.serviceWorker.register("sw.js").catch(()=>{})</script>'
  echo '</body></html>'
} > index.html
echo "index.html gebouwd"
