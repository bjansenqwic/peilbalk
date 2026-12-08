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

## Android-app

De Android-app gebruikt dezelfde webcode (Capacitor) plus een eigen stukje Android-code dat het geluid van andere apps opneemt (`AudioPlaybackCapture`, Android 10+).

- **Downloaden:** <https://github.com/bjansenqwic/peilbalk/releases/latest/download/Peilbalk.apk>. Open de APK op je telefoon en sta installeren uit deze bron toe.
- **Intern geluid:** tik op **Intern** › **Luisteren** en kies *Starten* / *Hele scherm*. Android toont een melding zolang Peilbalk meeluistert. Apps die opnemen blokkeren (sommige streamingdiensten, beveiligde video) blijven stil.
- **Delen:** in een andere app *Delen* › **Peilbalk** opent een audio- of videobestand direct.
- **Opslaan:** video's en opnames komen in *Downloads/Peilbalk*.

### Bijwerken

Elke push naar `main` bouwt automatisch een nieuwe APK (GitHub Actions, `.github/workflows/android.yml`) en publiceert die als release. De app meldt zelf als er een nieuwe versie is; installeer de nieuwe APK over de oude heen, je instellingen blijven bewaard.

Lokaal bouwen (met Android SDK): `npm ci && npm run sync && cd android && ./gradlew assembleRelease`.

### Ondertekensleutel

Alle APK's worden met dezelfde sleutel ondertekend, zodat updates over de vorige versie heen installeren. Standaard is dat `android/peilbalk.keystore` (wachtwoord `peilbalk`). Die staat openbaar in de repo; voor een app die je alleen zelf gebruikt is dat prima. Wil je een eigen, geheime sleutel:

1. `keytool -genkeypair -keystore mijn.keystore -alias peilbalk -keyalg RSA -keysize 2048 -validity 20000`
2. Ga op GitHub naar *Settings › Secrets and variables › Actions* en voeg toe: `KEYSTORE_BASE64` (uitvoer van `base64 -w0 mijn.keystore`), `KEYSTORE_PASSWORD`, en eventueel `KEY_ALIAS` en `KEY_PASSWORD`.

Let op: na het wisselen van sleutel moet je de app één keer verwijderen en opnieuw installeren.

### Bibliotheken
- [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) (MIT) voor het schrijven van MP4-video's.
- [mp4box.js](https://github.com/gpac/mp4box.js) (BSD-3-Clause, `lib/mp4box.LICENSE`) voor het snel uitpakken van eigen video's bij *Eigen video + balk*.

## Mac: app en plugin voor Ableton

Elke push bouwt automatisch (GitHub Actions, `.github/workflows/mac.yml`) en zet de nieuwste versie bij de release **mac-latest**:

- **App:** <https://github.com/bjansenqwic/peilbalk/releases/download/mac-latest/Peilbalk-mac.dmg> (Apple Silicon en Intel). Electron met dezelfde webcode; **Intern** neemt het systeemgeluid van je Mac op (macOS 14.2 of nieuwer). Video's en opnames komen in *Films › Peilbalk* en *Muziek › Peilbalk*.
- **Plugin:** <https://github.com/bjansenqwic/peilbalk/releases/download/mac-latest/Peilbalk-plugin-mac.zip>: VST3 en AU (JUCE 8), met de Peilbalk-interface en het tape-effect als automatiseerbare parameters. Installeren met het meegeleverde script; zie `plugin/dist/LEESMIJ.txt`.

Openen zonder Apple Developer-account: de app is ad-hoc ondertekend. Open hem de eerste keer met rechtermuisknop › Open, of via Systeeminstellingen › Privacy en beveiliging › "Open toch".

De plugin gebruikt JUCE onder de AGPLv3-licentie; het tape-effect (`plugin/Source/Tape.h`) is een directe vertaling van `TapeCore` in `src/core.js`.
