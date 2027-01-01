import { createHash } from "node:crypto";
import { check } from "./rooms.js";
import { redis } from "./redis.js";
import {createRemoteJWKSet, jwtVerify} from 'jose';
const firebaseKeys=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
export async function identity(req) {
  const header = req.headers.authorization;
  if (!header) return null;
  check(header.startsWith("Bearer "), "Sign in again.", 401);
  const projectId=process.env.VITE_FIREBASE_PROJECT_ID;
  check(projectId,'Sign-in temporarily unavailable.',503);
  const verified=await jwtVerify(header.slice(7),firebaseKeys,{
    algorithms:['RS256'],
    issuer:'https://securetoken.google.com/'+projectId,
    audience:projectId,
    requiredClaims:['exp','iat','sub','auth_time'],
    maxTokenAge:3600,
    clockTolerance:5
  }).catch(e=>{
    if(!e.code?.startsWith('ERR_J')||e.code==='ERR_JWKS_TIMEOUT')throw e;
    return null;
  });
  const claims=verified?.payload;
  check(
    typeof claims?.sub==='string'&&claims.sub.length>0&&claims.sub.length<=128&&
    typeof claims.auth_time==='number'&&claims.auth_time<=Date.now()/1000+5&&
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
