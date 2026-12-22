// Comeback items: trailing racers draw stronger tools, leaders defend.
export const ITEMS = {
  rocket: { name: 'EMBER ROCKET', icon: '🚀', blurb: 'hunts the kart ahead' },
  peel: { name: 'BANANA PEEL', icon: '🍌', blurb: 'drop it behind you' },
  shield: { name: 'BUBBLE SHIELD', icon: '🫧', blurb: 'blocks one hit' },
  nitro: { name: 'NITRO BERRY', icon: '🫐', blurb: 'instant boost' },
};

export function drawItem(place, total) {
  const r = Math.random();
  const behind = total <= 1 ? 0 : (place - 1) / (total - 1); // 0 leading, 1 last
  if (behind > 0.72) return r < 0.42 ? 'rocket' : r < 0.78 ? 'nitro' : 'shield';
  if (behind > 0.38) return r < 0.30 ? 'rocket' : r < 0.55 ? 'nitro' : r < 0.80 ? 'peel' : 'shield';
  return r < 0.42 ? 'peel' : r < 0.72 ? 'shield' : r < 0.90 ? 'nitro' : 'rocket';
}

export function useItem(kart, race, fx) {
  const item = kart.item;
  if (!item || kart.roulette > 0 || kart.spin > 0) return false;
  kart.item = null;
  if (item === 'nitro') { kart.boost = Math.max(kart.boost, 1.7); fx.boost(kart); }
  if (item === 'shield') { kart.shield = 9; fx.shield(kart); }
  if (item === 'peel') {
    race.peels.push({
      x: kart.x - Math.cos(kart.angle) * 42,
      y: kart.y - Math.sin(kart.angle) * 42,
      owner: kart.id, age: 0,
    });
    fx.drop(kart);
  }
  if (item === 'rocket') {
    const ahead = race.karts
      .filter(o => o !== kart && !o.finished && o.progress > kart.progress - 30)
      .sort((a, b) => a.progress - b.progress)[0];
    race.rockets.push({
      x: kart.x + Math.cos(kart.angle) * 40,
      y: kart.y + Math.sin(kart.angle) * 40,
      angle: kart.angle, speed: 560, target: ahead || null, owner: kart.id, life: 5,
    });
    fx.rocket(kart);
  }
  return true;
}

function hitKart(victim, race, fx, source) {
  if (victim.finished || victim.spin > 0) return;
  if (victim.shield > 0) {
    victim.shield = 0;
    race.banner = victim.id === 0 ? 'SHIELD BLOCKED IT!' : `${victim.name} BLOCKED ${source}`;
    fx.block(victim);
    return;
  }
  victim.spin = 1.15; // exactly one full spin, then control returns
  victim.boost = 0;
  race.banner = victim.id === 0 ? 'SPUN OUT!' : `${victim.name} SPUN OUT!`;
  race.bannerT = 1.6;
  fx.hit(victim);
}

export function stepItems(race, dt, fx) {
  for (const crate of race.crates) {
    if (crate.taken > 0) { crate.taken -= dt; continue; }
    for (const kart of race.karts) {
      if (kart.item || kart.finished) continue;
      if ((kart.x - crate.x) ** 2 + (kart.y - crate.y) ** 2 < 44 ** 2) {
        crate.taken = 6;
        kart.item = drawItem(kart.place || 8, race.karts.length);
        kart.roulette = kart.id === 0 ? 0.85 : 0.4;
        if (kart.id === 0) fx.pickup(kart);
        break;
      }
    }
  }
  for (const peel of race.peels) {
    peel.age += dt;
    for (const kart of race.karts) {
      if (peel.age < 0.7 && kart.id === peel.owner) continue;
      if ((kart.x - peel.x) ** 2 + (kart.y - peel.y) ** 2 < 34 ** 2) {
        peel.dead = true;
        hitKart(kart, race, fx, 'A PEEL');
        break;
      }
    }
  }
  race.peels = race.peels.filter(p => !p.dead && p.age < 45);

  for (const rocket of race.rockets) {
    rocket.life -= dt;
    if (rocket.target && !rocket.target.finished) {
      const want = Math.atan2(rocket.target.y - rocket.y, rocket.target.x - rocket.x);
      let turn = Math.atan2(Math.sin(want - rocket.angle), Math.cos(want - rocket.angle));
      rocket.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, turn));
    }
    rocket.speed = Math.min(760, rocket.speed + 420 * dt);
    rocket.x += Math.cos(rocket.angle) * rocket.speed * dt;
    rocket.y += Math.sin(rocket.angle) * rocket.speed * dt;
    race.particles.push({
      x: rocket.x, y: rocket.y, vx: -Math.cos(rocket.angle) * 60 + (Math.random() - 0.5) * 50,
      vy: -Math.sin(rocket.angle) * 60 + (Math.random() - 0.5) * 50,
      life: 0.45, max: 0.45, size: 7, color: 'rgba(255,150,60,',
    });
    for (const kart of race.karts) {
      if (kart.id === rocket.owner) continue;
      if ((kart.x - rocket.x) ** 2 + (kart.y - rocket.y) ** 2 < 40 ** 2) {
        rocket.life = 0;
        hitKart(kart, race, fx, 'A ROCKET');
        break;
      }
    }
  }
  race.rockets = race.rockets.filter(r => r.life > 0);
}
