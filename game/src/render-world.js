// World rendering: a pre-rendered Ember Coast circuit plus live karts/items.
import { TRACK, WORLD, ROAD_HALF, SHORTCUT, BOOST_PADS, GRID_IDX } from './track.js';

let staticLayer = null;

function pathThrough(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

function drawSceneryItem(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.scale(s.s, s.s);
  if (s.kind === 'tree') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(7, 10, 30, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6b4423'; ctx.fillRect(-4, 4, 8, 18);
    const greens = ['#2e7d46', '#359653', '#43b05f'];
    [[0, -16, 27], [-19, 2, 20], [19, 2, 21]].forEach(([x, y, r], i) => {
      ctx.fillStyle = greens[i];
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(-9, -24, 11, 0, 7); ctx.fill();
  } else if (s.kind === 'rock') {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(4, 9, 24, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#8d97a0';
    ctx.beginPath();
    ctx.moveTo(-22, 10); ctx.lineTo(-12, -13); ctx.lineTo(7, -19); ctx.lineTo(23, -3); ctx.lineTo(17, 11);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#aeb8bf';
    ctx.beginPath(); ctx.moveTo(-12, -13); ctx.lineTo(7, -19); ctx.lineTo(10, 0); ctx.lineTo(-4, 4); ctx.closePath(); ctx.fill();
  } else {
    const cols = ['#ff6b9d', '#ffd23f', '#ffffff', '#c084fc'];
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath();
      ctx.arc(Math.sin(i * 2.4) * 20, Math.cos(i * 1.9) * 14, 4.2, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
}

function buildStaticLayer(scenery) {
  const c = document.createElement('canvas');
  c.width = WORLD.w; c.height = WORLD.h;
  const ctx = c.getContext('2d');
  const grass = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  grass.addColorStop(0, '#7fbd58'); grass.addColorStop(0.55, '#69aa4b'); grass.addColorStop(1, '#57963f');
  ctx.fillStyle = grass; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  // Mown patches and the harbour water the circuit is named for.
  for (let i = 0; i < 46; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,220,0.055)' : 'rgba(20,80,30,0.06)';
    ctx.beginPath();
    ctx.ellipse((i * 397) % WORLD.w, (i * 613) % WORLD.h, 190, 95, i, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#f2d492';
  ctx.beginPath(); ctx.ellipse(2260, 1490, 430, 230, -0.4, 0, 7); ctx.fill();
  const sea = ctx.createLinearGradient(1900, 1200, 2400, 1600);
  sea.addColorStop(0, '#2fa8c9'); sea.addColorStop(1, '#166e9e');
  ctx.fillStyle = sea;
  ctx.beginPath(); ctx.ellipse(2350, 1560, 430, 240, -0.4, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(2110 + i * 46, 1405 + (i % 3) * 42, 26, 0.2, 2.4);
    ctx.stroke();
  }
  ctx.fillStyle = '#3d9db8';
  ctx.beginPath(); ctx.ellipse(1180, 830, 300, 175, 0.25, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2d492';
  ctx.beginPath(); ctx.ellipse(1180, 830, 322, 196, 0.25, 0, 7);
  ctx.globalCompositeOperation = 'destination-over'; ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  // Dirt shortcut under the main road's edges.
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#b98a52'; ctx.lineWidth = SHORTCUT.half * 2 + 16;
  ctx.beginPath(); ctx.moveTo(SHORTCUT.a.x, SHORTCUT.a.y); ctx.lineTo(SHORTCUT.b.x, SHORTCUT.b.y); ctx.stroke();
  ctx.strokeStyle = '#cfa06a'; ctx.lineWidth = SHORTCUT.half * 2;
  ctx.beginPath(); ctx.moveTo(SHORTCUT.a.x, SHORTCUT.a.y); ctx.lineTo(SHORTCUT.b.x, SHORTCUT.b.y); ctx.stroke();
  ctx.fillStyle = 'rgba(120,80,40,0.35)';
  for (let i = 1; i < 14; i++) {
    const t = i / 14;
    ctx.beginPath();
    ctx.arc(SHORTCUT.a.x + (SHORTCUT.b.x - SHORTCUT.a.x) * t + Math.sin(i * 7) * 22,
      SHORTCUT.a.y + (SHORTCUT.b.y - SHORTCUT.a.y) * t + Math.cos(i * 5) * 18, 9, 0, 7);
    ctx.fill();
  }

  // Curbs: alternating ember-red and cream blocks hugging both edges.
  const pts = TRACK.pts;
  for (let i = 0; i < TRACK.n; i += 4) {
    const a = pts[i], b = pts[(i + 4) % TRACK.n];
    ctx.strokeStyle = (i / 4) % 2 ? '#f4ead2' : '#d94f35';
    ctx.lineWidth = ROAD_HALF * 2 + 26;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  pathThrough(ctx, pts);
  ctx.strokeStyle = '#3c4148'; ctx.lineWidth = ROAD_HALF * 2; ctx.stroke();
  pathThrough(ctx, pts);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = ROAD_HALF * 2 - 34; ctx.stroke();
  // Edge lines and centre dashes.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i <= TRACK.n; i++) {
      const p = pts[i % TRACK.n];
      const x = p.x + p.nx * side * (ROAD_HALF - 9), y = p.y + p.ny * side * (ROAD_HALF - 9);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,210,63,0.75)'; ctx.lineWidth = 6; ctx.setLineDash([34, 42]);
  pathThrough(ctx, pts); ctx.stroke(); ctx.setLineDash([]);

  // Start/finish checker band and painted grid slots.
  const g = pts[GRID_IDX];
  ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.angle);
  for (let r = 0; r < 3; r++) for (let col = 0; col < 12; col++) {
    ctx.fillStyle = (r + col) % 2 ? '#16181c' : '#f7f7f2';
    ctx.fillRect(-13 + r * 13, -ROAD_HALF + col * (ROAD_HALF * 2 / 12), 13, ROAD_HALF * 2 / 12);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4;
  for (let row = 0; row < 4; row++) for (const side of [-44, 44]) {
    const back = 46 + row * 62;
    ctx.save();
    ctx.translate(g.x - g.tx * back + g.nx * side, g.y - g.ty * back + g.ny * side);
    ctx.rotate(g.angle);
    ctx.strokeRect(-30, -24, 60, 48);
    ctx.restore();
  }
  // Finish gantry posts and banner.
  ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.angle);
  ctx.fillStyle = '#274b63';
  ctx.fillRect(-8, -ROAD_HALF - 42, 16, 34); ctx.fillRect(-8, ROAD_HALF + 8, 16, 34);
  ctx.fillStyle = '#e8442e'; ctx.fillRect(-16, -ROAD_HALF - 46, 32, ROAD_HALF * 2 + 92);
  ctx.fillStyle = '#fff7e0';
  ctx.font = '900 30px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save(); ctx.rotate(Math.PI / 2); ctx.fillText('★ FINISH ★', 0, 0); ctx.restore();
  ctx.restore();

  // Boost pads: glowing chevrons on the racing line.
  for (const pad of BOOST_PADS) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    ctx.fillStyle = 'rgba(24,184,196,0.30)';
    ctx.beginPath(); ctx.roundRect(-52, -62, 104, 124, 18); ctx.fill();
    ctx.strokeStyle = '#37e0ee'; ctx.lineWidth = 7;
    for (const off of [-30, 2, 34]) {
      ctx.beginPath();
      ctx.moveTo(off - 16, -42); ctx.lineTo(off + 16, 0); ctx.lineTo(off - 16, 42);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const s of scenery) drawSceneryItem(ctx, s);
  return c;
}

export function drawKart(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(4, 9, 34, 20, kart.angle, 0, 7); ctx.fill();
  ctx.rotate(kart.angle);
  if (kart.boost > 0) {
    const flick = 26 + Math.sin(time * 42 + kart.id) * 9;
    const flame = ctx.createLinearGradient(-30, 0, -30 - flick - 26, 0);
    flame.addColorStop(0, '#fff3a0'); flame.addColorStop(0.45, '#ff8a2a'); flame.addColorStop(1, 'rgba(232,68,46,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-29, -10); ctx.lineTo(-32 - flick - 24, 0); ctx.lineTo(-29, 10);
    ctx.closePath(); ctx.fill();
  }
  // Wheels, front pair visibly steering.
  ctx.fillStyle = '#17191d';
  for (const [wx, wy, front] of [[20, -24, 1], [20, 24, 1], [-21, -25, 0], [-21, 25, 0]]) {
    ctx.save(); ctx.translate(wx, wy);
    if (front) ctx.rotate(kart.steerVis * 0.42);
    ctx.beginPath(); ctx.roundRect(-11, -7, 22, 14, 6); ctx.fill();
    ctx.fillStyle = '#c8ccd2'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#17191d';
    ctx.restore();
  }
  // Body, nose, side pods and spoiler in the racer's own colour.
  ctx.fillStyle = kart.body;
  ctx.beginPath(); ctx.roundRect(-31, -21, 62, 42, 15); ctx.fill();
  ctx.beginPath(); ctx.moveTo(18, -17); ctx.lineTo(42, -6); ctx.lineTo(42, 6); ctx.lineTo(18, 17); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath(); ctx.roundRect(-4, -21, 15, 42, 6); ctx.fill();
  ctx.fillStyle = kart.body;
  ctx.beginPath(); ctx.roundRect(-38, -27, 13, 54, 5); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(-38, -27, 13, 7); ctx.fillRect(-38, 20, 13, 7);
  // Seat and driver with a distinct helmet.
  ctx.fillStyle = '#22262d';
  ctx.beginPath(); ctx.roundRect(-19, -14, 27, 28, 9); ctx.fill();
  ctx.fillStyle = kart.body;
  ctx.beginPath(); ctx.arc(-4, 0, 13, 0, 7); ctx.fill();
  ctx.fillStyle = kart.helmet;
  ctx.beginPath(); ctx.arc(-3, 0, 11.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#1b2a38';
  ctx.beginPath(); ctx.roundRect(2, -8, 9, 16, 4); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '900 15px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.id + 1), 25, 0);
  ctx.restore();

  if (kart.shield > 0) {
    ctx.save(); ctx.translate(kart.x, kart.y);
    ctx.strokeStyle = 'rgba(110,225,255,0.9)'; ctx.lineWidth = 4;
    ctx.fillStyle = 'rgba(110,225,255,0.16)';
    ctx.beginPath(); ctx.arc(0, 0, 47 + Math.sin(time * 6) * 3, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (kart.id === 0) {
    ctx.save(); ctx.translate(kart.x, kart.y - 58 + Math.sin(time * 5) * 4);
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(-11, -4); ctx.lineTo(11, -4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  } else {
    ctx.save();
    ctx.font = '700 15px Verdana'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,25,30,0.55)';
    const w = ctx.measureText(kart.name).width + 14;
    ctx.beginPath(); ctx.roundRect(kart.x - w / 2, kart.y - 66, w, 21, 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(kart.name, kart.x, kart.y - 51);
    ctx.restore();
  }
}

function drawCrate(ctx, crate, time) {
  if (crate.taken > 0) return;
  const bob = Math.sin(time * 4 + crate.spin) * 4;
  ctx.save(); ctx.translate(crate.x, crate.y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 24 - bob, 24, 8, 0, 0, 7); ctx.fill();
  ctx.rotate(Math.sin(time * 2.4 + crate.spin) * 0.14);
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
  glow.addColorStop(0, 'rgba(255,210,63,0.55)'); glow.addColorStop(1, 'rgba(255,210,63,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 44, 0, 7); ctx.fill();
  ctx.fillStyle = '#f7b731'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-23, -23, 46, 46, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffe08a'; ctx.fillRect(-23, -23, 46, 12);
  ctx.fillStyle = '#7a4a00';
  ctx.font = '900 34px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 3);
  ctx.restore();
}

export function drawWorld(ctx, race, cam) {
  if (!staticLayer) staticLayer = buildStaticLayer(race.scenery);
  ctx.save();
  ctx.translate(640 - cam.x, 360 - cam.y);
  ctx.drawImage(staticLayer, 0, 0);
  for (const crate of race.crates) drawCrate(ctx, crate, race.time + performance.now() / 1000);
  for (const peel of race.peels) {
    ctx.save(); ctx.translate(peel.x, peel.y); ctx.rotate(peel.age * 0.7);
    ctx.fillStyle='rgba(255,255,255,0.35)';ctx.beginPath();ctx.arc(0,0,27,0,7);ctx.fill();ctx.font = '46px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🍌', 0, 0);
    ctx.restore();
  }
  for (const p of race.particles) {
    ctx.fillStyle = p.color + Math.max(0, p.life / p.max * 0.75) + ')';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - p.life / p.max), 0, 7); ctx.fill();
  }
  const drawOrder = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of drawOrder) drawKart(ctx, kart, race.time + performance.now() / 1000);
  for (const rocket of race.rockets) {
    ctx.save(); ctx.translate(rocket.x, rocket.y); ctx.rotate(rocket.angle);
    ctx.fillStyle='rgba(255,140,40,0.4)';ctx.beginPath();ctx.arc(0,0,34,0,7);ctx.fill();ctx.font = '56px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.rotate(Math.PI / 4);
    ctx.fillText('🚀', 0, 0);
    ctx.restore();
  }
  ctx.restore();
}
