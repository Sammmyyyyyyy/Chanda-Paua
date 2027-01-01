import { createHash } from "node:crypto";
import { check } from "./rooms.js";
import { redis } from "./redis.js";
let auth;
export async function identity(req) {
  const header = req.headers.authorization;
  if (!header) return null;
  check(header.startsWith("Bearer "), "Sign in again.", 401);
  if (!auth) {
    const { getApps, initializeApp } = await import("firebase-admin/app");
    const { getAuth } = await import("firebase-admin/auth");
    const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
    check(projectId, "Sign-in temporarily unavailable.", 503);
    auth = getAuth(getApps()[0] || initializeApp({ projectId }));
  }
  const claims = await auth.verifyIdToken(header.slice(7)).catch(() => null);
  check(
    claims?.firebase?.sign_in_provider === "google.com" &&
      claims.email_verified === true,
    "Please sign in with Google again.",
    401,
  );
  const id = createHash("sha256")
    .update(claims.iss + "|" + claims.sub)
    .digest("hex");
  return { id, name: claims.name || "Player" };
}
export const profileKey = (a) => "cp:profile:" + a.id;
export function cleanProfile(input) {
  const name = String(input.name || "")
    .trim()
    .slice(0, 20);
  check(name, "Enter a player name.");
  const avatar = input.avatar || "";
  check(
    typeof avatar === "string" &&
      (!avatar ||
        /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]{1,30000}$/.test(avatar)),
    "Choose a smaller profile photo.",
  );
  return { name, avatar };
}
export async function getProfile(account) {
  const saved = await redis("GET", profileKey(account));
  return saved ? JSON.parse(saved) : cleanProfile(account);
}
