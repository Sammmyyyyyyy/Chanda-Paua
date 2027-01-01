"use strict";
const Online = (() => {
  let session = null;
  const status = document.createElement("button");
  status.id = "roomStatus";
  status.hidden = true;
  document.getElementById("game").append(status);
  status.onclick = () => {
    if (session)
      navigator.clipboard
        ?.writeText(session.roomCode)
        .then(() => toast("Room code copied"))
        .catch(() => toast(session.roomCode));
  };
  const newKey = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join("");
  async function request(body) {
    const response = await fetch("/api/room", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(await window.Account?.headers()),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(9000),
    });
    const data = await response.json();
    if (!response.ok)
      throw Object.assign(Error(data.error), { status: response.status });
    return data;
  }
  function paint(s) {
    const offline = s.players.find((p) => p && !p.connected);
    status.hidden = !s.game;
    status.textContent =
      s.roomCode +
      " · " +
      (s.host ? "You host" : "Host: " + (s.players[s.hostIndex]?.name || "…")) +
      (offline ? " · " + offline.name + " offline" : "");
  }
  function apply(s, data) {
    if (session !== s || s.leaving) return;
    if (!data.players) {
      if (!s.game && s.reconnecting) window.MenuUI.renderLobby(s);
      s.reconnecting = false;
      paint(s);
      return;
    }
    const wasHost = s.host,
      first = !s.game;
    Object.assign(s, data, {
      host: data.localIndex === data.hostIndex,
      started: !!data.game,
    });
    paint(s);
    if (s.game) {
      if (first) {
        gameID++;
        lookYaw = lookPitch = 0;
        window.MenuUI.enterGame();
      }
      window.GameNet.applySnapshot(s.game, s.players);
      if (!wasHost && s.host && !first) toast("You are now the host");
    } else window.MenuUI.renderLobby(s);
  }
  function reset(s) {
    clearTimeout(s.timer);
    session = null;
    status.hidden = true;
    window.MenuUI.showHome();
  }
  async function sync(s, op = "poll", extra = {}) {
    if (!s || s !== session || s.leaving) return;
    if (s.busy) {
      if (op !== "poll") s.pending = { op, extra, rev: s.rev };
      return;
    }
    s.busy = true;
    clearTimeout(s.timer);
    try {
      apply(
        s,
        await request({
          roomCode: s.roomCode,
          key: s.key,
          rev: s.rev,
          op,
          ...extra,
        }),
      );
    } catch (e) {
      if (session !== s || s.leaving) return;
      if ([401, 403, 404].includes(e.status)) {
        reset(s);
        document.getElementById("playButton").click();
        window.MenuUI.networkStatus(e.message);
        return;
      }
      s.reconnecting = true;
      const msg = e.status === 409 ? e.message : "Reconnecting · " + s.roomCode;
      if (s.game) status.textContent = msg;
      else document.getElementById("lobbyHint").textContent = msg;
    } finally {
      s.busy = false;
      if (session === s && !s.leaving) {
        const queued = s.pending;
        s.pending = null;
        if (queued && queued.rev === s.rev) sync(s, queued.op, queued.extra);
        else
          s.timer = setTimeout(
            () => sync(s),
            s.game && ["move", "wait", "toss"].includes(s.game.phase)
              ? 450
              : 1200,
          );
      }
    }
  }
  async function connect(op, profile, roomCode = "") {
    roomCode = roomCode.trim().toUpperCase();
    const key =
      (op === "join" && localStorage.getItem("cp-seat-" + roomCode)) ||
      newKey();
    await window.Account?.ready();
    const data = await request({ op, roomCode, key, profile });
    localStorage.setItem("cp-seat-" + data.roomCode, key);
    localStorage.setItem("cp-last", data.roomCode);
    document.getElementById("roomCodeInput").value = data.roomCode;
    session = { key };
    apply(session, data);
    session.timer = setTimeout(() => sync(session), 1000);
  }
  window.addEventListener("online", () => {
    if (session) sync(session);
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && session) sync(session);
  });
  return {
    create: (p) => connect("create", p),
    join: (id, p) => connect("join", p, id),
    sendReady: (ready) => sync(session, "ready", { ready }),
    start: () => sync(session, "start"),
    sendAction: (a) => {
      if (session) sync(session, a.type, { token: a.token });
    },
    leave: async () => {
      const s = session;
      if (s?.leaving) return;
      if (s) {
        clearTimeout(s.timer);
        s.leaving = true;
        while (s.busy) await new Promise((resolve) => setTimeout(resolve, 50));
        try {
          await request({ op: "leave", key: s.key, roomCode: s.roomCode });
        } catch {}
      }
      reset(s || {});
    },
    get host() {
      return session?.host;
    },
    get localIndex() {
      return session?.localIndex ?? 0;
    },
    get players() {
      return session?.players || [];
    },
    get roomCode() {
      return session?.roomCode;
    },
    get started() {
      return !!session?.game;
    },
  };
})();
