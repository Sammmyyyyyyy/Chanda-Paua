# Backend

Vercel runs each file in the root `api/` directory as a serverless function. Those route files call reusable backend logic from `backend/src/`.

`GET /api/health` is the current backend endpoint. Chanda Paua's room transport is peer-to-peer WebRTC with PeerJS signaling, so room membership and turn state are not stored in this API or in a database.
