// Painters for Twin Lanterns. Each scene is drawn twice — once as the
// original, once with its authored differences applied — from the same code
// and the same pre-scattered decorations, so the panels match everywhere
// except exactly at the spots listed in scenes.js.
//
// Coordinates are panel-local: 640x480. `side` is 'left' or 'right'; the
// right panel carries the differences. `t` is seconds, for gentle life
// (water shimmer, lantern sway) that is identical in both panels.

import { scatter } from './rng.js';
import { PANEL_W, PANEL_H } from './scenes.js';

// ---- small canvas helpers -------------------------------------------------

function circ(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function ell(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function rrect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function line(ctx, x0, y0, x1, y1, stroke, w = 2) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

function glow(ctx, x, y, r, colour, alpha = 0.55) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

// A four-point sparkle star.
function sparkle(ctx, x, y, r, fill) {
  const q = r * 0.22;
  poly(ctx, [
    [x, y - r], [x + q, y - q], [x + r, y], [x + q, y + q],
    [x, y + r], [x - q, y + q], [x - r, y], [x - q, y - q],
  ], fill);
}

// A paper lantern: ribbed oval, caps top and bottom, optional tassel.
function paperLantern(ctx, x, y, rx, ry, body, rib = 'rgba(90,20,20,0.35)') {
  glow(ctx, x, y, rx * 2.6, 'rgba(255,180,90,0.8)', 0.35);
  ell(ctx, x, y, rx, ry, body);
  ctx.strokeStyle = rib;
  ctx.lineWidth = 1.4;
  for (const f of [-0.62, -0.32, 0, 0.32, 0.62]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(2, rx * Math.sqrt(1 - f * f)), ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  rrect(ctx, x - rx * 0.34, y - ry - 4, rx * 0.68, 6, 2, '#5b3423');
  rrect(ctx, x - rx * 0.34, y + ry - 2, rx * 0.68, 6, 2, '#5b3423');
  line(ctx, x, y + ry + 4, x, y + ry + 15, '#c93b3b', 2.5);
}

// Sitting cat silhouette, facing left. (x, y) is the ground under its paws.
function sittingCat(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  ell(ctx, x, y - 16 * s, 15 * s, 17 * s, colour);            // haunch
  ell(ctx, x - 7 * s, y - 34 * s, 11 * s, 13 * s, colour);    // chest
  circ(ctx, x - 9 * s, y - 52 * s, 10.5 * s, colour);         // head
  poly(ctx, [[x - 18 * s, y - 58 * s], [x - 16 * s, y - 70 * s], [x - 9 * s, y - 61 * s]], colour);
  poly(ctx, [[x - 8 * s, y - 62 * s], [x - 3 * s, y - 71 * s], [x - 1 * s, y - 59 * s]], colour);
  ctx.beginPath();                                            // tail curl
  ctx.arc(x + 13 * s, y - 7 * s, 11 * s, Math.PI * 0.9, Math.PI * 2.05);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 5.5 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  ell(ctx, x - 13 * s, y - 2 * s, 9 * s, 3.4 * s, colour);    // front paws
}

// ---- Harbor Dusk ----------------------------------------------------------

const HARBOR_STARS = scatter(1101, 90, 8, 8, 632, 205, 0.8, 2.1);
const HARBOR_RIPPLES = scatter(2202, 70, 10, 330, 630, 468, 4, 13);
const STRING_LANTERNS = [
  [150, 158], [196, 170], [244, 178], [292, 176], [340, 166], [388, 150], [430, 132],
];

function drawHarbor(ctx, right, t) {
  // Sky and sea.
  ctx.fillStyle = vgrad(ctx, 0, 330, [[0, '#232a5e'], [0.45, '#5b3a78'], [0.78, '#c65d63'], [1, '#f2a65a']]);
  ctx.fillRect(0, 0, PANEL_W, 332);
  ctx.fillStyle = vgrad(ctx, 330, PANEL_H, [[0, '#e8875a'], [0.18, '#7a4a72'], [0.55, '#33355f'], [1, '#1d2347']]);
  ctx.fillRect(0, 330, PANEL_W, PANEL_H - 330);

  // Stars, twinkling in step on both panels.
  for (const s of HARBOR_STARS) {
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.7 + s.phase);
    circ(ctx, s.x, s.y, s.r, '#ffeecf');
  }
  ctx.globalAlpha = 1;
  if (!right) { // diff: star — the brightest one is gone on the right
    glow(ctx, 150, 66, 34, 'rgba(255,240,200,0.9)', 0.6);
    sparkle(ctx, 150, 66, 15, '#fff6da');
    sparkle(ctx, 150, 66, 7, '#ffffff');
  }

  // Moon: full on the left, a crescent on the right (diff: moon).
  glow(ctx, 548, 72, 74, 'rgba(255,236,190,0.85)', 0.5);
  if (!right) {
    circ(ctx, 548, 72, 31, '#f7ead0');
    circ(ctx, 536, 62, 6, '#e8d5ae');
    circ(ctx, 560, 84, 4.5, '#e8d5ae');
    circ(ctx, 552, 56, 3.4, '#e8d5ae');
  } else {
    ctx.beginPath();
    ctx.arc(548, 72, 31, Math.PI * 0.42, Math.PI * 1.58, false);
    ctx.arc(562, 72, 25, Math.PI * 1.5, Math.PI * 0.5, true);
    ctx.closePath();
    ctx.fillStyle = '#f7ead0';
    ctx.fill();
  }

  // Distant headlands.
  poly(ctx, [[0, 332], [0, 268], [90, 238], [190, 262], [270, 332]], '#3c2d5c');
  poly(ctx, [[640, 332], [640, 252], [556, 228], [472, 258], [420, 332]], '#46325f');
  poly(ctx, [[0, 332], [0, 300], [130, 282], [250, 332]], '#2e2450');

  // Birds heading home.
  ctx.strokeStyle = '#2a2350';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const [bx, by, bs] of [[392, 92, 9], [424, 74, 7], [452, 100, 8], [238, 104, 7]]) {
    const flap = Math.sin(t * 5 + bx) * 2.2;
    ctx.beginPath();
    ctx.moveTo(bx - bs, by + flap);
    ctx.quadraticCurveTo(bx - bs * 0.4, by - bs * 0.55, bx, by);
    ctx.quadraticCurveTo(bx + bs * 0.4, by - bs * 0.55, bx + bs, by + flap);
    ctx.stroke();
  }

  // Lighthouse on its rock.
  poly(ctx, [[48, 340], [66, 306], [128, 306], [148, 340]], '#241d42');
  for (let i = 0; i < 5; i++) {
    const y = 150 + i * 32;
    const wTop = 21 - i * 1.2;
    poly(ctx, [[96 - wTop, y], [96 + wTop, y], [96 + wTop + 2.4, y + 32], [96 - wTop - 2.4, y + 32]],
      i % 2 ? '#e8e2d4' : '#c93b4a');
  }
  rrect(ctx, 74, 140, 44, 12, 3, '#2e2450');                  // gallery
  const lampColour = right ? '#5fe3d0' : '#ffd166';           // diff: lamp
  glow(ctx, 96, 118, 58, right ? 'rgba(95,227,208,0.9)' : 'rgba(255,190,90,0.9)', 0.65);
  rrect(ctx, 82, 102, 28, 34, 4, '#2e2450');
  rrect(ctx, 86, 106, 20, 24, 3, lampColour);
  poly(ctx, [[78, 104], [96, 84], [114, 104]], '#8c2f3e');
  circ(ctx, 96, 82, 4, '#ffd166');
  // Beam sweeping the water, same sweep both sides.
  const beamA = 0.32 + Math.sin(t * 0.55) * 0.1;
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = lampColour;
  poly(ctx, [[104, 112], [104 + Math.cos(beamA) * 330, 112 + Math.sin(beamA) * 330 - 22],
             [104 + Math.cos(beamA) * 330, 112 + Math.sin(beamA) * 330 + 28], [104, 128]], lampColour);
  ctx.restore();
  rrect(ctx, 88, 252, 16, 26, 7, '#3a2c5a');                  // door
  circ(ctx, 96, 196, 6, '#ffe9b0');                           // tower window

  // Cottages along the shore.
  const cottage = (x, y, w, h, wall, roof) => {
    rrect(ctx, x, y, w, h, 3, wall);
    poly(ctx, [[x - 8, y + 4], [x + w / 2, y - h * 0.52], [x + w + 8, y + 4]], roof);
    rrect(ctx, x + w * 0.68, y - h * 0.5, 11, 22, 2, '#6b4a5a');
  };
  cottage(152, 238, 88, 82, '#7a4a63', '#402a52');
  cottage(248, 254, 70, 66, '#8a5a52', '#4a2c4e');
  const win = (x, y, lit) => {
    if (lit) glow(ctx, x + 8, y + 10, 26, 'rgba(255,200,110,0.9)', 0.5);
    rrect(ctx, x, y, 16, 20, 2, lit ? '#ffd98a' : '#2c2a4e');
    line(ctx, x + 8, y, x + 8, y + 20, '#5b3a4a', 2);
    line(ctx, x, y + 10, x + 16, y + 10, '#5b3a4a', 2);
  };
  win(188, 242, !right);                                      // diff: window (196,252)
  win(162, 278, true);
  win(212, 278, true);
  win(262, 276, true);
  win(290, 276, false);
  rrect(ctx, 196, 292, 20, 28, 8, '#4a2c44');

  // String of lanterns from the lighthouse toward the boats.
  ctx.beginPath();
  ctx.moveTo(118, 146);
  ctx.quadraticCurveTo(280, 206, 446, 122);
  ctx.strokeStyle = 'rgba(30,22,54,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const lanternBodies = ['#e4572e', '#f2a65a', '#d64570', '#f6c453', '#e4572e', '#d64570', '#f2a65a'];
  STRING_LANTERNS.forEach(([lx, ly], i) => {
    if (right && lx === 292) return;                          // diff: lantern
    const sway = Math.sin(t * 1.3 + i * 1.1) * 1.6;
    line(ctx, lx, ly - 14, lx + sway, ly - 8, '#2e2450', 1.6);
    paperLantern(ctx, lx + sway, ly + 4, 11, 13, lanternBodies[i]);
  });

  // The big fishing boat.
  const bob = Math.sin(t * 1.15) * 2.4;
  ctx.save();
  ctx.translate(0, bob);
  line(ctx, 356, 238, 356, 372, '#4a3226', 5);                // mast
  if (!right) {
    poly(ctx, [[362, 246], [362, 348], [428, 348]], '#f3e5c8');
    poly(ctx, [[350, 258], [350, 348], [300, 348]], '#e9d3ac');
  } else {                                                    // diff: sail
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(362, 246); ctx.lineTo(362, 348); ctx.lineTo(428, 348); ctx.closePath();
    ctx.clip();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#f6d8e0' : '#d64570';
      ctx.fillRect(362 + i * 12, 240, 12, 116);
    }
    ctx.restore();
    poly(ctx, [[350, 258], [350, 348], [300, 348]], '#e9d3ac');
  }
  ctx.strokeStyle = 'rgba(120,84,50,0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(362, 246); ctx.lineTo(428, 348); ctx.stroke();
  poly(ctx, [[288, 360], [446, 360], [420, 396], [314, 396]], '#7a3b3b');
  poly(ctx, [[288, 360], [446, 360], [440, 372], [296, 372]], '#a85548');
  circ(ctx, 340, 382, 6, '#2e2450'); circ(ctx, 372, 382, 6, '#2e2450'); circ(ctx, 404, 382, 6, '#2e2450');
  paperLantern(ctx, 318, 338, 9, 11, '#f6c453');
  ctx.restore();

  // The little boat with the flag (diff: flag).
  const bob2 = Math.sin(t * 1.15 + 2.1) * 2;
  ctx.save();
  ctx.translate(0, bob2);
  line(ctx, 452, 240, 452, 344, '#4a3226', 4);
  poly(ctx, [[458, 282], [458, 336], [498, 336]], '#dfe6ee');
  if (!right) {
    poly(ctx, [[452, 246], [452, 276], [486, 261]], '#c93b4a');
  } else {
    poly(ctx, [[452, 246], [452, 276], [420, 261]], '#3a7bd5');
  }
  poly(ctx, [[414, 344], [512, 344], [492, 370], [434, 370]], '#31556e');
  poly(ctx, [[414, 344], [512, 344], [506, 354], [420, 354]], '#47748f');
  ctx.restore();

  // Water shimmer and reflections.
  for (const r of HARBOR_RIPPLES) {
    ctx.globalAlpha = 0.14 + 0.13 * Math.sin(t * 2 + r.phase);
    line(ctx, r.x - r.r, r.y, r.x + r.r, r.y, '#ffd9a8', 2);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 9; i++) {
    ctx.globalAlpha = 0.3 - i * 0.028;
    ell(ctx, 548 + Math.sin(t * 1.8 + i) * 4, 344 + i * 14, 26 - i * 1.6, 3, '#f7ead0');
  }
  ctx.globalAlpha = 1;

  // Foreground pier, crates, barrels — and the cat (diff: cat).
  poly(ctx, [[0, 480], [0, 438], [640, 420], [640, 480]], '#2c2145');
  ctx.strokeStyle = 'rgba(140,100,80,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 78 - 20, 480);
    ctx.lineTo(i * 78 + 34, 424);
    ctx.stroke();
  }
  line(ctx, 0, 452, 640, 434, 'rgba(140,100,80,0.55)', 3);
  rrect(ctx, 56, 398, 46, 40, 3, '#6b4a35');
  line(ctx, 56, 398, 102, 438, '#54382a', 3);
  line(ctx, 102, 398, 56, 438, '#54382a', 3);
  rrect(ctx, 108, 410, 34, 30, 3, '#7d5840');
  ell(ctx, 596, 414, 17, 7, '#8a6248');
  rrect(ctx, 579, 414, 34, 34, 4, '#6b4a35');
  ell(ctx, 596, 448, 17, 6, '#54382a');
  paperLantern(ctx, 160, 406, 12, 14, '#e4572e');
  line(ctx, 160, 380, 160, 390, '#2e2450', 2.4);
  if (!right) sittingCat(ctx, 492, 446, 1.05, '#191430');
}

// ---- Bamboo Tea House -----------------------------------------------------

const GARDEN_SPECKLES = scatter(3303, 80, 6, 300, 634, 474, 1.4, 3.4);
const GARDEN_FIREFLIES = scatter(4404, 26, 20, 60, 620, 300, 1.6, 2.8);

function bambooStalk(ctx, x, y0, y1, w, colour) {
  rrect(ctx, x - w / 2, y0, w, y1 - y0, w / 2, colour);
  ctx.strokeStyle = 'rgba(30,70,40,0.45)';
  ctx.lineWidth = 2;
  for (let y = y0 + 44; y < y1 - 8; y += 52) line(ctx, x - w / 2, y, x + w / 2, y, 'rgba(30,70,40,0.45)', 2);
  // Leaf sprays.
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const [dy, dir] of [[70, -1], [120, 1], [180, -1]]) {
    if (y0 + dy > y1) continue;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(x, y0 + dy + k * 7);
      ctx.quadraticCurveTo(x + dir * 26, y0 + dy - 8 + k * 7, x + dir * 44, y0 + dy + 8 + k * 9);
      ctx.stroke();
    }
  }
}

function drawGarden(ctx, right, t) {
  ctx.fillStyle = vgrad(ctx, 0, PANEL_H, [[0, '#cfe8d8'], [0.4, '#a8d0b4'], [0.75, '#6fae7e'], [1, '#4c8a5e']]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  glow(ctx, 120, 60, 150, 'rgba(255,250,210,0.9)', 0.55);    // morning sun haze

  // Bamboo grove behind everything.
  const stalks = [18, 44, 70, 596, 622, 570, 128, 512];
  stalks.forEach((x, i) => bambooStalk(ctx, x, -10, 360, i % 2 ? 13 : 17, i % 2 ? '#5e9e6a' : '#4c8a5e'));
  ctx.fillStyle = 'rgba(240,250,240,0.35)';
  ell(ctx, 320, 120, 330, 46, 'rgba(240,250,240,0.30)');
  ell(ctx, 200, 210, 260, 34, 'rgba(240,250,240,0.22)');

  // Tea house.
  rrect(ctx, 118, 196, 196, 138, 4, '#f0e2c4');
  ctx.strokeStyle = '#8a6248';
  ctx.lineWidth = 5;
  ctx.strokeRect(118, 196, 196, 138);
  line(ctx, 184, 196, 184, 334, '#8a6248', 5);
  line(ctx, 250, 196, 250, 334, '#8a6248', 5);
  rrect(ctx, 130, 214, 42, 74, 3, '#cfe0d8');                 // paper windows
  rrect(ctx, 262, 214, 40, 74, 3, '#cfe0d8');
  ctx.strokeStyle = 'rgba(120,90,60,0.55)';
  ctx.lineWidth = 2;
  for (const wx of [130, 262]) {
    line(ctx, wx + 21, 214, wx + 21, 288, 'rgba(120,90,60,0.55)', 2);
    line(ctx, wx, 251, wx + 42, 251, 'rgba(120,90,60,0.55)', 2);
  }
  rrect(ctx, 196, 226, 42, 108, 3, '#a8703f');                // door
  circ(ctx, 230, 282, 4, '#5b3423');
  poly(ctx, [[96, 202], [216, 128], [336, 202]], '#5a6e5e');  // roof
  poly(ctx, [[96, 202], [216, 128], [336, 202], [322, 202], [216, 142], [110, 202]], '#48604e');
  line(ctx, 104, 196, 328, 196, '#3c5244', 5);
  rrect(ctx, 204, 116, 24, 16, 4, '#48604e');

  // Rooftop signboard (diff: sign — the mark flips).
  line(ctx, 166, 178, 158, 196, '#5b4232', 4);
  line(ctx, 194, 178, 202, 192, '#5b4232', 4);
  rrect(ctx, 158, 126, 44, 52, 5, '#7a4a2e');
  rrect(ctx, 164, 132, 32, 40, 3, '#f3e5c8');
  ctx.strokeStyle = '#8c2f3e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (!right) { // a little mountain mark
    ctx.moveTo(168, 164); ctx.lineTo(180, 142); ctx.lineTo(188, 156); ctx.lineTo(193, 148);
  } else {      // flipped: a wave mark
    ctx.moveTo(168, 148); ctx.quadraticCurveTo(176, 138, 182, 150);
    ctx.quadraticCurveTo(188, 162, 194, 150);
  }
  ctx.stroke();

  // Maple tree (diff: maple — canopy colour).
  ctx.strokeStyle = '#5b4232';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(548, 348); ctx.quadraticCurveTo(536, 260, 524, 196); ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(532, 248); ctx.quadraticCurveTo(488, 214, 462, 190); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(528, 226); ctx.quadraticCurveTo(566, 196, 588, 172); ctx.stroke();
  const canopy = right ? ['#4c9a5e', '#5fae6a', '#3f8a52'] : ['#d64541', '#e4572e', '#c93b4a'];
  const blobs = [[520, 120, 58], [462, 150, 40], [578, 148, 42], [520, 168, 44], [486, 104, 34], [556, 96, 32]];
  blobs.forEach(([bx, by, br], i) => circ(ctx, bx, by, br, canopy[i % 3]));
  blobs.forEach(([bx, by, br], i) => circ(ctx, bx - br * 0.3, by - br * 0.32, br * 0.42,
    right ? '#79c486' : '#f08050'));
  // Leaf speckles break up the canopy into foliage.
  const leafDots = scatter(8808, 70, 440, 62, 622, 205, 2.2, 4.6);
  for (const d of leafDots) {
    const inside = blobs.some(([bx, by, br]) => Math.hypot(d.x - bx, d.y - by) < br - 4);
    if (inside) circ(ctx, d.x, d.y, d.r, right ? 'rgba(210,245,200,0.5)' : 'rgba(255,205,150,0.55)');
  }

  // Butterfly (diff: butterfly — only on the right).
  if (right) {
    const fx = 404 + Math.sin(t * 1.4) * 5;
    const fy = 96 + Math.cos(t * 1.9) * 4;
    const flap = 0.6 + 0.4 * Math.sin(t * 9);
    ell(ctx, fx - 15 * flap, fy - 9, 16, 10, '#7a5fd0', -0.55);
    ell(ctx, fx + 15 * flap, fy - 9, 16, 10, '#7a5fd0', 0.55);
    ell(ctx, fx - 12 * flap, fy + 9, 12, 8, '#a58ae0', 0.5);
    ell(ctx, fx + 12 * flap, fy + 9, 12, 8, '#a58ae0', -0.5);
    circ(ctx, fx - 17 * flap, fy - 11, 3.4, '#e8def2');
    circ(ctx, fx + 17 * flap, fy - 11, 3.4, '#e8def2');
    ell(ctx, fx, fy, 3.6, 13, '#3a2c5a');
    circ(ctx, fx, fy - 14, 4.4, '#3a2c5a');
    ctx.strokeStyle = '#3a2c5a';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(fx - 2, fy - 17); ctx.quadraticCurveTo(fx - 9, fy - 26, fx - 13, fy - 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(fx + 2, fy - 17); ctx.quadraticCurveTo(fx + 9, fy - 26, fx + 13, fy - 24); ctx.stroke();
  }

  // Parasol over the tea table (diff: umbrella).
  line(ctx, 330, 214, 342, 356, '#7a5232', 5);
  const parasol = right ? '#2a9d8f' : '#d64541';
  ctx.beginPath();
  ctx.moveTo(248, 216);
  ctx.quadraticCurveTo(330, 138, 412, 216);
  ctx.quadraticCurveTo(371, 198, 330, 214);
  ctx.quadraticCurveTo(289, 198, 248, 216);
  ctx.closePath();
  ctx.fillStyle = parasol;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,30,30,0.4)';
  ctx.lineWidth = 2;
  for (const fx of [276, 303, 330, 357, 384]) {
    ctx.beginPath();
    ctx.moveTo(330, 158);
    ctx.quadraticCurveTo(fx, 186, fx + (fx - 330) * 0.55, 210);
    ctx.stroke();
  }
  circ(ctx, 330, 152, 5, '#f6c453');

  // Tea table, teapot (diff: steam), cups, cushions.
  ell(ctx, 296, 368, 96, 16, 'rgba(40,80,50,0.35)');
  rrect(ctx, 216, 330, 150, 14, 4, '#8a5a35');
  rrect(ctx, 230, 344, 12, 30, 3, '#6b4230');
  rrect(ctx, 340, 344, 12, 30, 3, '#6b4230');
  ell(ctx, 250, 322, 27, 17, '#3f6e6a');                      // teapot body
  ell(ctx, 250, 306, 13, 6, '#335a56');
  circ(ctx, 250, 300, 4.5, '#f6c453');
  poly(ctx, [[274, 314], [294, 302], [276, 328]], '#3f6e6a'); // spout
  ctx.beginPath(); ctx.arc(224, 318, 11, Math.PI * 0.6, Math.PI * 1.55);
  ctx.strokeStyle = '#335a56'; ctx.lineWidth = 5; ctx.stroke();
  if (!right) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    for (const [sx, ph] of [[240, 0], [254, 1.6]]) {
      ctx.beginPath();
      for (let k = 0; k <= 12; k++) {
        const yy = 296 - k * 3.4;
        const xx = sx + Math.sin(t * 2.2 + ph + k * 0.55) * 4.5;
        if (k === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
  }
  for (const cx of [306, 336]) {                              // cups
    poly(ctx, [[cx - 11, 318], [cx + 11, 318], [cx + 7, 332], [cx - 7, 332]], '#f3e5c8');
    ell(ctx, cx, 318, 11, 3.4, '#b8d8c8');
  }
  rrect(ctx, 222, 372, 44, 15, 7, '#c93b4a');                 // cushions
  rrect(ctx, 318, 372, 44, 15, 7, '#2a7d8f');

  // Stone lantern (diff: stone-lantern — lit or dark).
  ell(ctx, 92, 388, 40, 10, 'rgba(40,80,50,0.35)');
  rrect(ctx, 78, 356, 28, 30, 3, '#8d99a6');
  rrect(ctx, 70, 344, 44, 13, 3, '#7a8794');
  if (!right) glow(ctx, 92, 330, 52, 'rgba(255,205,110,0.95)', 0.7);
  rrect(ctx, 74, 312, 36, 34, 4, '#99a5b1');
  rrect(ctx, 83, 320, 18, 19, 3, right ? '#3c4652' : '#ffd98a');
  poly(ctx, [[62, 314], [92, 288], [122, 314]], '#7a8794');
  circ(ctx, 92, 284, 6, '#8d99a6');

  // Ground, stepping stones, grass.
  ctx.fillStyle = vgrad(ctx, 360, PANEL_H, [[0, 'rgba(76,138,94,0)'], [1, 'rgba(46,102,66,0.75)']]);
  ctx.fillRect(0, 360, PANEL_W, 120);
  for (const s of GARDEN_SPECKLES) circ(ctx, s.x, s.y, s.r, 'rgba(230,250,220,0.35)');
  for (const [sx, sy, sr] of [[150, 420, 30], [216, 442, 34], [292, 456, 30]]) {
    ell(ctx, sx, sy, sr, sr * 0.34, '#a9b4ae');
    ell(ctx, sx - 6, sy - 3, sr * 0.7, sr * 0.22, '#bfc9c2');
  }
  ctx.strokeStyle = '#3f7a4e';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (const gx of [40, 140, 196, 386, 430, 610]) {
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(gx + k * 4, 402);
      ctx.quadraticCurveTo(gx + k * 6, 384, gx + k * 9, 374 - Math.abs(k) * 3);
      ctx.stroke();
    }
  }

  // Pond with koi (diff: koi), lily pads and the frog (diff: frog).
  ell(ctx, 486, 416, 152, 58, '#2e6e7e');
  ell(ctx, 486, 410, 140, 50, '#3a8a9a');
  ctx.strokeStyle = 'rgba(220,245,250,0.5)';
  ctx.lineWidth = 2;
  for (const [rx, ry, rr] of [[420, 402, 26], [540, 438, 34], [486, 388, 18]]) {
    ctx.beginPath();
    ctx.ellipse(rx, ry, rr + Math.sin(t * 1.6 + rx) * 2, rr * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const koi = (x, y, ang, body, patch) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ell(ctx, 0, 0, 26, 10, body);
    poly(ctx, [[-24, 0], [-40, -11], [-38, 0], [-40, 11]], body);
    circ(ctx, 8, -2, 7, patch);
    circ(ctx, -8, 3, 5, patch);
    circ(ctx, 19, -3.4, 2, '#26303a');
    ctx.restore();
  };
  if (!right) koi(470, 392, -0.25, '#f08030', '#ffffff');
  else koi(470, 392, -0.25, '#f4f0e6', '#26303a');
  koi(548, 434, 2.7, '#f4f0e6', '#d64541');
  koi(402, 438, 0.4, '#f6c453', '#ffffff');
  const pad = (x, y, r) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r, 0.5, Math.PI * 2 - 0.5);
    ctx.closePath();
    ctx.fillStyle = '#3f9a5e';
    ctx.fill();
  };
  pad(560, 356, 30);
  pad(414, 380, 20);
  pad(596, 404, 22);
  circ(ctx, 414, 374, 7, '#f2a7c3');                          // lotus bud
  poly(ctx, [[407, 378], [414, 362], [421, 378]], '#e87fa8');
  if (!right) {                                               // frog on its pad
    ell(ctx, 560, 344, 15, 10.5, '#57b25e');
    circ(ctx, 551, 333, 5.8, '#57b25e');
    circ(ctx, 569, 333, 5.8, '#57b25e');
    circ(ctx, 551, 332, 2.8, '#ffffff');
    circ(ctx, 569, 332, 2.8, '#ffffff');
    circ(ctx, 551, 332, 1.5, '#26303a');
    circ(ctx, 569, 332, 1.5, '#26303a');
    ell(ctx, 560, 349, 8.5, 5, '#d8f0c8');
    ell(ctx, 544, 352, 7, 3.6, '#4aa653');
    ell(ctx, 576, 352, 7, 3.6, '#4aa653');
    ctx.beginPath(); ctx.arc(560, 341, 6, 0.25, Math.PI - 0.25);
    ctx.strokeStyle = '#2e6e3e'; ctx.lineWidth = 2; ctx.stroke();
  }

  // Fireflies drifting, same drift both panels.
  for (const f of GARDEN_FIREFLIES) {
    const fx = f.x + Math.sin(t * 0.7 + f.phase) * 9;
    const fy = f.y + Math.cos(t * 0.55 + f.phase * 1.7) * 7;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2.4 + f.phase * 3);
    circ(ctx, fx, fy, f.r, '#fff2a8');
  }
  ctx.globalAlpha = 1;
}

// ---- Night Market ---------------------------------------------------------

const MARKET_STARS = scatter(5505, 70, 8, 6, 632, 150, 0.8, 1.9);
const MARKET_COBBLES = scatter(6606, 90, 8, 396, 632, 474, 5, 11);
const STRING_BULBS = [
  [36, 58], [104, 76], [176, 86], [248, 90], [320, 84], [392, 76], [464, 62], [536, 48], [600, 40],
];

function stall(ctx, x, y, w, awningA, awningB, counter) {
  line(ctx, x + 8, y, x + 8, y + 168, '#5b4232', 6);
  line(ctx, x + w - 8, y, x + w - 8, y + 168, '#5b4232', 6);
  ctx.save();                                                 // striped awning
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 34);
  ctx.lineTo(x + 6, y - 22);
  ctx.lineTo(x + w - 6, y - 22);
  ctx.lineTo(x + w + 14, y + 34);
  ctx.closePath();
  ctx.clip();
  const stripeW = (w + 28) / 7;
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? awningB : awningA;
    ctx.fillRect(x - 14 + i * stripeW, y - 26, stripeW, 64);
  }
  ctx.restore();
  for (let i = 0; i < 7; i++) {                               // scalloped edge
    circ(ctx, x - 2 + i * ((w + 4) / 6), y + 34, 11, i % 2 ? awningB : awningA);
  }
  rrect(ctx, x - 4, y + 118, w + 8, 58, 4, counter);          // counter
  rrect(ctx, x - 8, y + 110, w + 16, 14, 4, '#8a5a35');
}

function drawMarket(ctx, right, t) {
  ctx.fillStyle = vgrad(ctx, 0, PANEL_H, [[0, '#191c3f'], [0.45, '#33254f'], [0.8, '#5a2d4e'], [1, '#7a3b4a']]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  for (const s of MARKET_STARS) {
    ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 1.5 + s.phase);
    circ(ctx, s.x, s.y, s.r, '#ffeecf');
  }
  ctx.globalAlpha = 1;
  circ(ctx, 596, 44, 17, '#f7ead0');                          // small moon
  circ(ctx, 604, 38, 14, '#1d2046');

  // Rooftop silhouettes.
  poly(ctx, [[0, 210], [0, 150], [70, 118], [140, 150], [140, 210]], '#241c42');
  poly(ctx, [[470, 210], [470, 138], [552, 106], [640, 140], [640, 210]], '#241c42');
  for (const [wx, wy] of [[34, 162], [84, 176], [508, 158], [574, 172]]) {
    rrect(ctx, wx, wy, 13, 17, 2, '#ffd98a');
  }

  // String bulbs across the lane (diff: bulb).
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.quadraticCurveTo(320, 122, 640, 26);
  ctx.strokeStyle = 'rgba(20,16,40,0.9)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  STRING_BULBS.forEach(([bx, by], i) => {
    const dark = right && bx === 320;
    line(ctx, bx, by - 8, bx, by, '#14102c', 2);
    if (!dark) glow(ctx, bx, by + 7, 26, 'rgba(255,205,110,0.95)', 0.65);
    circ(ctx, bx, by + 7, 6.5, dark ? '#4a4460' : (i % 2 ? '#ffd166' : '#ffb35c'));
  });

  // Balloons by the left stall (diff: balloon).
  line(ctx, 84, 128, 96, 216, 'rgba(240,230,220,0.7)', 1.6);
  line(ctx, 56, 138, 96, 216, 'rgba(240,230,220,0.7)', 1.6);
  line(ctx, 112, 140, 96, 216, 'rgba(240,230,220,0.7)', 1.6);
  ell(ctx, 56, 112, 21, 26, '#2a9d8f');
  ell(ctx, 112, 114, 21, 26, '#f6c453');
  ell(ctx, 84, 96, 24, 30, right ? '#7a5fd0' : '#e4572e');
  ell(ctx, 76, 84, 7, 11, 'rgba(255,255,255,0.45)', -0.4);

  // Left stall (diff: awning — stripe colours swap).
  if (!right) stall(ctx, 52, 196, 176, '#c93b4a', '#f3e5c8', '#6e3b4a');
  else stall(ctx, 52, 196, 176, '#2a9d8f', '#f3e5c8', '#6e3b4a');
  // Goods on the left counter: jars and fruit.
  for (const [jx, jc] of [[84, '#f6c453'], [116, '#d64570'], [148, '#7ac74f']]) {
    rrect(ctx, jx - 13, 272, 26, 34, 6, jc);
    rrect(ctx, jx - 9, 264, 18, 10, 3, '#8a5a35');
    ell(ctx, jx - 4, 282, 5, 9, 'rgba(255,255,255,0.4)');
  }
  for (let i = 0; i < 5; i++) circ(ctx, 184 + (i % 3) * 15, 296 - Math.floor(i / 3) * 13, 8, '#f08030');
  // Mooncake sign painted on the counter front (diff: mooncake).
  glow(ctx, 150, 346, 42, 'rgba(255,190,100,0.8)', 0.4);
  circ(ctx, 150, 346, 27, '#8a5a35');
  circ(ctx, 150, 346, 22, '#e8b06a');
  circ(ctx, 150, 346, 15, '#d99a4e');
  ctx.strokeStyle = '#a86e32';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(150, 346, 18.5, 0, Math.PI * 2); ctx.stroke();
  sparkle(ctx, 150, 346, 8, '#a86e32');
  if (right) poly(ctx, [[150, 346], [176, 330], [178, 358]], '#6e3b4a'); // the missing slice

  // Centre: steamer stack (diff: steamers) on its cart.
  rrect(ctx, 196, 372, 116, 16, 4, '#8a5a35');
  line(ctx, 212, 388, 204, 430, '#5b4232', 6);
  line(ctx, 296, 388, 304, 430, '#5b4232', 6);
  circ(ctx, 204, 436, 11, '#3a2c3e');
  circ(ctx, 304, 436, 11, '#3a2c3e');
  const baskets = right ? 3 : 4;
  for (let i = 0; i < baskets; i++) {
    const by = 356 - i * 27;
    rrect(ctx, 214, by, 80, 25, 7, i % 2 ? '#d8b078' : '#c9a05e');
    ctx.strokeStyle = 'rgba(120,84,40,0.55)';
    ctx.lineWidth = 2;
    line(ctx, 218, by + 8, 290, by + 8, 'rgba(120,84,40,0.55)', 2);
    line(ctx, 218, by + 17, 290, by + 17, 'rgba(120,84,40,0.55)', 2);
  }
  const lidY = 356 - baskets * 27;
  ctx.beginPath();
  ctx.ellipse(254, lidY + 6, 40, 13, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = '#e4c288';
  ctx.fill();
  rrect(ctx, 214, lidY + 4, 80, 6, 3, '#c9a05e');
  circ(ctx, 254, lidY - 8, 6, '#a87c42');
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  for (const [sx, ph] of [[238, 0.4], [262, 2.0]]) {
    ctx.beginPath();
    for (let k = 0; k <= 10; k++) {
      const yy = lidY - 12 - k * 3.2;
      const xx = sx + Math.sin(t * 2.4 + ph + k * 0.6) * 4;
      if (k === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  }

  // Lucky-cat sign on its pole (diff: cat-sign — the bell).
  line(ctx, 380, 372, 380, 216, '#4a3226', 7);
  rrect(ctx, 336, 128, 88, 92, 10, '#7a2e3e');
  rrect(ctx, 344, 136, 72, 76, 8, '#f6e3c2');
  ell(ctx, 378, 194, 27, 19, '#ffffff');                       // body
  circ(ctx, 378, 164, 21, '#ffffff');                          // head
  poly(ctx, [[360, 151], [362, 133], [374, 146]], '#ffffff');
  poly(ctx, [[396, 151], [394, 133], [382, 146]], '#ffffff');
  poly(ctx, [[364, 148], [365, 139], [371, 145]], '#f2a7c3');
  poly(ctx, [[392, 148], [391, 139], [385, 145]], '#f2a7c3');
  circ(ctx, 370, 164, 2.8, '#26303a');
  circ(ctx, 386, 164, 2.8, '#26303a');
  ell(ctx, 378, 172, 4.2, 3, '#e87fa8');
  ctx.beginPath(); ctx.arc(378, 174, 6, 0.3, Math.PI - 0.3);
  ctx.strokeStyle = '#c98a9a'; ctx.lineWidth = 2; ctx.stroke();
  ell(ctx, 404, 162, 8.5, 16, '#ffffff', -0.4);                 // raised paw
  circ(ctx, 406, 148, 7, '#f2a7c3');
  ell(ctx, 354, 198, 11, 13, '#f6c453');                        // coin
  sparkle(ctx, 354, 198, 6, '#c98a2e');
  ctx.strokeStyle = '#c93b4a';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(378, 180, 16, 0.3, Math.PI - 0.3); ctx.stroke();
  if (!right) {                                                // the bell
    glow(ctx, 378, 198, 20, 'rgba(255,215,110,0.95)', 0.65);
    circ(ctx, 378, 198, 8.5, '#ffd166');
    line(ctx, 372, 201.5, 384, 201.5, '#a86e32', 2.2);
    circ(ctx, 378, 205, 2.2, '#a86e32');
  }

  // Right stall with the vendor (diff: hat).
  stall(ctx, 428, 216, 168, '#5a4a9e', '#e8def2', '#4a3a5e');
  const vx = 452;
  rrect(ctx, vx - 21, 300, 42, 44, 10, '#2a7d8f');             // torso behind counter
  circ(ctx, vx, 282, 17, '#f2c49b');                           // head
  circ(ctx, vx - 6, 280, 2.4, '#26303a');
  circ(ctx, vx + 6, 280, 2.4, '#26303a');
  ctx.beginPath(); ctx.arc(vx, 286, 7, 0.3, Math.PI - 0.3);
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2.4; ctx.stroke();
  if (!right) {                                                // straw hat
    ell(ctx, vx, 268, 30, 8, '#e8c97a');
    ell(ctx, vx, 260, 16, 10, '#dcb95e');
    line(ctx, vx - 16, 266, vx + 16, 266, '#c93b4a', 4);
  } else {                                                     // red cap
    ctx.beginPath(); ctx.arc(vx, 270, 18, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = '#c93b4a'; ctx.fill();
    ell(ctx, vx + 20, 270, 13, 4.5, '#a82f3e');
    circ(ctx, vx, 252, 4, '#f6c453');
  }
  line(ctx, vx + 18, 312, vx + 44, 330, '#2a7d8f', 9);         // arm to the goods
  for (let i = 0; i < 4; i++) {                               // skewer stand
    line(ctx, 528 + i * 16, 330, 528 + i * 16, 292, '#d8b078', 2.4);
    circ(ctx, 528 + i * 16, 300, 6.5, '#d64541');
    circ(ctx, 528 + i * 16, 312, 6.5, '#f08030');
    circ(ctx, 528 + i * 16, 324, 6.5, '#7ac74f');
  }

  // The big lantern (diff: big-lantern — round vs gourd).
  line(ctx, 520, 30, 520, 66, '#14102c', 2.4);
  if (!right) {
    paperLantern(ctx, 520, 110, 34, 40, '#e4572e');
    sparkle(ctx, 520, 110, 13, '#ffe9b0');
  } else {
    paperLantern(ctx, 520, 92, 22, 24, '#e4572e');
    paperLantern(ctx, 520, 134, 30, 30, '#d64541');
    sparkle(ctx, 520, 134, 11, '#ffe9b0');
  }
  paperLantern(ctx, 606, 250, 15, 18, '#f6c453');
  paperLantern(ctx, 36, 268, 14, 17, '#d64570');

  // Ground, crates, and the dog (diff: dog).
  ctx.fillStyle = vgrad(ctx, 392, PANEL_H, [[0, 'rgba(30,22,52,0)'], [1, 'rgba(22,16,42,0.85)']]);
  ctx.fillRect(0, 392, PANEL_W, 88);
  for (const c of MARKET_COBBLES) {
    ctx.globalAlpha = 0.16;
    ell(ctx, c.x, c.y, c.r, c.r * 0.4, '#cbb8e8');
  }
  ctx.globalAlpha = 1;
  rrect(ctx, 330, 404, 42, 36, 3, '#6b4a35');
  line(ctx, 330, 404, 372, 440, '#54382a', 3);
  line(ctx, 372, 404, 330, 440, '#54382a', 3);
  rrect(ctx, 44, 416, 36, 30, 3, '#7d5840');
  if (!right) {
    const dx = 560, dy = 446;
    ell(ctx, dx, dy - 14, 24, 15, '#c98d54');                  // body
    circ(ctx, dx - 24, dy - 30, 13, '#d89e63');                // head
    ell(ctx, dx - 32, dy - 40, 6, 11, '#a8703f', 0.4);         // ear
    ell(ctx, dx - 36, dy - 24, 8, 6, '#e8bc88');               // snout
    circ(ctx, dx - 42, dy - 26, 3, '#26303a');
    circ(ctx, dx - 26, dy - 33, 2.6, '#26303a');
    rrect(ctx, dx - 16, dy - 14, 8, 15, 3, '#c98d54');         // legs
    rrect(ctx, dx + 10, dy - 14, 8, 15, 3, '#c98d54');
    ctx.beginPath();                                           // tail up
    ctx.moveTo(dx + 22, dy - 22);
    ctx.quadraticCurveTo(dx + 38, dy - 38 + Math.sin(t * 6) * 3, dx + 34, dy - 48);
    ctx.strokeStyle = '#c98d54'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = '#c93b4a'; ctx.lineWidth = 5;            // collar
    ctx.beginPath(); ctx.arc(dx - 18, dy - 26, 11, 0.6, 2.2); ctx.stroke();
  }
}

// ---- entry point ----------------------------------------------------------

const PAINTERS = { harbor: drawHarbor, garden: drawGarden, market: drawMarket };

// Paint one panel. The caller has already translated to the panel origin and
// clipped to 640x480.
export function paintPanel(ctx, scene, side, t) {
  PAINTERS[scene.id](ctx, side === 'right', t);
  // A soft vignette so panels feel like framed pictures, not flat fills.
  const g = ctx.createRadialGradient(320, 228, 240, 320, 240, 470);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(10,8,28,0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}
