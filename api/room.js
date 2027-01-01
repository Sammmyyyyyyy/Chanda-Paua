import { code, check, ttl, update } from "../backend/src/rooms.js";
import { redis } from "../backend/src/redis.js";
import { identity, getProfile } from "../backend/src/account.js";
// Compare the complete previous value so concurrent heartbeats cannot overwrite moves.
const cas =
  "local v=redis.call('GET',KEYS[1]) or ''; if v~=ARGV[1] then return 0 end; redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1";
const storage = {
  read: (k) => redis("GET", k),
  save: (k, old, next) => redis("EVAL", cas, 1, k, old || "", next, ttl),
};
export async function handle(b, store = storage, account = null) {
  check(
    b &&
      [
        "create",
        "join",
        "poll",
        "ready",
        "start",
        "throw",
        "move",
        "leave",
        "again",
      ].includes(b.op),
    "Invalid request",
  );
  for (let n = 0; n < 8; n++) {
    const roomCode = b.op === "create" ? code() : b.roomCode;
    check(
      typeof roomCode === "string" && /^[A-Z2-9]{6}$/.test(roomCode),
      "Enter a valid six-character room code.",
    );
    const k = "cp:v1:" + roomCode;
    const old = b.op === "create" ? null : await store.read(k);
    check(old || b.op === "create", "Room not found or expired.", 404);
    const room = old
      ? JSON.parse(old)
      : { players: Array(4).fill(null), host: -1, rev: 0 };
    const data = update(room, b, Date.now(), account);
    const next = JSON.stringify(room);
    if (old === next || (await store.save(k, old, next)))
      return { ...data, roomCode };
  }
  check(false, "Room busy. Please retry.", 503);
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  try {
    check(
      req.method === "POST" &&
        req.headers["content-type"]?.startsWith("application/json"),
      "JSON POST required",
      405,
    );
    check(
      JSON.stringify(req.body || {}).length < 35000,
      "Profile too large",
      413,
    );
    const account = await identity(req);
    const body = req.body;
    if (account && ["create", "join"].includes(body.op))
      body.profile = await getProfile(account);
    res.status(200).json(await handle(body, storage, account));
  } catch (e) {
    res.status(e.status || 503).json({
      error: e.status ? e.message : "Room service temporarily unavailable.",
    });
  }
}
