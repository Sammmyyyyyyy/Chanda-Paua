import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

const config = {
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_PROJECT_ID + ".firebaseapp.com",
};
const auth =
  config.apiKey && config.projectId ? getAuth(initializeApp(config)) : null;
let current = null;
let pending = Promise.resolve();
async function headers() {
  if (!auth) return {};
  await auth.authStateReady();
  const user = auth.currentUser;
  return user ? { Authorization: "Bearer " + (await user.getIdToken()) } : {};
}
async function cloudProfile(body) {
  const response = await fetch("/api/profile", {
    method: body ? "POST" : "GET",
    headers: { ...(await headers()), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}
async function refreshAccount(user) {
  current = user;
  const button = document.getElementById("googleLogin");
  button.textContent = user ? "Sign out" : "Sign in with Google";
  button.hidden = false;
  const guest = read("cp-profile", { name: "Player", avatar: "" });
  profile = guest;
  if (user) {
    try {
      const saved = await cloudProfile();
      if(current!==user)return;
      profile=saved;
    } catch {
      if(current!==user)return;
      profile = { name: user.displayName || "Player", avatar: "" };
      alert("Could not load your saved profile. Reload before editing it.");
    }
  }
  drawProfile();
}
window.Account = {
  headers,
  save: cloudProfile,
  get signedIn() {
    return !!current;
  },
  async ready() {
    if (auth) await auth.authStateReady();
    await pending;
  },
};
if (auth) {
  onAuthStateChanged(auth, (user) => {
    pending = refreshAccount(user);
  });
  const button = document.getElementById("googleLogin");
  button.onclick = async () => {
    button.disabled = true;
    try {
      if (current) await signOut(auth);
      else {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        await signInWithPopup(auth, provider);
      }
    } catch (e) {
      if (e.code !== "auth/popup-closed-by-user")
        alert(
          e.code === "auth/popup-blocked"
            ? "Allow pop-ups for Google sign-in."
            : "Google sign-in failed. Please try again.",
        );
    } finally {
      button.disabled = false;
    }
  };
}
