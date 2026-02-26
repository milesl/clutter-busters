# 👻 Clutter Busters

> *"Who ya gonna call?"*

A mobile-first Progressive Web App to help you work through sorting household items after a move. Built around short, focused sessions with progress tracking and just enough celebration to keep you going.

## What it does

- **Home → Rooms → Areas** hierarchy — add rooms (Kitchen, Garage, etc.) then break each room into areas (cupboard, drawer, box)
- **Tap to clear** — tap an area's circle to mark it done; tap again to undo
- **Progress bars** at room and overall level
- **Streaks** — tracks consecutive days where you cleared at least one area
- **Celebrations** — toast messages every few clears, milestone toasts at 5, 10, 25, 50, 100
- **Haptic feedback** on mobile
- **Installable PWA** — works offline, installs to your home screen

All data is stored in `localStorage` — no account, no server.

## Running locally

```bash
python3 -m http.server 8080
# then open http://localhost:8080
```

> A local server is required (not `file://`) for the service worker to register.

## Deploying

Recommended: **GitHub Pages** — free, HTTPS included (required for service workers and PWA install).

1. Push to a GitHub repo
2. Go to Settings → Pages → deploy from `main`
3. Done — your app is live at `https://<user>.github.io/<repo>/`

## Project structure

```
clutter-busters/
├── index.html          — HTML template (Vue markup)
├── css/
│   └── app.css         — All styles
├── js/
│   └── app.js          — Vue 3 app logic (Composition API)
├── icons/
│   ├── icon-192.png    — PWA icon (home screen)
│   └── icon-512.png    — PWA icon (splash screen)
├── manifest.json       — PWA manifest
└── sw.js               — Service worker (cache-first, offline support)
```

## Tech

| | |
|---|---|
| Framework | Vue 3 via CDN (no build step) |
| Storage | localStorage |
| Fonts | Space Grotesk, DM Sans, JetBrains Mono |
| Hosting | Any static host |
