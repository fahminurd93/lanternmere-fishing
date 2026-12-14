// Tiny synthesised lake sounds: no files, no network, muted with M.
let ctx = null, muted = false;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; return muted; }
function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.08, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), amp = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noise(dur, gain = 0.05, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 900;
  const amp = ctx.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}
export const sfx = {
  cast() { noise(0.35, 0.04); tone(520, 0.3, "sine", 0.03, 180); },
  splash(big = false) { noise(big ? 0.5 : 0.25, big ? 0.1 : 0.055); },
  nibble() { tone(880, 0.07, "sine", 0.035); },
  bite() { tone(1180, 0.12, "triangle", 0.09); tone(1560, 0.16, "triangle", 0.08, null, 0.09); },
  hook() { tone(300, 0.18, "square", 0.045, 720); noise(0.2, 0.07); },
  reelTick() { tone(1900, 0.03, "square", 0.018); },
  snap() { tone(1400, 0.22, "sawtooth", 0.07, 160); noise(0.3, 0.08); },
  caught(rare = false) {
    [523, 659, 784, rare ? 1046 : 880].forEach((f, i) => tone(f, 0.28, "triangle", 0.075, null, i * 0.11));
    noise(0.45, 0.06);
  },
  coin() { tone(1320, 0.1, "triangle", 0.06); tone(1760, 0.18, "triangle", 0.055, null, 0.08); },
  ui() { tone(660, 0.06, "sine", 0.035); },
  dayEnd() { [392, 330, 262].forEach((f, i) => tone(f, 0.4, "sine", 0.06, null, i * 0.22)); },
};
