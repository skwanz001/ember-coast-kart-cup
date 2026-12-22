// Kart handling: grip, drift charging, boost, grass drag and one clean spin.
import { TRACK, surfaceAt } from './track.js';

export const RACERS = [
  { name: 'YOU', body: '#e8442e', helmet: '#ffd23f', skill: 1 },
  { name: 'MIRA', body: '#2e7fe8', helmet: '#ffffff', skill: 0.985 },
  { name: 'TOMO', body: '#27b36b', helmet: '#17301f', skill: 0.975 },
  { name: 'ZELDA-9', body: '#8b46e8', helmet: '#ffd7f2', skill: 0.965 },
  { name: 'PIP', body: '#f59b23', helmet: '#5b2d0c', skill: 0.955 },
  { name: 'NOVA', body: '#18b8c4', helmet: '#08323a', skill: 0.945 },
  { name: 'BRUNO', body: '#5b6570', helmet: '#e8442e', skill: 0.935 },
  { name: 'LULU', body: '#ef5fa2', helmet: '#fff3c9', skill: 0.925 },
];

export function makeKart(i, gridIdx) {
  const start = TRACK.pts[gridIdx];
  const row = Math.floor(i / 2), col = i % 2;
  const back = 46 + row * 62, side = col === 0 ? -44 : 44;
  return {
    id: i, ...RACERS[i],
    x: start.x - start.tx * back + start.nx * side,
    y: start.y - start.ty * back + start.ny * side,
    angle: start.angle, vx: 0, vy: 0,
    idx: ((gridIdx - Math.round(back / 9)) % TRACK.n + TRACK.n) % TRACK.n,
    progress: -back, lap: 1, finished: 0, finishTime: 0,
    item: null, roulette: 0, shield: 0, boost: 0, spin: 0,
    drifting: 0, driftCharge: 0, steerVis: 0, surface: 'road',
    lane: (i - 3.5) * 13, aiThink: Math.random() * 0.4, wrongWay: 0,
  };
}

const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));

export function stepKart(k, input, dt) {
  const surf = surfaceAt(k.x, k.y, k.idx);
  // Unwrapped progress along the centreline decides laps and places.
  let dIdx = surf.idx - k.idx;
  if (dIdx > TRACK.n / 2) dIdx -= TRACK.n;
  if (dIdx < -TRACK.n / 2) dIdx += TRACK.n;
  if (Math.abs(dIdx) < 90) k.progress += dIdx * (TRACK.length / TRACK.n);
  k.idx = surf.idx;
  k.surface = surf.kind;
  k.lap = Math.max(1, Math.min(3, Math.floor(k.progress / TRACK.length) + 1));

  const fx = Math.cos(k.angle), fy = Math.sin(k.angle);
  let fwd = k.vx * fx + k.vy * fy;
  let lat = -k.vx * fy + k.vy * fx;
  const speed = Math.hypot(k.vx, k.vy);

  if (k.spin > 0) {
    k.spin -= dt;
    k.angle += dt * 11 * Math.max(0.25, k.spin);
    k.vx *= Math.pow(0.12, dt); k.vy *= Math.pow(0.12, dt);
    k.drifting = 0; k.driftCharge = 0;
  } else {
    const wantDrift = input.drift && Math.abs(input.steer) > 0.25 && fwd > 190;
    if (wantDrift && !k.drifting) k.drifting = Math.sign(input.steer);
    if (!input.drift || fwd < 120) {
      if (k.drifting && k.driftCharge > 0.55) k.boost = Math.max(k.boost, 0.55 + k.driftCharge * 0.45);
      k.drifting = 0; k.driftCharge = 0;
    }
    if (k.drifting) k.driftCharge = Math.min(1.6, k.driftCharge + dt);

    const turnBase = k.drifting ? 2.55 : 1.85;
    const turn = input.steer * turnBase * Math.min(1, Math.abs(fwd) / 150) * (fwd < 0 ? -1 : 1);
    k.angle += turn * dt;
    k.steerVis += ((input.steer || 0) - k.steerVis) * Math.min(1, dt * 10);

    const offroad = surf.kind === 'grass';
    const bumpy = surf.kind === 'shortcut';
    let top = (offroad ? 215 : bumpy ? 355 : 430) * (k.id === 0 ? 1 : k.skill);
    if (k.boost > 0) { top = 585; k.boost -= dt; }
    const accel = k.boost > 0 ? 620 : 360;
    if (input.throttle && fwd < top) fwd += accel * dt * (1 - Math.max(0, fwd) / (top * 1.35));
    if (input.brake) fwd -= (fwd > 25 ? 520 : 190) * dt;
    if (!input.throttle && !input.brake) fwd -= fwd * 0.55 * dt;
    fwd -= fwd * (offroad ? 0.9 : 0.16) * dt;
    if (bumpy) fwd -= Math.abs(Math.sin(k.progress * 0.11)) * 26 * dt;
    fwd = Math.max(-130, Math.min(620, fwd));

    // Lateral grip is what makes a drift feel intentional, not icy.
    const grip = k.drifting ? 2.1 : 9.5;
    lat *= Math.exp(-grip * dt);
    const nfx = Math.cos(k.angle), nfy = Math.sin(k.angle);
    k.vx = nfx * fwd - nfy * lat;
    k.vy = nfy * fwd + nfx * lat;
  }

  k.x += k.vx * dt;
  k.y += k.vy * dt;
  k.x = Math.max(35, Math.min(2365, k.x));
  k.y = Math.max(35, Math.min(1565, k.y));
  k.speed = speed;
  k.fwdSpeed = fwd;
  if (k.shield > 0) k.shield -= dt;
  if (k.roulette > 0) k.roulette -= dt;
  const ahead = TRACK.pts[(k.idx + 14) % TRACK.n];
  k.wrongWay = (fwd > 60 && Math.abs(wrapAngle(Math.atan2(ahead.y - k.y, ahead.x - k.x) - k.angle)) > 2.4)
    ? k.wrongWay + dt : 0;
  return surf;
}

export function bumpKarts(karts) {
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j];
    const dx = b.x - a.x, dy = b.y - a.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > 46 * 46 || d2 === 0) continue;
    const d = Math.sqrt(d2), push = (46 - d) / 2, ux = dx / d, uy = dy / d;
    a.x -= ux * push; a.y -= uy * push;
    b.x += ux * push; b.y += uy * push;
    const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
    const imp = rvx * ux + rvy * uy;
    if (imp < 0) {
      a.vx += ux * imp * 0.55; a.vy += uy * imp * 0.55;
      b.vx -= ux * imp * 0.55; b.vy -= uy * imp * 0.55;
    }
  }
}
