// game.js — Twin Harbor rules and frame: two harbor panels, ten planted
// differences per level, a clock, a streak, hints, and a counter that always
// says how many are left. Mouse clicks either panel; the keyboard drives a
// magnifier ring and marks with Enter. Three levels, dawn to lantern night.

import { LEVELS, DIFFERENCES, PANEL_W, PANEL_H } from './scenes.js';
import { paintHarborPanel } from './paint-harbor.js';
import {
  soundFind, soundMiss, soundHint, soundLevelClear, soundGameOver,
  soundTick, toggleMute, isMuted,
} from './audio.js';

const W = 1280, H = 720;
const PANEL_Y = 104;
const LEFT_X = 24, RIGHT_X = 660;
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

const state = {
  screen: 'title',        // title | playing | paused | clear | over | victory
  levelIndex: 0,
  found: new Set(),
  foundOrder: [],
  score: 0,
  streak: 0,
  bestStreak: 0,
  secondsLeft: 0,
  hintsLeft: 0,
  hintId: null,
  hintUntil: 0,
  toast: '',
  toastUntil: 0,
  misses: [],             // {x, y, at} red X marks, canvas space
  pops: new Map(),        // diff id -> timestamp found, for the ring pop
  cursor: { x: LEFT_X + 298, y: PANEL_Y + 276, visible: false },
  hover: null,
  lastTickSecond: -1,
  frozen: false,          // screenshot mode: clock held still
};

function level() { return LEVELS[state.levelIndex]; }
function remaining() { return level().diffs.length - state.found.size; }
function now() { return performance.now(); }

function startLevel(index, keepScore) {
  state.levelIndex = index;
  state.found = new Set();
  state.foundOrder = [];
  state.pops = new Map();
  state.misses = [];
  state.streak = 0;
  state.secondsLeft = level().seconds;
  state.hintsLeft = level().hints;
  state.hintId = null;
  if (!keepScore) state.score = 0;
  state.screen = 'playing';
  state.toast = `${level().name} — find ${level().diffs.length} differences!`;
  state.toastUntil = now() + 3400;
}

function markAt(cx, cy) {
  if (state.screen !== 'playing') return;
  // Which panel was clicked? Both count; coordinates fold into panel space.
  let px = null;
  if (cx >= LEFT_X && cx < LEFT_X + PANEL_W) px = cx - LEFT_X;
  else if (cx >= RIGHT_X && cx < RIGHT_X + PANEL_W) px = cx - RIGHT_X;
  const py = cy - PANEL_Y;
  if (px === null || py < 0 || py >= PANEL_H) return;

  for (const id of level().diffs) {
    if (state.found.has(id)) continue;
    const d = DIFFERENCES[id];
    if (Math.hypot(px - d.x, py - d.y) <= d.r + 8) {
      state.found.add(id);
      state.foundOrder.push(id);
      state.pops.set(id, now());
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      const gained = 100 + (state.streak - 1) * 25;
      state.score += gained;
      if (state.hintId === id) state.hintId = null;
      state.toast = `Found it — ${d.label}!  +${gained}`;
      state.toastUntil = now() + 3000;
      soundFind(state.streak);
      if (remaining() === 0) finishLevel();
      return;
    }
  }
  // A miss costs five seconds and the streak.
  state.streak = 0;
  state.secondsLeft = Math.max(0, state.secondsLeft - 5);
  state.misses.push({ x: cx, y: cy, at: now() });
  state.toast = 'Not there — minus 5 seconds!';
  state.toastUntil = now() + 1800;
  soundMiss();
  if (state.secondsLeft <= 0) gameOver();
}

function finishLevel() {
  const bonus = Math.round(state.secondsLeft) * 5;
  state.score += bonus;
  state.toast = `Harbor cleared! Time bonus +${bonus}`;
  state.toastUntil = now() + 4000;
  soundLevelClear();
  state.screen = state.levelIndex === LEVELS.length - 1 ? 'victory' : 'clear';
}

function gameOver() {
  state.screen = 'over';
  soundGameOver();
}

function useHint() {
  if (state.screen !== 'playing' || state.hintsLeft <= 0) return;
  const unfound = level().diffs.filter((id) => !state.found.has(id));
  if (!unfound.length) return;
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - 150);
  state.hintId = unfound[Math.floor(Math.random() * unfound.length)];
  state.hintUntil = now() + 2600;
  state.toast = 'A gull circles somewhere near a difference… (−150)';
  state.toastUntil = now() + 2400;
  soundHint();
}

// ---------- drawing ----------

function roundRect(x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function text(str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawHeader() {
  const grad = ctx.createLinearGradient(0, 0, 0, 96);
  grad.addColorStop(0, '#123a52');
  grad.addColorStop(1, '#0d2f42');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 96);

  text('⚓ TWIN HARBOR', 26, 32, 30, '#ffd166');
  text(level().name + '  ·  ' + level().tagline, 28, 66, 16, '#a9c9d6', 'left', 'normal');

  // The counter the whole game turns on: big, centred, impossible to miss.
  const left = remaining();
  roundRect(512, 12, 256, 72, 18, left === 0 ? '#2a9d5f' : '#e63946');
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(512, 12, 256, 72, 18); ctx.stroke();
  text(left === 0 ? 'ALL FOUND!' : `${left} LEFT TO FIND`, 640, 40, 31, '#ffffff', 'center');
  text(`${state.found.size} of ${level().diffs.length} differences found`, 640, 68, 15, '#ffe8ec', 'center', 'normal');

  // Clock with a draining bar that reddens under pressure.
  const secs = Math.max(0, Math.ceil(state.secondsLeft));
  const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
  const danger = state.secondsLeft <= 30 && state.screen === 'playing';
  text(`⏱ ${mm}:${ss}`, 1254, 30, 30, danger ? '#ff5964' : '#ffffff', 'right');
  roundRect(1010, 50, 244, 13, 6, 'rgba(255,255,255,0.18)');
  const frac = Math.max(0, Math.min(1, state.secondsLeft / level().seconds));
  if (frac > 0) roundRect(1010, 50, 244 * frac, 13, 6, danger ? '#ff5964' : '#ffd166');
  text(`Score ${state.score}` + (state.streak >= 2 ? `   🔥 streak ×${state.streak}` : ''),
    1254, 78, 17, '#dceef5', 'right');
}

function drawPanelFrame(x) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(x - 5, PANEL_Y - 5, PANEL_W + 10, PANEL_H + 10, 14, '#f8f4e8');
  ctx.restore();
}

function drawPanelLabel(x, label) {
  roundRect(x + 12, PANEL_Y + 10, 118, 28, 14, 'rgba(13,47,66,0.82)');
  text(label, x + 71, PANEL_Y + 25, 15, '#ffd166', 'center');
}

function drawFoundMarkers() {
  for (const id of state.foundOrder) {
    const d = DIFFERENCES[id];
    const age = now() - (state.pops.get(id) ?? 0);
    const pop = age < 380 ? 1 + 0.55 * (1 - age / 380) : 1;
    for (const ox of [LEFT_X, RIGHT_X]) {
      const x = ox + d.x, y = PANEL_Y + d.y, r = (d.r + 4) * pop;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = 4; ctx.stroke();
      // Numbered badge so pairs are easy to match across panels.
      const n = state.foundOrder.indexOf(id) + 1;
      ctx.beginPath(); ctx.arc(x + r * 0.72, y - r * 0.72, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#e63946'; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
      text(String(n), x + r * 0.72, y - r * 0.71, 15, '#ffffff', 'center');
    }
  }
}

function drawHintRing() {
  if (!state.hintId || now() > state.hintUntil) return;
  const d = DIFFERENCES[state.hintId];
  const pulse = 78 + Math.sin(now() / 160) * 14;
  for (const ox of [LEFT_X, RIGHT_X]) {
    ctx.beginPath();
    ctx.arc(ox + d.x, PANEL_Y + d.y, pulse, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,209,102,0.95)';
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  text('🦅', LEFT_X + d.x, PANEL_Y + d.y - pulse - 6, 26, '#ffd166', 'center');
}

function drawMisses() {
  state.misses = state.misses.filter((m) => now() - m.at < 700);
  for (const m of state.misses) {
    const a = 1 - (now() - m.at) / 700;
    ctx.strokeStyle = `rgba(230,57,70,${a})`;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x - 16, m.y - 16); ctx.lineTo(m.x + 16, m.y + 16);
    ctx.moveTo(m.x + 16, m.y - 16); ctx.lineTo(m.x - 16, m.y + 16);
    ctx.stroke();
  }
}

function drawCursorRing() {
  const ring = state.cursor.visible ? state.cursor : state.hover;
  if (!ring || state.screen !== 'playing') return;
  ctx.beginPath(); ctx.arc(ring.x, ring.y, 26, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(ring.x, ring.y, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd166'; ctx.fill();
  line(ring.x + 19, ring.y + 19, ring.x + 34, ring.y + 34);
  function line(x1, y1, x2, y2) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
  }
}

const BUTTONS = [
  { id: 'hint', x: 872, label: () => `💡 Hint ×${state.hintsLeft} (H)` },
  { id: 'pause', x: 1046, label: () => (state.screen === 'paused' ? '▶ Resume (P)' : '⏸ Pause (P)') },
  { id: 'restart', x: 1172, label: () => '↻ Restart (R)' },
];

function drawFooter() {
  ctx.fillStyle = '#0d2f42';
  ctx.fillRect(0, 664, W, H - 664);
  // Found pips: one per difference, filled as they fall.
  for (let i = 0; i < level().diffs.length; i++) {
    const x = 40 + i * 34, y = 692;
    ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fillStyle = i < state.found.size ? '#2a9d5f' : 'rgba(255,255,255,0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    text(i < state.found.size ? '✓' : '?', x, y + 1, 15, '#ffffff', 'center');
  }
  if (state.toast && now() < state.toastUntil) {
    roundRect(408, 672, 452, 40, 20, 'rgba(255,209,102,0.16)');
    // Long find labels shrink to fit the toast pill instead of spilling out.
    let size = 16.5;
    ctx.font = `bold ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    while (ctx.measureText(state.toast).width > 428 && size > 11) {
      size -= 0.5;
      ctx.font = `bold ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    }
    text(state.toast, 634, 693, size, '#ffe9b0', 'center');
  }
  for (const b of BUTTONS) {
    const w = b.id === 'hint' ? 162 : b.id === 'pause' ? 114 : 96;
    roundRect(b.x, 674, w, 36, 18, '#1d4e63');
    ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(b.x, 674, w, 36, 18); ctx.stroke();
    text(b.label(), b.x + w / 2, 693, 15, '#ffffff', 'center');
  }
}

function drawOverlay(title, lines, buttonLabel) {
  ctx.fillStyle = 'rgba(5,18,29,0.62)';
  ctx.fillRect(0, 96, W, H - 96);
  roundRect(340, 196, 600, 330, 24, 'rgba(13,47,66,0.97)');
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(340, 196, 600, 330, 24); ctx.stroke();
  text(title, 640, 262, 44, '#ffd166', 'center');
  lines.forEach((ln, i) => text(ln, 640, 318 + i * 34, 20, '#dceef5', 'center', 'normal'));
  roundRect(490, 446, 300, 56, 28, '#e63946');
  text(buttonLabel, 640, 475, 23, '#ffffff', 'center');
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0a2436';
  ctx.fillRect(0, 0, W, H);
  drawHeader();

  const diffSet = new Set(level().diffs);
  drawPanelFrame(LEFT_X);
  drawPanelFrame(RIGHT_X);
  paintHarborPanel(ctx, LEFT_X, PANEL_Y, level().palette, new Set());
  paintHarborPanel(ctx, RIGHT_X, PANEL_Y, level().palette, diffSet);
  drawPanelLabel(LEFT_X, 'HARBOR A');
  drawPanelLabel(RIGHT_X, 'HARBOR B');
  text('⇄', 640, PANEL_Y + PANEL_H / 2, 30, '#ffd166', 'center');
  drawFoundMarkers();
  drawHintRing();
  drawMisses();
  drawCursorRing();
  drawFooter();

  if (state.screen === 'title') {
    drawOverlay('⚓ TWIN HARBOR', [
      'Two harbors, side by side. Ten things changed.',
      'Click a difference in either picture to ring it.',
      'Wrong clicks cost 5 seconds. Hints cost 150 points.',
      'Dawn, regatta noon, then lantern night — good hunting!',
    ], '▶  Start hunting');
  } else if (state.screen === 'paused') {
    drawOverlay('⏸ Paused', ['The tide waits for no one… except now.'], '▶  Resume (P)');
  } else if (state.screen === 'clear') {
    drawOverlay('🎉 Harbor cleared!', [
      `Score ${state.score} · best streak ×${state.bestStreak}`,
      `Next: ${LEVELS[state.levelIndex + 1].name}`,
      LEVELS[state.levelIndex + 1].tagline,
    ], '▶  Next harbor');
  } else if (state.screen === 'over') {
    drawOverlay('🌫 The fog rolled in…', [
      `You found ${state.found.size} of ${level().diffs.length} differences.`,
      `Score ${state.score} · best streak ×${state.bestStreak}`,
      'The harbor keeps its secrets — this time.',
    ], '↻  Try again');
  } else if (state.screen === 'victory') {
    drawOverlay('🏆 Master of Twin Harbor!', [
      'All three harbors, every difference found.',
      `Final score ${state.score} · best streak ×${state.bestStreak}`,
      'The gulls salute you.',
    ], '↻  Play again');
  }
}

// ---------- loop ----------

let lastFrame = now();
function frame() {
  const t = now();
  const dt = Math.min(0.1, (t - lastFrame) / 1000);
  lastFrame = t;
  if (state.screen === 'playing' && !state.frozen) {
    state.secondsLeft -= dt;
    const whole = Math.ceil(state.secondsLeft);
    if (whole <= 10 && whole > 0 && whole !== state.lastTickSecond) {
      state.lastTickSecond = whole;
      soundTick();
    }
    if (state.secondsLeft <= 0) {
      state.secondsLeft = 0;
      gameOver();
    }
  }
  draw();
  requestAnimationFrame(frame);
}

// ---------- input ----------

function canvasPos(evt) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - r.left) * (W / r.width),
    y: (evt.clientY - r.top) * (H / r.height),
  };
}

function advance() {
  if (state.screen === 'title') startLevel(0, false);
  else if (state.screen === 'clear') startLevel(state.levelIndex + 1, true);
  else if (state.screen === 'over') startLevel(state.levelIndex, true);
  else if (state.screen === 'victory') startLevel(0, false);
  else if (state.screen === 'paused') state.screen = 'playing';
}

canvas.addEventListener('click', (evt) => {
  canvas.focus();
  const p = canvasPos(evt);
  for (const b of BUTTONS) {
    const w = b.id === 'hint' ? 162 : b.id === 'pause' ? 114 : 96;
    if (p.x >= b.x && p.x <= b.x + w && p.y >= 674 && p.y <= 710) {
      if (b.id === 'hint') useHint();
      else if (b.id === 'pause') togglePause();
      else startLevel(state.levelIndex, true);
      return;
    }
  }
  if (state.screen !== 'playing') { advance(); return; }
  markAt(p.x, p.y);
});

canvas.addEventListener('mousemove', (evt) => {
  const p = canvasPos(evt);
  state.hover = p;
  state.cursor.visible = false;
});

function togglePause() {
  if (state.screen === 'playing') state.screen = 'paused';
  else if (state.screen === 'paused') state.screen = 'playing';
}

window.addEventListener('keydown', (evt) => {
  const key = evt.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) evt.preventDefault();
  if (key === 'h') useHint();
  else if (key === 'p') togglePause();
  else if (key === 'r') startLevel(state.levelIndex, state.screen !== 'title');
  else if (key === 'm') {
    state.toast = toggleMute() ? 'Sound off' : 'Sound on';
    state.toastUntil = now() + 1500;
  } else if (key.startsWith('arrow')) {
    state.cursor.visible = true;
    const step = evt.shiftKey ? 42 : 14;
    if (key === 'arrowleft') state.cursor.x -= step;
    if (key === 'arrowright') state.cursor.x += step;
    if (key === 'arrowup') state.cursor.y -= step;
    if (key === 'arrowdown') state.cursor.y += step;
    state.cursor.x = Math.max(LEFT_X, Math.min(RIGHT_X + PANEL_W, state.cursor.x));
    state.cursor.y = Math.max(PANEL_Y, Math.min(PANEL_Y + PANEL_H, state.cursor.y));
  } else if (key === 'enter' || key === ' ') {
    if (state.screen === 'playing' && state.cursor.visible) markAt(state.cursor.x, state.cursor.y);
    else advance();
  }
});

// ---------- screenshot staging (?shot=…) ----------
// Real game states, staged deterministically so screenshots show the hunt
// mid-action: markers rung, several differences still hiding, counter live.
function stageShot(name) {
  state.frozen = true;
  if (name === 'cover') {
    startLevel(0, false);
    ['gull', 'lighthouseBand', 'sailStripe', 'crate'].forEach((id) => {
      state.found.add(id); state.foundOrder.push(id);
    });
    state.score = 475; state.streak = 4; state.bestStreak = 4;
    state.secondsLeft = 134;
    state.toast = 'Found it — the big sail lost its red stripe!  +175';
    state.toastUntil = now() + 60000;
    state.hover = { x: RIGHT_X + 436, y: PANEL_Y + 302 };
  } else if (name === 'regatta') {
    startLevel(1, true);
    state.score = 1325;
    ['cloud', 'door', 'barrel'].forEach((id) => {
      state.found.add(id); state.foundOrder.push(id);
    });
    state.streak = 3; state.secondsLeft = 96; state.hintsLeft = 2;
    state.hintId = 'sign'; state.hintUntil = now() + 60000;
    state.toast = 'A gull circles somewhere near a difference… (−150)';
    state.toastUntil = now() + 60000;
  } else if (name === 'night') {
    startLevel(2, true);
    state.score = 2875;
    ['sun', 'lampRoom', 'clock', 'windowRound', 'sailStripe', 'lantern'].forEach((id) => {
      state.found.add(id); state.foundOrder.push(id);
    });
    state.streak = 6; state.bestStreak = 6;
    state.secondsLeft = 27; state.hintsLeft = 1;
    state.toast = 'Found it — the dock lantern went out!  +225';
    state.toastUntil = now() + 60000;
    state.cursor = { x: LEFT_X + 458, y: PANEL_Y + 470, visible: true };
  } else if (name === 'clear') {
    startLevel(0, false);
    for (const id of level().diffs) { state.found.add(id); state.foundOrder.push(id); }
    state.score = 1975; state.bestStreak = 8; state.secondsLeft = 63;
    state.screen = 'clear';
    state.toast = 'Harbor cleared! Time bonus +315';
    state.toastUntil = now() + 60000;
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  document.body.classList.add('shot');
  stageShot(shot);
}
else {
  state.levelIndex = 0;
  state.secondsLeft = LEVELS[0].seconds;
  state.hintsLeft = LEVELS[0].hints;
}
canvas.focus();
requestAnimationFrame(frame);
