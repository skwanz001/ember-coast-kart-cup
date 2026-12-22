// HUD and screens: lap counter, place, minimap, item slot, title, results.
import { TRACK, WORLD } from './track.js';
import { ITEMS } from './items.js';
import { TOTAL_LAPS, ordinal, formatTime, sortPlaces } from './race-state.js';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = 'rgba(10,32,40,0.78)';
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#fff', align = 'left', weight = 900) {
  ctx.font = `${weight} ${size}px Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawMinimap(ctx, race) {
  const x = 1012, y = 18, w = 250, h = 168;
  panel(ctx, x, y, w, h);
  const sx = v => x + 14 + v / WORLD.w * (w - 28);
  const sy = v => y + 12 + v / WORLD.h * (h - 24);
  ctx.strokeStyle = '#e8f2e4'; ctx.lineWidth = 9; ctx.lineJoin = 'round';
  ctx.beginPath();
  TRACK.pts.forEach((p, i) => i === 0 ? ctx.moveTo(sx(p.x), sy(p.y)) : ctx.lineTo(sx(p.x), sy(p.y)));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#3c4148'; ctx.lineWidth = 5; ctx.stroke();
  const g = TRACK.pts[Math.floor(TRACK.n * 0.035)];
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(sx(g.x) - 3, sy(g.y) - 8, 6, 16);
  for (const kart of race.karts) {
    ctx.fillStyle = kart.body;
    ctx.strokeStyle = kart.id === 0 ? '#ffd23f' : '#fff';
    ctx.lineWidth = kart.id === 0 ? 3.5 : 1.6;
    ctx.beginPath(); ctx.arc(sx(kart.x), sy(kart.y), kart.id === 0 ? 8 : 6, 0, 7);
    ctx.fill(); ctx.stroke();
  }
}

function drawItemSlot(ctx, race) {
  const player = race.karts[0];
  const x = 22, y = 566, s = 128;
  panel(ctx, x, y, s, s + 8, 20);
  text(ctx, 'ITEM', x + s / 2, y + 20, 15, '#9fd8e8', 'center');
  if (player.item) {
    const item = ITEMS[player.item];
    const spinning = player.roulette > 0;
    const icons = Object.values(ITEMS).map(i => i.icon);
    const icon = spinning ? icons[Math.floor(performance.now() / 90) % icons.length] : item.icon;
    ctx.font = '58px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(icon, x + s / 2, y + 66);
    text(ctx, spinning ? 'ROLLING…' : item.name, x + s / 2, y + 108, 13.5, '#ffd23f', 'center');
    if (!spinning) text(ctx, 'SPACE to use', x + s / 2, y + 126, 12, '#d7eef5', 'center', 700);
  } else {
    text(ctx, '?', x + s / 2, y + 68, 54, 'rgba(255,255,255,0.35)', 'center');
    text(ctx, 'grab a crate', x + s / 2, y + 112, 13, '#d7eef5', 'center', 700);
  }
  if (player.shield > 0) text(ctx, `🫧 ${player.shield.toFixed(0)}s`, x + s / 2, y - 16, 16, '#8fe8ff', 'center');
}

export function drawHud(ctx, race) {
  const player = race.karts[0];
  // Lap counter and place, big enough to read at a glance.
  panel(ctx, 22, 18, 252, 104);
  text(ctx, `LAP ${player.lap}/${TOTAL_LAPS}`, 40, 48, 36, '#ffd23f');
  text(ctx, `TIME ${formatTime(race.time)}`, 40, 86, 19, '#eaf6fa', 'left', 700);
  if (race.lastLap) text(ctx, `LAST ${formatTime(race.lastLap)}`, 40, 110, 15, '#9fd8e8', 'left', 700);
  panel(ctx, 292, 18, 150, 104);
  text(ctx, ordinal(player.place || 8), 367, 58, 46, '#fff', 'center');
  text(ctx, `of ${race.karts.length} karts`, 367, 98, 16, '#9fd8e8', 'center', 700);
  drawMinimap(ctx, race);

  // Live standings tower.
  const sorted = sortPlaces(race);
  panel(ctx, 22, 140, 196, 8 * 27 + 16);
  sorted.forEach((kart, i) => {
    const y = 166 + i * 27;
    if (kart.id === 0) {
      ctx.fillStyle = 'rgba(255,210,63,0.25)';
      ctx.beginPath(); ctx.roundRect(30, y - 12, 180, 24, 8); ctx.fill();
    }
    ctx.fillStyle = kart.body;
    ctx.beginPath(); ctx.arc(48, y, 8, 0, 7); ctx.fill();
    text(ctx, `${i + 1}. ${kart.name}`, 64, y + 1, 16, kart.id === 0 ? '#ffd23f' : '#eaf6fa', 'left', 800);
    text(ctx, kart.finished ? '🏁' : `L${kart.lap}`, 204, y + 1, 14, '#9fd8e8', 'right', 700);
  });

  drawItemSlot(ctx, race);

  // Speedometer and drift charge.
  const kmh = Math.round(Math.abs(player.fwdSpeed || 0) * 0.36);
  panel(ctx, 1052, 560, 206, 134);
  text(ctx, String(kmh), 1155, 606, 52, player.boost > 0 ? '#ff9a3d' : '#fff', 'center');
  text(ctx, 'km/h', 1155, 640, 16, '#9fd8e8', 'center', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(1072, 654, 166, 10, 5); ctx.fill();
  if (player.driftCharge > 0 || player.boost > 0) {
    ctx.fillStyle = player.boost > 0 ? '#ff8a2a' : player.driftCharge > 0.55 ? '#37c8ee' : '#e8f2e4';
    const frac = player.boost > 0 ? Math.min(1, player.boost / 1.7) : Math.min(1, player.driftCharge / 0.55);
    ctx.beginPath(); ctx.roundRect(1072, 654, 166 * frac, 10, 5); ctx.fill();
    text(ctx, player.boost > 0 ? 'BOOST!' : 'DRIFT', 1155, 680, 13, '#ffd23f', 'center');
  }

  if (player.wrongWay > 0.5) {
    text(ctx, '⚠ WRONG WAY!', 640, 150, 40, '#ff5545', 'center');
  }
  if (race.messageT > 0) text(ctx, race.message, 640, 112, 21, '#eaf6fa', 'center', 800);
  if (race.bannerT > 0 && race.phase !== 'finished') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    text(ctx, race.banner, 640, 250, 64, '#ffd23f', 'center');
    ctx.restore();
  }
  if (race.phase === 'countdown') {
    const n = Math.ceil(race.countdown - 0.6);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    text(ctx, n > 0 ? String(n) : 'GO!', 640, 300, 150, n > 0 ? '#fff' : '#7ee787', 'center');
    ctx.restore();
    text(ctx, 'Hold ↑ / W to launch', 640, 420, 24, '#eaf6fa', 'center', 800);
  }
}

export function drawTitle(ctx, race) {
  ctx.fillStyle = 'rgba(8,30,38,0.42)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 300, 34, 680, 448, 28);
  text(ctx, '🏁 EMBER COAST', 640, 92, 52, '#ffd23f', 'center');
  text(ctx, 'KART CUP', 640, 148, 52, '#fff', 'center');
  text(ctx, '3 laps · 8 karts · drift, boost, and steal the win at the line', 640, 190, 19, '#cdeef7', 'center', 700);
  const lines = [
    '↑ / W or hold mouse — accelerate      ↓ / S — brake & reverse',
    '← → / A D — steer      SHIFT — drift (release for boost)',
    'SPACE — use item      P — pause      R — restart      M — mute',
    'Grab ? crates: rockets hunt ahead, peels guard your tail,',
    'shields block one hit, nitro berries launch you forward.',
    'Psst — the dirt cut at the harbour hairpin is faster. Bumpier, too.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 228 + i * 30, 18, '#eaf6fa', 'center', 700));
  const pulse = 1 + Math.sin(performance.now() / 280) * 0.03;
  ctx.save(); ctx.translate(640, 432); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e8442e';
  ctx.beginPath(); ctx.roundRect(-190, -30, 380, 60, 30); ctx.fill();
  text(ctx, '▶  START RACE', 0, 2, 28, '#fff', 'center');
  ctx.restore();
  text(ctx, 'or press ENTER', 640, 474, 16, '#9fd8e8', 'center', 700);
}

export function drawResults(ctx, race) {
  ctx.fillStyle = 'rgba(8,30,38,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 390, 70, 500, 520, 28);
  const player = race.karts[0];
  text(ctx, player.place === 1 ? '🏆 YOU WIN!' : `🏁 ${ordinal(player.place).toUpperCase()} PLACE`, 640, 128, 46, '#ffd23f', 'center');
  text(ctx, `Your time ${formatTime(player.finishTime)} · best lap ${formatTime(race.playerBestLap)}`, 640, 172, 19, '#cdeef7', 'center', 700);
  sortPlaces(race).forEach((kart, i) => {
    const y = 224 + i * 40;
    if (kart.id === 0) {
      ctx.fillStyle = 'rgba(255,210,63,0.25)';
      ctx.beginPath(); ctx.roundRect(430, y - 17, 420, 34, 10); ctx.fill();
    }
    ctx.fillStyle = kart.body;
    ctx.beginPath(); ctx.arc(468, y, 11, 0, 7); ctx.fill();
    text(ctx, `${ordinal(i + 1)}  ${kart.name}`, 492, y, 22, kart.id === 0 ? '#ffd23f' : '#fff', 'left', 800);
    text(ctx, kart.finished ? formatTime(kart.finishTime) : `lap ${kart.lap}`, 820, y, 18, '#9fd8e8', 'right', 700);
  });
  ctx.fillStyle = '#e8442e';
  ctx.beginPath(); ctx.roundRect(480, 552, 320, 54, 27); ctx.fill();
  text(ctx, '↻  RACE AGAIN (R)', 640, 580, 24, '#fff', 'center');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,30,38,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, '⏸ PAUSED', 640, 330, 56, '#fff', 'center');
  text(ctx, 'Press P to resume · R to restart', 640, 392, 22, '#cdeef7', 'center', 700);
}
