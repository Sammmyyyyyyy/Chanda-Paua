# Chanda Paua 🎲

A playable 3D browser game of a traditional Indian board game, set in a rural village courtyard.

## Features
- Chalk-drawn 5×5 board and traditional gotiyan.
- Four animated wooden sticks with flat white and curved dark faces.
- Limited, mouse-controlled seated POV with a hand-led stick throw.
- Online private rooms for two to four people, with room codes, player profiles, ready states and host start controls.
- Practice against computer opponents or pass and play locally.
- Saved look sensitivity, sound effects volume, graphics quality and inverted-look settings.

## Run locally
Open `index.html` in a modern browser. The game files are static; online rooms need an internet connection and load PeerJS from a CDN.

## Camera
- Drag on the game view to look around from the current player's seat.
- Click the camera button to capture the mouse for continuous look; press Escape to release it.
- On touch screens, drag on the game view to look around.

## Deploy
This is a static site with no build step. To deploy on Vercel, import this GitHub repository and use the default settings (framework preset: Other, build command empty, output directory `.`). Online rooms use PeerJS Cloud for connection signaling; WebRTC carries game data between players. The public signaling service is shared, and some network configurations may prevent direct peer connections.

GitHub Pages deployment is configured through `.github/workflows/pages.yml`; push to `main`, then enable Pages with **GitHub Actions** as the build and deployment source in the repository settings. The Pages URL will be shown under **Settings → Pages**.

## About this project
**Vibe-coded prototype:** The game concept, scoring rules and creative direction were provided by Samyak. The implementation was generated with ChatGPT through iterative prompting, rather than manually coded by Samyak.

This is an early prototype; the visuals, stick animations and regional gameplay rules are subject to refinement.
