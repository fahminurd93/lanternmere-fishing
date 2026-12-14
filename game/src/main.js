// Lanternmere entry point: input, the day loop, and screenshot scenes.
// ?shot=fight|cast|catch|shop stages a fixed moment for the dossier.
import { DEPTHS, GEAR, SPECIES, SPOTS } from "./config.js";
import {
  advanceClock, buyGear, gradeForDay, newWorld, nextDay, recordCatch, say, sellAll,
} from "./world.js";
import {
  chargeCast, hookFish, landCast, newCast, releaseCast, updateFight, updateWaiting,
} from "./fishing.js";
import { PANEL_X, WATER_Y, drawScene } from "./render.js";
import { clamp } from "./random.js";
import { isMuted, sfx, toggleMute } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
document.body.classList.add("ready");

const state = {
  world: newWorld(), cast: null, fight: null, caught: null,
  mode: "title", showShop: false, paused: false,
  t: 0, mouse: { x: 640, y: 300 }, keys: new Set(),
  bobber: { x: 640, y: WATER_Y + 16 }, rodTip: { x: 468, y: 270 }, fishPos: null,
  particles: [], ripples: [], grade: "", shot: null, reelTickT: 0,
};
state.cast = newCast(state.world);

function splash(x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y, vx: (Math.random() - 0.5) * 190 * power, vy: -Math.random() * 210 * power - 40,
      r: 1.6 + Math.random() * 2.8, age: 0, life: 0.55 + Math.random() * 0.4,
    });
  }
  state.ripples.push({ x, y: y + 6, age: 0, life: 1.4 });
}
function resetCast(message) {
  state.cast = newCast(state.world);
  state.fight = null;
  if (message) say(state.world, message, state.t);
}
function endDay() {
  state.grade = gradeForDay(state.world);
  state.mode = "dayend";
  state.showShop = false;
  sfx.dayEnd();
}
function startCharge() {
  if (state.mode === "title") { state.mode = "play"; say(state.world, "Dawn on Lanternmere. Hold to charge your cast.", state.t); return; }
  if (state.mode === "caught") { state.mode = "play"; resetCast("Cast again — the light is still good."); return; }
  if (state.mode === "dayend") { nextDay(state.world); state.mode = "play"; resetCast(`Day ${state.world.day}. Mist, lanterns, first cast.`); return; }
  if (state.showShop || state.paused || state.fight) return;
  if (state.cast.phase === "bite") {
    const fight = hookFish(state.world, state.cast);
    if (fight) {
      state.fight = fight;
      sfx.hook(); splash(state.bobber.x, WATER_Y + 14, 26, 1.3);
      say(state.world, `Hooked! ${fight.fish.name} — read the pull.`, state.t);
    }
    return;
  }
  if (state.cast.phase === "waiting") {
    say(state.world, "Too soon — that was only a nibble. Wait for the plunge.", state.t);
    sfx.nibble();
    return;
  }
  if (state.cast.phase === "aim") {
    if (state.world.energy < 6) { say(state.world, "Arms like lead. Sell up or sleep (B).", state.t); return; }
    state.cast.phase = "charging";
    state.cast.power = 8;
    state.cast.chargeDir = 1;
  }
}
function releaseCharge() {
  if (state.mode !== "play" || state.fight || state.showShop) return;
  if (state.cast.phase !== "charging") return;
  releaseCast(state.world, state.cast);
  sfx.cast();
}
function castLanded() {
  const cast = state.cast;
  state.bobber.x = clamp(330 + cast.distance * 10.5, 360, 888);
  state.bobber.y = WATER_Y + 16;
  landCast(state.world, cast);
  sfx.splash();
  splash(state.bobber.x, WATER_Y + 12, 18, 0.9);
  const depth = DEPTHS[state.world.depthIndex].label;
  say(state.world, cast.quality === "good"
    ? `${cast.distance} m, ${depth}. Sweet water. Watch the bobber.`
    : `${cast.distance} m — ${cast.quality === "short" ? "short of" : "past"} the sweet water (${state.world.spot.range[0]}–${state.world.spot.range[1]} m). Fewer bites.`,
    state.t);
}
function fightEnded(result) {
  const fight = state.fight;
  if (result === "landed") {
    const entry = recordCatch(state.world, fight.fish, fight.kg, fight.value);
    state.caught = { fish: fight.fish, kg: fight.kg, value: fight.value, entry };
    state.mode = "caught";
    state.world.energy = Math.max(0, state.world.energy - 4);
    sfx.caught(fight.fish.rarity === "Rare" || fight.fish.rarity === "Legendary" || fight.fish.rarity === "Very rare");
    splash(360, WATER_Y + 10, 34, 1.4);
    state.fight = null;
    state.cast = newCast(state.world);
    return;
  }
  const words = {
    snapped: "SNAP. The line parted — give line when it sings.",
    shaken: "It shook free in the slack. Keep gentle tension on.",
    escaped: "Gone into the deep. It was stronger than the day.",
  };
  sfx.snap();
  if (state.fishPos) splash(state.fishPos.x, WATER_Y + 12, 22, 1.1);
  resetCast(words[result] || "It got away.");
}
function update(dt) {
  state.t += dt;
  for (const p of state.particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const r of state.ripples) r.age += dt;
  state.ripples = state.ripples.filter((r) => r.age < r.life);
  if (state.mode !== "play" || state.paused || state.showShop) return;
  if (advanceClock(state.world, dt) && !state.fight) { endDay(); return; }
  const cast = state.cast;
  cast.angle = clamp(72 - (state.mouse.y / 800) * 58, 14, 70);
  if (cast.phase === "charging") chargeCast(cast, dt);
  if (cast.phase === "flying") {
    cast.flyT += dt / 0.85;
    const from = state.rodTip;
    const toX = clamp(330 + cast.distance * 10.5, 360, 888);
    state.bobber.x = from.x + (toX - from.x) * cast.flyT;
    state.bobber.y = from.y + (WATER_Y + 16 - from.y) * cast.flyT
      - Math.sin(clamp(cast.flyT, 0, 1) * Math.PI) * (90 + cast.angle * 1.6);
    if (cast.flyT >= 1) castLanded();
  }
  if (cast.phase === "waiting" || cast.phase === "bite") {
    const event = updateWaiting(state.world, cast, dt);
    if (event === "nibble") { sfx.nibble(); state.ripples.push({ x: state.bobber.x, y: WATER_Y + 22, age: 0, life: 1 }); }
    if (event === "bite") { sfx.bite(); splash(state.bobber.x, WATER_Y + 12, 20, 1); }
    if (event === "gone") resetCast("It spat the lure. The plunge waits for no one.");
    if (event === "empty") resetCast("Nothing stirred. Change depth, spot, or cast into sweet water.");
  }
  if (state.fight) {
    const reel = state.keys.has(" ") || state.keys.has("mouse");
    const steer = (state.keys.has("a") || state.keys.has("arrowleft") ? -1 : 0)
      + (state.keys.has("d") || state.keys.has("arrowright") ? 1 : 0);
    if (reel) {
      state.reelTickT -= dt;
      if (state.reelTickT <= 0) { sfx.reelTick(); state.reelTickT = 0.14; }
    }
    const result = updateFight(state.world, state.fight, { reel, steer }, dt);
    if (state.fight && state.fight.leapT > 0.8) splash(state.fishPos?.x ?? 640, WATER_Y + 12, 14, 1);
    if (result) fightEnded(result);
  }
}
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (800 / rect.height),
  };
}
function panelClick(pos) {
  const world = state.world, x = PANEL_X + 22, w = 1280 - PANEL_X - 44;
  if (pos.x < x || pos.x > x + w) return false;
  SPOTS.forEach((spot, i) => {
    if (pos.y >= 192 + i * 47 && pos.y <= 233 + i * 47 && world.spot.id !== spot.id) {
      world.spot = spot; resetCast(`${spot.name}. ${spot.blurb}`); sfx.ui();
    }
  });
  DEPTHS.forEach((depth, i) => {
    const bw = (w - 16) / 3, bx = x + i * (bw + 8);
    if (pos.x >= bx && pos.x <= bx + bw && pos.y >= 394 && pos.y <= 432) {
      world.depthIndex = i; say(world, `Lure set: ${depth.label}.`, state.t); sfx.ui();
    }
  });
  if (pos.y >= 700 && pos.y <= 744) { state.showShop = true; sfx.ui(); }
  return true;
}
function shopClick(pos) {
  const world = state.world;
  if (pos.x >= 250 && pos.x <= 678 && pos.y >= 218 && pos.y <= 268) {
    const sold = sellAll(world);
    say(world, sold ? `Sold for ${sold} coins. The lantern keeper approves.` : "Bucket is empty.", state.t);
    if (sold) sfx.coin();
    return;
  }
  GEAR.forEach((gear, i) => {
    const y = 296 + i * 104;
    if (pos.x >= 616 && pos.x <= 708 && pos.y >= y + 20 && pos.y <= y + 68) {
      const result = buyGear(world, gear.id);
      say(world, result.why, state.t);
      if (result.ok) sfx.coin(); else sfx.nibble();
    }
  });
}
canvas.addEventListener("pointermove", (event) => { state.mouse = canvasPos(event); });
canvas.addEventListener("pointerdown", (event) => {
  const pos = canvasPos(event);
  state.mouse = pos;
  if (state.showShop) { shopClick(pos); return; }
  if (pos.x >= PANEL_X && state.mode === "play") { panelClick(pos); return; }
  state.keys.add("mouse");
  startCharge();
});
window.addEventListener("pointerup", () => {
  const wasMouse = state.keys.has("mouse");
  state.keys.delete("mouse");
  if (wasMouse) releaseCharge();
});
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if ([" ", "arrowleft", "arrowright", "arrowup", "arrowdown"].includes(key)) event.preventDefault();
  if (event.repeat) return;
  state.keys.add(key);
  const world = state.world;
  if (key === " ") startCharge();
  if (key === "m") say(world, toggleMute() ? "Sound off." : "Sound on.", state.t);
  if (key === "p") state.paused = !state.paused;
  if (key === "b" || key === "escape") { state.showShop = key === "b" ? !state.showShop : false; sfx.ui(); }
  if (key === "h" && state.mode === "play") { state.mode = "title"; }
  if (key === "s" && state.showShop) shopClick({ x: 464, y: 243 });
  if (["1", "2", "3"].includes(key) && state.mode === "play" && !state.fight) {
    world.spot = SPOTS[Number(key) - 1];
    resetCast(`${world.spot.name}. ${world.spot.blurb}`);
  }
  if ((key === "q" || key === "e") && state.mode === "play") {
    world.depthIndex = clamp(world.depthIndex + (key === "e" ? 1 : -1), 0, DEPTHS.length - 1);
    say(world, `Lure set: ${DEPTHS[world.depthIndex].label}.`, state.t);
  }
  if (key === "enter" && state.mode !== "play") startCharge();
});
window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  state.keys.delete(key);
  if (key === " ") releaseCharge();
});
// ---- staged screenshot scenes (real game state, frozen clock) ----
function stageShot(name) {
  const world = state.world;
  state.shot = name;
  state.t = 12.4;
  state.mode = "play";
  const perch = SPECIES.find((s) => s.id === "perch");
  const lantern = SPECIES.find((s) => s.id === "lantern");
  const pikelet = SPECIES.find((s) => s.id === "pikelet");
  const seedLog = () => {
    world.log = [
      { name: "Glassfin Shiner", rarity: "Common", kg: 0.32, value: 9, minute: 380, day: 1 },
      { name: "Reedstripe Perch", rarity: "Uncommon", kg: 1.24, value: 27, minute: 512, day: 1 },
      { name: "Emberback Bream", rarity: "Uncommon", kg: 1.86, value: 36, minute: 905, day: 1 },
    ];
    world.best = world.log[2];
    world.coins = 64;
  };
  if (name === "fight") {
    world.minute = 17 * 60 + 42; world.spot = SPOTS[2]; world.depthIndex = 2; world.energy = 58;
    seedLog();
    state.fight = {
      fish: lantern, kg: 2.41, value: 196, stamina: 61, maxStamina: 150,
      tension: 72, distance: 31, maxDistance: 45, pullDir: 1, pullT: 1.6,
      restT: 0, time: 18, leapT: 0.62, shakeT: 0,
    };
    splash(656, WATER_Y + 14, 22, 1.2);
  } else if (name === "cast") {
    world.minute = 6 * 60 + 35; world.spot = SPOTS[1]; world.depthIndex = 1; world.energy = 84;
    seedLog(); world.log = world.log.slice(0, 2);
    state.cast.phase = "bite"; state.cast.distance = 24; state.cast.dip = 1; state.cast.fish = perch;
    state.bobber = { x: 582, y: WATER_Y + 16 };
    splash(582, WATER_Y + 14, 18, 1);
  } else if (name === "catch") {
    world.minute = 18 * 60 + 8; world.spot = SPOTS[1]; world.depthIndex = 1; world.energy = 46;
    seedLog();
    world.log.push({ name: pikelet.name, rarity: pikelet.rarity, kg: 3.18, value: 124, minute: 1088, day: 1 });
    world.best = world.log[3];
    state.caught = { fish: pikelet, kg: 3.18, value: 124 };
    state.mode = "caught";
  } else if (name === "shop") {
    world.minute = 19 * 60 + 12; world.spot = SPOTS[0]; world.depthIndex = 0; world.energy = 34;
    seedLog(); world.gear = { rod: 1, line: 1, lure: 0 }; world.earnedToday = 42; world.soldToday = 3;
    state.showShop = true;
  } else if (name === "title") {
    world.minute = 5 * 60 + 40; state.mode = "title";
  }
}
const shotParam = new URLSearchParams(location.search).get("shot");
if (shotParam) stageShot(shotParam);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.shot) update(dt);
  else { // keep particles settled in staged scenes
    for (const p of state.particles) { p.age += dt * 0.25; p.x += p.vx * dt * 0.25; p.y += p.vy * dt * 0.25; p.vy += 130 * dt; }
    state.particles = state.particles.filter((p) => p.age < p.life);
  }
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
export { state };
