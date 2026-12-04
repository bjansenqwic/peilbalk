# Peilbalk

Meters en analyzers voor muziek, in de browser. Eén gedokte balk met modules naast elkaar: titelbalk verschijnt aan de bovenrand, toetsen bij hover, slepen om te verplaatsen, rechterrand om te verbreden, rand onder de balk om de hoogte te wijzigen of in te klappen. Selecteer een module en gebruik Delete, Ctrl+D (dupliceren) of Ctrl+R (hernoemen). Elke module heeft een menu (Preset, Weergave, Schaal, Overlays, Bewerken) en de balk heeft eigen presets (ook via rechtsklik). met een track of live geluid als bron. Met de schuif **Intern ↔ Extern** kies je tussen het geluid van je computer (tab, venster of hele systeem) en een microfoon of gekoppeld apparaat (audio-interface, USB, Bluetooth).

## Modules
- **Luidheid**: LUFS geïntegreerd, kort en moment (ITU-R BS.1770 / EBU R128), true peak (4× oversampling), LRA, PSR
- **VU-meter**: verlichte analoge wijzerplaat met mechanische naald, of K-System LED-ladder (K-12, K-14, K-20) met piekindicator
- **Spectrum**: Hz of pianotoetsen, lijn of strepen, heat, piek, gemiddelde, helling, L/R en M/S
- **Spectrogram**: liggend of staand, scrollen of sweep, 7 kleurenschema's
- **Oscilloscoop**: gekleurd naar laag/midden/hoog
- **Stereobeeld**: vectorscoop, breedte en correlatie per band, mono-check
- **Luidheidsverloop**: hele track of live, klik om te spoelen
- **Stemapparaat**
- **Recorder**: bandrecorder met draaiende spoelen tijdens opnemen en afspelen; WAV (16/24-bit), intern geluid met één klik, laatste minuut achteraf bewaren, speler met tape-karakter (wow, flutter, saturatie, ruis, slijtage), achteruit, herhalen, ½× en 2×

Verder: kleurthema's (systeem volgen, zeven thema's of een eigen thema), instellingen met tabbladen (Ctrl+,), volledig scherm (Ctrl+Shift+F), referentietrack (curves, verschil, EQ-voorstel, A/B op gelijk volume), video maken (16:9, 1:1, 9:16): van een hele track sneller dan realtime als MP4 (WebCodecs, zonder af te spelen, verdeeld over meerdere processorkernen), of live, thema's, zoom en eigen layouts.

## Gebruiken
- **Online:** zet GitHub Pages aan (Settings → Pages → Deploy from a branch → `main` / root). De app staat dan op `https://<gebruikersnaam>.github.io/peilbalk/` en is op je telefoon te installeren via "Zet op beginscherm".
- **Lokaal:** open `index.html` in Chrome, Edge of Safari.

Microfoon werkt alleen via https (of lokaal bestand op de computer).

## Ontwikkelen
Gebruikte bibliotheek: [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) (MIT), in `lib/`.

De bron staat in `src/`:
- `head.html` – opmaak (CSS) en HTML
- `core.js` – meetkern zonder DOM: LUFS/true peak/stereo (worklet-code), tape-DSP, FFT, analyse van audiobuffers; draait ook in de render-workers
- `modules.js` – tekenen van alle modules (analyzers, hardware-VU, bandrecorder) en de videocompositie; ook worker-veilig
- `engine.js` – audio-engine in de browser: bronnen, analysers, monitoring
- `ui.js` – layout, recorder, takes met tape, video (enkel en parallel), instellingen en de hoofdlus
- `worker.js` – render-worker: analyseert, tekent en codeert één segment van de video

Na een wijziging: `./build.sh` bouwt `index.html` opnieuw.

De DSP (K-weighting, true peak, tape) is geschreven als losse, platte code zodat die later naar C++ (bijv. een JUCE-plugin) overgezet kan worden.
