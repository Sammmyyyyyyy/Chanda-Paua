import { code, check, ttl, update } from "../backend/src/rooms.js";
const env = process.env;
const key = Object.keys(env).find(k=>/(^|_)(KV_REST_API|UPSTASH_REDIS_REST)_URL$/.test(k)&&env[k.replace(/URL$/,'TOKEN')]);
const url=key&&env[key],token=key&&env[key.replace(/URL$/,'TOKEN')];
let connection;
async function openRedis(){
 const {createClient}=await import('redis');
 const client=createClient({url:env.REDIS_URL,socket:{connectTimeout:4000,reconnectStrategy:false}});
 client.on('error',()=>{connection=null});
 await client.connect();
 return client;
}
async function redis(...cmd) {
  if(!url&&env.REDIS_URL){
   connection??=openRedis().catch(err=>{connection=null;throw err});
   return (await connection).sendCommand(cmd.map(String));
  }
  check(url && token, "Room database is not connected.", 503);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(cmd),
    signal: AbortSignal.timeout(5000),
  });
  const data = await res.json();
  if (!res.ok || data.error) throw Error("Redis request failed");
  return data.result;
}
// Compare the complete previous value so concurrent heartbeats cannot overwrite moves.
const cas =
  "local v=redis.call('GET',KEYS[1]) or ''; if v~=ARGV[1] then return 0 end; redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1";
const storage = {
  read: (k) => redis("GET", k),
  save: (k, old, next) => redis("EVAL", cas, 1, k, old || "", next, ttl),
};
export async function handle(b, store = storage) {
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
    const data = update(room, b);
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
    res.status(200).json(await handle(req.body));
  } catch (e) {
    res
      .status(e.status || 503)
      .json({
        error: e.status ? e.message : "Room service temporarily unavailable.",
      });
  }
}
