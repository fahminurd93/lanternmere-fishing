// Cast, bite and fight: the reading game at the heart of Lanternmere.
// Nibbles tease; only the plunge is a bite. In the fight, reeling tires
// the fish but loads the line — giving line saves the line and rests it.
import { DEPTHS, SPECIES, periodOf } from "./config.js";
import { biteBonus, castRangeBonus, controlBonus, hookWindow, snapLimit } from "./world.js";
import { clamp } from "./random.js";

export function newCast(world) {
  return {
    phase: "aim", power: 0, chargeDir: 1, angle: 42,
    distance: 0, bobberX: 0, bobberY: 0, flyT: 0,
    wait: 0, nibbleAt: 0, nibblesLeft: 0, dip: 0, dipT: 0,
    fish: null, biteT: 0, quality: "good",
  };
}
export function chargeCast(cast, dt) {
  cast.power += cast.chargeDir * dt * 95;
  if (cast.power >= 100) { cast.power = 100; cast.chargeDir = -1; }
  if (cast.power <= 8) { cast.power = 8; cast.chargeDir = 1; }
}
export function releaseCast(world, cast) {
  const arc = Math.sin((2 * cast.angle * Math.PI) / 180);
  cast.distance = Math.round((4 + cast.power * 0.52 * arc) * castRangeBonus(world));
  const [lo, hi] = world.spot.range;
  cast.quality = cast.distance < lo ? "short" : cast.distance > hi ? "long" : "good";
  cast.phase = "flying";
  cast.flyT = 0;
  world.energy = Math.max(0, world.energy - 6);
  return cast;
}
function pickFish(world, cast) {
  const depth = DEPTHS[world.depthIndex].id;
  const period = periodOf(world.minute);
  const pool = SPECIES.filter((s) => s.depth === depth);
  const spotBonus = world.spot.bonusDepth === depth ? 1.3 : 0.85;
  const quality = cast.quality === "good" ? 1 : 0.45;
  const appetite = period.bite * spotBonus * quality * biteBonus(world);
  if (!world.rng.chance(clamp(0.34 * appetite, 0.05, 0.92))) return null;
  return world.rng.weighted(pool, (s) => s.weight * (s.rarity === "Legendary" && period.id === "day" ? 0.4 : 1));
}
export function landCast(world, cast) {
  cast.phase = "waiting";
  cast.wait = world.rng.range(2.2, 6.5);
  cast.nibblesLeft = world.rng.int(0, 3);
  cast.nibbleAt = world.rng.range(0.8, 2.4);
  cast.fish = pickFish(world, cast);
  cast.dip = 0;
  return cast;
}
// Returns an event name for sound/message handling: nibble, bite, gone.
export function updateWaiting(world, cast, dt) {
  cast.dipT = Math.max(0, cast.dipT - dt);
  cast.dip = cast.dipT > 0 ? Math.sin((cast.dipT / 0.45) * Math.PI) : 0;
  if (cast.phase === "bite") {
    cast.biteT -= dt;
    cast.dip = 1;
    if (cast.biteT <= 0) { cast.phase = "aim"; return "gone"; }
    return null;
  }
  cast.wait -= dt;
  if (cast.nibblesLeft > 0) {
    cast.nibbleAt -= dt;
    if (cast.nibbleAt <= 0) {
      cast.nibblesLeft -= 1;
      cast.nibbleAt = world.rng.range(0.9, 2.2);
      cast.dipT = 0.45;
      return "nibble";
    }
  }
  if (cast.wait <= 0) {
    if (!cast.fish) { cast.phase = "aim"; return "empty"; }
    cast.phase = "bite";
    cast.biteT = hookWindow(world);
    return "bite";
  }
  return null;
}
export function hookFish(world, cast) {
  if (cast.phase !== "bite" || !cast.fish) return null;
  const fish = cast.fish;
  const kg = Math.round(world.rng.range(fish.kg[0], fish.kg[1]) * 100) / 100;
  const sizeBonus = 0.75 + (kg - fish.kg[0]) / Math.max(0.01, fish.kg[1] - fish.kg[0]) * 0.7;
  return {
    fish, kg, value: Math.max(2, Math.round(fish.value * sizeBonus)),
    stamina: fish.stamina, maxStamina: fish.stamina,
    tension: 34, distance: cast.distance, maxDistance: cast.distance + 14,
    pullDir: world.rng.pick([-1, 0, 1]), pullT: world.rng.range(fish.burst[0], fish.burst[1]),
    restT: 0, time: 0, leapT: 0, shakeT: 0,
  };
}
// input: {reel, steer} where steer is -1, 0 or 1 (A/D or arrow keys).
// Returns: landed, snapped, shaken, escaped, or null while it fights on.
export function updateFight(world, fight, input, dt) {
  fight.time += dt;
  fight.leapT = Math.max(0, fight.leapT - dt);
  if (fight.pullT > 0) {
    fight.pullT -= dt;
    if (fight.pullT <= 0) fight.restT = world.rng.range(0.5, 1.3);
  } else {
    fight.restT -= dt;
    if (fight.restT <= 0) {
      fight.pullDir = world.rng.pick([-1, -1, 0, 1, 1]);
      fight.pullT = world.rng.range(fight.fish.burst[0], fight.fish.burst[1]);
      if (world.rng.chance(0.4)) fight.leapT = 0.85;
    }
  }
  const pulling = fight.pullT > 0;
  const countered = pulling && fight.pullDir !== 0 && input.steer === -fight.pullDir;
  const matched = pulling && fight.pullDir !== 0 && input.steer === fight.pullDir;
  const spotLoad = world.spot.id === "pier" ? 1.18 : 1;
  if (input.reel) {
    const drain = (pulling ? 4.1 : 8.6) * controlBonus(world);
    fight.stamina -= drain * dt;
    fight.distance = Math.max(2.5, fight.distance - (pulling ? 0.9 : 3.1) * dt);
    let load = pulling ? fight.fish.pull * 1.3 * spotLoad : fight.fish.pull * 0.42;
    if (countered) load *= 0.58;
    if (matched) load *= 1.4;
    fight.tension += load * dt;
  } else {
    fight.tension -= 17.5 * dt;
    fight.stamina = Math.min(fight.maxStamina, fight.stamina + 3.1 * dt);
    fight.distance = Math.min(fight.maxDistance, fight.distance + (pulling ? 2.6 : 0.7) * dt);
  }
  fight.tension = clamp(fight.tension, 0, snapLimit(world) + 20);
  if (fight.tension >= snapLimit(world)) return "snapped";
  if (fight.tension <= 4 && pulling) {
    fight.shakeT += dt;
    if (fight.shakeT > 0.9) return "shaken";
  } else fight.shakeT = Math.max(0, fight.shakeT - dt * 2);
  if (fight.distance >= fight.maxDistance && pulling) return "escaped";
  if (fight.stamina <= 0 || fight.distance <= 2.6) return "landed";
  if (fight.time > 75) return "escaped";
  return null;
}
export function fightHint(fight, world) {
  if (fight.tension > snapLimit(world) * 0.78) return "Line singing — release SPACE, give it line!";
  if (fight.pullT > 0 && fight.pullDir < 0) return "It runs LEFT — hold D to counter, ease the reel.";
  if (fight.pullT > 0 && fight.pullDir > 0) return "It runs RIGHT — hold A to counter, ease the reel.";
  if (fight.pullT > 0) return "It surges out — feather the reel, don't force it.";
  return "It rests — hold SPACE and reel it home.";
}
