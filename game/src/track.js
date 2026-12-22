// Ember Coast circuit: a closed spline, its shortcut, pads, crates and scenery.
export const WORLD = { w: 2400, h: 1600 };
export const ROAD_HALF = 96;

const CONTROL = [
  [420, 1260], [920, 1340], [1470, 1260], [1910, 1060], [2070, 700],
  [1810, 410], [1410, 540], [1060, 340], [650, 300], [360, 560], [310, 960],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [0, 1].map(i => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * t +
    (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 +
    (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3));
}

export function buildTrack() {
  const pts = [];
  const per = 60;
  for (let s = 0; s < CONTROL.length; s++) {
    const p0 = CONTROL[(s + CONTROL.length - 1) % CONTROL.length];
    const p1 = CONTROL[s], p2 = CONTROL[(s + 1) % CONTROL.length];
    const p3 = CONTROL[(s + 2) % CONTROL.length];
    for (let i = 0; i < per; i++) {
      const [x, y] = catmull(p0, p1, p2, p3, i / per);
      pts.push({ x, y });
    }
  }
  const n = pts.length;
  let length = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const dx = b.x - a.x, dy = b.y - a.y;
    a.tx = dx; a.ty = dy;
    a.seg = Math.hypot(dx, dy) || 1;
    a.dist = length;
    length += a.seg;
    a.angle = Math.atan2(dy, dx);
    a.nx = -dy / a.seg; a.ny = dx / a.seg;
  }
  for (const p of pts) { p.tx /= p.seg; p.ty /= p.seg; }
  return { pts, n, length };
}

export const TRACK = buildTrack();
export const atFrac = f => TRACK.pts[Math.floor(((f % 1) + 1) % 1 * TRACK.n) % TRACK.n];
export const idxAtFrac = f => Math.floor(((f % 1) + 1) % 1 * TRACK.n) % TRACK.n;
export const GRID_IDX = idxAtFrac(0.035);

// The dirt shortcut cuts the harbour hairpin: shorter, narrower, bumpy.
export const SHORTCUT = { a: atFrac(0.565), b: atFrac(0.685), half: 54 };

export function distToSegment(px, py, a, b) {
  const vx = b.x - a.x, vy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((px - a.x) * vx + (py - a.y) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - (a.x + vx * t), py - (a.y + vy * t));
}

// Nearest centreline sample, searched in a window around the kart's last one.
export function nearestOnTrack(x, y, hint) {
  const { pts, n } = TRACK;
  let best = hint, bd = Infinity;
  for (let d = -70; d <= 70; d++) {
    const i = ((hint + d) % n + n) % n;
    const dx = x - pts[i].x, dy = y - pts[i].y;
    const dd = dx * dx + dy * dy;
    if (dd < bd) { bd = dd; best = i; }
  }
  return { idx: best, dist: Math.sqrt(bd) };
}

export function surfaceAt(x, y, hint) {
  const near = nearestOnTrack(x, y, hint);
  const cut = distToSegment(x, y, SHORTCUT.a, SHORTCUT.b);
  if (near.dist <= ROAD_HALF) return { kind: 'road', ...near };
  if (cut <= SHORTCUT.half) return { kind: 'shortcut', ...near };
  return { kind: 'grass', ...near };
}

export const BOOST_PADS = [0.16, 0.47, 0.78].map(f => {
  const p = atFrac(f);
  return { x: p.x, y: p.y, angle: p.angle, frac: f };
});

export function makeItemCrates() {
  const crates = [];
  for (const f of [0.10, 0.34, 0.60, 0.86]) {
    const p = atFrac(f);
    for (const off of [-52, 0, 52]) {
      crates.push({ x: p.x + p.nx * off, y: p.y + p.ny * off, taken: 0, spin: off });
    }
  }
  return crates;
}

// Deterministic scenery kept clear of the racing surface.
export function makeScenery() {
  let seed = 20261222;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const items = [];
  for (let tries = 0; tries < 2600 && items.length < 230; tries++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    let clear = true;
    for (let i = 0; i < TRACK.n; i += 6) {
      const p = TRACK.pts[i];
      if ((x - p.x) ** 2 + (y - p.y) ** 2 < 175 ** 2) { clear = false; break; }
    }
    if (clear && distToSegment(x, y, SHORTCUT.a, SHORTCUT.b) < 120) clear = false;
    if (!clear) continue;
    const r = rnd();
    items.push({ x, y, kind: r < 0.62 ? 'tree' : r < 0.85 ? 'rock' : 'flowers', s: 0.7 + rnd() * 0.9, hue: rnd() });
  }
  return items;
}
