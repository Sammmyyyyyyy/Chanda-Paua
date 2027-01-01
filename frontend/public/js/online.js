/* Small peer-to-peer room layer. The host owns the board state; other peers send turn actions. */
"use strict";
const Online = (() => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let peer = null,
    connections = new Map(),
    hostConn = null,
    host = false,
    localIndex = 0,
    roomCode = "",
    roster = [],
    started = false;
  const status = (text) => window.MenuUI?.networkStatus(text);
  const publishLobby = () => {
    const payload = {
      type: "lobby",
      roomCode,
      players: roster,
      started,
      hostPeer: peer?.id,
    };
    for (const c of connections.values()) if (c.open) c.send(payload);
    window.MenuUI?.renderLobby({
      roomCode,
      players: roster,
      started,
      host,
      localIndex,
    });
  };
  function teardown() {
    host = false;
    for (const c of connections.values())
      try {
        c.close();
      } catch {}
    connections.clear();
    if (hostConn) {
      let old = hostConn;
      hostConn = null;
      old.close();
    }
    if (peer) {
      peer.destroy();
      peer = null;
    }
    host = false;
    started = false;
    roster = [];
    localIndex = 0;
    roomCode = "";
  }
  function makePeer(id) {
    return new Promise((resolve, reject) => {
      let p = new Peer(id, { debug: 0 });
      let timer = setTimeout(() => {
        p.destroy();
        reject(Error("Connection timed out. Try again."));
      }, 12000);
      p.once("open", () => {
        clearTimeout(timer);
        resolve(p);
      });
      p.once("error", (e) => {
        clearTimeout(timer);
        reject(e);
      });
    });
  }
  function connectHandlers(p) {
    p.on("connection", (c) => {
      if (!host) return;
      c.on("data", (m) => {
        if (m?.type === "hello") {
          if (c.__slot !== undefined) return;
          if (started) {
            c.send({ type: "reject", reason: "Match already started." });
            return;
          }
          if (roster.filter(Boolean).length >= 4) {
            c.send({
              type: "reject",
              reason: "This room already has four players.",
            });
            c.close();
            return;
          }
          let slot = roster.findIndex((x, i) => i > 0 && !x);
          if (slot < 0) slot = roster.length;
          roster[slot] = {
            name: String(m.profile?.name || "Player").slice(0, 20),
            avatar: /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]{1,30000}$/.test(
              m.profile?.avatar,
            )
              ? m.profile.avatar
              : "",
            ready: false,
            peer: c.peer,
          };
          connections.set(c.peer, c);
          c.__slot = slot;
          c.send({
            type: "welcome",
            roomCode,
            localIndex: slot,
            players: roster,
            started,
          });
          publishLobby();
        } else if (
          m?.type === "ready" &&
          Number.isInteger(c.__slot) &&
          !started
        ) {
          roster[c.__slot].ready = !!m.ready;
          publishLobby();
        } else if (
          m?.type === "action" &&
          started &&
          Number.isInteger(c.__slot) &&
          window.GameNet
        ) {
          window.GameNet.hostAction(c.__slot, m.action);
        }
      });
      c.on("close", () => {
        if (
          host &&
          connections.get(c.peer) === c &&
          Number.isInteger(c.__slot)
        ) {
          roster[c.__slot] = null;
          connections.delete(c.peer);
          while (roster.length > 1 && roster.at(-1) == null) roster.pop();
          if (started) window.GameNet?.dropSlot(c.__slot);
          publishLobby();
        } else connections.delete(c.peer);
      });
      c.on("error", () => {});
    });
  }
  async function create(profile) {
    teardown();
    status("Creating room…");
    for (let tries = 0; tries < 5; tries++) {
      roomCode = Array.from(
        { length: 6 },
        () => alphabet[Math.floor(Math.random() * alphabet.length)],
      ).join("");
      try {
        peer = await makePeer("cp" + roomCode);
        host = true;
        localIndex = 0;
        roster = [
          {
            name: profile.name,
            avatar: profile.avatar || "",
            ready: true,
            peer: peer.id,
          },
        ];
        connectHandlers(peer);
        publishLobby();
        status("Room ready");
        return { roomCode };
      } catch (e) {
        if (peer) {
          peer.destroy();
          peer = null;
        }
        if (
          !/unavailable|taken|ID-TAKEN|unavailable/i.test(
            String(e.type || e.message),
          )
        )
          throw e;
      }
    }
    throw Error("Could not reserve a room code. Please try again.");
  }
  async function join(code, profile) {
    teardown();
    roomCode = String(code)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
    if (roomCode.length !== 6)
      throw Error("Enter the six-character room code.");
    status("Connecting…");
    peer = await makePeer();
    let c = peer.connect("cp" + roomCode, { reliable: true });
    hostConn = c;
    return new Promise((resolve, reject) => {
      let timer = setTimeout(() => {
        teardown();
        reject(Error("Room not found or host is offline."));
      }, 12000);
      c.on("open", () => c.send({ type: "hello", profile }));
      c.on("data", (m) => {
        if (m?.type === "reject") {
          clearTimeout(timer);
          teardown();
          reject(Error(m.reason));
          return;
        }
        if (m?.type === "welcome") {
          clearTimeout(timer);
          host = false;
          localIndex = m.localIndex;
          roster = m.players;
          started = m.started;
          connectHandlers(peer);
          window.MenuUI?.renderLobby({
            roomCode,
            players: roster,
            started,
            host,
            localIndex,
          });
          resolve({ roomCode });
        } else if (m?.type === "lobby") {
          roster = m.players;
          started = m.started;
          window.MenuUI?.renderLobby({
            roomCode: m.roomCode,
            players: roster,
            started,
            host,
            localIndex,
          });
        } else if (m?.type === "snapshot" && window.GameNet) {
          window.GameNet.applySnapshot(m.state);
        }
      });
      c.on("error", (e) => {
        clearTimeout(timer);
        teardown();
        reject(Error("Could not connect to that room."));
      });
      c.on("close", () => {
        status("Host disconnected.");
        if (c === hostConn) {
          hostConn = null;
          teardown();
          window.MenuUI?.showHome();
          alert("Host disconnected. The room has closed.");
        }
      });
    });
  }
  function sendReady(value) {
    if (host) {
      roster[0].ready = value;
      publishLobby();
    } else hostConn?.send({ type: "ready", ready: value });
  }
  function start() {
    if (
      !host ||
      started ||
      roster.filter(Boolean).length < 2 ||
      roster.filter(Boolean).some((p) => !p.ready)
    )
      return false;
    started = true;
    publishLobby();
    window.GameNet?.startOnline(roster);
    return true;
  }
  function sendAction(action) {
    if (host) window.GameNet?.hostAction(localIndex, action);
    else hostConn?.send({ type: "action", action });
  }
  function broadcast(state) {
    if (!host || !started) return;
    for (const c of connections.values())
      if (c.open) c.send({ type: "snapshot", state });
  }
  function leave() {
    teardown();
    window.MenuUI?.showHome();
  }
  return {
    create,
    join,
    sendReady,
    start,
    sendAction,
    broadcast,
    leave,
    get host() {
      return host;
    },
    get started() {
      return started;
    },
    get localIndex() {
      return localIndex;
    },
    get players() {
      return roster;
    },
    get roomCode() {
      return roomCode;
    },
  };
})();
