// Race flow: grid, countdown, 3 laps, places, finish and results.
import { TRACK, BOOST_PADS, makeItemCrates, makeScenery, GRID_IDX } from './track.js';
import { makeKart, stepKart, bumpKarts } from './kart-physics.js';
import { aiInput } from './ai-drivers.js';
import { stepItems, useItem } from './items.js';

export const TOTAL_LAPS = 3;

export function createRace() {
  const karts = Array.from({ length: 8 }, (_, i) => makeKart(i, GRID_IDX));
  // Player starts 5th on the grid: places must be earned, items help.
  const order = [1, 2, 3, 4, 0, 5, 6, 7];
  const slots = karts.map(k => ({ x: k.x, y: k.y, idx: k.idx, progress: k.progress }));
  order.forEach((kartId, slot) => Object.assign(karts[kartId], slots[slot]));
  return {
    phase: 'title', // title | countdown | racing | paused | finished
    karts, crates: makeItemCrates(), scenery: makeScenery(),
    peels: [], rockets: [], particles: [],
    time: 0, countdown: 3.6, countShown: 4,
    banner: '', bannerT: 0, message: '', messageT: 0,
    playerBestLap: 0, lapStart: 0, lastLap: 0, shake: 0,
  };
}

export function sortPlaces(race) {
  const sorted = [...race.karts].sort((a, b) =>
    (b.finished - a.finished) || (a.finishTime - b.finishTime) || (b.progress - a.progress));
  sorted.forEach((k, i) => { k.place = i + 1; });
  return sorted;
}

export function startCountdown(race) {
  race.phase = 'countdown';
  race.countdown = 3.6;
  race.countShown = 4;
}

export function updateRace(race, playerInput, dt, fx) {
  if (race.bannerT > 0) race.bannerT -= dt;
  if (race.messageT > 0) race.messageT -= dt;
  race.shake = Math.max(0, race.shake - dt * 2.2);
  for (const p of race.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.96; p.vy *= 0.96;
  }
  race.particles = race.particles.filter(p => p.life > 0);

  if (race.phase === 'countdown') {
    race.countdown -= dt;
    const shown = Math.ceil(race.countdown - 0.6);
    if (shown !== race.countShown && shown >= 0) {
      race.countShown = shown;
      fx.count(shown === 0);
      if (shown === 0) { race.phase = 'racing'; race.banner = 'GO!'; race.bannerT = 0.9; }
    }
    return;
  }
  if (race.phase !== 'racing' && race.phase !== 'finished') return;
  race.time += dt;

  for (const kart of race.karts) {
    if (kart.finished) {
      stepKart(kart, { steer: 0, throttle: false, brake: true, drift: false }, dt);
      continue;
    }
    const input = kart.id === 0 ? playerInput : aiInput(kart, race, dt, fx);
    const prevLap = kart.lap;
    stepKart(kart, input, dt);
    if (kart.id === 0 && kart.lap > prevLap && race.time > 5) {
      const lapTime = race.time - race.lapStart;
      race.lastLap = lapTime;
      if (!race.playerBestLap || lapTime < race.playerBestLap) race.playerBestLap = lapTime;
      race.lapStart = race.time;
      race.banner = kart.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${kart.lap}`;
      race.bannerT = 1.8;
      fx.lap();
    }
    // Boost pads reward the brave line through each bend.
    for (const pad of BOOST_PADS) {
      if ((kart.x - pad.x) ** 2 + (kart.y - pad.y) ** 2 < 58 ** 2 && kart.boost <= 0) {
        kart.boost = 1.15;
        if (kart.id === 0) fx.boost(kart);
      }
    }
    if (kart.drifting && Math.abs(kart.fwdSpeed) > 200) {
      race.particles.push({
        x: kart.x - Math.cos(kart.angle) * 26, y: kart.y - Math.sin(kart.angle) * 26,
        vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.5) * 90,
        life: 0.5, max: 0.5, size: 9,
        color: kart.driftCharge > 0.55 ? 'rgba(90,200,255,' : 'rgba(240,240,240,',
      });
    }
    if (kart.boost > 0) {
      race.particles.push({
        x: kart.x - Math.cos(kart.angle) * 34, y: kart.y - Math.sin(kart.angle) * 34,
        vx: -Math.cos(kart.angle) * 160, vy: -Math.sin(kart.angle) * 160,
        life: 0.3, max: 0.3, size: 12, color: 'rgba(255,120,40,',
      });
    }
    if (kart.progress >= TRACK.length * TOTAL_LAPS && !kart.finished) {
      kart.finished = 1;
      kart.finishTime = race.time;
      kart.lap = TOTAL_LAPS;
      if (kart.id === 0) {
        race.phase = 'finished';
        race.banner = kart.place === 1 ? 'YOU WIN THE CUP!' : `FINISHED ${ordinal(kart.place)}`;
        race.bannerT = 3;
        fx.fanfare();
      } else if (race.phase === 'racing') {
        race.message = `${kart.name} crossed the line`;
        race.messageT = 2.4;
      }
    }
  }
  bumpKarts(race.karts);
  stepItems(race, dt, fx);
  sortPlaces(race);
}

export function playerUseItem(race, fx) {
  if (race.phase !== 'racing') return;
  useItem(race.karts[0], race, fx);
}

export function ordinal(n) {
  return n + (['th', 'st', 'nd', 'rd'][((n % 100) > 10 && (n % 100) < 14) ? 0 : Math.min(n % 10, 4)] || 'th');
}

export function formatTime(sec) {
  if (!sec) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
