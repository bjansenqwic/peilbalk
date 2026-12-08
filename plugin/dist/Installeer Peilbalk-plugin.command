#!/bin/bash
# Installeert de Peilbalk-plugin (VST3 en AU) voor jouw gebruiker en haalt de downloadblokkade weg.
cd "$(dirname "$0")" || exit 1
VST="$HOME/Library/Audio/Plug-Ins/VST3"; AU="$HOME/Library/Audio/Plug-Ins/Components"
mkdir -p "$VST" "$AU"
rm -rf "$VST/Peilbalk.vst3" "$AU/Peilbalk.component"
cp -R Peilbalk.vst3 "$VST/" && cp -R Peilbalk.component "$AU/" || { echo "Kopiëren mislukt."; exit 1; }
xattr -dr com.apple.quarantine "$VST/Peilbalk.vst3" "$AU/Peilbalk.component" 2>/dev/null
killall -9 AudioComponentRegistrar 2>/dev/null
echo ""
echo "Klaar! De Peilbalk-plugin staat in:"
echo "  $VST/Peilbalk.vst3"
echo "  $AU/Peilbalk.component"
echo ""
echo "Start Ableton opnieuw. Zet in Instellingen > Plug-ins 'Use Audio Units' en/of 'Use VST3 Plug-In System Folders' aan."
echo "Je vindt Peilbalk daarna onder Plug-ins > Peilbalk."
