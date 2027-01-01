# Multiplayer rooms

Vercel serves POST /api/room. Connect Upstash Redis to this project in Vercel Storage, enable Production, and redeploy. Supported server-only variable names are KV_REST_API_URL and KV_REST_API_TOKEN or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. A native REDIS_URL also works. Use a single consistent Redis primary. Never expose credentials through VITE_ variables.

Each room has a Redis entry with a rolling 24 hour expiry. An atomic compare-and-set protects simultaneous updates. The server generates throws, checks turn ownership and legal moves, resolves captures, and advances pending animations and CPU turns on requests. With everyone away the room waits for a returning player. No dedicated worker is required.

The browser generates a random 256-bit seat key and stores it locally per code. Only its hash is persisted server-side. No key is included in invites or shared game snapshots. Guests rejoin from the original site and browser profile. Google seats require a verified Firebase Google ID token. An explicit join using the same verified account transfers control to the new device. Private browsing sessions lose access when closed.

Explicit departure hands over hosting immediately. A missing heartbeat triggers election after 15 seconds since the last saved heartbeat. The next connected seat in ascending order becomes host. Active matches reserve seats until room expiry and use CPU moves after 45 seconds of absence. Lobby seats expire after two minutes or are freed on explicit leave.

Local development uses npm run dev with Node 24 and a local SQLite file. The Vite preview command and static hosts do not include the room API.
