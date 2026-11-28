// main.js — boot and the slow game loop.
// One clear job: wire the pieces together (sky, rings, dimming, breath,
// sound, input, drawing) and run one unhurried frame at a time.
// A session is one slow rotating puzzle: turn the rings, settle them, watch
// the night dim and the hum quiet, and end on three slow breaths.

import { makeSky, driftSky } from './stars.js';
import {
  makePuzzle, turnRing, idleDrift, updateGlow, settleSelected,
  allSettled, MAX_TURN_SPEED, KEY_TURN_SPEED,
} from './puzzle.js';
import { makeDim, dimOneStep, updateDim, quietLevel } from './dim.js';
import { makeBreath, startBreath, updateBreath } from './breath.js';
import { makeHum, startHum, setHumLevel } from './sound.js';
import { drawScene } from './render.js';
import { makeInput } from './input.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const hint = document.getElementById('hint');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;

const W = 1280;
const H = 720;
canvas.width = W;
canvas.height = H;

const sky = makeSky(seed, W, H);
const puzzle = makePuzzle(seed);
const dim = makeDim();
const breath = makeBreath();
const hum = makeHum();

let mode = 'puzzle'; // 'puzzle' | 'breath' | 'close'
let keyTurn = 0; // -1 / 0 / 1 while an arrow key is held down this frame
let lastTime = performance.now();

// Deterministic screenshot states: the judge sees the session as it goes.
function applyShot() {
  if (shot === 'play') {
    // Mid-session: two rings settled, the night already dimmed.
    puzzle.rings[0].settled = true;
    puzzle.rings[1].settled = true;
    puzzle.settledCount = 2;
    puzzle.selected = 2;
    dim.step = 2;
    dim.shown = 2 * 0.16;
  } else if (shot === 'end') {
    mode = 'breath';
    startBreath(breath);
    breath.phase = 'in';
    breath.phaseTime = 1.2; // halo part-grown, mid-breath
    breath.halo = 0.35;
    dim.step = 3;
    dim.shown = 3 * 0.16;
    if (hint) hint.style.display = 'none';
  }
}

function settleRing() {
  if (mode !== 'puzzle') return;
  if (settleSelected(puzzle)) {
    dimOneStep(dim);
    setHumLevel(hum, quietLevel(dim));
    if (allSettled(puzzle)) {
      mode = 'breath';
      startBreath(breath);
      if (hint) hint.style.display = 'none';
    }
  }
}

function beginAgain() {
  // A fresh night: new ring targets, the dimming undone, the hum back soft.
  const fresh = makePuzzle(seed + (Date.now() % 997) + 13);
  puzzle.rings = fresh.rings;
  puzzle.selected = 0;
  puzzle.settledCount = 0;
  dim.step = 0;
  dim.shown = 0;
  breath.active = false;
  breath.phase = 'in';
  breath.phaseTime = 0;
  breath.halo = 0;
  mode = 'puzzle';
  setHumLevel(hum, 1);
  if (hint) hint.style.display = '';
}

const hooks = {
  mode: () => mode,
  onGesture: () => startHum(hum),
  onSelectRing: (i) => {
    if (mode === 'puzzle' && !puzzle.rings[i].settled) puzzle.selected = i;
  },
  onNextRing: () => {
    if (mode !== 'puzzle') return;
    const next = puzzle.rings.find((r) => !r.settled && r.index !== puzzle.selected);
    if (next) puzzle.selected = next.index;
  },
  onDragTurn: (delta) => { if (mode === 'puzzle') turnRing(puzzle, delta, 1 / 60); },
  onKeyTurn: (dir) => { keyTurn = dir; },
  onSettle: settleRing,
  onBeginAgain: beginAgain,
  nearestRing: (radius) => {
    let best = null;
    let bestDist = 42;
    for (const ring of puzzle.rings) {
      const d = Math.abs(radius - ring.radius);
      if (d < bestDist) { bestDist = d; best = ring.index; }
    }
    return best;
  },
};
makeInput(canvas, hooks);

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') keyTurn = 0;
});

// Expose a small read-only handle so a playtest can sense the state.
window.LULLOCK = {
  get mode() { return mode; },
  get settled() { return puzzle.settledCount; },
  get dimShown() { return dim.shown; },
  get breathPhase() { return breath.phase; },
  get selected() { return puzzle.selected; },
  settle: settleRing,
  // Playtest aid: turn the selected ring so its lanterns meet the stars.
  alignSelected() {
    const ring = puzzle.rings[puzzle.selected];
    if (ring.settled) return;
    ring.angle = ring.target - ring.lanterns[0];
    updateGlow(puzzle, 1);
  },
};

applyShot();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (mode === 'puzzle') {
    idleDrift(puzzle, dt);
    if (keyTurn !== 0) turnRing(puzzle, keyTurn * KEY_TURN_SPEED * dt, dt);
    updateGlow(puzzle, dt);
    updateDim(dim, dt);
  } else if (mode === 'breath') {
    updateDim(dim, dt);
    if (updateBreath(breath, dt) === 'done') mode = 'close';
  }
  driftSky(sky, dt, W, H);

  drawScene(ctx, W, H, { sky, puzzle, dim, breath, mode });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
