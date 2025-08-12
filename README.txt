Friends Snake — PWA
Files:
 - index.html, style.css, app.js
 - manifest.json, sw.js
 - icons/ (SVG)
 - assets/bgm_loop.wav

How to use:
 - Unzip and serve the folder from any static web host (Netlify, Vercel, Surge, GitHub Pages).
 - Or run a simple local HTTP server: `python -m http.server` inside the folder, then open http://localhost:8000
 - Install from browser's "Add to Home screen" (manifest + service worker included).

Notes:
 - Background music is a short generated loop (8s) included as WAV. Autoplay requires a user interaction to start on many browsers.
 - Game supports keyboard and touch (swipes). Collect power-ups (⭐), speed boosts (⚡), avoid obstacles (■).
