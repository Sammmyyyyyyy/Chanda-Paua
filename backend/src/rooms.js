import { randomInt, createHash } from "node:crypto";
export const ttl = 86400;
const offline = 15000,
  reserve = 120000;
const digest = (s) => createHash("sha256").update(s).digest("hex");
export const code = () =>
  Array.from(
    { length: 6 },
    () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)],
  ).join("");
export function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
const path = [
  [0, 2],
  [1, 2],
  [2, 2],
  [2, 1],
  [2, 0],
  [2, -1],
  [2, -2],
  [1, -2],
  [0, -2],
  [-1, -2],
  [-2, -2],
  [-2, -1],
  [-2, 0],
  [-2, 1],
  [-2, 2],
  [-1, 2],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [0, 0],
];
function cell(i, n) {
  let [x, z] = path[n];
  while (i-- > 0) [x, z] = [z, -x];
  return [x, z];
}
const legal = (g) =>
  g.board[g.turn]
    .map((n, i) => (n + g.score <= 24 ? i : -1))
    .filter((i) => i >= 0);
function phase(g, name, now, delay = 0) {
  g.phase = name;
  g.at = now;
  g.due = now + delay;
}
function roll(g, now) {
  const faces = Array.from({ length: 4 }, () => !!randomInt(2));
  const n = faces.filter(Boolean).length;
  g.score = n === 4 ? 8 : n || 4;
  g.sticks = { owner: g.turn, faces };
  phase(g, "toss", now, 1380);
}
function move(g, i, now) {
  g.token = i;
  phase(g, "move", now, g.score * 170 + 100);
}
function finish(g, now) {
  const row = g.board[g.turn],
    end = (row[g.token] += g.score);
  const [x, z] = cell(g.turn, end);
  let cut = false;
  if (!((x === 0 && z % 2 === 0) || (z === 0 && x % 2 === 0))) {
    g.board.forEach((other, j) => {
      if (j !== g.turn)
        other.forEach((n, k) => {
          const [a, b] = cell(j, n);
          if (x === a && z === b) {
            other[k] = 0;
            cut = true;
          }
        });
    });
  }
  if (row.every((n) => n === 24)) {
    g.winner = g.turn;
    phase(g, "win", now);
    return;
  }
  g.cut = cut;
  phase(g, "wait", now, 620);
}
function advance(r, now) {
  const g = r.game;
  if (!g || g.winner !== null || r.host < 0 || now < g.due) return false;
  const p = r.players[g.turn];
  switch (g.phase) {
    case "toss":
      phase(g, legal(g).length ? "choose" : "wait", now, 700);
      break;
    case "move":
      finish(g, now);
      break;
    case "wait":
      if (!g.cut && ![4, 8].includes(g.score)) g.turn = (g.turn + 1) % 4;
      g.score = 0;
      g.cut = false;
      phase(g, "roll", now, 750);
      break;
    default:
      if (p && (p.connected || now - p.seen < 45000)) return false;
      if (g.phase === "roll") roll(g, now);
      else {
        const opts = legal(g);
        move(g, opts[randomInt(opts.length)], now);
      }
  }
  return true;
}
export function update(r, b, now = Date.now(), account = null) {
  const { op, key } = b;
  check(
    typeof key === "string" && /^[a-f0-9]{64}$/.test(key),
    "Invalid seat key",
  );
  const hash = digest(key);
  const owner = account?.id || null;
  // Only an explicit join can move a seat to another device.
  let i = owner ? r.players.findIndex((p) => p?.owner === owner) : -1;
  if (i >= 0 && op !== "join")
    check(
      r.players[i].hash === hash,
      "Your seat is active on another device.",
      403,
    );
  if (i < 0) i = r.players.findIndex((p) => p?.hash === hash && !p.owner);
  let changed = false;
  for (const [j, p] of r.players.entries()) {
    if (!p) continue;
    if (p.connected && now - p.seen >= offline) {
      p.connected = false;
      p.ready = false;
      changed = true;
    }
    if (!r.game && !p.connected && now - p.seen > reserve) {
      r.players[j] = null;
      changed = true;
      if (i === j) i = -1;
    }
  }
  function elect() {
    if (!r.players[r.host]?.connected) {
      const next = r.players.findIndex((p) => p?.connected);
      if (next !== r.host) {
        r.host = next;
        changed = true;
      }
    }
    if (r.host >= 0) r.players[r.host].ready = true;
  }
  elect();
  if (i < 0 && ["join", "create"].includes(op)) {
    check(
      !r.game,
      "Match in progress. Use the original Google account or guest browser.",
      403,
    );
    i = r.players.indexOf(null);
    check(i >= 0, "All seats taken or reserved.", 409);
    const avatar = b.profile?.avatar;
    r.players[i] = {
      hash,
      owner,
      name:
        String(b.profile?.name || "Player")
          .trim()
          .slice(0, 20) || "Player",
      avatar:
        typeof avatar === "string" &&
        /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]{1,30000}$/.test(avatar)
          ? avatar
          : "",
      ready: false,
    };
    changed = true;
  }
  check(i >= 0, "Seat expired. Join the room again.", 403);
  const me = r.players[i];
  if (owner && op === "join") {
    me.owner = owner;
    me.hash = hash;
    me.name = b.profile.name;
    me.avatar = b.profile.avatar;
    changed = true;
  }
  if (op === "leave") {
    if (r.game) {
      me.connected = false;
      me.ready = false;
      me.seen = now;
    } else r.players[i] = null;
    changed = true;
  } else {
    if (!me.connected) changed = true;
    me.connected = true;
    if (!me.seen || now - me.seen >= 4000 || op === "join") me.seen = now;
  }
  elect();
  if (advance(r, now)) changed = true;
  const g = r.game;
  if (op === "ready" && !g && i !== r.host) {
    me.ready = !!b.ready;
    changed = true;
  }
  if (op === "start" && !g) {
    check(
      i === r.host &&
        r.players.filter(Boolean).length >= 2 &&
        r.players.every((p) => !p || (p.connected && p.ready)),
      "Wait for all players to be ready.",
      409,
    );
    r.game = {
      board: Array.from({ length: 4 }, () => [0, 0, 0, 0]),
      turn: 0,
      score: 0,
      winner: null,
    };
    phase(r.game, "roll", now);
    changed = true;
  }
  if (op === "again" && g?.phase === "win" && i === r.host) {
    r.game = null;
    r.players.forEach((p, j) => {
      if (p) p.ready = i === j;
    });
    changed = true;
  }
  if (g && b.rev === r.rev && i === g.turn && !changed) {
    if (op === "throw" && g.phase === "roll") {
      roll(g, now);
      changed = true;
    }
    if (op === "move" && g.phase === "choose" && legal(g).includes(b.token)) {
      move(g, b.token, now);
      changed = true;
    }
  }
  if (changed) r.rev++;
  if (op === "poll" && b.rev === r.rev) return { rev: r.rev };
  return {
    rev: r.rev,
    localIndex: i,
    hostIndex: r.host,
    players: r.players.map(
      (p) =>
        p && {
          name: p.name,
          avatar: p.avatar,
          ready: p.ready,
          connected: p.connected,
        },
    ),
    game: r.game && { ...r.game, elapsed: now - r.game.at },
  };
}
