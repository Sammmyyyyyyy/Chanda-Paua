"use strict";
const byId = (id) => document.getElementById(id),
  screens = ["homeScreen", "setupScreen", "lobbyScreen"];
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
let profile = read("cp-profile", { name: "Player", avatar: "" });
let settings = {
  sensitivity: 0.0065,
  volume: 0.65,
  graphics: "high",
  invertY: false,
  ...read("cp-settings", {}),
};
const cleanName = (s) =>
  String(s || "Player")
    .trim()
    .slice(0, 20) || "Player";
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
async function saveProfile() {
  profile.name = cleanName(profile.name);
  if (window.Account?.signedIn) profile = await window.Account.save(profile);
  else localStorage.setItem("cp-profile", JSON.stringify(profile));
  drawProfile();
}
function drawProfile() {
  const b = byId("profileButton");
  if (!b) return;
  b.innerHTML = `${profile.avatar ? `<img src="${profile.avatar}" alt="">` : `<i>${profile.name.slice(0, 1).toUpperCase()}</i>`}<span>${esc(profile.name)}</span><small>⌄</small>`;
}
function show(id) {
  screens.forEach((x) => (byId(x).hidden = x !== id));
  document.body.classList.toggle("front-active", !!id);
  if (id === "homeScreen") drawProfile();
}
function openModal(html) {
  lastFocus = document.activeElement;
  if (document.pointerLockElement) document.exitPointerLock();
  byId("dialogContent").innerHTML = html;
  byId("overlay").hidden = false;
  byId("overlay").classList.add("front-modal");
  document.body.classList.add("modal-open");
  byId("close").focus();
}
let lastFocus;
function closeModal() {
  lastFocus?.focus();
  byId("overlay").hidden = true;
  byId("overlay").classList.remove("front-modal");
  document.body.classList.remove("modal-open");
  window.GameNet?.dismissDialog();
}
function setSettings() {
  localStorage.setItem("cp-settings", JSON.stringify(settings));
  window.gameSettings = settings;
}
function openSettings() {
  openModal(
    `<h2>Settings</h2><p>Make the courtyard feel right for you.</p><div class="setting-row"><label for="sensitivity">Look sensitivity <small>Mouse and drag speed</small></label><input id="sensitivity" type="range" min="0.002" max="0.014" step="0.0005" value="${settings.sensitivity}"><output>${Math.round(((settings.sensitivity - 0.002) / 0.012) * 100)}%</output></div><div class="setting-row"><label for="volume">Sound effects <small>Throw and game feedback</small></label><input id="volume" type="range" min="0" max="1" step="0.05" value="${settings.volume}"><output>${Math.round(settings.volume * 100)}%</output></div><fieldset class="quality-set"><legend>Graphics quality</legend><div>${["low", "balanced", "high"].map((v) => `<button class="quality-choice ${settings.graphics === v ? "selected" : ""}" data-quality="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join("")}</div><small>Higher quality uses more device power.</small></fieldset><label class="check-row"><input id="invertY" type="checkbox" ${settings.invertY ? "checked" : ""}> Invert vertical look</label><p class="settings-note">Your choices are saved on this device.</p>${!document.body.classList.contains("front-active") ? '<button id="leaveGame" class="secondary-action">Leave game and return to menu</button>' : ""}`,
  );
  byId("sensitivity").oninput = (e) => {
    settings.sensitivity = +e.target.value;
    setSettings();
    e.target.nextElementSibling.value =
      Math.round(((settings.sensitivity - 0.002) / 0.012) * 100) + "%";
  };
  byId("volume").oninput = (e) => {
    settings.volume = +e.target.value;
    setSettings();
    e.target.nextElementSibling.value = Math.round(settings.volume * 100) + "%";
  };
  byId("invertY").onchange = (e) => {
    settings.invertY = e.target.checked;
    setSettings();
  };
  document.querySelectorAll("[data-quality]").forEach(
    (b) =>
      (b.onclick = () => {
        settings.graphics = b.dataset.quality;
        setSettings();
        document
          .querySelectorAll("[data-quality]")
          .forEach((x) => x.classList.toggle("selected", x === b));
      }),
  );
  if (byId("leaveGame"))
    byId("leaveGame").onclick = () => {
      closeModal();
      Online.leave();
    };
}
function openProfile() {
  let draftAvatar = profile.avatar;
  openModal(
    `<h2>Your player card</h2><p>${window.Account?.signedIn ? "Your name and photo sync across devices with Google." : "Guest profile · saved on this device."}</p><div class="profile-edit">${profile.avatar ? `<img id="avatarPreview" src="${profile.avatar}" alt="Profile photo">` : `<div id="avatarPreview" class="avatar-placeholder">${profile.name.slice(0, 1).toUpperCase()}</div>`}<label class="secondary-action upload-button">Choose photo<input id="avatarFile" type="file" accept="image/*"></label></div><label class="field-label" for="profileName">PLAYER NAME</label><input id="profileName" class="text-field" maxlength="20" value="${esc(profile.name)}"><button id="saveProfile" class="roll profile-save">Save profile</button>`,
  );
  byId("avatarFile").onchange = (e) => {
    let f = e.target.files?.[0];
    if (!f) return;
    let img = new Image(),
      url = URL.createObjectURL(f);
    img.onload = () => {
      let c = document.createElement("canvas");
      c.width = c.height = 128;
      let side = Math.min(img.width, img.height),
        x = (img.width - side) / 2,
        y = (img.height - side) / 2;
      c.getContext("2d").drawImage(img, x, y, side, side, 0, 0, 128, 128);
      draftAvatar = c.toDataURL("image/jpeg", 0.78);
      byId("avatarPreview").outerHTML =
        `<img id="avatarPreview" src="${draftAvatar}" alt="Profile photo">`;
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };
  byId("saveProfile").onclick = async (event) => {
    const btn = event.currentTarget,
      previous = profile;
    btn.disabled = true;
    profile = { name: byId("profileName").value, avatar: draftAvatar };
    try {
      await saveProfile();
      closeModal();
    } catch (e) {
      profile = previous;
      alert(e.message);
    } finally {
      btn.disabled = false;
    }
  };
}
function renderLobby(state) {
  if (!state) return;
  if (state.started) {
    show(null);
    return;
  }
  show("lobbyScreen");
  byId("roomCodeDisplay").textContent = state.roomCode;
  byId("lobbySummary").textContent =
    `${state.players.filter(Boolean).length} of 4 seats filled · open seats become computer players.`;
  byId("lobbyRoster").innerHTML = Array.from({ length: 4 }, (_, i) => {
    let p = state.players[i],
      mine = i === state.localIndex;
    return p
      ? `<article class="lobby-player ${mine ? "mine" : ""}"><div class="lobby-avatar">${p.avatar ? `<img src="${esc(p.avatar)}" alt="">` : `${esc(p.name.slice(0, 1).toUpperCase())}`}</div><div class="lobby-player-copy"><strong>${esc(p.name)}${mine ? " (you)" : ""}</strong><span>${i === state.hostIndex ? "HOST · " : ""}${!p.connected ? "Reconnecting…" : p.ready ? "Ready" : "Not ready"}</span></div><b class="ready-mark ${p.ready ? "is-ready" : ""}">${p.ready ? "✓" : "…"}</b></article>`
      : `<article class="lobby-player empty-seat"><div class="lobby-avatar">＋</div><div class="lobby-player-copy"><strong>Open seat</strong><span>Waiting for a friend</span></div></article>`;
  }).join("");
  const canStart =
    state.host &&
    state.players.filter(Boolean).length >= 2 &&
    state.players.filter(Boolean).every((p) => p.connected && p.ready);
  byId("startGameButton").hidden = !state.host;
  byId("startGameButton").disabled = !canStart;
  byId("readyButton").hidden = state.host;
  byId("readyButton").textContent = state.players[state.localIndex]?.ready
    ? "Not ready"
    : "Ready up";
  byId("lobbyHint").textContent = state.host
    ? canStart
      ? "Everyone is ready. You can start the game."
      : `${state.players.filter(Boolean).filter((p) => p.ready).length} ready · need 2 or more players all ready.`
    : "Mark ready when you are set. The host starts when everyone is ready.";
}
function networkStatus(s) {
  byId("networkStatus").textContent = s || "";
}
function enterGame() {
  show(null);
}
byId("playButton").onclick = () => show("setupScreen");
byId("settingsButton").onclick = openSettings;
byId("menuBtn").onclick = openSettings;
byId("profileButton").onclick = openProfile;
byId("howButton").onclick = () =>
  openModal(
    `<h2>How to play</h2><p>Chanda Paua is a race around the chalk board. Throw four wooden sticks to get a move, then choose one goti.</p><ul><li>1, 2 or 3 white faces move 1, 2 or 3 spaces.</li><li>All dark gives 4 and all white gives 8. Both earn another throw. Capture a rival outside the marked safe cells for another throw.</li><li>Land exactly on the centre with all four gotiyan to win.</li><li>In an online room, share your six-character code and ready up.</li></ul><p class="settings-note">Drag to look around. Click the camera button to capture the mouse; press Escape to release it.</p>`,
  );
async function connectRoom(create) {
  const buttons = [
    byId("createRoomButton"),
    byId("joinRoomButton"),
    byId("practiceButton"),
    document.querySelector("[data-back-home]"),
  ];
  buttons.forEach((button) => (button.disabled = true));
  try {
    if (create) await Online.create(profile);
    else await Online.join(byId("roomCodeInput").value, profile);
    networkStatus("");
  } catch (e) {
    networkStatus(e.message);
  } finally {
    buttons.forEach((button) => (button.disabled = false));
  }
}
byId("createRoomButton").onclick = () => connectRoom(true);
byId("joinRoomButton").onclick = () => connectRoom(false);
byId("roomCodeInput").onkeydown = (e) => {
  if (e.key === "Enter") byId("joinRoomButton").click();
};
byId("roomCodeInput").oninput = (e) => {
  e.target.value = e.target.value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
};
byId("practiceButton").onclick = () => {
  show(null);
  setup("bot");
};
byId("localPracticeButton").onclick = () => {
  show(null);
  setup("local");
};
byId("leaveRoomButton").onclick = () => Online.leave();
byId("readyButton").onclick = () =>
  Online.sendReady(!Online.players[Online.localIndex]?.ready);
byId("startGameButton").onclick = () => Online.start();
byId("copyRoomCode").onclick = async () => {
  try {
    await navigator.clipboard.writeText(
      `${location.href.split(/[?#]/)[0]}?room=${Online.roomCode}`,
    );
    byId("copyRoomCode").textContent = "Copied!";
  } catch {
    byId("copyRoomCode").textContent = "Code: " + Online.roomCode;
  }
};
document
  .querySelectorAll("[data-back-home]")
  .forEach((b) => (b.onclick = () => show("homeScreen")));
byId("close").onclick = closeModal;
byId("overlay").addEventListener("click", (e) => {
  if (e.target === byId("overlay")) closeModal();
});
window.MenuUI = {
  networkStatus,
  renderLobby,
  enterGame,
  showHome: () => {
    gameID++;
    closeModal();
    show("homeScreen");
  },
  openSettings,
  playThrowSound() {
    if (!settings.volume) return;
    let AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    let a = new AC(),
      t = a.currentTime;
    for (let i = 0; i < 3; i++) {
      let o = a.createOscillator(),
        g = a.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(560 - i * 75, t + i * 0.055);
      o.frequency.exponentialRampToValueAtTime(140, t + i * 0.055 + 0.085);
      g.gain.setValueAtTime(0.0001, t + i * 0.055);
      g.gain.exponentialRampToValueAtTime(
        0.055 * settings.volume,
        t + i * 0.055 + 0.008,
      );
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.055 + 0.1);
      o.connect(g).connect(a.destination);
      o.start(t + i * 0.055);
      o.stop(t + i * 0.055 + 0.11);
    }
    setTimeout(() => a.close(), 500);
  },
};
setSettings();
drawProfile();
show("homeScreen");
byId("roomCodeInput").value = localStorage.getItem("cp-last") || "";
const qp = new URLSearchParams(location.search).get("room");
if (qp) {
  show("setupScreen");
  byId("roomCodeInput").value = qp.toUpperCase();
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !byId("overlay").hidden) closeModal();
});
byId("solo").onclick = byId("practiceButton").onclick;
