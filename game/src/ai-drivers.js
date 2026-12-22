// Rival drivers: racing line, corner braking, mild rubber-banding, item use.
import { TRACK } from './track.js';
import { useItem } from './items.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function aiInput(kart, race, dt, fx) {
  const look = 26 + Math.round((kart.speed || 0) / 22);
  const target = TRACK.pts[(kart.idx + look) % TRACK.n];
  // Lane wanders so rivals take different lines and overtake each other.
  const lane = kart.lane + Math.sin(race.time * 0.35 + kart.id * 1.7) * 34;
  const tx = target.x + target.nx * lane;
  const ty = target.y + target.ny * lane;
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = wrap(want - kart.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.1));

  // Brake by how sharply the road bends ahead, not by a fixed speed.
  const far = TRACK.pts[(kart.idx + 58) % TRACK.n];
  const bend = Math.abs(wrap(far.angle - TRACK.pts[kart.idx].angle));
  let targetSpeed = 430 * kart.skill * (1 - Math.min(0.52, bend * 0.42));
  const player = race.karts[0];
  const gap = kart.progress - player.progress;
  if (gap > 900) targetSpeed *= 0.94;       // leaders ease off a touch
  if (gap < -900) targetSpeed *= 1.045;     // trailers fight back
  if (kart.surface === 'grass') targetSpeed = Math.min(targetSpeed, 240);

  // Swerve around a peel that is right in the path.
  let avoid = 0;
  for (const peel of race.peels) {
    const dx = peel.x - kart.x, dy = peel.y - kart.y;
    const aheadDist = dx * Math.cos(kart.angle) + dy * Math.sin(kart.angle);
    const sideDist = -dx * Math.sin(kart.angle) + dy * Math.cos(kart.angle);
    if (aheadDist > 20 && aheadDist < 130 && Math.abs(sideDist) < 42) avoid = sideDist > 0 ? -0.8 : 0.8;
  }

  kart.aiThink -= dt;
  if (kart.aiThink <= 0) {
    kart.aiThink = 0.5 + Math.random() * 1.4;
    if (kart.item && kart.roulette <= 0 && Math.random() < 0.72) useItem(kart, race, fx);
    if (Math.random() < 0.16) kart.lane = (Math.random() - 0.5) * 95;
  }

  return {
    steer: Math.max(-1, Math.min(1, steer + avoid)),
    throttle: (kart.fwdSpeed || 0) < targetSpeed,
    brake: (kart.fwdSpeed || 0) > targetSpeed + 55,
    drift: Math.abs(diff) > 0.62 && (kart.fwdSpeed || 0) > 250,
  };
}
