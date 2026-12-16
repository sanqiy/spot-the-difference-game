// Scene catalogue for Twin Lanterns.
//
// Every panel is painted in a 640x480 logical space. A difference is an
// authored spot: { id, x, y, r, label }. The painter (draw.js) reads the same
// ids to decide what changes in the right-hand panel, and the game logic
// below hit-tests clicks against the spots. Keeping the spots as data means
// the rules can be unit-tested headlessly, with no canvas involved.

export const PANEL_W = 640;
export const PANEL_H = 480;

export const SCENES = [
  {
    id: 'harbor',
    title: 'Harbor Dusk',
    subtitle: 'The ferry is late, the lanterns are lit, and something is off.',
    seed: 20261216,
    seconds: 180,
    hints: 3,
    diffs: [
      { id: 'moon', x: 548, y: 72, r: 40, label: 'The moon lost a bite' },
      { id: 'lamp', x: 96, y: 118, r: 34, label: 'The lighthouse lamp changed colour' },
      { id: 'sail', x: 356, y: 300, r: 44, label: 'The big sail turned striped' },
      { id: 'cat', x: 486, y: 414, r: 34, label: 'The pier cat wandered off' },
      { id: 'window', x: 196, y: 252, r: 30, label: 'A cottage window went dark' },
      { id: 'lantern', x: 292, y: 176, r: 30, label: 'One string lantern is missing' },
      { id: 'flag', x: 452, y: 262, r: 30, label: 'The little boat flies a new flag' },
      { id: 'star', x: 150, y: 66, r: 30, label: 'The brightest star vanished' },
    ],
  },
  {
    id: 'garden',
    title: 'Bamboo Tea House',
    subtitle: 'Steam, koi and maple shade — count everything twice.',
    seed: 77031,
    seconds: 200,
    hints: 3,
    diffs: [
      { id: 'koi', x: 470, y: 392, r: 38, label: 'A koi changed its spots' },
      { id: 'stone-lantern', x: 92, y: 330, r: 36, label: 'The stone lantern went out' },
      { id: 'umbrella', x: 330, y: 210, r: 42, label: 'The parasol changed colour' },
      { id: 'steam', x: 250, y: 300, r: 32, label: 'The teapot stopped steaming' },
      { id: 'frog', x: 560, y: 330, r: 32, label: 'The frog left its lily pad' },
      { id: 'maple', x: 520, y: 120, r: 44, label: 'The maple turned green' },
      { id: 'sign', x: 180, y: 150, r: 34, label: 'The hanging sign flipped' },
      { id: 'butterfly', x: 404, y: 96, r: 30, label: 'A butterfly arrived' },
    ],
  },
  {
    id: 'market',
    title: 'Night Market',
    subtitle: 'Nine small lies hide between the stalls. Find them all.',
    seed: 99173,
    seconds: 220,
    hints: 3,
    diffs: [
      { id: 'awning', x: 140, y: 190, r: 44, label: 'The awning stripes flipped' },
      { id: 'big-lantern', x: 520, y: 110, r: 42, label: 'The big lantern changed shape' },
      { id: 'steamers', x: 250, y: 330, r: 36, label: 'A steamer basket vanished' },
      { id: 'cat-sign', x: 380, y: 170, r: 34, label: 'The lucky cat lost its bell' },
      { id: 'balloon', x: 84, y: 96, r: 34, label: 'A balloon changed colour' },
      { id: 'bulb', x: 320, y: 84, r: 30, label: 'One string bulb went dark' },
      { id: 'hat', x: 452, y: 300, r: 34, label: 'The vendor swapped hats' },
      { id: 'dog', x: 560, y: 420, r: 34, label: 'The market dog slipped away' },
      { id: 'mooncake', x: 150, y: 346, r: 32, label: 'The mooncake sign lost a slice' },
    ],
  },
];

export function sceneByIndex(index) {
  const n = SCENES.length;
  return SCENES[((index % n) + n) % n];
}

// The nearest unfound difference within its radius of (x, y), or null.
// Clicks are accepted on either panel, so coordinates are panel-local.
export function hitDifference(scene, found, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const d of scene.diffs) {
    if (found.has(d.id)) continue;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r && dist < bestDist) {
      best = d;
      bestDist = dist;
    }
  }
  return best;
}

export function remainingCount(scene, found) {
  return scene.diffs.filter((d) => !found.has(d.id)).length;
}

// First unfound difference in authored order — the hint target. Authored
// order runs roughly hardest-last, so hints spend themselves kindly.
export function nextHint(scene, found) {
  return scene.diffs.find((d) => !found.has(d.id)) || null;
}

// Scoring: a find is worth more the sooner it comes and the longer the
// streak; a wrong click costs time, not points, so exploring stays brave.
export function findPoints(streak, secondsLeft) {
  return 100 + Math.min(streak, 8) * 15 + Math.max(0, Math.floor(secondsLeft / 10));
}

export function completionBonus(secondsLeft, hintsLeft, mistakes) {
  return Math.max(0, secondsLeft) * 5 + hintsLeft * 75 - mistakes * 20;
}

export function gradeFor(score, scene) {
  const par = scene.diffs.length * 160 + scene.seconds * 3;
  if (score >= par) return 'S';
  if (score >= par * 0.78) return 'A';
  if (score >= par * 0.55) return 'B';
  if (score >= par * 0.35) return 'C';
  return 'D';
}
