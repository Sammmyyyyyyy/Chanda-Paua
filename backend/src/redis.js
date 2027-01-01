import { check } from "./rooms.js";
const env = process.env;
const key = Object.keys(env).find(
  (k) =>
    /(^|_)(KV_REST_API|UPSTASH_REDIS_REST)_URL$/.test(k) &&
    env[k.replace(/URL$/, "TOKEN")],
);
const url = key && env[key],
  token = key && env[key.replace(/URL$/, "TOKEN")];
let connection;
async function openRedis() {
  const { createClient } = await import("redis");
  const client = createClient({
    url: env.REDIS_URL,
    socket: { connectTimeout: 4000, reconnectStrategy: false },
  });
  client.on("error", () => {
    connection = null;
  });
  await client.connect();
  return client;
}
export async function redis(...cmd) {
  if (!url && env.REDIS_URL) {
    connection ??= openRedis().catch((err) => {
      connection = null;
      throw err;
    });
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
