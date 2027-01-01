# Chanda Paua 🎲

A playable 3D browser game of a traditional Indian board game, set in a rural village courtyard.

## Features
- Chalk-drawn 5×5 board and traditional gotiyan.
- Four animated wooden sticks with flat white and curved dark faces.
- Limited, mouse-controlled seated POV with a hand-led stick throw.
- Online private rooms for two to four people, with room codes, player profiles, ready states and host start controls.
- Practice against computer opponents or pass and play locally.
- Saved look sensitivity, sound effects volume, graphics quality and inverted-look settings.

## Project layout

```text
frontend/                 Browser app and Vite config
  index.html
  public/css/style.css    Game and screen styles
  public/js/              3D engine, game, room transport and UI
backend/src/              Backend service logic
api/                      Vercel serverless API entry points
vercel.json               Vercel build and output settings
```

## Run locally

Install dependencies once with `npm install`, then run `npm run dev` for the frontend. Use `npx vercel dev` when you also want to run the serverless `/api/health` endpoint locally. The Vite dev server runs the room API locally using Node 24 SQLite in .rooms.sqlite.

## Camera
- Drag on the game view to look around from the current player's seat.
- Click the camera button to capture the mouse for continuous look; press Escape to release it.
- On touch screens, drag on the game view to look around.

## Deploy on Vercel

Import this repository into Vercel with the project root set to `.`. The committed `vercel.json` runs `npm run build`, serves `dist`, and deploys the room and health endpoints. Connect Redis to the Production environment before deployment. See [backend setup](backend/README.md).

## Rejoin a match

Sign in with Google on the home screen, then choose Play online → Join or rejoin and enter the room code. The same Google account can recover its seat on another device. A successful transfer replaces the previous device's seat key. Guest seats require the original browser profile. To link a guest seat, sign in on the original browser and rejoin the room there first. Only share the room code.

Google profiles store the display name and uploaded photo in Redis, independently of the 24-hour room expiry. Guest profiles stay in local browser storage. The Google option requires Firebase Auth configured for the production domain and VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_API_KEY set at build time. The local SQLite room server is guest-only.

GitHub Pages serves only offline modes. GitHub Pages deployment is configured through `.github/workflows/pages.yml`; enable Pages with **GitHub Actions** as the deployment source in repository settings. The workflow builds `dist` before publishing it.

## About this project
**Vibe-coded prototype:** The game concept, scoring rules and creative direction were provided by Samyak. The implementation was generated with ChatGPT through iterative prompting, rather than manually coded by Samyak.

This is an early prototype; the visuals, stick animations and regional gameplay rules are subject to refinement.
