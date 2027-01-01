"use strict";
const $ = (id) => document.getElementById(id),
  C = $("world");
let R;
try {
  R = new Renderer(C);
} catch (e) {
  console.warn("Using software 3D renderer:", e.message);
  try {
    R = new SoftwareRenderer(C);
  } catch (err) {
    console.error(err);
    $("fallback").hidden = false;
    throw err;
  }
}
const mesh = {
  box: R.mesh(cubeData()),
  sphere: R.mesh(R.software ? sphereData(12, 8) : sphereData()),
  small: R.mesh(R.software ? sphereData(9, 6) : sphereData(12, 8)),
  cyl: R.mesh(cylinderData(R.software ? 12 : 22)),
  cone: R.mesh(cylinderData(16, 0.58, 1)),
  ring: R.mesh(
    R.software ? torusData(2 * Math.PI, 0.7, 0.22, 18, 7) : torusData(),
  ),
  bangle: R.mesh(
    torusData(
      Math.PI * 1.43,
      0.73,
      0.22,
      R.software ? 14 : 23,
      R.software ? 6 : 8,
    ),
  ),
  plane: R.mesh(planeData()),
};
const [darkStick, whiteStick] = stickData();
mesh.stickDark = R.mesh(darkStick);
mesh.stickWhite = R.mesh(whiteStick);
const staticScene = [],
  shadows = [],
  characters = [],
  stickObjs = [];
const PI = Math.PI,
  TAU = PI * 2,
  clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  mix = (a, b, t) => a + (b - a) * t;
function item(m, p, s, color, mat = 0, r = [0, 0, 0], alpha = 1) {
  return {
    mesh: typeof m === "string" ? mesh[m] : m,
    model: M4.model(p, s, r),
    color: rgb(color),
    mat,
    alpha,
  };
}
function put(m, p, s, c, mat = 0, r = [0, 0, 0]) {
  let o = item(m, p, s, c, mat, r);
  staticScene.push(o);
  return o;
}
function shadow(x, z, sx, sz, a = 0.27) {
  shadows.push(
    item("plane", [x, 0.014, z], [sx, 1, sz], "#362e21", 5, [0, 0, 0], a),
  );
}
function B(x, y, z, w, h, d, c, mat = 0, ry = 0) {
  return put("box", [x, y, z], [w, h, d], c, mat, [0, ry, 0]);
}
function S(x, y, z, sx, sy, sz, c, mat = 0) {
  return put("sphere", [x, y, z], [sx, sy, sz], c, mat);
}
let seed = 92319;
function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const rr = (a, b) => mix(a, b, rand());
// Courtyard: burnished earth with dung-plaster, painted mud walls, timber, roof and village objects.
B(0, -0.125, 0, 30, 0.24, 30, "#786849", 1);
B(0, -0.01, 0, 14, 0.018, 14, "#82784e", 1);
B(0, 0.015, -6.48, 14, 0.09, 0.55, "#9e7950", 2);
B(0, 1.52, -7, 14, 3.05, 0.48, "#ba9565", 2);
B(0, 0.32, -6.74, 13.95, 0.65, 0.025, "#8c593e", 2);
B(-7, 1.05, -1.2, 0.45, 2.1, 12, "#b79b70", 2);
B(-6.76, 0.31, -1.2, 0.025, 0.62, 12, "#805638", 2);
B(7, 0.89, -1.4, 0.45, 1.78, 11.5, "#ba9970", 2);
B(6.77, 0.28, -1.4, 0.025, 0.56, 11.45, "#8d613e", 2);
// roofline, exposed rough rafters and clay tiles.
B(0, 3.14, -7, 14.4, 0.17, 0.83, "#5b4130", 3);
B(0, 3.24, -7.05, 14.65, 0.19, 1.2, "#874a35", 2);
for (let j = 0; j < 33; j++) {
  let x = -7.05 + j * 0.44;
  B(x, 3.31, -6.78, 0.4, 0.1, 0.94, j % 3 === 0 ? "#a15a3b" : "#94513a", 2);
  if (j % 3 === 0) B(x, 3.03, -6.44, 0.17, 0.15, 0.74, "#5d432d", 3);
}
B(-6.95, 2.15, -1.2, 0.68, 0.15, 12.2, "#87563a", 2);
B(6.96, 1.82, -1.4, 0.69, 0.14, 11.75, "#956344", 2);
// Back door and uneven wooden shutter.
B(1.5, 1.21, -6.717, 1.62, 2.4, 0.045, "#4b3d2a", 3);
B(0.63, 1.33, -6.66, 0.18, 2.56, 0.17, "#734c31", 3);
B(2.37, 1.33, -6.66, 0.18, 2.56, 0.17, "#734c31", 3);
B(1.5, 2.62, -6.65, 1.94, 0.22, 0.19, "#734c31", 3);
for (let i = 0; i < 6; i++) {
  B(
    0.86 + i * 0.255,
    1.19,
    -6.635,
    0.236,
    2.37,
    0.08,
    i % 2 ? "#685237" : "#735736",
    3,
  );
}
B(1.5, 0.47, -6.59, 1.45, 0.105, 0.07, "#4d3c2c", 3);
B(1.5, 1.9, -6.59, 1.45, 0.105, 0.07, "#4d3c2c", 3);
S(1.3, 1.14, -6.52, 0.06, 0.06, 0.055, "#cba36a");
S(1.72, 1.14, -6.52, 0.06, 0.06, 0.055, "#cba36a");
B(1.5, 0.08, -6.45, 2.05, 0.16, 0.54, "#9d7650", 2);
// Jali window and relief frame.
B(-3.6, 1.65, -6.71, 1.38, 1.15, 0.045, "#5a4732", 3);
for (let i = 0; i < 5; i++)
  B(-4.11 + i * 0.255, 1.65, -6.64, 0.075, 1.03, 0.11, "#936743", 3);
for (let i = 0; i < 3; i++)
  B(-3.6, 1.27 + i * 0.38, -6.62, 1.4, 0.075, 0.14, "#9a6b43", 3);
B(-3.6, 2.26, -6.63, 1.58, 0.14, 0.2, "#d0ae83", 2);
B(-3.6, 1.03, -6.62, 1.58, 0.15, 0.2, "#d0ae83", 2);
B(-4.32, 1.65, -6.63, 0.13, 1.23, 0.2, "#d0ae83", 2);
B(-2.88, 1.65, -6.63, 0.13, 1.23, 0.2, "#d0ae83", 2);
// Painted wall bands and small geometric mandana patterns.
for (let i = 0; i < 12; i++) {
  let x = -6.4 + i * 1.08;
  if (x > 0.3 && x < 2.6) continue;
  B(x, 0.62, -6.714, 0.54, 0.045, 0.015, "#e1cfaa", 4);
  put("box", [x, 0.81, -6.705], [0.28, 0.28, 0.015], "#ddc6a4", 4, [
    0,
    0,
    PI / 4,
  ]);
  put("box", [x, 0.81, -6.692], [0.17, 0.17, 0.02], "#a46544", 2, [
    0,
    0,
    PI / 4,
  ]);
}
// Handcrafted props.
function pot(x, z, scale = 1, c = "#ad603f") {
  shadow(x, z, scale * 1.5, scale * 1.2, 0.24);
  put(
    "sphere",
    [x, 0.47 * scale, z],
    [0.42 * scale, 0.47 * scale, 0.42 * scale],
    c,
    2,
  );
  put(
    "cyl",
    [x, 0.76 * scale, z],
    [0.22 * scale, 0.19 * scale, 0.22 * scale],
    c,
    2,
  );
  put(
    "ring",
    [x, 0.86 * scale, z],
    [0.3 * scale, 0.18 * scale, 0.3 * scale],
    "#b97e4f",
    2,
  );
  put(
    "cyl",
    [x, 0.847 * scale, z],
    [0.18 * scale, 0.01, 0.18 * scale],
    "#403728",
  );
  for (let i = 0; i < 2; i++)
    put(
      "ring",
      [x, (0.35 + i * 0.11) * scale, z],
      [0.46 * scale, 0.065 * scale, 0.46 * scale],
      "#75462f",
      2,
    );
}
pot(4.85, -5.98, 1.27);
pot(5.7, -5.88, 0.83, "#946346");
pot(-5.64, -5.04, 0.87);
pot(6, -1.9, 0.62, "#a76c3b");
// Charpai: frame, woven string, legs.
const cx = -4.56,
  cz = -4.5;
shadow(cx, cz, 3, 1.8, 0.32);
for (let dx of [-1.25, 1.25])
  for (let dz of [-0.62, 0.62]) {
    put("cyl", [cx + dx, 0.35, cz + dz], [0.1, 0.7, 0.1], "#70472d", 3);
    S(cx + dx, 0.66, cz + dz, 0.12, 0.12, 0.12, "#91643e", 3);
  }
B(cx, 0.65, cz - 0.62, 2.6, 0.11, 0.115, "#82532e", 3);
B(cx, 0.65, cz + 0.62, 2.6, 0.11, 0.115, "#82532e", 3);
B(cx - 1.25, 0.65, cz, 0.11, 0.11, 1.28, "#82532e", 3);
B(cx + 1.25, 0.65, cz, 0.11, 0.11, 1.28, "#82532e", 3);
for (let i = 0; i < 32; i++)
  B(
    cx - 1.19 + i * 0.076,
    0.68,
    cz,
    0.038,
    0.025,
    1.22,
    i % 2 ? "#a99162" : "#c2aa77",
    2,
  );
for (let j = 0; j < 13; j++)
  B(
    cx,
    0.704,
    cz - 0.56 + j * 0.09,
    2.45,
    0.019,
    0.027,
    j % 2 ? "#826f4f" : "#b0a077",
    2,
  );
put(
  "box",
  [cx - 0.77, 0.78, cz - 0.08],
  [0.62, 0.18, 0.74],
  "#9f613e",
  6,
  [0, 0.08, 0],
);
// Tulsi planter, branches and leaf clusters.
function branch(a, b, rad, c) {
  let d = V3.sub(b, a),
    len = Math.hypot(...d),
    y = V3.unit(d),
    x = V3.unit(V3.cross(Math.abs(y[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], y)),
    z = V3.cross(x, y);
  let m = [
    x[0] * rad,
    x[1] * rad,
    x[2] * rad,
    0,
    y[0] * len,
    y[1] * len,
    y[2] * len,
    0,
    z[0] * rad,
    z[1] * rad,
    z[2] * rad,
    0,
    ...a.map((n, i) => (n + b[i]) / 2),
    1,
  ];
  staticScene.push({ mesh: mesh.cyl, model: m, color: rgb(c), mat: 3 });
}
B(5.45, 0.2, -3.68, 1.25, 0.4, 1.22, "#aa7950", 2);
B(5.45, 0.51, -3.68, 0.92, 0.25, 0.91, "#be8a58", 2);
B(5.45, 0.66, -3.68, 0.75, 0.06, 0.74, "#5b5034", 1);
branch([5.45, 0.68, -3.68], [5.45, 1.43, -3.68], 0.043, "#6e5940");
for (let i = 0; i < 20; i++) {
  let a = rr(0, TAU),
    r = rr(0.17, 0.48),
    y = rr(0.95, 1.63);
  branch(
    [5.45, 0.9, -3.68],
    [5.45 + Math.cos(a) * r, y, -3.68 + Math.sin(a) * r],
    0.018,
    "#695e35",
  );
  put(
    "small",
    [5.45 + Math.cos(a) * r, y, -3.68 + Math.sin(a) * r],
    [0.16, 0.075, 0.15],
    ["#536b35", "#6e813a", "#80964e"][i % 3],
    0,
    [rr(-0.6, 0.6), a, rr(-0.9, 0.9)],
  );
}
// Large trees behind walls give the visible courtyard depth.
for (const [tx, tz] of [
  [-8, -7.2],
  [7.9, -7.6],
  [5.3, -9.6],
]) {
  branch([tx, 0, tz], [tx - 0.15, 4.6, tz], 0.28, "#6e533a");
  for (let i = 0; i < 6; i++) {
    let a = rr(0, TAU),
      r = rr(1.1, 2.3),
      y = rr(4, 5.2);
    branch(
      [tx, 2.5, tz],
      [tx + Math.cos(a) * r, y, tz + Math.sin(a) * r],
      0.11,
      "#6e533a",
    );
    S(
      tx + Math.cos(a) * r,
      y,
      tz + Math.sin(a) * r,
      rr(0.9, 1.55),
      rr(0.7, 1.1),
      rr(0.8, 1.5),
      ["#596d3b", "#687d40", "#84914f"][i % 3],
    );
  }
}
for (let i = 0; i < 55; i++) {
  let x = rr(-6.5, 6.5),
    z = rr(-6.25, 6.25);
  if (Math.abs(x) < 4.7 && Math.abs(z) < 4.7) continue;
  put(
    "small",
    [x, 0.03, z],
    [rr(0.03, 0.09), rr(0.015, 0.035), rr(0.035, 0.09)],
    ["#95805b", "#6e654c", "#ad986d"][i % 3],
    1,
  );
}
// A hand-drawn chalk grid follows the traditional 5 by 5 arrangement.
const chalk = [];
function line(x1, z1, x2, z2, width = 0.033) {
  let dx = x2 - x1,
    dz = z2 - z1,
    len = Math.hypot(dx, dz),
    nx = -dz / len,
    nz = dx / len;
  let N = Math.ceil(len / 0.15);
  for (let i = 0; i < N; i++) {
    let a = i / N,
      b = (i + 1) / N,
      ja = rr(-0.008, 0.008),
      jb = rr(-0.008, 0.008),
      w = (width * rr(0.73, 1.28)) / 2;
    let p = [x1 + dx * a + nx * (ja - w), 0.022, z1 + dz * a + nz * (ja - w)],
      q = [x1 + dx * a + nx * (ja + w), 0.022, z1 + dz * a + nz * (ja + w)],
      r = [x1 + dx * b + nx * (jb + w), 0.022, z1 + dz * b + nz * (jb + w)],
      s = [x1 + dx * b + nx * (jb - w), 0.022, z1 + dz * b + nz * (jb - w)];
    quad(chalk, p, q, r, s, [0, 1, 0]);
  }
}
for (let i = 0; i <= 5; i++) {
  let t = -2.5 + i;
  line(t, -2.5, t, 2.5, i === 0 || i === 5 ? 0.043 : 0.031);
  line(-2.5, t, 2.5, t, i === 0 || i === 5 ? 0.043 : 0.031);
}
const safe = [
  [0, 2],
  [2, 0],
  [0, -2],
  [-2, 0],
  [0, 0],
];
for (let [x, z] of safe) {
  line(x - 0.33, z - 0.33, x + 0.33, z + 0.33, 0.035);
  line(x - 0.33, z + 0.33, x + 0.33, z - 0.33, 0.035);
}
staticScene.push({
  mesh: R.mesh(chalk),
  model: M4.id(),
  color: rgb("#e7dfc4"),
  mat: 4,
});
// Faint chalk specks and central hand-drawn ring.
const flecks = [];
for (let i = 0; i < 160; i++) {
  let k = Math.floor(rr(0, 6)),
    t = -2.5 + k + rr(-0.06, 0.06),
    s = rr(-2.5, 2.5),
    x = i % 2 ? t : s,
    z = i % 2 ? s : t,
    sz = rr(0.006, 0.017);
  tri(
    flecks,
    [x, 0.024, z],
    [x + sz, 0.024, z + 0.003],
    [x, 0.024, z + sz],
    [0, 1, 0],
  );
}
staticScene.push({
  mesh: R.mesh(flecks),
  model: M4.id(),
  color: rgb("#c8bd9d"),
  mat: 4,
});
// Original hand-sculpted stylized human figures, sitting cross-legged.
const PINFO = [
  {
    name: "You",
    bot: "Bangles",
    color: "#c75e43",
    shirt: "#ba5845",
    pants: "#a5865c",
    skin: "#b98057",
    icon: "◔",
    seat: [0, 4.25],
    rot: PI,
    token: "bangle",
  },
  {
    name: "Mohan",
    bot: "Peanuts",
    color: "#dfb66c",
    shirt: "#c9a354",
    pants: "#766f4f",
    skin: "#b78154",
    icon: "✿",
    seat: [4.22, 0],
    rot: -PI / 2,
    token: "peanut",
  },
  {
    name: "Gauri",
    bot: "Seeds",
    color: "#9cae75",
    shirt: "#6f8b57",
    pants: "#a56f4e",
    skin: "#b17a51",
    icon: "●",
    seat: [0, -4.22],
    rot: 0,
    token: "seed",
  },
  {
    name: "Bansi",
    bot: "Shells",
    color: "#efe1c4",
    shirt: "#6f8e8a",
    pants: "#776d54",
    skin: "#c28e65",
    icon: "◒",
    seat: [-4.22, 0],
    rot: PI / 2,
    token: "shell",
  },
];
function charPart(parts, m, p, s, c, mat = 0, rot = [0, 0, 0]) {
  let o = item(m, p, s, c, mat, rot);
  parts.push(o);
  return o;
}
function limb(parts, a, b, rad, c, mat = 6, radZ = rad) {
  let dir = V3.sub(b, a),
    l = Math.hypot(...dir),
    y = V3.unit(dir),
    x = V3.unit(V3.cross(Math.abs(y[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], y)),
    z = V3.cross(x, y),
    p = a.map((n, i) => (n + b[i]) / 2);
  parts.push({
    mesh: mesh.sphere,
    color: rgb(c),
    mat,
    model: [
      x[0] * rad,
      x[1] * rad,
      x[2] * rad,
      0,
      y[0] * (l / 2 + rad * 0.3),
      y[1] * (l / 2 + rad * 0.3),
      y[2] * (l / 2 + rad * 0.3),
      0,
      z[0] * radZ,
      z[1] * radZ,
      z[2] * radZ,
      0,
      ...p,
      1,
    ],
  });
}
function makeChar(p, index) {
  let a = [],
    e = (m, pos, size, c, mat = 0, r = [0, 0, 0]) =>
      charPart(a, m, pos, size, c, mat, r);
  let sk = p.skin,
    sh = p.shirt,
    pa = p.pants;
  shadow(p.seat[0], p.seat[1], 2.3, 1.9, 0.41);
  // Woven little sitting mat.
  let root = M4.mul(M4.t(p.seat[0], 0.04, p.seat[1]), M4.y(p.rot));
  let mat = item("box", [0, -0.01, 0.12], [1.7, 0.025, 1.48], "#a88b57", 2);
  mat.model = M4.mul(root, mat.model);
  staticScene.push(mat);
  for (let i = 0; i < 8; i++) {
    let l = item(
      "box",
      [0, 0.008, -0.55 + i * 0.19],
      [1.64, 0.014, 0.028],
      i % 2 ? "#826b46" : "#c3a475",
      2,
    );
    l.model = M4.mul(root, l.model);
    staticScene.push(l);
  }
  // Legs folded in front.
  e("sphere", [0, 0.34, -0.04], [0.44, 0.25, 0.32], pa, 6);
  limb(a, [-0.2, 0.4, -0.04], [-0.68, 0.21, 0.35], 0.23, pa);
  limb(a, [0.2, 0.4, -0.04], [0.68, 0.21, 0.35], 0.23, pa);
  limb(a, [-0.69, 0.21, 0.35], [0.12, 0.15, 0.51], 0.17, pa);
  limb(a, [0.69, 0.21, 0.35], [-0.12, 0.17, 0.68], 0.17, pa);
  e(
    "sphere",
    [0.17, 0.13, 0.53],
    [0.23, 0.115, 0.13],
    sk,
    0,
    [0, -0.15, -0.12],
  );
  e("sphere", [-0.17, 0.14, 0.68], [0.23, 0.115, 0.13], sk, 0, [0, 0.17, 0.12]);
  // Torso and neck.
  e("sphere", [0, 0.8, -0.05], [0.42, 0.5, 0.3], sh, 6, [0.1, 0, 0]);
  e("sphere", [0, 0.53, -0.02], [0.4, 0.19, 0.3], sh, 6);
  e("cyl", [0, 1.21, -0.035], [0.125, 0.25, 0.125], sk);
  e(
    "ring",
    [0, 1.18, -0.035],
    [0.22, 0.17, 0.2],
    index === 2 ? "#bd955a" : "#e0c79a",
    6,
  );
  // Arms and relaxed hands, pointing toward board.
  for (let side of [-1, 1]) {
    limb(a, [side * 0.32, 1.02, -0.045], [side * 0.51, 0.66, 0.17], 0.145, sh);
    e("sphere", [side * 0.51, 0.63, 0.19], [0.14, 0.135, 0.135], sk);
    limb(a, [side * 0.51, 0.64, 0.19], [side * 0.34, 0.32, 0.58], 0.105, sk, 0);
    e("sphere", [side * 0.31, 0.28, 0.63], [0.125, 0.08, 0.17], sk, 0, [
      0.22,
      0,
      side * 0.12,
    ]);
  }
  // Head, ears, face and separate hair.
  e("sphere", [0, 1.55, -0.005], [0.3, 0.36, 0.285], sk);
  e("sphere", [-0.286, 1.52, 0.01], [0.065, 0.105, 0.08], sk);
  e("sphere", [0.286, 1.52, 0.01], [0.065, 0.105, 0.08], sk);
  e(
    "sphere",
    [0, 1.72, -0.072],
    [0.308, 0.215, 0.275],
    index === 3 ? "#4a4237" : "#3d3027",
    6,
  );
  e(
    "sphere",
    [0, 1.54, -0.185],
    [0.28, 0.28, 0.12],
    index === 3 ? "#51473c" : "#3d3027",
    6,
  );
  if (index === 2) {
    e("sphere", [0, 1.66, -0.3], [0.21, 0.17, 0.15], "#3b2b24", 6);
    e("sphere", [0, 1.73, -0.3], [0.17, 0.14, 0.13], "#b19156", 6);
    e("sphere", [0, 1.655, 0.27], [0.026, 0.023, 0.012], "#953b2e");
  } else {
    e("sphere", [-0.16, 1.7, 0.117], [0.16, 0.12, 0.128], "#403027", 6);
    e("sphere", [0.1, 1.76, 0.109], [0.19, 0.09, 0.14], "#403027", 6);
  }
  for (let side of [-1, 1]) {
    e("sphere", [side * 0.105, 1.57, 0.251], [0.057, 0.035, 0.018], "#eae1c8");
    e("sphere", [side * 0.104, 1.568, 0.269], [0.024, 0.022, 0.012], "#342f24");
    e(
      "sphere",
      [side * 0.108, 1.625, 0.245],
      [0.074, 0.014, 0.023],
      "#453126",
      0,
      [0, 0, side * 0.06],
    );
  }
  e("sphere", [0, 1.5, 0.278], [0.058, 0.072, 0.061], sk);
  e("sphere", [0, 1.405, 0.246], [0.085, 0.017, 0.015], "#754933");
  if (index === 1 || index === 3) {
    e(
      "sphere",
      [-0.046, 1.443, 0.252],
      [0.068, 0.025, 0.024],
      "#4a3428",
      6,
      [0, 0, -0.1],
    );
    e(
      "sphere",
      [0.046, 1.443, 0.252],
      [0.068, 0.025, 0.024],
      "#4a3428",
      6,
      [0, 0, 0.1],
    );
  }
  if (index === 2) {
    for (let side of [-1, 1])
      e(
        "ring",
        [side * 0.3, 1.45, 0.045],
        [0.063, 0.063, 0.063],
        "#e0b567",
        0,
        [PI / 2, 0, 0],
      );
    e(
      "sphere",
      [0.23, 0.93, 0.19],
      [0.22, 0.33, 0.1],
      "#c18b4f",
      6,
      [0, 0, -0.55],
    );
  }
  if (index === 3) {
    e("sphere", [0, 1.83, -0.05], [0.29, 0.11, 0.29], "#b8ab8b", 6);
    e("ring", [0, 1.77, -0.04], [0.31, 0.11, 0.31], "#d1c29f", 6);
  }
  return { parts: a, root, info: p };
}
PINFO.forEach((p, i) => characters.push(makeChar(p, i)));
// Base spiral, rotated to match each player's own starting square.
const BASE = [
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
const paths = PINFO.map((_, i) =>
  BASE.map(([x, z]) => {
    for (let j = 0; j < i; j++) [x, z] = [z, -x];
    return [x, z];
  }),
);
const safeKey = new Set(safe.map((p) => p.join(","))),
  GOAL = 24;
let players,
  turn = 0,
  phase = "roll",
  score = 0,
  faces = null,
  mode = "bot",
  gameID = 0,
  moveAnim = null,
  toss = null,
  sticks = null,
  winner = null,
  selectedCam = 0,
  camYaw = 0,
  lookYaw = 0,
  lookPitch = 0,
  camPos = [0, 1.6, 4.1],
  camAt = [0, 1.6, 0],
  isDialogOpen = false,
  toastTimer,
  dragLook = null;
const els = {
  players: $("players"),
  labels: $("sceneLabels"),
  message: $("message"),
  roll: $("roll"),
  points: $("points"),
  turnText: $("turnText"),
  turnDot: $("turnDot"),
  instruction: $("instruction"),
  stickFaces: $("stickFaces"),
  choices: $("choices"),
};
const glyphs = ["◔", "✿", "●", "◒"];
const safeHtml = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function isHuman(p = turn) {
  return (
    mode === "local" ||
    (mode === "online"
      ? !!Online.players[p] && p === Online.localIndex
      : p === 0)
  );
}
function isBot(p = turn) {
  return mode === "bot"
    ? p !== 0
    : mode === "online"
      ? !Online.players[p]
      : false;
}
function later(fn, delay) {
  let id = gameID;
  setTimeout(() => {
    if (id === gameID) fn();
  }, delay);
}
function setup(newMode = mode) {
  gameID++;
  mode = newMode;
  players = PINFO.map((p, i) => {
    let online = mode === "online" ? Online.players[i] : null,
      isReal = !!online;
    return {
      ...p,
      name:
        mode === "local"
          ? i === 0
            ? "Player 1"
            : p.name
          : isReal
            ? online.name
            : mode === "online"
              ? ["Mohan", "Gauri", "Bansi"][Math.max(0, i - 1)]
              : i === 0
                ? "You"
                : p.name,
      avatar: online?.avatar || "",
      onlineHuman: isReal,
      tokens: Array.from({ length: 4 }, (_, j) => ({
        owner: i,
        i: j,
        progress: 0,
        display: [0, 0],
        key: i + "-" + j,
      })),
    };
  });
  turn = 0;
  phase = "roll";
  score = 0;
  faces = null;
  sticks = null;
  toss = null;
  moveAnim = null;
  winner = null;
  lookYaw = lookPitch = 0;
  selectedCam = 0;
  layoutTokens(true);
  toast(mode === "local" ? "Player 1 starts" : "Your game is ready");
  refresh();
}
function getCoord(t) {
  return paths[t.owner][t.progress];
}
function layoutTokens(init = false, exclusions = []) {
  let groups = {};
  for (let p of players)
    for (let t of p.tokens) {
      let key = getCoord(t).join(",");
      (groups[key] ??= []).push(t);
    }
  for (let g of Object.values(groups)) {
    let n = g.length,
      cols = Math.ceil(Math.sqrt(n)),
      rows = Math.ceil(n / cols),
      dist = Math.min(0.32, 0.77 / Math.max(cols, rows));
    for (let j = 0; j < n; j++) {
      let t = g[j],
        b = getCoord(t),
        x = b[0] + ((j % cols) - (cols - 1) / 2) * dist,
        z = b[1] + (Math.floor(j / cols) - (rows - 1) / 2) * dist;
      t.target = [x, z];
      if (init || !t.display) t.display = [x, z];
    }
  }
}
function legalMoves() {
  if (!players) return [];
  return players[turn].tokens.filter(
    (t) => t.progress < GOAL && t.progress + score <= GOAL,
  );
}
function countScore(a) {
  const n = a.filter(Boolean).length;
  return n === 4 ? 8 : n === 0 ? 4 : n;
}
function toast(msg) {
  els.message.textContent = msg;
  els.message.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.message.classList.remove("show"), 2600);
}
function refresh() {
  els.players.innerHTML = players
    .map(
      (p, i) =>
        `<div class="player ${i === turn ? "active" : ""}" style="--pc:${p.color}"><div class="avatar">${p.avatar ? `<img src="${safeHtml(p.avatar)}" alt="">` : glyphs[i]}</div><div><h3>${safeHtml(p.name)}${mode === "bot" && i > 0 ? " · CPU" : mode === "online" && !p.onlineHuman ? " · CPU" : ""}</h3><p>${safeHtml(p.bot)}</p><div class="pips" aria-label="${p.tokens.filter((t) => t.progress === GOAL).length} of 4 home">${p.tokens.map((t) => `<i class="${t.progress === GOAL ? "done" : ""}"></i>`).join("")}</div></div></div>`,
    )
    .join("");
  els.labels.innerHTML = players
    .map(
      (p, i) =>
        `<div id="label${i}" class="scene-label ${i === turn ? "active" : ""} ${i === 0 ? "self" : ""}" style="--pc:${p.color}">${safeHtml(p.name)}</div>`,
    )
    .join("");
  els.turnDot.style.background = players[turn].color;
  els.turnText.textContent =
    winner !== null
      ? "GAME OVER"
      : isHuman()
        ? mode === "local"
          ? players[turn].name.toUpperCase() + "'S TURN"
          : "YOUR TURN"
        : players[turn].name.toUpperCase() + "’S TURN";
  els.instruction.textContent =
    winner !== null
      ? players[winner].name + " wins!"
      : phase === "roll"
        ? isHuman()
          ? "Throw the four sticks"
          : players[turn].name + " is ready"
        : phase === "toss"
          ? "Sticks in the air…"
          : phase === "choose"
            ? isHuman()
              ? "Choose a goti to move"
              : "Choosing a goti…"
            : phase === "move"
              ? "Moving the goti…"
              : "Next turn…";
  els.points.textContent = faces && phase !== "toss" ? score : "—";
  els.stickFaces.innerHTML = Array.from(
    { length: 4 },
    (_, i) =>
      `<span class="face ${phase === "toss" ? "toss" : !faces ? "unknown" : faces[i] ? "white" : ""}" title="${!faces ? "Not thrown" : faces[i] ? "White face" : "Dark face"}"></span>`,
  ).join("");
  els.roll.disabled = phase !== "roll" || !isHuman() || isDialogOpen;
  if (winner !== null) {
    els.roll.disabled = mode === "online" && !Online.host;
    els.roll.querySelector("span").textContent = "Play again";
  } else
    els.roll.querySelector("span").textContent =
      phase === "toss" ? "Throwing…" : "Throw sticks";
  let opts = phase === "choose" && isHuman() ? legalMoves() : [];
  els.choices.classList.toggle("show", opts.length > 0);
  els.choices.innerHTML = opts
    .map(
      (t) =>
        `<button class="choice" data-i="${t.i}">Goti ${t.i + 1} · ${t.progress === 0 ? "safe start" : t.progress + " steps"}</button>`,
    )
    .join("");
  Online.broadcast({
    motion: moveAnim
      ? {
          i: moveAnim.token.i,
          route: moveAnim.route,
          duration: moveAnim.duration,
          elapsed: performance.now() - moveAnim.start,
        }
      : null,
    turn,
    phase,
    score,
    faces,
    winner,
    players: players.map((p) => ({
      name: p.name,
      avatar: p.avatar,
      onlineHuman: p.onlineHuman,
      tokens: p.tokens.map((t) => ({
        owner: t.owner,
        i: t.i,
        progress: t.progress,
        display: t.display,
        target: t.target,
      })),
    })),
    toss: toss
      ? {
          owner: toss.owner,
          elapsed: performance.now() - toss.start,
          arr: toss.arr,
        }
      : null,
    sticks: sticks ? { owner: sticks.owner, arr: sticks.arr } : null,
  });
}
function rotateXZ(x, z, p) {
  for (let i = 0; i < p; i++) [x, z] = [z, -x];
  return [x, z];
}
function throwSticks() {
  if (mode === "online" && !Online.host) {
    if (isHuman() && phase === "roll") Online.sendAction({ type: "throw" });
    return;
  }
  if (
    (isDialogOpen && mode !== "online") ||
    phase !== "roll" ||
    winner !== null
  )
    return;
  faces = Array.from({ length: 4 }, () => Math.random() < 0.5);
  score = countScore(faces);
  phase = "toss";
  let now = performance.now();
  toss = {
    start: now,
    owner: turn,
    arr: faces.map((white, i) => ({
      white,
      x0: (i - 1.5) * 0.11,
      dx: (i - 1.5) * 0.39 + (Math.random() - 0.5) * 0.1,
      z0: 3.82,
      dz: 3.02 + (Math.random() - 0.5) * 0.21,
      finalYaw: PI / 2 + (Math.random() - 0.5) * 0.45,
      spin: TAU * (2 + (i % 2)) + (white ? PI : 0),
      delay: i * 30,
    })),
  };
  sticks = null;
  window.MenuUI?.playThrowSound();
  refresh();
  later(() => {
    sticks = toss;
    toss = null;
    phase = "choose";
    refresh();
    toast(
      score === 8
        ? "Chanda! 8 steps · extra turn"
        : score === 4
          ? "Paua! 4 steps · extra turn"
          : score + " step" + (score === 1 ? "" : "s"),
    );
    let opts = legalMoves();
    if (!opts.length) {
      phase = "wait";
      refresh();
      toast("No legal move — exact finish required");
      later(() => endTurn(score === 4 || score === 8), 900);
    } else if (isBot()) {
      later(() => {
        if (phase === "choose") moveToken(pickBot(opts));
      }, 650);
    }
  }, 1380);
}
function pickBot(opts) {
  return opts.slice().sort((a, b) => rank(b) - rank(a))[0];
  function rank(t) {
    let dest = t.progress + score,
      key = paths[t.owner][dest].join(",");
    let cut =
      !safeKey.has(key) &&
      players.some(
        (p, i) =>
          i !== turn && p.tokens.some((q) => getCoord(q).join(",") === key),
      );
    return (
      (dest === GOAL ? 70 : 0) +
      (cut ? 90 : 0) +
      (safeKey.has(key) ? 12 : 0) +
      dest +
      Math.random() * 8
    );
  }
}
function moveToken(t) {
  if (phase !== "choose" || !t || !legalMoves().includes(t)) return;
  if (mode === "online" && !Online.host) {
    Online.sendAction({ type: "move", token: t.i });
    return;
  }
  phase = "move";
  const begin = t.progress,
    end = begin + score,
    route = [t.display.slice(), ...paths[turn].slice(begin + 1, end + 1)],
    duration = score * 170 + 100;
  moveAnim = { token: t, route, start: performance.now(), duration };
  refresh();
  later(() => {
    t.progress = end;
    moveAnim = null;
    let captured = false,
      key = getCoord(t).join(",");
    if (!safeKey.has(key)) {
      for (let [i, p] of players.entries())
        if (i !== turn)
          for (let other of p.tokens)
            if (other.progress !== GOAL && getCoord(other).join(",") === key) {
              other.progress = 0;
              captured = true;
            }
    }
    layoutTokens();
    if (captured) toast("Goti cut! Extra turn");
    else if (end === GOAL) toast("Goti reached home!");
    if (players[turn].tokens.every((q) => q.progress === GOAL)) {
      winner = turn;
      phase = "win";
      refresh();
      later(() => openWin(), 450);
      return;
    }
    phase = "wait";
    refresh();
    later(() => endTurn(captured || score === 4 || score === 8), 620);
  }, duration);
}
function endTurn(extra) {
  if (mode === "local") lookYaw = lookPitch = 0;
  if (winner !== null) return;
  if (!extra) turn = (turn + 1) % 4;
  phase = "roll";
  score = 0;
  faces = null;
  refresh();
  if (extra) toast(players[turn].name + " gets another throw");
  if (isBot()) later(() => throwSticks(), 750);
}
function openWin() {
  openDialog(
    `<h2>${players[winner].name === "You" ? "You won!" : safeHtml(players[winner].name) + " wins!"}</h2><p>All four gotiyan reached the centre. Well played!</p><button class="roll" id="again">Play again</button>`,
  );
  $("again").onclick = () => {
    closeDialog();
    setup();
  };
}
function openDialog(html) {
  $("dialogContent").innerHTML = html;
  $("overlay").hidden = false;
  isDialogOpen = true;
  refresh();
}
function closeDialog() {
  $("overlay").hidden = true;
  isDialogOpen = false;
  refresh();
}
$("close").onclick = closeDialog;
$("overlay").onclick = (e) => {
  if (e.target === $("overlay")) closeDialog();
};
$("helpBtn").onclick = () =>
  openDialog(
    `<h2>How to play</h2><p>Throw all four wooden sticks. The flat cream face is white; the curved dark-wood face is dark.</p><div class="score-grid">${[0, 1, 2, 3, 4].map((n) => `<div><strong>${n === 0 ? 4 : n === 4 ? 8 : n}</strong><span>${n} white</span></div>`).join("")}</div><ul><li>Move one goti by the number thrown.</li><li>4 and 8 give another throw. Cutting an opponent's goti also gives another throw.</li><li>Cross-marked squares are safe. Race around the outside, spiral inwards and land exactly on the centre.</li><li>Bring all four gotiyan home to win.</li></ul><p class="note">Prototype rules: gotiyan start on their home square; no capture is required to enter the inner ring. Regional rules can differ.</p>`,
  );
$("menuBtn").onclick = () => {
  openDialog(
    `<h2>Game settings</h2><p>Choose how to play. Starting a new game resets the board.</p><button class="mode-option" id="botMode"><strong>Play vs computer</strong><small>You and three computer players</small></button><button class="mode-option" id="localMode"><strong>Pass & play</strong><small>Four people on the same device</small></button><button class="mode-option danger" id="restart"><strong>Restart game</strong><small>Keep the current mode</small></button>`,
  );
  $("botMode").onclick = () => {
    closeDialog();
    setup("bot");
  };
  $("localMode").onclick = () => {
    closeDialog();
    setup("local");
  };
  $("restart").onclick = () => {
    closeDialog();
    setup(mode);
  };
};
$("cameraBtn").onclick = () => {
  if (document.pointerLockElement === C) document.exitPointerLock();
  else {
    lookYaw = lookPitch = 0;
    C.focus();
    C.requestPointerLock?.()?.catch(() => toast("Drag to look around"));
  }
};
els.roll.onclick = () => {
  if (winner !== null) {
    setup();
    return;
  }
  if (isHuman()) throwSticks();
};
els.choices.onclick = (e) => {
  let b = e.target.closest("button");
  if (b && phase === "choose" && isHuman())
    moveToken(players[turn].tokens[+b.dataset.i]);
};
C.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 || isDialogOpen) return;
  dragLook = { x: e.clientX, y: e.clientY, moved: 0 };
  C.setPointerCapture(e.pointerId);
});
C.addEventListener("pointermove", (e) => {
  let sens = window.gameSettings?.sensitivity || 0.0065,
    inv = window.gameSettings?.invertY ? -1 : 1;
  if (document.pointerLockElement === C) {
    lookYaw = clamp(lookYaw - e.movementX * sens, -0.72, 0.72);
    lookPitch = clamp(lookPitch - e.movementY * sens * 0.8 * inv, -0.28, 0.2);
    return;
  }
  if (!dragLook) return;
  let dx = e.clientX - dragLook.x,
    dy = e.clientY - dragLook.y;
  dragLook.x = e.clientX;
  dragLook.y = e.clientY;
  dragLook.moved += Math.abs(dx) + Math.abs(dy);
  lookYaw = clamp(lookYaw - dx * sens * 1.5, -0.72, 0.72);
  lookPitch = clamp(lookPitch - dy * sens * inv, -0.28, 0.2);
});
C.addEventListener("pointerup", (e) => {
  if (dragLook && dragLook.moved < 7 && phase === "choose" && isHuman()) {
    let rect = C.getBoundingClientRect(),
      x =
        document.pointerLockElement === C
          ? rect.width / 2
          : e.clientX - rect.left,
      y =
        document.pointerLockElement === C
          ? rect.height / 2
          : e.clientY - rect.top,
      best = null,
      d = Infinity;
    for (let t of legalMoves()) {
      let p = R.project([t.display[0], 0.15, t.display[1]]),
        dist = Math.hypot(x - p[0], y - p[1]);
      if (dist < d) {
        best = t;
        d = dist;
      }
    }
    if (
      best &&
      d < Math.max(30, Math.min(C.clientWidth, C.clientHeight) * 0.075)
    )
      moveToken(best);
  }
  dragLook = null;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isDialogOpen) closeDialog();
  if (
    e.code === "Space" &&
    phase === "roll" &&
    isHuman() &&
    !isDialogOpen &&
    e.target === C
  ) {
    e.preventDefault();
    throwSticks();
  }
});
// Actual 3D tokens: red bangle pieces, peanuts, glossy dark seeds and ridged shells.
function drawToken(t, now) {
  let p = players[t.owner],
    x = t.display[0],
    z = t.display[1],
    y = 0.11,
    scale = t.progress === GOAL ? 0.8 : 1;
  if (moveAnim && moveAnim.token === t) {
    let q =
        clamp((now - moveAnim.start) / moveAnim.duration, 0, 0.999) *
        (moveAnim.route.length - 1),
      i = Math.floor(q),
      f = q - i,
      a = moveAnim.route[i],
      b = moveAnim.route[i + 1];
    x = mix(a[0], b[0], f);
    z = mix(a[1], b[1], f);
    y = 0.11 + Math.sin(f * PI) * 0.21;
    t.display = [x, z];
  }
  let can =
    phase === "choose" &&
    isHuman() &&
    t.owner === turn &&
    t.progress < GOAL &&
    t.progress + score <= GOAL;
  let pulse = 0.2 + 0.025 * Math.sin(now * 0.008 + t.i);
  if (can)
    R.draw(
      item("ring", [x, 0.034, z], [pulse, 0.018, pulse], "#f7e1a2", 0, [
        0,
        t.i,
        0,
      ]),
    );
  R.draw(
    item("plane", [x, 0.027, z], [0.5, 1, 0.44], "#2e2a1f", 5, [0, 0, 0], 0.5),
  );
  let r = t.i * 1.37 + t.owner * 0.41;
  if (p.token === "bangle") {
    R.draw(
      item(
        "bangle",
        [x, y, z],
        [0.22 * scale, 0.12 * scale, 0.22 * scale],
        "#b44836",
        0,
        [0.2, r, 0.08],
      ),
    );
    R.draw(
      item(
        "bangle",
        [x, y + 0.026, z],
        [0.174 * scale, 0.065 * scale, 0.174 * scale],
        "#d47f52",
        0,
        [0.2, r, 0.08],
      ),
    );
  } else if (p.token === "peanut") {
    let dx = Math.cos(r) * 0.076,
      dz = Math.sin(r) * 0.076;
    R.draw(
      item(
        "small",
        [x - dx, y, z - dz],
        [0.137 * scale, 0.115 * scale, 0.109 * scale],
        "#d9a653",
        6,
        [0, -r, 0],
      ),
    );
    R.draw(
      item(
        "small",
        [x + dx, y + 0.006, z + dz],
        [0.137 * scale, 0.115 * scale, 0.109 * scale],
        "#d6a361",
        6,
        [0, -r, 0],
      ),
    );
    R.draw(
      item("small", [x, y + 0.064, z], [0.043, 0.043, 0.107], "#b68246", 6, [
        0,
        -r,
        0,
      ]),
    );
  } else if (p.token === "seed") {
    R.draw(
      item(
        "sphere",
        [x, y, z],
        [0.125 * scale, 0.102 * scale, 0.19 * scale],
        "#503b2c",
        3,
        [0.12, r, 0.02],
      ),
    );
    R.draw(
      item(
        "small",
        [x + 0.018, y + 0.079, z],
        [0.075, 0.025, 0.1],
        "#886548",
        3,
        [0, r, 0],
      ),
    );
  } else {
    R.draw(
      item(
        "sphere",
        [x, y, z],
        [0.16 * scale, 0.12 * scale, 0.207 * scale],
        "#ebdfbb",
        6,
        [0.09, r, 0],
      ),
    );
    for (let j = -2; j <= 2; j++) {
      let a = j * 0.052;
      R.draw(
        item(
          "small",
          [
            x + Math.cos(r) * a,
            y + 0.086 - 0.017 * Math.abs(j),
            z - Math.sin(r) * a,
          ],
          [0.017, 0.027, 0.128],
          "#bcaa87",
          0,
          [0, r, 0],
        ),
      );
    }
  }
}
function drawSticks(now) {
  let obj = toss || sticks;
  if (!obj) {
    obj = {
      owner: turn,
      arr: [0, 1, 2, 3].map((i) => ({
        white: false,
        x0: (i - 1.5) * 0.39,
        dx: (i - 1.5) * 0.39,
        z0: 3.02,
        dz: 3.02,
        finalYaw: PI / 2 + (i % 2 ? 0.07 : -0.07),
        spin: 0,
        delay: 0,
      })),
    };
  }
  for (let [i, s] of obj.arr.entries()) {
    let t = toss ? clamp((now - obj.start - 400 - s.delay) / 880, 0, 1) : 1;
    let b =
      t < 0.76
        ? Math.sin((t / 0.76) * PI) * 1.02
        : Math.abs(Math.sin(((t - 0.76) / 0.24) * PI * 2)) *
          Math.pow(1 - t, 1.5) *
          1.25;
    let q = 1 - Math.pow(1 - t, 2),
      x = mix(s.x0, s.dx, q),
      z =
        t === 1
          ? s.dz
          : mix(s.z0 - 0.46 * clamp((now - obj.start) / 400, 0, 1), s.dz, q),
      [wx, wz] = rotateXZ(x, z, obj.owner);
    let turnRot = (obj.owner * PI) / 2,
      roll = s.spin * t + (t === 1 ? 0 : Math.sin(t * 15) * 0.2),
      yaw = mix(PI / 2, s.finalYaw, q) + turnRot,
      tilt = Math.sin(t * TAU * 2) * (1 - t) * 0.36;
    // D-section shape lies flat whichever face lands upward.
    const landed = t === 1 ? (s.white ? 0.079 : 0.033) : 0.085,
      y =
        mix(0.52, landed, q) +
        b +
        (toss ? 0.31 * Math.sin(PI * clamp((now - obj.start) / 400, 0, 1)) : 0);
    R.draw(
      item(
        "plane",
        [wx, 0.026, wz],
        [0.75, 1, 0.45],
        "#33271b",
        5,
        [0, yaw, 0],
        0.32 * (1 - b * 0.4),
      ),
    );
    const model = M4.mul(
      M4.t(wx, y, wz),
      M4.mul(M4.y(yaw), M4.mul(M4.z(tilt), M4.x(roll))),
    );
    R.draw({ mesh: mesh.stickDark, model, color: rgb("#784821"), mat: 3 });
    R.draw({ mesh: mesh.stickWhite, model, color: rgb("#e7d6ad"), mat: 3 });
  }
}
function drawThrowHands(now) {
  if (!toss) return;
  const u = clamp((now - toss.start) / 400, 0, 1),
    back = clamp((now - toss.start - 400) / 400, 0, 1);
  if (back === 1) return;
  const p = players[toss.owner],
    parts = [],
    root = M4.y((toss.owner * PI) / 2);
  for (const side of [-1, 1]) {
    const x = side * (0.23 + back * 0.34),
      y = 0.52 + 0.31 * Math.sin(u * PI) - back * 0.24,
      z = 3.82 - 0.46 * u + back * 0.55;
    limb(parts, [side * 0.5, 0.75, 4.22], [x, y, z], 0.105, p.skin, 0);
    parts.push(item("sphere", [x, y, z], [0.13, 0.095, 0.21], p.skin));
    for (let j = 0; j < 4; j++)
      parts.push(
        item(
          "small",
          [x - side * 0.09, y + 0.065, z + (j - 1.5) * 0.075],
          [0.105, 0.042, 0.04],
          p.skin,
        ),
      );
  }
  for (const o of parts) R.draw({ ...o, model: M4.mul(root, o.model) });
}
let last = performance.now();
function render(now) {
  if (document.body.classList.contains("front-active")) {
    requestAnimationFrame(render);
    return;
  }
  let dt = Math.min(80, now - last);
  last = now;
  let aspect = C.clientWidth / C.clientHeight,
    portrait = aspect < 0.85,
    selfSeat =
      mode === "local" ? turn : mode === "online" ? Online.localIndex : 0;
  let viewKey = selfSeat + ":" + (mode === "local" ? turn : 0);
  if (R.software && R.viewKey !== viewKey) {
    R.viewKey = viewKey;
    R.backReady = false;
  }
  // The camera sits at the current player's place; mouse input turns the view.
  const seat = (selfSeat * PI) / 2;
  const distance = portrait ? Math.min(13, 3.8 / aspect + 1.75) : 5.65;
  camPos = [distance * Math.sin(seat), 2.08, distance * Math.cos(seat)];
  camYaw = seat + lookYaw;
  const pitch = lookPitch - (portrait ? 0.25 : 0.43);
  camAt = [
    camPos[0] - 5 * Math.sin(camYaw) * Math.cos(pitch),
    camPos[1] + 5 * Math.sin(pitch),
    camPos[2] - 5 * Math.cos(camYaw) * Math.cos(pitch),
  ];
  R.frame(camPos, camAt, ((portrait ? 73 : 64) * PI) / 180);
  if (!R.software || R.needsBackdrop) {
    for (let o of staticScene) R.draw(o);
    for (let s of shadows) R.draw(s);
    for (let [i, ch] of characters.entries()) {
      let near = i === selfSeat;
      for (let o of ch.parts) {
        if (near) continue;
        R.draw({ ...o, model: M4.mul(ch.root, o.model) });
      }
    }
  }
  if (R.software) R.commitBackdrop();
  // Smoothly settle tokens sharing a square.
  for (let p of players)
    for (let t of p.tokens) {
      if (!moveAnim || moveAnim.token !== t)
        t.display = t.display.map((v, i) =>
          mix(v, t.target[i], Math.min(1, dt * 0.012)),
        );
      drawToken(t, now);
    }
  drawSticks(now);
  drawThrowHands(now);
  if (R.software) R.finish();
  for (let [i, p] of players.entries()) {
    let l = $("label" + i);
    if (!l) continue;
    let a = R.project([p.seat[0], 2.12, p.seat[1]]);
    l.style.left = a[0] + "px";
    l.style.top = a[1] + "px";
    l.classList.toggle("self", i === selfSeat || a[2] <= 0);
  }
  requestAnimationFrame(render);
}
window.GameNet = {
  startOnline() {
    setup("online");
    window.MenuUI?.enterGame();
  },
  dismissDialog() {
    isDialogOpen = false;
    refresh();
  },
  hostAction(slot, action) {
    if (!Online.host || slot !== turn || !action) return;
    if (action.type === "throw" && phase === "roll") throwSticks();
    else if (action.type === "move" && phase === "choose") {
      let t = players[turn]?.tokens?.[action.token];
      if (t) moveToken(t);
    }
  },
  applySnapshot(s) {
    if (!s || !Array.isArray(s.players)) return;
    if (s.phase === "toss" && phase !== "toss") window.MenuUI?.playThrowSound();
    mode = "online";
    turn = s.turn;
    phase = s.phase;
    score = s.score;
    faces = s.faces;
    winner = s.winner;
    players = s.players.map((p, i) => ({
      ...PINFO[i],
      ...p,
      tokens: p.tokens.map((t) => ({ ...t })),
    }));
    toss = s.toss
      ? { ...s.toss, start: performance.now() - s.toss.elapsed }
      : null;
    sticks = s.sticks || null;
    moveAnim = s.motion
      ? {
          ...s.motion,
          token: players[turn].tokens[s.motion.i],
          start: performance.now() - s.motion.elapsed,
        }
      : null;
    layoutTokens();
    refresh();
    if (phase === "win") toast(players[winner].name + " wins!");
  },
  dropSlot(slot) {
    if (players?.[slot]) {
      players[slot].onlineHuman = false;
      if (turn === slot) {
        if (phase === "roll") throwSticks();
        else if (phase === "choose" && legalMoves().length)
          moveToken(pickBot(legalMoves()));
      }
      refresh();
      toast(players[slot].name + " disconnected; CPU will continue");
    }
  },
};
setup();
requestAnimationFrame(render);

document.addEventListener("pointerlockchange", () =>
  document.body.classList.toggle("aiming", document.pointerLockElement === C),
);
C.addEventListener("pointercancel", () => (dragLook = null));
