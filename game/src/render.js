// Painting Lanternmere: sky by the clock, layered water, the dock, the
// angler, a bending rod, and fish drawn to look like their species.
import { DEPTHS, GEAR, SPOTS, periodOf, priceOf, timeLabel } from "./config.js";
import { dayWorth, snapLimit, unsoldValue } from "./world.js";
import { fightHint } from "./fishing.js";
import { clamp, lerp } from "./random.js";

export const W = 1280, H = 800, PANEL_X = 928, WATER_Y = 438;
const SKIES = [
  { top: "#2c4a72", mid: "#7fa8c9", low: "#f6c98b", sun: "#ffd98a", water: "#2e6b7e", deep: "#123c4c" },
  { top: "#3d7ca8", mid: "#9fd0e8", low: "#eaf3d8", sun: "#fff3b0", water: "#2f7f8f", deep: "#164e5e" },
  { top: "#274b7a", mid: "#6f9cc4", low: "#f2b879", sun: "#ffcf7d", water: "#256173", deep: "#0e3547" },
  { top: "#1d2c52", mid: "#5d5f96", low: "#e88a5f", sun: "#ffb36b", water: "#1d4e63", deep: "#0a2c3d" },
];
function skyFor(world) {
  const m = world.minute;
  if (m < 8 * 60) return SKIES[0];
  if (m < 16.5 * 60) return SKIES[1];
  if (m < 18.5 * 60) return SKIES[2];
  return SKIES[3];
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
export function panelBox(ctx, x, y, w, h, fill = "rgba(10,32,44,.82)") {
  rr(ctx, x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = "rgba(243,233,210,.28)"; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size = 17, color = "#f3e9d2", align = "left", weight = "") {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "alphabetic";
  ctx.fillText(s, x, y);
}
export function drawFish(ctx, fish, x, y, size, angle = 0, flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(flip, 1);
  const L = size, bodyH = size * (fish.shape === "deep" ? 0.52 : fish.shape === "eel" ? 0.2 : 0.36);
  if (fish.glow) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.95);
    glow.addColorStop(0, "rgba(255,214,110,.55)"); glow.addColorStop(1, "rgba(255,214,110,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, L * 0.95, 0, 7); ctx.fill();
  }
  // tail
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0); ctx.lineTo(-L * 0.72, -bodyH * 0.85);
  ctx.quadraticCurveTo(-L * 0.6, 0, -L * 0.72, bodyH * 0.85); ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -bodyH, 0, bodyH);
  grad.addColorStop(0, fish.body); grad.addColorStop(0.62, fish.body); grad.addColorStop(1, fish.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.48, 0);
  ctx.quadraticCurveTo(-L * 0.1, -bodyH, L * 0.34, -bodyH * 0.55);
  ctx.quadraticCurveTo(L * 0.58, -bodyH * 0.12, L * 0.58, 0);
  ctx.quadraticCurveTo(L * 0.58, bodyH * 0.12, L * 0.34, bodyH * 0.55);
  ctx.quadraticCurveTo(-L * 0.1, bodyH, -L * 0.48, 0);
  ctx.fill();
  ctx.save(); ctx.clip(); // markings stay inside the body
  // markings: stripes for perch/pikelet, spots for the rest
  ctx.strokeStyle = fish.mark; ctx.globalAlpha = 0.55; ctx.lineWidth = Math.max(2, size * 0.045);
  if (fish.id === "perch" || fish.id === "pikelet") {
    for (let i = 0; i < 4; i++) {
      const sx = -L * 0.28 + i * L * 0.17;
      ctx.beginPath(); ctx.moveTo(sx, -bodyH * 0.72); ctx.quadraticCurveTo(sx + 6, 0, sx, bodyH * 0.72); ctx.stroke();
    }
  } else {
    ctx.fillStyle = fish.mark;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.3 + (i % 3) * L * 0.24, (i < 3 ? -1 : 1) * bodyH * 0.34, size * 0.035, 0, 7);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.12, -bodyH * 0.78); ctx.quadraticCurveTo(L * 0.08, -bodyH * 1.45, L * 0.26, -bodyH * 0.6);
  ctx.quadraticCurveTo(L * 0.05, -bodyH * 0.72, -L * 0.12, -bodyH * 0.78); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(L * 0.08, bodyH * 0.3); ctx.quadraticCurveTo(-L * 0.08, bodyH * 1.05, L * 0.24, bodyH * 0.62);
  ctx.closePath(); ctx.fill();
  // gill, eye, mouth
  ctx.strokeStyle = "rgba(20,40,50,.45)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(L * 0.3, 0, bodyH * 0.62, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = "#10222c";
  ctx.beginPath(); ctx.arc(L * 0.42, -bodyH * 0.22, Math.max(2.4, size * 0.045), 0, 7); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(L * 0.435, -bodyH * 0.27, Math.max(1, size * 0.016), 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(20,40,50,.6)";
  ctx.beginPath(); ctx.arc(L * 0.55, bodyH * 0.08, size * 0.05, 0.4, 2.2); ctx.stroke();
  if (fish.glow) { // the crown lantern
    ctx.strokeStyle = "#8a5518"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(L * 0.34, -bodyH * 0.8);
    ctx.quadraticCurveTo(L * 0.62, -bodyH * 1.7, L * 0.8, -bodyH * 1.25); ctx.stroke();
    ctx.fillStyle = "#ffe9a3";
    ctx.beginPath(); ctx.arc(L * 0.82, -bodyH * 1.18, size * 0.09, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function drawSky(ctx, world, t) {
  const sky = skyFor(world);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top); grad.addColorStop(0.62, sky.mid); grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, PANEL_X, WATER_Y);
  const dayT = clamp((world.minute - 300) / 900, 0, 1);
  const sunX = lerp(120, 800, dayT), sunY = 330 - Math.sin(dayT * Math.PI) * 235;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  halo.addColorStop(0, "rgba(255,220,150,.75)"); halo.addColorStop(1, "rgba(255,220,150,0)");
  ctx.fillStyle = halo; ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  // drifting clouds
  ctx.fillStyle = "rgba(255,252,240,.5)";
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + t * (4 + i)) % 1080) - 80, cy = 58 + (i % 3) * 44;
    for (const [dx, dy, rx, ry] of [[0, 0, 52, 19], [36, 5, 38, 15], [-38, 6, 34, 14], [6, -11, 34, 16]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, rx, ry, 0, 0, 7); ctx.fill();
    }
  }
  // far hills and pine line
  ctx.fillStyle = "rgba(38,74,86,.55)";
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= PANEL_X; x += 46) ctx.lineTo(x, WATER_Y - 66 - Math.sin(x * 0.008 + world.spot.sky * 2) * 42 - (x % 138) * 0.12);
  ctx.lineTo(PANEL_X, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(24,54,58,.8)";
  for (let x = 8; x < PANEL_X; x += 34) {
    const h = 34 + ((x * 37) % 29);
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y - 8); ctx.lineTo(x + 9, WATER_Y - 8 - h); ctx.lineTo(x + 18, WATER_Y - 8);
    ctx.closePath(); ctx.fill();
  }
  return sky;
}
function drawWater(ctx, world, t, sky) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, sky.water); grad.addColorStop(1, sky.deep);
  ctx.fillStyle = grad; ctx.fillRect(0, WATER_Y, PANEL_X, H - WATER_Y);
  // sun glitter path
  const dayT = clamp((world.minute - 300) / 900, 0, 1);
  const sunX = lerp(120, 800, dayT);
  ctx.fillStyle = "rgba(255,224,160,.34)";
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 12 + i * 7.4;
    const w = 16 + i * 2.6 + Math.sin(t * 2.2 + i * 1.7) * 12;
    ctx.fillRect(sunX - w / 2 + Math.sin(t * 1.4 + i) * 9, y, w, 2.6);
  }
  // wave strokes
  ctx.strokeStyle = "rgba(220,245,255,.28)"; ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    ctx.beginPath();
    for (let x = 0; x <= PANEL_X; x += 16) {
      const y = WATER_Y + 22 + row * 38 + Math.sin(x * 0.02 + t * (1.1 + row * 0.13) + row) * 3.4;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // underwater silhouettes drifting past
  ctx.globalAlpha = 0.16; ctx.fillStyle = "#06222e";
  for (let i = 0; i < 6; i++) {
    const fx = ((i * 190 + t * (9 + i * 2)) % 1040) - 60;
    const fy = WATER_Y + 90 + (i % 3) * 82 + Math.sin(t + i * 2) * 7;
    ctx.beginPath(); ctx.ellipse(fx, fy, 34, 10, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(fx - 32, fy); ctx.lineTo(fx - 50, fy - 11); ctx.lineTo(fx - 50, fy + 11); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // reeds at the edges
  for (const baseX of [16, 44, 884, 908]) {
    for (let i = 0; i < 7; i++) {
      const x = baseX + i * 6, sway = Math.sin(t * 1.3 + i + baseX) * 5;
      ctx.strokeStyle = i % 2 ? "#3e6b4a" : "#557f52"; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(x, H - 40);
      ctx.quadraticCurveTo(x + sway, WATER_Y + 70, x + sway * 1.7, WATER_Y - 34 - (i % 3) * 17);
      ctx.stroke();
      if (i % 3 === 0) { ctx.fillStyle = "#7a5230"; ctx.fillRect(x + sway * 1.55 - 3, WATER_Y - 62 - (i % 3) * 17, 6, 24); }
    }
  }
}
function drawDockAndAngler(ctx, bend, t) {
  // dock planks and posts
  ctx.fillStyle = "#6d4a2f";
  for (let i = 0; i < 6; i++) ctx.fillRect(28 + i * 46, 492, 42, 15);
  ctx.fillStyle = "#54371f";
  ctx.fillRect(20, 507, 292, 10);
  for (const x of [52, 168, 284]) ctx.fillRect(x, 507, 15, 150);
  ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = 2;
  for (const x of [60, 176, 292]) {
    ctx.beginPath(); ctx.ellipse(x, 662, 30 + Math.sin(t * 2 + x) * 5, 6, 0, 0, 7); ctx.stroke();
  }
  // lantern on a post: the lake's namesake
  ctx.fillStyle = "#4a3421"; ctx.fillRect(66, 398, 8, 96);
  const glow = ctx.createRadialGradient(70, 388, 4, 70, 388, 74);
  glow.addColorStop(0, "rgba(255,205,110,.8)"); glow.addColorStop(1, "rgba(255,205,110,0)");
  ctx.fillStyle = glow; ctx.fillRect(-10, 310, 160, 160);
  ctx.fillStyle = "#2c2118"; rr(ctx, 54, 368, 32, 40, 6); ctx.fill();
  ctx.fillStyle = "#ffd98a"; rr(ctx, 59, 374, 22, 27, 4); ctx.fill();
  // bucket of the day's catch
  ctx.fillStyle = "#7d8b93";
  ctx.beginPath(); ctx.moveTo(118, 452); ctx.lineTo(158, 452); ctx.lineTo(152, 492); ctx.lineTo(124, 492); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#aebbc2"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(138, 452, 19, Math.PI, 0); ctx.stroke();
  // angler: coat, hat, arms to the rod
  const ax = 238, ay = 492;
  ctx.strokeStyle = "#23343f"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 62); ctx.lineTo(ax - 14, ay - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6, ay - 62); ctx.lineTo(ax + 20, ay - 4); ctx.stroke();
  ctx.fillStyle = "#b8573f";
  ctx.beginPath();
  ctx.moveTo(ax - 21, ay - 58); ctx.quadraticCurveTo(ax - 24, ay - 128, ax, ay - 138);
  ctx.quadraticCurveTo(ax + 25, ay - 128, ax + 21, ay - 58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8b98d";
  ctx.beginPath(); ctx.arc(ax + 2, ay - 152, 17, 0, 7); ctx.fill();
  ctx.fillStyle = "#33586b";
  ctx.beginPath(); ctx.ellipse(ax + 2, ay - 166, 30, 8, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 2, ay - 168, 17, Math.PI, 0); ctx.fill();
  // rod: grip at the hands, tip pulled down by the bend
  const grip = { x: ax + 34, y: ay - 104 };
  const tip = { x: grip.x + 196, y: grip.y - 118 + bend * 92 };
  ctx.strokeStyle = "#e8b98d"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 12, ay - 118); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 4, ay - 102); ctx.lineTo(grip.x - 14, grip.y + 16); ctx.stroke();
  ctx.strokeStyle = "#3a2a1c"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(grip.x - 34, grip.y + 30);
  ctx.quadraticCurveTo(grip.x + 96, grip.y - 88 + bend * 46, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = "#c9a86a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(grip.x - 6, grip.y + 18, 11, 0, 7); ctx.stroke();
  return tip;
}
function drawLine(ctx, tip, target, tension) {
  const sag = clamp(46 - tension * 0.42, 2, 46);
  ctx.strokeStyle = tension > 78 ? "rgba(255,170,140,.95)" : "rgba(245,250,255,.88)";
  ctx.lineWidth = tension > 78 ? 2.4 : 1.7;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();
}
function drawBobber(ctx, x, y, dip) {
  ctx.fillStyle = "#f6f2e6";
  ctx.beginPath(); ctx.arc(x, y + dip * 13, 9, 0, 7); ctx.fill();
  ctx.fillStyle = "#d84a35";
  ctx.beginPath(); ctx.arc(x, y + dip * 13, 9, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y + 8, 20 + dip * 12, 5, 0, 0, 7); ctx.stroke();
}
function bar(ctx, x, y, w, frac, color, label, value) {
  text(ctx, label, x, y - 6, 14.5, "#cfe3ea");
  text(ctx, value, x + w, y - 6, 14.5, "#f3e9d2", "right", "bold");
  rr(ctx, x, y, w, 15, 7); ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fill();
  rr(ctx, x, y, Math.max(8, w * clamp(frac, 0, 1)), 15, 7); ctx.fillStyle = color; ctx.fill();
}
export function drawPanel(ctx, state) {
  const { world } = state;
  ctx.fillStyle = "#0d2a3a"; ctx.fillRect(PANEL_X, 0, W - PANEL_X, H);
  ctx.fillStyle = "rgba(255,217,138,.16)"; ctx.fillRect(PANEL_X, 0, 3, H);
  const x = PANEL_X + 22, w = W - PANEL_X - 44;
  text(ctx, "LANTERNMERE", x, 42, 25, "#ffd98a", "left", "bold");
  text(ctx, "one cast at dusk", x, 65, 15.5, "#a9c8d4");
  text(ctx, `Day ${world.day} · ${timeLabel(world.minute)}`, x + w, 42, 19, "#f3e9d2", "right", "bold");
  text(ctx, periodOf(world.minute).label, x + w, 65, 15, "#a9c8d4", "right");
  bar(ctx, x, 92, w, world.energy / 100, "#8fd0a0", "Energy", `${Math.round(world.energy)}`);
  text(ctx, `Coins  ${world.coins}`, x, 146, 19, "#ffd98a", "left", "bold");
  text(ctx, `Caught today  ${world.log.length + world.soldToday}`, x + w, 146, 17, "#f3e9d2", "right");
  // spots
  text(ctx, "SPOT  (keys 1–3)", x, 182, 14, "#8fb6c6", "left", "bold");
  SPOTS.forEach((spot, i) => {
    const y = 192 + i * 47, active = world.spot.id === spot.id;
    rr(ctx, x, y, w, 41, 10);
    ctx.fillStyle = active ? "rgba(255,201,110,.24)" : "rgba(255,255,255,.06)"; ctx.fill();
    ctx.strokeStyle = active ? "#ffc96e" : "rgba(255,255,255,.14)"; ctx.lineWidth = active ? 2 : 1; ctx.stroke();
    text(ctx, `${spot.key}  ${spot.name}`, x + 12, y + 26, 17.5, active ? "#ffe2a8" : "#e7f0f2", "left", active ? "bold" : "");
    text(ctx, `${spot.range[0]}–${spot.range[1]} m`, x + w - 12, y + 26, 15, "#a9c8d4", "right");
  });
  text(ctx, world.spot.blurb, x, 352, 14.5, "#cfe3ea");
  // depth
  text(ctx, "LURE DEPTH  (Q / E)", x, 384, 14, "#8fb6c6", "left", "bold");
  DEPTHS.forEach((depth, i) => {
    const bw = (w - 16) / 3, bx = x + i * (bw + 8), active = world.depthIndex === i;
    rr(ctx, bx, 394, bw, 38, 9);
    ctx.fillStyle = active ? "rgba(127,196,216,.32)" : "rgba(255,255,255,.06)"; ctx.fill();
    ctx.strokeStyle = active ? "#7fc4d8" : "rgba(255,255,255,.14)"; ctx.stroke();
    text(ctx, depth.label.split(" ")[0], bx + bw / 2, 418, 16, active ? "#dff5ff" : "#cfe3ea", "center", active ? "bold" : "");
  });
  // catch log: what the day was worth, always on screen
  text(ctx, "CATCH LOG", x, 466, 14, "#8fb6c6", "left", "bold");
  text(ctx, `unsold ${unsoldValue(world)}c`, x + w, 466, 15, "#ffd98a", "right");
  panelBox(ctx, x, 476, w, 150, "rgba(255,255,255,.05)");
  if (world.log.length === 0) {
    text(ctx, world.soldToday ? "Sold. The bucket is empty —" : "Nothing yet. The lake is", x + 14, 508, 16, "#a9c8d4");
    text(ctx, world.soldToday ? "cast again while light lasts." : "listening for your first cast.", x + 14, 532, 16, "#a9c8d4");
  } else {
    world.log.slice(-5).forEach((entry, i) => {
      const y = 504 + i * 24;
      text(ctx, entry.name, x + 14, y, 15.5, "#f3e9d2");
      text(ctx, `${entry.kg.toFixed(2)} kg · ${entry.value}c`, x + w - 14, y, 15, "#ffd98a", "right");
    });
  }
  text(ctx, `Day's worth so far: ${dayWorth(world)} coins`, x, 656, 18, "#ffe2a8", "left", "bold");
  if (world.best) text(ctx, `Best: ${world.best.name} · ${world.best.value}c`, x, 682, 15, "#a9c8d4");
  rr(ctx, x, 700, w, 44, 11); ctx.fillStyle = "rgba(255,201,110,.9)"; ctx.fill();
  text(ctx, "SHOP & SELL  (B)", x + w / 2, 728, 18, "#33240e", "center", "bold");
  text(ctx, "H help · M sound · P pause", x + w / 2, 772, 14, "#7fa3b3", "center");
}
function drawFightHud(ctx, state) {
  const { world, fight } = state;
  panelBox(ctx, 196, 26, 536, 128);
  text(ctx, `${fight.fish.name} — ${fight.fish.style}`, 464, 58, 21, "#ffe2a8", "center", "bold");
  const limit = snapLimit(world);
  bar(ctx, 224, 84, 480, fight.tension / limit,
    fight.tension > limit * 0.78 ? "#ff7a5c" : fight.tension > limit * 0.5 ? "#ffc96e" : "#8fd0a0",
    "Line tension", `${Math.round(fight.tension)} / ${limit}`);
  bar(ctx, 224, 126, 480, fight.stamina / fight.maxStamina, "#7fc4d8",
    "Fish stamina", `${Math.max(0, Math.round(fight.stamina))}`);
  panelBox(ctx, 196, 716, 536, 56, "rgba(10,32,44,.78)");
  text(ctx, fightHint(fight, world), 464, 751, 19, "#f3e9d2", "center", "bold");
  if (fight.pullT > 0 && fight.pullDir !== 0) {
    const dir = fight.pullDir, cx = 464 + dir * 196;
    panelBox(ctx, cx - 86, 168, 172, 58, "rgba(120,52,26,.88)");
    ctx.fillStyle = "#ffc96e";
    ctx.beginPath();
    ctx.moveTo(cx + dir * 58, 197); ctx.lineTo(cx + dir * 22, 180); ctx.lineTo(cx + dir * 22, 214);
    ctx.closePath(); ctx.fill();
    text(ctx, dir < 0 ? "PULL LEFT" : "PULL RIGHT", cx - dir * 22, 204, 16.5, "#fff3d8", "center", "bold");
  }
}
function drawCastHud(ctx, state) {
  const { cast, world } = state;
  if (cast.phase === "charging" || cast.phase === "aim") {
    panelBox(ctx, 246, 700, 436, 72, "rgba(10,32,44,.78)");
    const [lo, hi] = world.spot.range;
    text(ctx, cast.phase === "aim" ? `Aim with the mouse · hold to charge · sweet water ${lo}–${hi} m`
      : `Power ${Math.round(cast.power)}% · angle ${Math.round(cast.angle)}° — release to cast!`,
      464, 728, 16.5, "#f3e9d2", "center");
    rr(ctx, 276, 740, 376, 15, 7); ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fill();
    const grad = ctx.createLinearGradient(276, 0, 652, 0);
    grad.addColorStop(0, "#8fd0a0"); grad.addColorStop(0.7, "#ffc96e"); grad.addColorStop(1, "#ff7a5c");
    rr(ctx, 276, 740, Math.max(8, 376 * cast.power / 100), 15, 7); ctx.fillStyle = grad; ctx.fill();
  }
  if (cast.phase === "waiting") {
    panelBox(ctx, 286, 716, 356, 52, "rgba(10,32,44,.72)");
    text(ctx, cast.dip > 0.25 ? "A nibble… not yet. Read the bobber." : "Waiting… nibbles tease, the plunge is real.",
      464, 749, 17, "#f3e9d2", "center");
  }
  if (cast.phase === "bite") {
    ctx.fillStyle = "#ffc96e";
    ctx.beginPath(); ctx.arc(state.bobber.x, state.bobber.y - 64, 27, 0, 7); ctx.fill();
    text(ctx, "!", state.bobber.x, state.bobber.y - 50, 38, "#33240e", "center", "bold");
    panelBox(ctx, 316, 716, 296, 52, "rgba(120,52,26,.88)");
    text(ctx, "THE PLUNGE — HOOK NOW!", 464, 749, 19, "#fff3d8", "center", "bold");
  }
}
export function drawShop(ctx, state) {
  const { world } = state;
  ctx.fillStyle = "rgba(6,22,32,.72)"; ctx.fillRect(0, 0, PANEL_X, H);
  panelBox(ctx, 150, 104, 628, 592, "rgba(13,42,58,.97)");
  text(ctx, "The Lantern Shop", 464, 162, 34, "#ffd98a", "center", "bold");
  text(ctx, `Coins ${world.coins} · unsold catch ${unsoldValue(world)}c · day's worth ${dayWorth(world)}c`,
    464, 196, 18, "#cfe3ea", "center");
  rr(ctx, 250, 218, 428, 50, 12); ctx.fillStyle = "#ffc96e"; ctx.fill();
  text(ctx, world.log.length ? `SELL ${world.log.length} FISH FOR ${unsoldValue(world)} COINS  (S)` : "BUCKET EMPTY — GO FISH",
    464, 250, 18, "#33240e", "center", "bold");
  GEAR.forEach((gear, i) => {
    const y = 296 + i * 104, level = world.gear[gear.id];
    panelBox(ctx, 196, y, 536, 90, "rgba(255,255,255,.06)");
    text(ctx, `${gear.name}  ${"●".repeat(level)}${"○".repeat(gear.max - level)}`, 220, y + 36, 21, "#f3e9d2", "left", "bold");
    text(ctx, gear.blurb, 220, y + 64, 16, "#a9c8d4");
    const label = level >= gear.max ? "BEST" : `${priceOf(gear, level)}c`;
    rr(ctx, 616, y + 20, 92, 48, 10);
    ctx.fillStyle = level < gear.max && world.coins >= priceOf(gear, level) ? "#8fd0a0" : "rgba(255,255,255,.16)";
    ctx.fill();
    text(ctx, label, 662, y + 51, 18, "#17301f", "center", "bold");
  });
  text(ctx, "Click a price to buy · B or Esc to return to the water", 464, 656, 16, "#a9c8d4", "center");
}
export function drawCaught(ctx, state) {
  const { caught } = state;
  ctx.fillStyle = "rgba(6,22,32,.55)"; ctx.fillRect(0, 0, PANEL_X, H);
  panelBox(ctx, 224, 168, 480, 430, "rgba(13,42,58,.97)");
  text(ctx, caught.fish.rarity.toUpperCase(), 464, 222, 16, "#ffc96e", "center", "bold");
  drawFish(ctx, caught.fish, 464, 330, 250, -0.08);
  text(ctx, caught.fish.name, 464, 452, 34, "#ffe2a8", "center", "bold");
  text(ctx, `${caught.kg.toFixed(2)} kg · ${caught.value} coins · ${caught.fish.style}`, 464, 490, 19, "#cfe3ea", "center");
  text(ctx, `Catch counted: ${state.world.log.length + state.world.soldToday} today · log updated →`, 464, 528, 17, "#8fd0a0", "center");
  text(ctx, "SPACE / click to cast again", 464, 566, 16, "#a9c8d4", "center");
}
export function drawTitle(ctx, state) {
  ctx.fillStyle = "rgba(6,22,32,.42)"; ctx.fillRect(0, 0, PANEL_X, H);
  panelBox(ctx, 154, 120, 620, 520, "rgba(13,42,58,.94)");
  text(ctx, "LANTERNMERE", 464, 208, 56, "#ffd98a", "center", "bold");
  text(ctx, "one cast at dusk", 464, 244, 24, "#a9c8d4", "center");
  const lines = [
    "Aim with the mouse. Hold SPACE to charge, release to cast.",
    "Nibbles tease — hook only when the bobber plunges.",
    "Fight: hold SPACE to reel, release to give line.",
    "Counter the pull with A / D. Mind the tension bar.",
    "Pick a spot (1–3) and a lure depth (Q / E).",
    "Sell the catch, buy gear, and make the day worth it.",
  ];
  lines.forEach((line, i) => text(ctx, line, 464, 308 + i * 38, 19.5, "#f3e9d2", "center"));
  rr(ctx, 314, 548, 300, 56, 13); ctx.fillStyle = "#ffc96e"; ctx.fill();
  text(ctx, "CAST OFF", 464, 585, 23, "#33240e", "center", "bold");
}
export function drawDayEnd(ctx, state) {
  const { world } = state;
  ctx.fillStyle = "rgba(6,22,32,.68)"; ctx.fillRect(0, 0, PANEL_X, H);
  panelBox(ctx, 184, 150, 560, 470, "rgba(13,42,58,.97)");
  text(ctx, `Day ${world.day} is done`, 464, 226, 38, "#ffd98a", "center", "bold");
  text(ctx, state.grade, 464, 268, 20, "#cfe3ea", "center");
  const rows = [
    ["Fish caught", `${world.log.length + world.soldToday}`],
    ["Sold for", `${world.earnedToday} coins`],
    ["Still in the bucket", `${unsoldValue(world)} coins`],
    ["The day was worth", `${dayWorth(world)} coins`],
    ["Best catch", world.best ? `${world.best.name} · ${world.best.value}c` : "—"],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 252, 336 + i * 44, 19, "#a9c8d4");
    text(ctx, value, 676, 336 + i * 44, 19, "#f3e9d2", "right", "bold");
  });
  rr(ctx, 314, 536, 300, 54, 13); ctx.fillStyle = "#ffc96e"; ctx.fill();
  text(ctx, "SLEEP → NEXT DAWN", 464, 571, 20, "#33240e", "center", "bold");
}
export function drawScene(ctx, state) {
  const { world, cast, fight, t } = state;
  const sky = drawSky(ctx, world, t);
  drawWater(ctx, world, t, sky);
  const bend = fight ? clamp(fight.tension / snapLimit(world), 0, 1) : cast.phase === "charging" ? cast.power / 220 : 0.08;
  const tip = drawDockAndAngler(ctx, bend, t);
  state.rodTip = tip;
  // ripples and splash particles
  for (const ripple of state.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - ripple.age / ripple.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, 8 + ripple.age * 46, 3 + ripple.age * 13, 0, 0, 7);
    ctx.stroke();
  }
  for (const p of state.particles) {
    ctx.fillStyle = `rgba(230,248,255,${clamp(1 - p.age / p.life, 0, 1)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  if (fight) {
    const fx = clamp(330 + fight.distance * 10.5, 360, 888);
    const leap = fight.leapT > 0 ? Math.sin((fight.leapT / 0.85) * Math.PI) : 0;
    const fy = WATER_Y + 26 - leap * 118 + Math.sin(t * 3.1) * 5;
    const angle = leap > 0 ? -0.55 + leap * 0.5 : Math.sin(t * 2.4) * 0.14;
    drawLine(ctx, tip, { x: fx + 34, y: fy - 8 }, fight.tension);
    if (leap < 0.25) { // shadow + wake while it stays under
      ctx.fillStyle = "rgba(6,34,46,.35)";
      ctx.beginPath(); ctx.ellipse(fx, WATER_Y + 34, 58, 13, 0, 0, 7); ctx.fill();
    }
    drawFish(ctx, fight.fish, fx, fy, 118 + fight.kg * 16, angle, fight.pullDir < 0 ? -1 : 1);
    state.fishPos = { x: fx, y: fy };
  } else if (cast.phase !== "aim" && cast.phase !== "charging") {
    drawLine(ctx, tip, state.bobber, cast.phase === "bite" ? 62 : 8);
    drawBobber(ctx, state.bobber.x, state.bobber.y, cast.dip);
    // lure depth marker under the bobber
    const depthY = WATER_Y + 40 + DEPTHS[world.depthIndex].lureY * 250;
    ctx.strokeStyle = "rgba(255,233,163,.5)"; ctx.setLineDash([4, 6]); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(state.bobber.x, state.bobber.y + 8); ctx.lineTo(state.bobber.x, depthY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#ffe9a3";
    ctx.beginPath(); ctx.arc(state.bobber.x, depthY, 5, 0, 7); ctx.fill();
  } else {
    // idle lure hanging from the rod tip, aim guide to the water
    const lure = { x: tip.x + 6, y: tip.y + 74 + Math.sin(t * 1.8) * 5 };
    drawLine(ctx, tip, lure, 4);
    drawBobber(ctx, lure.x, lure.y, 0);
    if (state.mode === "play") {
      const aimX = clamp(330 + (8 + cast.power * 0.52) * 10.5, 360, 888);
      ctx.strokeStyle = "rgba(255,233,163,.55)"; ctx.setLineDash([7, 8]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + aimX) / 2, tip.y - 130 - cast.angle, aimX, WATER_Y + 16);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.ellipse(aimX, WATER_Y + 18, 30, 8, 0, 0, 7); ctx.stroke();
    }
  }
  drawPanel(ctx, state);
  if (state.mode === "play" && fight && !state.showShop) drawFightHud(ctx, state);
  if (state.mode === "play" && !fight && !state.showShop) drawCastHud(ctx, state);
  if (state.mode === "play" && world.message && t - world.messageAt < 4.5 && !fight) {
    panelBox(ctx, 196, 24, 536, 48, "rgba(10,32,44,.72)");
    text(ctx, world.message, 464, 55, 17.5, "#ffe2a8", "center");
  }
  if (state.showShop) drawShop(ctx, state);
  if (state.mode === "caught") drawCaught(ctx, state);
  if (state.mode === "dayend") drawDayEnd(ctx, state);
  if (state.mode === "title") drawTitle(ctx, state);
  if (state.paused) {
    panelBox(ctx, 364, 352, 200, 64, "rgba(10,32,44,.9)");
    text(ctx, "PAUSED", 464, 394, 26, "#ffd98a", "center", "bold");
  }
}
