// Ember Coast Kart Cup: boot, fixed-step loop, camera and screenshot staging.
import { TRACK, WORLD, atFrac, idxAtFrac } from './track.js';
import { createRace, updateRace, startCountdown, playerUseItem, sortPlaces } from './race-state.js';
import { drawWorld } from './render-world.js';
import { drawHud, drawTitle, drawResults, drawPaused } from './render-hud.js';
import { Controls } from './input-controls.js';
import { KartAudio } from './audio-synth.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new KartAudio();
let race = createRace();
const shot = new URLSearchParams(location.search).get('shot');

const fx = {
  count: final => audio.count(final),
  pickup: () => audio.pickup(),
  boost: kart => { if (kart.id === 0) audio.boost(); },
  rocket: kart => { if (kart.id === 0) audio.rocket(); },
  drop: () => {},
  shield: kart => { if (kart.id === 0) audio.block(); },
  block: kart => { if (kart.id === 0) audio.block(); },
  hit: kart => { if (kart.id === 0) { audio.hit(); race.shake = 1; } },
  lap: () => audio.tone(784, 0.22, 'square', 0.08),
  fanfare: () => audio.fanfare(),
};

function restart() {
  race = createRace();
  startCountdown(race);
}

const controls = new Controls(canvas, {
  key(code) {
    audio.start();
    if (code === 'Space') playerUseItem(race, fx);
    if (code === 'Enter' && race.phase === 'title') startCountdown(race);
    if (code === 'KeyR' && race.phase !== 'title') restart();
    if (code === 'KeyM') audio.muted = !audio.muted;
    if (code === 'KeyP') {
      if (race.phase === 'racing') race.phase = 'paused';
      else if (race.phase === 'paused') race.phase = 'racing';
    }
  },
  pointer(x, y) {
    audio.start();
    if (race.phase === 'title' && x > 450 && x < 830 && y > 402 && y < 462) startCountdown(race);
    else if (race.phase === 'finished' && x > 480 && x < 800 && y > 552 && y < 606) restart();
  },
});

// --- Deterministic staging so screenshots show the real game at its best ---
function place(kart, frac, lane, lapsDone, speed = 380) {
  const p = atFrac(frac);
  kart.x = p.x + p.nx * lane;
  kart.y = p.y + p.ny * lane;
  kart.angle = p.angle;
  kart.idx = idxAtFrac(frac);
  kart.progress = lapsDone * TRACK.length + frac * TRACK.length - TRACK.length * 0.035;
  kart.lap = Math.min(3, lapsDone + 1);
  kart.vx = Math.cos(p.angle) * speed;
  kart.vy = Math.sin(p.angle) * speed;
  kart.fwdSpeed = speed;
  kart.speed = speed;
}

function stageShot(name) {
  race = createRace();
  const [player, ...rivals] = race.karts;
  if (name === 'grid') {
    race.phase = 'title';
    sortPlaces(race);
    return;
  }
  race.phase = 'racing';
  if (name === 'race') {
    race.time = 74.6; race.lastLap = 36.8;
    place(player, 0.115, -18, 1, 452);
    player.item = 'rocket'; player.boost = 0.9; player.driftCharge = 0.8;
    place(rivals[0], 0.128, 34, 1, 430);
    place(rivals[1], 0.121, -52, 1, 438);
    place(rivals[2], 0.104, 46, 1, 415);
    place(rivals[3], 0.096, -40, 1, 405);
    place(rivals[4], 0.088, 20, 1, 398);
    place(rivals[5], 0.079, -25, 1, 390);
    place(rivals[6], 0.070, 38, 1, 382);
    race.banner = 'LAP 2'; race.bannerT = 2;
  } else if (name === 'items') {
    race.time = 108.2; race.lastLap = 35.9;
    place(player, 0.335, 10, 1, 440);
    player.item = 'nitro'; player.shield = 6;
    place(rivals[0], 0.352, -20, 1, 425);
    place(rivals[1], 0.322, 48, 1, 418);
    place(rivals[2], 0.310, -46, 1, 410);
    place(rivals[3], 0.298, 15, 1, 400);
    place(rivals[4], 0.287, -30, 1, 392);
    place(rivals[5], 0.276, 42, 1, 385);
    place(rivals[6], 0.264, -12, 1, 378);
    race.rockets.push({
      x: player.x + Math.cos(player.angle) * 175 - Math.sin(player.angle) * 46, y: player.y + Math.sin(player.angle) * 175 + Math.cos(player.angle) * 46,
      angle: player.angle, speed: 700, target: rivals[0], owner: 0, life: 4,
    });
    race.peels.push({ x: player.x - Math.cos(player.angle) * 150 + Math.sin(player.angle) * 55, y: player.y - Math.sin(player.angle) * 150 - Math.cos(player.angle) * 55, owner: 0, age: 2 });
    race.banner = 'ROCKET AWAY!'; race.bannerT = 2;
  } else if (name === 'finish') {
    race.time = 149.4; race.lastLap = 36.1; race.playerBestLap = 35.4;
    place(player, 0.036, -14, 2, 470);
    player.boost = 1.1; player.item = 'shield';
    place(rivals[0], 0.014, 34, 2, 432);
    place(rivals[1], 0.002, -44, 2, 424);
    place(rivals[2], 0.990, 20, 1, 416);
    place(rivals[3], 0.978, -34, 1, 408);
    place(rivals[4], 0.966, 42, 1, 400);
    place(rivals[5], 0.954, -20, 1, 392);
    place(rivals[6], 0.942, 28, 1, 384);
    for (let i = 0; i < 70; i++) {
      race.particles.push({
        x: player.x + (Math.random() - 0.5) * 520, y: player.y - 120 + Math.random() * 260,
        vx: (Math.random() - 0.5) * 60, vy: 40 + Math.random() * 80,
        life: 0.9, max: 1, size: 7,
        color: ['rgba(255,210,63,', 'rgba(232,68,46,', 'rgba(55,200,238,', 'rgba(126,231,135,'][i % 4],
      });
    }
    race.banner = '🏆 YOU WIN THE CUP!'; race.bannerT = 3;
  }
  sortPlaces(race);
}
if (shot) stageShot(shot);

let last = performance.now();
let acc = 0;
const STEP = 1 / 120;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot && race.phase !== 'paused' && race.phase !== 'title') {
    acc += dt;
    while (acc >= STEP) {
      updateRace(race, controls.read(), STEP, fx);
      acc -= STEP;
    }
  }
  const player = race.karts[0];
  const lookX = player.x + Math.cos(player.angle) * 90;
  const lookY = player.y + Math.sin(player.angle) * 90;
  const cam = {
    x: Math.max(640, Math.min(WORLD.w - 640, lookX)) + (Math.random() - 0.5) * race.shake * 14,
    y: Math.max(360, Math.min(WORLD.h - 360, lookY - (race.phase === 'title' ? 190 : 0))) + (Math.random() - 0.5) * race.shake * 14,
  };
  ctx.clearRect(0, 0, 1280, 720);
  drawWorld(ctx, race, cam);
  if (race.phase === 'title') drawTitle(ctx, race);
  else if (race.phase === 'finished') { drawHud(ctx, race); drawResults(ctx, race); }
  else if (race.phase === 'paused') { drawHud(ctx, race); drawPaused(ctx); }
  else drawHud(ctx, race);
  audio.setEngine(player.fwdSpeed || 0, race.phase === 'racing');
}
requestAnimationFrame(frame);

// Exposed for headless verification of the real game state.
window.__kartCup = { get race() { return race; }, restart, stageShot };
