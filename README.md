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

Install dependencies once with `npm install`, then run `npm run dev` for the frontend. Use `npx vercel dev` when you also want to run the serverless `/api/health` endpoint locally. Online rooms need an internet connection and load PeerJS from a CDN.

## Camera
- Drag on the game view to look around from the current player's seat.
- Click the camera button to capture the mouse for continuous look; press Escape to release it.
- On touch screens, drag on the game view to look around.

## Deploy on Vercel

Import this repository into Vercel with the project root set to `.`. The committed `vercel.json` runs `npm run build`, serves `dist`, and deploys `api/health.js` as `/api/health`. No extra build settings or environment variables are needed.

Online rooms use PeerJS Cloud for connection signaling; WebRTC carries game data between players. The public signaling service is shared, and some network configurations may prevent direct peer connections. The backend health endpoint is separate from room gameplay; the game currently has no database or account server.

GitHub Pages deployment is configured through `.github/workflows/pages.yml`; enable Pages with **GitHub Actions** as the deployment source in repository settings. The workflow builds `dist` before publishing it.

## About this project
**Vibe-coded prototype:** The game concept, scoring rules and creative direction were provided by Samyak. The implementation was generated with ChatGPT through iterative prompting, rather than manually coded by Samyak.

This is an early prototype; the visuals, stick animations and regional gameplay rules are subject to refinement.
