import {
  identity,
  cleanProfile,
  getProfile,
  profileKey,
} from "../backend/src/account.js";
import { check } from "../backend/src/rooms.js";
import { redis } from "../backend/src/redis.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  try {
    const user = await identity(req);
    check(user, "Sign in with Google.", 401);
    if (req.method === "GET") return res.json(await getProfile(user));
    check(
      req.method === "POST" &&
        req.headers["content-type"]?.startsWith("application/json"),
      "JSON POST required",
      405,
    );
    const profile = cleanProfile(req.body);
    await redis("SET", profileKey(user), JSON.stringify(profile));
    res.json(profile);
  } catch (e) {
    if(!e.status)console.error("Account service error",e.code||e.name);
    res
      .status(e.status || 503)
      .json({
        error: e.status ? e.message : "Profile unavailable. Try again.",
      });
  }
}
