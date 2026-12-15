// audio.js — tiny WebAudio harbor sounds, synthesized, no files.
// A find rings a buoy bell, a miss thuds like a dropped crate, a hint
// whistles like a gull, and finishing a level plays a little shanty arpeggio.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type, gainPeak, slideTo) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }

// Buoy bell: two bright partials, higher as the streak grows.
export function soundFind(streak) {
  const base = 740 + Math.min(streak, 8) * 45;
  tone(base, 0, 0.35, 'sine', 0.22);
  tone(base * 1.5, 0.02, 0.28, 'sine', 0.12);
  tone(base * 2, 0.05, 0.2, 'triangle', 0.07);
}

export function soundMiss() {
  tone(140, 0, 0.18, 'triangle', 0.2, 82);
}

export function soundHint() {
  tone(1250, 0, 0.22, 'sine', 0.1, 1750);
  tone(1500, 0.16, 0.2, 'sine', 0.08, 1100);
}

export function soundLevelClear() {
  [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.16));
}

export function soundGameOver() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.34, 'triangle', 0.15));
}

export function soundTick() {
  tone(980, 0, 0.06, 'square', 0.045);
}
