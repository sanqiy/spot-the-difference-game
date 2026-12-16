// Twin Lanterns — a spot-the-difference game in three hand-painted scenes.
//
// Two near-identical panels sit side by side. Click a difference on either
// panel to ring it on both; a wrong click costs five seconds. A magnifier
// lens follows the mouse, hints pulse one unfound spot, and the keyboard
// alone can play the whole game (arrows + Enter).
//
// Screenshot poses for the dossier: ?shot=start|play|garden|market|win
// freeze the clock and pre-find a few differences, markers showing.

import { SCENES, PANEL_W, PANEL_H, sceneByIndex, hitDifference, remainingCount, nextHint, findPoints, completionBonus, gradeFor } from './scenes.js';
import { paintPanel } from './draw.js';
import { Chimes } from './audio.js';

const VIEW_W = 1280;
const VIEW_H = 720;
const PANEL = { w: 604, h: 453, y: 92, leftX: 20, rightX: 656 };
const SCALE = PANEL.w / PANEL_W;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const chimes = new Chimes();

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const state = {
  mode: 'title',            // title | playing | paused | won | lost
  sceneIndex: 0,
  found: new Set(),
  foundAt: new Map(),       // id -> timestamp, for the ring pop animation
  score: 0,
  streak: 0,
  mistakes: 0,
  hintsLeft: 3,
  secondsLeft: 180,
  message: '',
  messageUntil: 0,
  hintSpot: null,
  hintUntil: 0,
  wrongMark: null,          // {side, x, y, until}
  shakeUntil: 0,
  particles: [],
  mouse: null,              // {x, y} in view coordinates
  cursor: { side: 'left', x: 320, y: 240, visible: false },
  lastTickSecond: -1,
  finalBonus: 0,
};

function scene() {
  return sceneByIndex(state.sceneIndex);
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function say(text, seconds = 3.2) {
  state.message = text;
  state.messageUntil = performance.now() + seconds * 1000;
  announce(text);
}

function bestScore(id) {
  try { return Number(localStorage.getItem(`twin-lanterns-best-${id}`)) || 0; } catch { return 0; }
}

function saveBest(id, score) {
  try {
    if (score > bestScore(id)) localStorage.setItem(`twin-lanterns-best-${id}`, String(score));
  } catch { /* private mode: play on without a ledger */ }
}

function startScene(index, mode = 'playing') {
  state.sceneIndex = index;
  state.found = new Set();
  state.foundAt = new Map();
  state.score = 0;
  state.streak = 0;
  state.mistakes = 0;
  state.hintsLeft = scene().hints;
  state.secondsLeft = scene().seconds;
  state.hintSpot = null;
  state.wrongMark = null;
  state.particles = [];
  state.finalBonus = 0;
  state.mode = mode;
  say(`${scene().title} — find ${scene().diffs.length} differences. ${scene().subtitle}`, 4.5);
}

// ---- screenshot poses -----------------------------------------------------

function applyShotPose() {
  const poses = {
    start: { scene: 0, mode: 'title', found: 0, seconds: 180, score: 0 },
    play: { scene: 0, mode: 'playing', found: 3, seconds: 134, score: 465 },
    garden: { scene: 1, mode: 'playing', found: 3, seconds: 158, score: 520 },
    market: { scene: 2, mode: 'playing', found: 4, seconds: 171, score: 690 },
    win: { scene: 0, mode: 'won', found: 8, seconds: 64, score: 1485 },
    lost: { scene: 1, mode: 'lost', found: 5, seconds: 0, score: 640 },
    paused: { scene: 2, mode: 'paused', found: 2, seconds: 143, score: 310 },
  };
  const pose = poses[SHOT];
  if (!pose) return false;
  startScene(pose.scene, pose.mode);
  const now = performance.now() - 10000; // rings fully settled, no pop mid-shot
  scene().diffs.slice(0, pose.found).forEach((d) => {
    state.found.add(d.id);
    state.foundAt.set(d.id, now);
  });
  state.secondsLeft = pose.seconds;
  state.score = pose.score;
  state.streak = Math.min(pose.found, 3);
  state.hintsLeft = pose.mode === 'won' ? 2 : 3;
  state.finalBonus = pose.mode === 'won' ? 395 : 0;
  const left = remainingCount(scene(), state.found);
  state.message = pose.mode === 'title'
    ? 'Two pictures, a handful of quiet lies. Spot them all before the lanterns dim.'
    : left > 0
      ? `${scene().diffs[pose.found - 1].label}. ${left} still hiding…`
      : 'Every difference found.';
  state.messageUntil = Infinity;
  return true;
}

// ---- game actions ---------------------------------------------------------

function burst(panelX, x, y) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    state.particles.push({
      x: panelX + x * SCALE, y: PANEL.y + y * SCALE,
      vx: Math.cos(a) * (36 + (i % 5) * 13), vy: Math.sin(a) * (36 + (i % 5) * 13) - 22,
      born: performance.now(), life: 620 + (i % 4) * 90,
    });
  }
}

function markAt(side, x, y) {
  if (state.mode !== 'playing') return;
  const hit = hitDifference(scene(), state.found, x, y);
  if (hit) {
    state.found.add(hit.id);
    state.foundAt.set(hit.id, performance.now());
    const points = findPoints(state.streak, state.secondsLeft);
    state.score += points;
    state.streak += 1;
    chimes.found(state.streak - 1);
    burst(PANEL.leftX, hit.x, hit.y);
    burst(PANEL.rightX, hit.x, hit.y);
    const left = remainingCount(scene(), state.found);
    if (left === 0) {
      state.finalBonus = Math.max(0, completionBonus(Math.floor(state.secondsLeft), state.hintsLeft, state.mistakes));
      state.score += state.finalBonus;
      state.mode = 'won';
      saveBest(scene().id, state.score);
      chimes.win();
      say(`Scene complete! ${hit.label}.`, 6);
    } else {
      say(`+${points} · ${hit.label}. ${left} to go.`);
    }
  } else {
    state.mistakes += 1;
    state.streak = 0;
    state.secondsLeft = Math.max(0, state.secondsLeft - 5);
    state.wrongMark = { side, x, y, until: performance.now() + 650 };
    state.shakeUntil = performance.now() + 240;
    chimes.wrong();
    say('Nothing differs there — five seconds melt away.', 2.2);
    if (state.secondsLeft <= 0) timeUp();
  }
}

function timeUp() {
  state.mode = 'lost';
  state.secondsLeft = 0;
  chimes.lose();
  const left = remainingCount(scene(), state.found);
  say(`The lanterns dim. ${left} difference${left === 1 ? '' : 's'} stayed hidden — they pulse now.`, 6);
}

function useHint() {
  if (state.mode !== 'playing') return;
  if (state.hintsLeft <= 0) { say('No hints left — trust your eyes.', 2.2); return; }
  const spot = nextHint(scene(), state.found);
  if (!spot) return;
  state.hintsLeft -= 1;
  state.hintSpot = spot;
  state.hintUntil = performance.now() + 1800;
  chimes.hint();
  say(`A lantern flickers near something… (${state.hintsLeft} hints left)`, 2.4);
}

// ---- layout helpers -------------------------------------------------------

function panelAt(vx, vy) {
  if (vy < PANEL.y || vy > PANEL.y + PANEL.h) return null;
  for (const side of ['left', 'right']) {
    const px = side === 'left' ? PANEL.leftX : PANEL.rightX;
    if (vx >= px && vx <= px + PANEL.w) {
      return { side, x: (vx - px) / SCALE, y: (vy - PANEL.y) / SCALE, panelX: px };
    }
  }
  return null;
}

const BUTTONS = [
  { id: 'hint', label: () => `Hint (${state.hintsLeft})`, x: 872, y: 596, w: 118, h: 44 },
  { id: 'pause', label: () => (state.mode === 'paused' ? 'Resume' : 'Pause'), x: 1000, y: 596, w: 104, h: 44 },
  { id: 'restart', label: () => 'Restart', x: 1114, y: 596, w: 104, h: 44 },
  { id: 'sound', label: () => (chimes.muted ? 'Sound off' : 'Sound on'), x: 1114, y: 650, w: 104, h: 36 },
];
const TABS = SCENES.map((s, i) => ({ id: `scene-${i}`, label: () => `${i + 1}. ${s.title}`, x: 20 + i * 196, y: 596, w: 186, h: 44 }));

function pressButton(id) {
  chimes.wake();
  if (id === 'hint') useHint();
  else if (id === 'pause') togglePause();
  else if (id === 'restart') { startScene(state.sceneIndex); chimes.click(); }
  else if (id === 'sound') { chimes.muted = !chimes.muted; if (!chimes.muted) chimes.click(); }
  else if (id.startsWith('scene-')) { startScene(Number(id.slice(6))); chimes.click(); }
}

function togglePause() {
  if (state.mode === 'playing') { state.mode = 'paused'; say('Paused. The pictures wait.', 2); }
  else if (state.mode === 'paused') { state.mode = 'playing'; say('Back to the hunt.', 1.6); }
  chimes.click();
}

// ---- painting -------------------------------------------------------------

const offscreens = { left: document.createElement('canvas'), right: document.createElement('canvas') };
for (const c of Object.values(offscreens)) { c.width = PANEL_W; c.height = PANEL_H; }

function paintMarkers(g, side, now) {
  for (const d of scene().diffs) {
    if (!state.found.has(d.id)) continue;
    const age = now - (state.foundAt.get(d.id) || 0);
    const pop = age < 320 ? 1 + Math.sin((age / 320) * Math.PI) * 0.22 : 1;
    const r = Math.max(26, d.r * 0.82) * pop;
    g.beginPath();
    g.arc(d.x, d.y, r, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(20,16,40,0.55)';
    g.lineWidth = 7;
    g.stroke();
    g.beginPath();
    g.arc(d.x, d.y, r, 0, Math.PI * 2);
    g.strokeStyle = '#ffd166';
    g.lineWidth = 4;
    g.stroke();
    // Check badge at the ring's shoulder.
    const bx = d.x + r * 0.72;
    const by = d.y - r * 0.72;
    g.beginPath(); g.arc(bx, by, 12, 0, Math.PI * 2);
    g.fillStyle = '#2a9d8f'; g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 2.4; g.stroke();
    g.beginPath();
    g.moveTo(bx - 5.5, by + 0.5); g.lineTo(bx - 1.5, by + 4.5); g.lineTo(bx + 6, by - 4.5);
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  }
  // Hint pulse, or the end-of-time reveal of everything still hidden.
  const reveal = state.mode === 'lost'
    ? scene().diffs.filter((d) => !state.found.has(d.id))
    : (state.hintSpot && now < state.hintUntil ? [state.hintSpot] : []);
  for (const d of reveal) {
    const pulse = 1 + Math.sin(now / 160) * 0.14;
    g.beginPath();
    g.arc(d.x, d.y, Math.max(28, d.r * 0.9) * pulse, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(255,120,160,0.95)';
    g.lineWidth = 4;
    g.setLineDash([10, 8]);
    g.stroke();
    g.setLineDash([]);
  }
  if (state.wrongMark && state.wrongMark.side === side && now < state.wrongMark.until) {
    const { x, y } = state.wrongMark;
    g.strokeStyle = '#ff5a6e';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x - 13, y - 13); g.lineTo(x + 13, y + 13);
    g.moveTo(x + 13, y - 13); g.lineTo(x - 13, y + 13);
    g.stroke();
  }
}

function renderPanel(side, t, now) {
  const c = offscreens[side];
  const g = c.getContext('2d');
  g.clearRect(0, 0, PANEL_W, PANEL_H);
  paintPanel(g, scene(), side, t);
  paintMarkers(g, side, now);
  return c;
}

function roundRectPath(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function drawButton(g, b, active) {
  const hover = state.mouse && state.mouse.x >= b.x && state.mouse.x <= b.x + b.w
    && state.mouse.y >= b.y && state.mouse.y <= b.y + b.h;
  roundRectPath(g, b.x, b.y, b.w, b.h, 12);
  g.fillStyle = active ? '#e4572e' : hover ? '#4a3a6e' : '#342a54';
  g.fill();
  g.strokeStyle = active ? '#ffb35c' : 'rgba(255,220,180,0.35)';
  g.lineWidth = 1.6;
  g.stroke();
  g.fillStyle = '#fff3e0';
  g.font = '600 16px Georgia, "Times New Roman", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(b.label(), b.x + b.w / 2, b.y + b.h / 2 + 1);
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function draw(now) {
  const t = SHOT ? 2.4 : now / 1000;
  // Backdrop: a deep indigo wall with a warm wash behind the panels.
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, '#171331');
  bg.addColorStop(0.6, '#241a45');
  bg.addColorStop(1, '#2e1c40');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const wash = ctx.createRadialGradient(640, 320, 80, 640, 320, 760);
  wash.addColorStop(0, 'rgba(255,170,90,0.20)');
  wash.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Header.
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 34px Georgia, "Times New Roman", serif';
  ctx.fillText('Twin Lanterns', 22, 34);
  ctx.fillStyle = '#cbb8e8';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText(scene().title, 24, 64);

  const total = scene().diffs.length;
  const found = state.found.size;
  const left = total - found;
  roundRectPath(ctx, 448, 14, 384, 52, 26);
  ctx.fillStyle = 'rgba(20,14,44,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,130,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3e0';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(left > 0 ? `Found ${found} of ${total} · ${left} remaining` : `All ${total} found!`, 640, 41);

  const lowTime = state.mode === 'playing' && state.secondsLeft <= 20;
  ctx.textAlign = 'right';
  ctx.fillStyle = lowTime && Math.sin(now / 160) > 0 ? '#ff7a8a' : '#fff3e0';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText(fmtTime(state.secondsLeft), 1258, 32);
  ctx.fillStyle = '#cbb8e8';
  ctx.font = '16px Georgia, serif';
  const best = bestScore(scene().id);
  ctx.fillText(`Score ${state.score}${best ? ` · Best ${best}` : ''}${state.streak > 1 ? ` · Streak ×${state.streak}` : ''}`, 1258, 62);

  // Panels, with a small shake after a wrong click.
  const shake = now < state.shakeUntil ? Math.sin(now / 18) * 3 : 0;
  for (const side of ['left', 'right']) {
    const px = (side === 'left' ? PANEL.leftX : PANEL.rightX) + shake;
    const img = renderPanel(side, t, now);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    roundRectPath(ctx, px, PANEL.y, PANEL.w, PANEL.h, 14);
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundRectPath(ctx, px, PANEL.y, PANEL.w, PANEL.h, 14);
    ctx.clip();
    ctx.drawImage(img, px, PANEL.y, PANEL.w, PANEL.h);
    ctx.restore();
    roundRectPath(ctx, px, PANEL.y, PANEL.w, PANEL.h, 14);
    ctx.strokeStyle = 'rgba(255,214,150,0.65)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = 'rgba(20,14,44,0.78)';
    roundRectPath(ctx, px + 12, PANEL.y + 12, side === 'left' ? 92 : 104, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#ffe9c4';
    ctx.font = '600 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(side === 'left' ? 'ORIGINAL' : 'TWIN', px + (side === 'left' ? 58 : 64), PANEL.y + 27);
  }

  // Magnifier lens over the hovered panel.
  if (state.mouse && state.mode === 'playing' && !SHOT) {
    const hit = panelAt(state.mouse.x, state.mouse.y);
    if (hit) {
      const R = 88;
      const zoom = 1.9;
      const src = offscreens[hit.side];
      ctx.save();
      ctx.beginPath();
      ctx.arc(state.mouse.x, state.mouse.y, R, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(src,
        hit.x - R / zoom, hit.y - R / zoom, (R * 2) / zoom, (R * 2) / zoom,
        state.mouse.x - R, state.mouse.y - R, R * 2, R * 2);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(state.mouse.x, state.mouse.y, R, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(state.mouse.x, state.mouse.y, R + 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(20,14,44,0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Crosshair at the exact click point.
      ctx.strokeStyle = 'rgba(255,240,210,0.9)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(state.mouse.x - 11, state.mouse.y); ctx.lineTo(state.mouse.x - 4, state.mouse.y);
      ctx.moveTo(state.mouse.x + 4, state.mouse.y); ctx.lineTo(state.mouse.x + 11, state.mouse.y);
      ctx.moveTo(state.mouse.x, state.mouse.y - 11); ctx.lineTo(state.mouse.x, state.mouse.y - 4);
      ctx.moveTo(state.mouse.x, state.mouse.y + 4); ctx.lineTo(state.mouse.x, state.mouse.y + 11);
      ctx.stroke();
    }
  }

  // Keyboard cursor ring.
  if (state.cursor.visible && state.mode === 'playing') {
    const px = state.cursor.side === 'left' ? PANEL.leftX : PANEL.rightX;
    const cx = px + state.cursor.x * SCALE;
    const cy = PANEL.y + state.cursor.y * SCALE;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 + Math.sin(now / 220) * 2.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#7ae0d4';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = '#7ae0d4'; ctx.fill();
  }

  // Sparkle particles from finds.
  state.particles = state.particles.filter((p) => now - p.born < p.life);
  for (const p of state.particles) {
    const age = (now - p.born) / 1000;
    const alpha = 1 - (now - p.born) / p.life;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * age, p.y + p.vy * age + 60 * age * age, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd98a';
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Bottom strip: scene tabs, message, buttons, help line.
  for (const tab of TABS) drawButton(ctx, tab, state.sceneIndex === Number(tab.id.slice(6)));
  for (const b of BUTTONS) drawButton(ctx, b, false);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9c4';
  ctx.font = 'italic 19px Georgia, serif';
  const msg = now < state.messageUntil ? state.message : scene().subtitle;
  ctx.fillText(msg, 22, 664, 830);
  // Progress pips under the message.
  for (let i = 0; i < total; i++) {
    const px = 30 + i * 30;
    ctx.beginPath(); ctx.arc(px, 698, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < found ? '#ffd166' : 'rgba(255,240,220,0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.6)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (i < found) {
      ctx.beginPath();
      ctx.moveTo(px - 4, 698); ctx.lineTo(px - 1, 701.5); ctx.lineTo(px + 4.5, 694.5);
      ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(203,184,232,0.85)';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Click either picture · hover magnifies · arrows + Enter · H hint · P pause · R restart', 330, 700);

  if (state.mode !== 'playing') drawOverlay(now);
}

function drawOverlay(now) {
  ctx.fillStyle = 'rgba(14,10,34,0.58)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const card = { x: 390, y: 168, w: 500, h: 384 };
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  roundRectPath(ctx, card.x, card.y, card.w, card.h, 22);
  ctx.fillStyle = '#2b1f4d';
  ctx.fill();
  ctx.restore();
  roundRectPath(ctx, card.x, card.y, card.w, card.h, 22);
  ctx.strokeStyle = 'rgba(255,205,130,0.7)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = VIEW_W / 2;
  // Two little lanterns flanking the heading.
  for (const lx of [card.x + 56, card.x + card.w - 56]) {
    const sway = Math.sin(now / 700 + lx) * 2;
    ctx.strokeStyle = '#14102c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, card.y + 14); ctx.lineTo(lx + sway, card.y + 44); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(lx + sway, card.y + 66, 17, 21, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#e4572e'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,20,20,0.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(lx + sway, card.y + 66, 8, 21, 0, 0, Math.PI * 2); ctx.stroke();
  }

  if (state.mode === 'title') {
    ctx.fillStyle = '#ffd98a';
    ctx.font = '700 46px Georgia, serif';
    ctx.fillText('Twin Lanterns', cx, card.y + 78);
    ctx.fillStyle = '#f3e8ff';
    ctx.font = '19px Georgia, serif';
    const lines = [
      'Two pictures hang side by side. One is the original;',
      'its twin hides a handful of quiet lies.',
      '',
      `Find all ${scene().diffs.length} differences in ${scene().title}`,
      `before the ${fmtTime(scene().seconds)} of lantern-light runs out.`,
      'Wrong clicks melt five seconds. Hover to magnify.',
    ];
    lines.forEach((ln, i) => ctx.fillText(ln, cx, card.y + 138 + i * 29));
    drawBigButton(cx, card.y + 330, 'Begin the hunt');
  } else if (state.mode === 'paused') {
    ctx.fillStyle = '#ffd98a';
    ctx.font = '700 42px Georgia, serif';
    ctx.fillText('Paused', cx, card.y + 110);
    ctx.fillStyle = '#f3e8ff';
    ctx.font = '19px Georgia, serif';
    ctx.fillText(`${remainingCount(scene(), state.found)} differences still hide in ${scene().title}.`, cx, card.y + 168);
    ctx.fillText(`Time left ${fmtTime(state.secondsLeft)} · Score ${state.score}`, cx, card.y + 202);
    drawBigButton(cx, card.y + 290, 'Resume');
  } else if (state.mode === 'won') {
    const grade = gradeFor(state.score, scene());
    ctx.fillStyle = '#ffd98a';
    ctx.font = '700 42px Georgia, serif';
    ctx.fillText('Scene Complete!', cx, card.y + 76);
    ctx.beginPath(); ctx.arc(cx, card.y + 158, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#e4572e'; ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.font = '700 52px Georgia, serif';
    ctx.fillText(grade, cx, card.y + 160);
    ctx.fillStyle = '#f3e8ff';
    ctx.font = '19px Georgia, serif';
    ctx.fillText(`Score ${state.score} (bonus +${state.finalBonus}) · Time left ${fmtTime(state.secondsLeft)}`, cx, card.y + 238);
    ctx.fillText(`Mistakes ${state.mistakes} · Hints left ${state.hintsLeft} · Best ${bestScore(scene().id)}`, cx, card.y + 270);
    const next = SCENES[(state.sceneIndex + 1) % SCENES.length];
    drawBigButton(cx, card.y + 330, `Next: ${next.title}`);
  } else if (state.mode === 'lost') {
    ctx.fillStyle = '#ff9aa8';
    ctx.font = '700 42px Georgia, serif';
    ctx.fillText('The Lanterns Dim', cx, card.y + 96);
    ctx.fillStyle = '#f3e8ff';
    ctx.font = '19px Georgia, serif';
    const left = remainingCount(scene(), state.found);
    ctx.fillText(`You found ${state.found.size} of ${scene().diffs.length}; ${left} stayed hidden.`, cx, card.y + 158);
    ctx.fillText('They pulse in pink behind this card — study them,', cx, card.y + 192);
    ctx.fillText('then try the scene again with sharper eyes.', cx, card.y + 222);
    ctx.fillText(`Score ${state.score} · Mistakes ${state.mistakes}`, cx, card.y + 262);
    drawBigButton(cx, card.y + 330, 'Try again');
  }
}

function drawBigButton(cx, cy, label) {
  const w = 300;
  const h = 56;
  const hover = state.mouse && Math.abs(state.mouse.x - cx) <= w / 2 && Math.abs(state.mouse.y - cy) <= h / 2;
  roundRectPath(ctx, cx - w / 2, cy - h / 2, w, h, 28);
  ctx.fillStyle = hover ? '#f06a35' : '#e4572e';
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 23px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 1);
  state.bigButton = { x: cx - w / 2, y: cy - h / 2, w, h };
}

// ---- input ----------------------------------------------------------------

function viewPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  state.mouse = viewPoint(event);
});

canvas.addEventListener('pointerleave', () => { state.mouse = null; });

canvas.addEventListener('pointerdown', (event) => {
  chimes.wake();
  const p = viewPoint(event);
  state.mouse = p;
  if (state.mode !== 'playing') {
    const b = state.bigButton;
    if (b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (state.mode === 'title') startScene(state.sceneIndex);
      else if (state.mode === 'paused') togglePause();
      else if (state.mode === 'won') startScene((state.sceneIndex + 1) % SCENES.length);
      else if (state.mode === 'lost') startScene(state.sceneIndex);
      chimes.click();
    }
    return;
  }
  for (const b of [...TABS, ...BUTTONS]) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      pressButton(b.id);
      return;
    }
  }
  const hit = panelAt(p.x, p.y);
  if (hit) {
    state.cursor = { side: hit.side, x: hit.x, y: hit.y, visible: false };
    markAt(hit.side, hit.x, hit.y);
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  chimes.wake();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (state.mode === 'title' && (key === 'enter' || key === ' ')) { startScene(state.sceneIndex); return; }
  if (state.mode === 'won' && key === 'enter') { startScene((state.sceneIndex + 1) % SCENES.length); return; }
  if (state.mode === 'lost' && key === 'enter') { startScene(state.sceneIndex); return; }
  if (key === 'p' || key === 'escape') { togglePause(); return; }
  if (key === 'h') { useHint(); return; }
  if (key === 'r') { startScene(state.sceneIndex); return; }
  if (key === 'm') { chimes.muted = !chimes.muted; return; }
  if (key >= '1' && key <= '3') { startScene(Number(key) - 1); return; }
  if (state.mode !== 'playing') return;
  const step = event.shiftKey ? 3 : 15;
  const cur = state.cursor;
  cur.visible = true;
  if (key === 'arrowleft') cur.x = Math.max(8, cur.x - step);
  else if (key === 'arrowright') cur.x = Math.min(PANEL_W - 8, cur.x + step);
  else if (key === 'arrowup') cur.y = Math.max(8, cur.y - step);
  else if (key === 'arrowdown') cur.y = Math.min(PANEL_H - 8, cur.y + step);
  else if (key === 'tab') { event.preventDefault(); cur.side = cur.side === 'left' ? 'right' : 'left'; }
  else if (key === 'enter' || key === ' ') markAt(cur.side, cur.x, cur.y);
});

// ---- main loop --------------------------------------------------------------

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.mode === 'playing' && !SHOT) {
    state.secondsLeft -= dt;
    const whole = Math.ceil(state.secondsLeft);
    if (whole <= 10 && whole > 0 && whole !== state.lastTickSecond) {
      state.lastTickSecond = whole;
      chimes.tick();
    }
    if (state.secondsLeft <= 0) timeUp();
  }
  draw(now);
  requestAnimationFrame(frame);
}

// Fit the 1280x720 stage into the window, keeping its shape.
function fit() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

if (!applyShotPose()) startScene(0, 'title');
announce('Twin Lanterns. Two pictures, a handful of differences. Press Enter or click Begin the hunt.');
requestAnimationFrame(frame);
