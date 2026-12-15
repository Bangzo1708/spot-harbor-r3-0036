// paint-harbor.js — draws one Twin Harbor panel. The left panel is painted
// with an empty difference set, the right with the level's planted set, so
// the two pictures are identical except exactly where a difference says so.
// Everything is flat vector shapes on canvas: no images, no network, and a
// fixed seed keeps sparkles and stars in the same place on both panels.

import { PANEL_W, PANEL_H } from './scenes.js';

// Small deterministic PRNG so both panels (and every screenshot) agree.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawSky(ctx, pal, diff) {
  const grad = ctx.createLinearGradient(0, 0, 0, 340);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  rect(ctx, 0, 0, PANEL_W, 340, grad);

  if (pal.night) {
    const rand = seeded(4242);
    for (let i = 0; i < 90; i++) {
      const x = rand() * PANEL_W, y = rand() * 230, r = 0.8 + rand() * 1.6;
      circle(ctx, x, y, r, 'rgba(255,255,240,0.85)');
    }
  }

  // Sun (or moon at night) — difference: its colour.
  const sunColor = diff.has('sun') ? pal.sunAlt : pal.sun;
  circle(ctx, 502, 74, 52, pal.night ? 'rgba(244,241,222,0.18)' : 'rgba(255,217,77,0.30)');
  circle(ctx, 502, 74, 34, sunColor);
  if (pal.night) {
    circle(ctx, 490, 64, 7, 'rgba(180,175,150,0.55)');
    circle(ctx, 514, 86, 5, 'rgba(180,175,150,0.55)');
    circle(ctx, 508, 58, 4, 'rgba(180,175,150,0.45)');
  } else {
    ctx.strokeStyle = 'rgba(255,190,60,0.8)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(502 + Math.cos(a) * 44, 74 + Math.sin(a) * 44);
      ctx.lineTo(502 + Math.cos(a) * 58, 74 + Math.sin(a) * 58);
      ctx.stroke();
    }
  }

  drawCloud(ctx, 178, 62, pal, diff.has('cloud'));
  drawCloud(ctx, 392, 46, pal, false);
  drawCloud(ctx, 96, 128, pal, false);

  // Gulls — difference: the middle one is gone.
  drawGull(ctx, 252, 108, 13, pal);
  if (!diff.has('gull')) drawGull(ctx, 302, 92, 15, pal);
  drawGull(ctx, 352, 116, 12, pal);
  drawGull(ctx, 428, 132, 11, pal);
}

function drawCloud(ctx, x, y, pal, extraPuff) {
  const fill = pal.night ? 'rgba(70,85,130,0.85)' : 'rgba(255,255,255,0.92)';
  circle(ctx, x - 34, y + 8, 20, fill);
  circle(ctx, x, y - 6, 27, fill);
  circle(ctx, x + 36, y + 8, 21, fill);
  rect(ctx, x - 52, y + 2, 106, 20, fill);
  if (extraPuff) circle(ctx, x + 58, y - 12, 17, fill);
}

function drawGull(ctx, x, y, s, pal) {
  ctx.strokeStyle = pal.night ? '#c9d4e8' : '#33566b';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x - s * 0.55, y, s * 0.6, Math.PI * 1.15, Math.PI * 1.95);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + s * 0.55, y, s * 0.6, Math.PI * 1.05, Math.PI * 1.85);
  ctx.stroke();
}

function drawHills(ctx, pal) {
  poly(ctx, [[0, 300], [90, 238], [210, 282], [330, 232], [470, 278], [596, 244], [596, 340], [0, 340]], pal.hillFar);
  poly(ctx, [[0, 330], [130, 272], [290, 318], [430, 276], [596, 322], [596, 350], [0, 350]], pal.hill);
}

function drawLighthouse(ctx, pal, diff) {
  // Rocky point.
  poly(ctx, [[6, 356], [34, 318], [96, 318], [124, 356]], pal.night ? '#2a3d55' : '#6b7f8c');
  // Tapered tower with bands — difference: the middle band's colour.
  const band = diff.has('lighthouseBand') ? '#2a9d8f' : '#e63946';
  poly(ctx, [[42, 322], [50, 118], [78, 118], [86, 322]], '#f8f4e8');
  poly(ctx, [[46, 262], [82, 262], [84, 300], [44, 300]], '#e63946');
  poly(ctx, [[48, 196], [80, 196], [82, 236], [46, 236]], band);
  poly(ctx, [[50, 132], [78, 132], [79, 164], [49, 164]], '#e63946');
  // Door and windows.
  rect(ctx, 57, 288, 15, 34, '#274156');
  circle(ctx, 64, 218, 6, pal.night ? '#ffd166' : '#274156');
  circle(ctx, 64, 282, 5, '#274156');
  // Gallery + lamp room — difference: the beacon goes dark.
  rect(ctx, 44, 108, 40, 10, '#274156');
  const lit = !diff.has('lampRoom');
  rect(ctx, 52, 82, 24, 27, lit ? '#ffe66d' : '#3a4a5a');
  if (lit && pal.night) {
    poly(ctx, [[76, 88], [240, 58], [240, 122], [76, 104]], 'rgba(255,230,109,0.20)');
  }
  line(ctx, 58, 82, 58, 109, '#274156', 3);
  line(ctx, 70, 82, 70, 109, '#274156', 3);
  poly(ctx, [[46, 82], [64, 62], [82, 82]], '#e63946');
  // Pennant — difference: its colour.
  line(ctx, 64, 62, 64, 34, '#274156', 3);
  poly(ctx, [[64, 34], [92, 42], [64, 52]], diff.has('flagTop') ? '#2a9d8f' : '#e63946');
}

function drawTown(ctx, pal, diff) {
  const wall = pal.night ? ['#3d4a6b', '#4a3f5e', '#37506b', '#54455a', '#3d4a6b']
                         : ['#f4a261', '#e9c46a', '#f2e8cf', '#e76f51', '#a8dadc'];
  const roof = pal.night ? '#232f47' : '#9d4edd';
  const roofs = ['#b5654d', '#8d5a97', '#b5654d', '#6d8ea0', '#b5654d'];
  const houses = [
    { x: 118, w: 64, top: 252 }, { x: 186, w: 58, top: 236 },
    { x: 306, w: 64, top: 248 }, { x: 374, w: 58, top: 232 },
    { x: 492, w: 72, top: 244 },
  ];
  houses.forEach((h, i) => {
    rect(ctx, h.x, h.top, h.w, 344 - h.top, pal.night ? wall[i] : wall[i]);
    poly(ctx, [[h.x - 6, h.top], [h.x + h.w / 2, h.top - 30], [h.x + h.w + 6, h.top]],
      pal.night ? roof : roofs[i]);
  });

  // Clock tower between the houses — difference: the time.
  rect(ctx, 318, 214, 40, 130, pal.night ? '#46557a' : '#f2e8cf');
  poly(ctx, [[312, 214], [338, 182], [364, 214]], pal.night ? roof : '#b5654d');
  circle(ctx, 338, 240, 17, '#fffdf5');
  ctx.strokeStyle = '#274156'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(338, 240, 17, 0, Math.PI * 2); ctx.stroke();
  const hourA = diff.has('clock') ? -0.6 : 2.2;
  const minA = diff.has('clock') ? 2.8 : -1.2;
  line(ctx, 338, 240, 338 + Math.cos(hourA) * 9, 240 + Math.sin(hourA) * 9, '#274156', 3.5);
  line(ctx, 338, 240, 338 + Math.cos(minA) * 13, 240 + Math.sin(minA) * 13, '#e63946', 2.5);
  circle(ctx, 338, 240, 2.6, '#274156');

  // Chimney with smoke — difference: no smoke.
  rect(ctx, 476, 214, 14, 30, pal.night ? '#2c3a55' : '#8d6e63');
  if (!diff.has('chimneySmoke')) {
    circle(ctx, 484, 202, 8, 'rgba(240,240,240,0.75)');
    circle(ctx, 492, 186, 11, 'rgba(240,240,240,0.6)');
    circle(ctx, 503, 168, 14, 'rgba(240,240,240,0.45)');
  }

  // Windows; a few glow at night. Difference: one lit window dark.
  const win = (x, y, litWin) => {
    rect(ctx, x, y, 15, 20, litWin ? '#ffd166' : (pal.night ? '#1d2a44' : '#bfe3f2'));
    ctx.strokeStyle = 'rgba(39,65,86,0.7)'; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 15, 20);
    line(ctx, x + 7.5, y, x + 7.5, y + 20, 'rgba(39,65,86,0.7)', 1.6);
  };
  win(132, 272, pal.night); win(156, 272, false);
  win(199, 278, !diff.has('windowLit')); win(219, 258, pal.night);
  win(382, 254, pal.night); win(404, 282, false);
  win(504, 300, pal.night); win(538, 300, true);

  // Round window — difference: its cross frame disappears.
  circle(ctx, 522, 272, 12, pal.night ? '#ffd166' : '#bfe3f2');
  ctx.strokeStyle = '#274156'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(522, 272, 12, 0, Math.PI * 2); ctx.stroke();
  if (!diff.has('windowRound')) {
    line(ctx, 510, 272, 534, 272, '#274156', 2.4);
    line(ctx, 522, 260, 522, 284, '#274156', 2.4);
  }

  // Door — difference: blue turns green.
  rect(ctx, 140, 302, 21, 42, diff.has('door') ? '#2a9d5f' : '#1d6fb8');
  circle(ctx, 156, 324, 2.6, '#ffd166');

  // Awning over the middle shop — difference: stripe colour.
  const stripeA = diff.has('awning') ? '#2a9d8f' : '#e63946';
  for (let i = 0; i < 6; i++) {
    poly(ctx, [[240 + i * 10, 316], [250 + i * 10, 316], [254 + i * 10, 336], [244 + i * 10, 336]],
      i % 2 ? '#fffdf5' : stripeA);
  }
  rect(ctx, 248, 336, 44, 8, 'rgba(39,65,86,0.55)');

  // FISH sign — difference: it reads FINS.
  rect(ctx, 402, 288, 68, 28, '#274156');
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
  ctx.strokeRect(402, 288, 68, 28);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(diff.has('sign') ? 'FINS' : 'FISH', 436, 303);
}

function drawBunting(ctx, pal, diff) {
  // Festoon from the lighthouse toward the clock tower.
  const x1 = 86, y1 = 120, x2 = 470, y2 = 150;
  ctx.strokeStyle = pal.night ? 'rgba(220,230,250,0.6)' : 'rgba(39,65,86,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, 196, x2, y2);
  ctx.stroke();
  const colors = ['#e63946', '#ffd166', '#2a9d8f', '#4361ee', '#f72585'];
  for (let i = 0; i < 13; i++) {
    const t = (i + 0.5) / 13;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * 196 + t * t * y2;
    let color = colors[i % colors.length];
    if (i === 8 && diff.has('bunting')) color = '#111111';
    poly(ctx, [[x - 9, y], [x + 9, y], [x, y + 20]], color);
  }
}

function drawWater(ctx, pal, diff) {
  const grad = ctx.createLinearGradient(0, 340, 0, 472);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterLow);
  rect(ctx, 0, 340, PANEL_W, 132, grad);
  // Sparkle dashes, same seed on both panels.
  const rand = seeded(777);
  ctx.strokeStyle = pal.night ? 'rgba(255,209,102,0.5)' : 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = 14 + rand() * (PANEL_W - 40);
    const y = 352 + rand() * 108;
    const len = 10 + rand() * 22;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  // Sun / moon glitter path.
  ctx.strokeStyle = pal.night ? 'rgba(244,241,222,0.65)' : 'rgba(255,217,77,0.65)';
  for (let i = 0; i < 9; i++) {
    const y = 352 + i * 13;
    const w = 16 + i * 5;
    ctx.beginPath(); ctx.moveTo(502 - w, y); ctx.lineTo(502 + w, y); ctx.stroke();
  }

  drawBoat(ctx, pal, diff, 252, 428, 1.15, true);
  drawBoat(ctx, pal, diff, 420, 404, 0.8, false);
  drawBoat(ctx, pal, diff, 128, 392, 0.62, false);

  // Buoy — difference: red turns teal.
  const buoy = diff.has('buoy') ? '#2a9d8f' : '#e63946';
  poly(ctx, [[508, 460], [522, 428], [536, 460]], buoy);
  rect(ctx, 512, 444, 20, 7, '#fffdf5');
  circle(ctx, 522, 424, 5, '#ffd166');
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(522, 462, 24, 5, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawBoat(ctx, pal, diff, cx, waterY, scale, isHero) {
  const hull = isHero ? '#b5654d' : '#4361ee';
  poly(ctx, [[cx - 52 * scale, waterY - 14 * scale], [cx + 52 * scale, waterY - 14 * scale],
             [cx + 36 * scale, waterY + 12 * scale], [cx - 36 * scale, waterY + 12 * scale]], hull);
  rect(ctx, cx - 52 * scale, waterY - 20 * scale, 104 * scale, 8 * scale, '#274156');
  line(ctx, cx, waterY - 18 * scale, cx, waterY - 104 * scale, '#5d3d24', 4 * scale);
  // Main sail; the hero sail carries a stripe — difference: stripe gone.
  poly(ctx, [[cx + 5 * scale, waterY - 100 * scale], [cx + 5 * scale, waterY - 24 * scale],
             [cx + 46 * scale, waterY - 24 * scale]], '#fff8e7');
  if (isHero && !diff.has('sailStripe')) {
    poly(ctx, [[cx + 5 * scale, waterY - 66 * scale], [cx + 5 * scale, waterY - 48 * scale],
               [cx + 30 * scale, waterY - 48 * scale], [cx + 19 * scale, waterY - 66 * scale]], '#e63946');
  }
  poly(ctx, [[cx - 5 * scale, waterY - 96 * scale], [cx - 5 * scale, waterY - 24 * scale],
             [cx - 38 * scale, waterY - 24 * scale]], pal.night ? '#d8deee' : '#ffe8c9');
  // Pennant on the small regatta boat — difference: it vanishes.
  const showPennant = !(cx === 420 && diff.has('boatFlag'));
  if (showPennant) {
    poly(ctx, [[cx, waterY - 104 * scale], [cx + 24 * scale, waterY - 98 * scale],
               [cx, waterY - 90 * scale]], isHero ? '#ffd166' : '#f72585');
  }
  // Reflection shimmer.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, waterY + 18 * scale, 46 * scale, 5 * scale, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDock(ctx, pal, diff) {
  rect(ctx, 0, 466, PANEL_W, PANEL_H - 466, pal.dock);
  for (let x = 0; x < PANEL_W; x += 48) line(ctx, x, 466, x - 14, PANEL_H, pal.dockDark, 3);
  rect(ctx, 0, 466, PANEL_W, 8, pal.dockDark);

  // Mooring post with a gull — difference: the gull leaves.
  rect(ctx, 88, 458, 14, 52, '#5d3d24');
  circle(ctx, 95, 458, 9, '#78522f');
  if (!diff.has('gullPost')) {
    circle(ctx, 96, 442, 11, '#ffffff');
    circle(ctx, 106, 434, 7, '#ffffff');
    poly(ctx, [[112, 434], [122, 437], [112, 440]], '#f4a261');
    circle(ctx, 108, 432, 1.8, '#274156');
    poly(ctx, [[86, 446], [72, 452], [88, 452]], '#cfd8dc');
  }

  // Anchor leaning on the dock — difference: it vanishes.
  if (!diff.has('anchor')) {
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(182, 452, 8, 0, Math.PI * 2); ctx.stroke();
    line(ctx, 182, 460, 182, 492, '#37474f', 6);
    line(ctx, 166, 470, 198, 470, '#37474f', 5);
    ctx.beginPath(); ctx.arc(182, 478, 20, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    poly(ctx, [[160, 486], [150, 476], [166, 474]], '#37474f');
    poly(ctx, [[204, 486], [214, 476], [198, 474]], '#37474f');
  }

  // Fish crates — difference: the top crate is gone.
  drawCrate(ctx, 104, 508);
  drawCrate(ctx, 140, 508);
  if (!diff.has('crate')) drawCrate(ctx, 122, 476);

  // Barrels — difference: one changes colour.
  drawBarrel(ctx, 284, 500, '#8d6e63');
  drawBarrel(ctx, 318, 500, diff.has('barrel') ? '#2a9d8f' : '#a1887f');
  drawBarrel(ctx, 301, 468, '#795548');

  // Rope coil — difference: it unraveled away.
  if (!diff.has('ropeCoil')) {
    ctx.strokeStyle = '#d9b380'; ctx.lineWidth = 5;
    for (const r of [20, 14, 8]) {
      ctx.beginPath(); ctx.ellipse(392, 528, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // The dock cat — difference: it slipped away.
  if (!diff.has('cat')) drawCat(ctx, 458, 528, pal);

  // Lantern post — difference: the lamp goes out.
  rect(ctx, 544, 470, 8, 72, '#37474f');
  const lanternLit = !diff.has('lantern');
  if (lanternLit) circle(ctx, 548, 458, 30, 'rgba(255,209,102,0.30)');
  rect(ctx, 536, 444, 24, 30, '#274156');
  rect(ctx, 540, 448, 16, 22, lanternLit ? '#ffd166' : '#546e7a');
  poly(ctx, [[532, 444], [548, 432], [564, 444]], '#274156');

  // Hanging net + floats on the left, pure dressing.
  ctx.strokeStyle = 'rgba(60,40,20,0.55)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) line(ctx, 18 + i * 12, 478, 30 + i * 12, 540, 'rgba(60,40,20,0.55)', 1.6);
  for (let i = 0; i < 4; i++) line(ctx, 16, 492 + i * 14, 84, 486 + i * 14, 'rgba(60,40,20,0.55)', 1.6);
  circle(ctx, 24, 480, 5, '#e63946');
  circle(ctx, 52, 478, 5, '#ffd166');
  circle(ctx, 78, 480, 5, '#2a9d8f');
}

function drawCrate(ctx, x, y) {
  rect(ctx, x - 20, y - 16, 40, 32, '#c08a4e');
  ctx.strokeStyle = '#8a5a36'; ctx.lineWidth = 3;
  ctx.strokeRect(x - 20, y - 16, 40, 32);
  line(ctx, x - 20, y - 16, x + 20, y + 16, '#8a5a36', 2.4);
  line(ctx, x + 20, y - 16, x - 20, y + 16, '#8a5a36', 2.4);
}

function drawBarrel(ctx, x, y, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, 17, 26, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,20,0.65)'; ctx.lineWidth = 3;
  for (const dy of [-16, 0, 16]) {
    ctx.beginPath(); ctx.ellipse(x, y + dy, 16, 5, 0, 0, Math.PI); ctx.stroke();
  }
}

function drawCat(ctx, x, y, pal) {
  const fur = pal.night ? '#263238' : '#37474f';
  ctx.beginPath(); ctx.ellipse(x, y, 20, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = fur; ctx.fill();
  circle(ctx, x + 18, y - 10, 10, fur);
  poly(ctx, [[x + 11, y - 17], [x + 14, y - 27], [x + 19, y - 18]], fur);
  poly(ctx, [[x + 20, y - 18], [x + 26, y - 26], [x + 27, y - 15]], fur);
  circle(ctx, x + 21, y - 11, 1.9, '#ffd166');
  ctx.strokeStyle = fur; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 18, y + 2);
  ctx.quadraticCurveTo(x - 34, y - 6, x - 30, y - 22);
  ctx.stroke();
}

// Paint one whole panel at (ox, oy) with the given planted differences.
export function paintHarborPanel(ctx, ox, oy, palette, diffSet) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.beginPath();
  ctx.rect(0, 0, PANEL_W, PANEL_H);
  ctx.clip();
  drawSky(ctx, palette, diffSet);
  drawHills(ctx, palette);
  drawBunting(ctx, palette, diffSet);
  drawTown(ctx, palette, diffSet);
  drawLighthouse(ctx, palette, diffSet);
  drawWater(ctx, palette, diffSet);
  drawDock(ctx, palette, diffSet);
  ctx.restore();
}
