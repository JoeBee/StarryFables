# Starry Fables

An all-ages astronomy Progressive Web App (PWA) built with plain vanilla HTML, JavaScript, and CSS. Point your phone at the night sky to see the stars you are looking at, reveal a constellation guide with one tap, and press the speaker icon to hear the ancient story of how that constellation wound up in the sky.

## Features

- **Live Sky View & Phone Pointing:** Computes real-time star positions (Julian Date, Local Sidereal Time, Equatorial to Horizontal coordinates) using your location, clock, and device compass/orientation sensors (`DeviceOrientationEvent`), with smooth touch/mouse drag and zoom fallback on desktop.
- **Two-Step Constellation Discovery:** Gaze at the natural night sky, then press **Reveal Guide** to illuminate the targeted constellation with animated golden stick-figure lines, named stars, stargazing tips, and cosmic fun facts.
- **All 88 Official IAU Constellations (Stored Locally):** Every single official constellation in the Northern and Southern skies is stored 100% locally—spanning ancient Greek, Babylonian, Egyptian, Polynesian, Age-of-Sail explorer, and Enlightenment astronomy origins—with read-aloud stories via the browser's Web Speech API, sentence-by-sentence read-along highlighting, playback speed controls, and voice selection.
- **Offline-First PWA:** Installable to your Home Screen with a Service Worker caching all code, stories, and artwork for stargazing away from Wi-Fi or cell service.
- **Stargazer Friendly Extras:** Red Night-Vision Mode, optional rear-camera AR overlay, Sky Atlas & Fable Journal progress tracker, guided locator arrow, and seasonal/hemisphere Sky Time Travel presets.

## Running Locally

Serve the repository folder with any static HTTP server:

```bash
npx serve .
# or
python -m http.server 4200
```

Then open `http://localhost:4200` in your browser.

## Using on a Phone (Sensors, GPS & PWA Install)

Mobile browsers require **HTTPS** for motion/compass sensors, geolocation, camera AR mode, and PWA installation. You can publish this repository directly with **GitHub Pages** (Settings -> Pages -> Deploy from `main` branch, root `/`) and open the resulting `https://joebee.github.io/StarryFables/` link on your phone.
