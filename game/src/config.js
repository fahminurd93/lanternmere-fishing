// Lanternmere field guide: species, spots, gear and the shape of a day.
// Every name here is invented for this lake; nothing is borrowed.
export const DAY = { startMinute: 5 * 60, endMinute: 20 * 60, secondsPerMinute: 1.6 };
export const DEPTHS = [
  { id: "surface", label: "Surface 0–1 m", lureY: 0.12 },
  { id: "mid", label: "Mid 1–4 m", lureY: 0.45 },
  { id: "deep", label: "Deep 4–8 m", lureY: 0.8 },
];
// fight: pull strength, stamina, burst length, favourite direction changes
export const SPECIES = [
  { id: "shiner", name: "Glassfin Shiner", rarity: "Common", depth: "surface", value: 8,
    weight: 30, kg: [0.1, 0.4], pull: 7, stamina: 26, burst: [0.7, 1.3], style: "quick zigzags",
    body: "#bfe6ef", belly: "#f4fbff", fin: "#7fc4d8", mark: "#3d7f96", shape: "slim" },
  { id: "chub", name: "Mudbell Chub", rarity: "Common", depth: "mid", value: 12,
    weight: 26, kg: [0.4, 1.1], pull: 10, stamina: 40, burst: [1.0, 1.8], style: "short surges",
    body: "#a8a06b", belly: "#e8dfae", fin: "#7d744a", mark: "#5d5636", shape: "round" },
  { id: "perch", name: "Reedstripe Perch", rarity: "Uncommon", depth: "mid", value: 22,
    weight: 17, kg: [0.5, 1.6], pull: 14, stamina: 58, burst: [1.2, 2.2], style: "side pulls",
    body: "#7fae6d", belly: "#eef3c8", fin: "#e08a3c", mark: "#33512c", shape: "deep" },
  { id: "bream", name: "Emberback Bream", rarity: "Uncommon", depth: "deep", value: 30,
    weight: 13, kg: [0.8, 2.4], pull: 16, stamina: 78, burst: [1.8, 3.0], style: "heavy steady pull",
    body: "#c98a4b", belly: "#f2d8a7", fin: "#9c5a2e", mark: "#6e3d1e", shape: "deep" },
  { id: "eel", name: "Mooncoil Eel", rarity: "Rare", depth: "deep", value: 55,
    weight: 7, kg: [0.7, 2.0], pull: 18, stamina: 92, burst: [2.2, 3.6], style: "long outward runs",
    body: "#5d6fa8", belly: "#cdd8f5", fin: "#39477a", mark: "#e8ecff", shape: "eel" },
  { id: "roach", name: "Blueglass Roach", rarity: "Rare", depth: "surface", value: 65,
    weight: 5, kg: [0.3, 0.9], pull: 17, stamina: 66, burst: [0.6, 1.1], style: "sharp turns",
    body: "#6fb7d9", belly: "#eaf7ff", fin: "#3f7fa8", mark: "#1f4d73", shape: "slim" },
  { id: "pikelet", name: "Thornjaw Pikelet", rarity: "Very rare", depth: "mid", value: 100,
    weight: 3, kg: [1.8, 4.5], pull: 24, stamina: 125, burst: [1.0, 2.0], style: "powerful bursts",
    body: "#5f7d4f", belly: "#dfe8b8", fin: "#425c36", mark: "#e6f0c0", shape: "long" },
  { id: "lantern", name: "Crowned Lanternfish", rarity: "Legendary", depth: "deep", value: 180,
    weight: 1.2, kg: [1.2, 3.2], pull: 21, stamina: 150, burst: [2.6, 4.2], style: "slow pull, sudden run",
    body: "#e8b64c", belly: "#fff0bd", fin: "#c47f2a", mark: "#8a5518", shape: "round", glow: true },
];
export const SPOTS = [
  { id: "dock", name: "Dock Dawn", key: "1", range: [5, 22], bonusDepth: "surface",
    blurb: "Shiners rise with the mist. Gentle water, honest bites.", sky: 0 },
  { id: "reed", name: "Reed Bay", key: "2", range: [10, 36], bonusDepth: "mid",
    blurb: "Perch patrol the reed line. Watch for side pulls.", sky: 1 },
  { id: "pier", name: "Deep Pier", key: "3", range: [20, 56], bonusDepth: "deep",
    blurb: "Cold, dark, generous. Fights here hit harder.", sky: 2 },
];
export const GEAR = [
  { id: "rod", name: "Willow Rod", base: 40, max: 3, blurb: "+12% cast range, +6% control" },
  { id: "line", name: "Braided Line", base: 30, max: 3, blurb: "+15 snap limit per level" },
  { id: "lure", name: "Lantern Lure", base: 25, max: 3, blurb: "+12% bites, wider hook window" },
];
export const priceOf = (gear, level) => Math.round(gear.base * Math.pow(1.8, level));
export function timeLabel(minute) {
  const h = Math.floor(minute / 60), m = Math.floor(minute % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
export function periodOf(minute) {
  if (minute < 8 * 60) return { id: "dawn", label: "Dawn rise", bite: 1.5 };
  if (minute >= 17 * 60) return { id: "dusk", label: "Dusk rise", bite: 1.55 };
  if (minute >= 11 * 60 && minute < 15 * 60) return { id: "noon", label: "Bright noon", bite: 0.65 };
  return { id: "day", label: "Open day", bite: 1.0 };
}
