// The day on Lanternmere: clock, energy, purse, catch log and shop state.
// Fishing itself lives in fishing.js; drawing lives in render.js.
import { DAY, GEAR, SPOTS, priceOf } from "./config.js";
import { makeRandom } from "./random.js";

export function newWorld(seed = 20261214) {
  return {
    seed, rng: makeRandom(seed),
    day: 1, minute: DAY.startMinute, energy: 100,
    coins: 18, earnedToday: 0, soldToday: 0,
    spot: SPOTS[0], depthIndex: 1,
    gear: { rod: 0, line: 0, lure: 0 },
    log: [], best: null, totalCaught: 0,
    message: "Hold SPACE or the mouse to charge a cast.",
    messageAt: 0,
  };
}
export const unsoldValue = (world) => world.log.reduce((sum, c) => sum + c.value, 0);
export const dayWorth = (world) => world.earnedToday + unsoldValue(world);
export const snapLimit = (world) => 100 + world.gear.line * 15;
export const castRangeBonus = (world) => 1 + world.gear.rod * 0.12;
export const controlBonus = (world) => 1 + world.gear.rod * 0.06;
export const biteBonus = (world) => 1 + world.gear.lure * 0.12;
export const hookWindow = (world) => 1.15 + world.gear.lure * 0.18;

export function say(world, text, now) { world.message = text; world.messageAt = now; }

export function advanceClock(world, dtSeconds) {
  world.minute += dtSeconds / DAY.secondsPerMinute;
  return world.minute >= DAY.endMinute;
}
export function recordCatch(world, fish, kg, value) {
  const entry = { name: fish.name, rarity: fish.rarity, kg, value, minute: world.minute, day: world.day };
  world.log.push(entry);
  world.totalCaught += 1;
  if (!world.best || value > world.best.value) world.best = entry;
  return entry;
}
export function sellAll(world) {
  const value = unsoldValue(world);
  if (value <= 0) return 0;
  world.coins += value;
  world.earnedToday += value;
  world.soldToday += world.log.length;
  world.log = [];
  return value;
}
export function buyGear(world, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const level = world.gear[gearId];
  if (!gear || level >= gear.max) return { ok: false, why: "Already at its best." };
  const price = priceOf(gear, level);
  if (world.coins < price) return { ok: false, why: `Needs ${price} coins — sell the day's catch first.` };
  world.coins -= price;
  world.gear[gearId] += 1;
  return { ok: true, why: `${gear.name} is now level ${world.gear[gearId]}.` };
}
export function nextDay(world) {
  world.day += 1;
  world.minute = DAY.startMinute;
  world.energy = 100;
  world.earnedToday = 0;
  world.soldToday = 0;
  world.rng = makeRandom(world.seed + world.day * 7919);
}
export function gradeForDay(world) {
  const worth = dayWorth(world);
  if (worth >= 260) return "A lantern-lit legend of a day";
  if (worth >= 160) return "A fine day, well read";
  if (worth >= 90) return "A good day on the water";
  if (worth >= 40) return "A quiet day, honestly earned";
  return "The lake kept its secrets today";
}
