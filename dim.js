// dim.js — the night deepening, one gentle step per settled ring.
// One clear job: own the dimming progression and the smooth easing between
// steps, so the scene never jumps from bright to dark in a single frame.

export const DIM_STEPS = 3; // one step per settled ring
export const DIM_PER_STEP = 0.16; // each step darkens the scene ~16%

export function makeDim() {
  return { step: 0, shown: 0 }; // shown eases toward step, never snaps
}

// Move one step darker. Called when a ring settles.
export function dimOneStep(dim) {
  dim.step = Math.min(DIM_STEPS, dim.step + 1);
}

// Ease the visible darkness toward the current step (dt in seconds).
export function updateDim(dim, dt) {
  const target = dim.step * DIM_PER_STEP;
  dim.shown += (target - dim.shown) * Math.min(1, dt * 0.5);
}

// 1 at the bright opening, falling toward ~0.5 at the dim end.
export function brightness(dim) {
  return 1 - dim.shown;
}

// The hum's level follows the same slow curve, a little softer than the light.
export function quietLevel(dim) {
  return Math.max(0.12, 1 - dim.shown * 1.35);
}

// Background sky colours, interpolated from bright indigo toward near-black.
export function skyColors(dim) {
  const t = dim.shown / (DIM_STEPS * DIM_PER_STEP); // 0 bright .. 1 dimmest
  const mix = (a, b) => Math.round(a + (b - a) * t);
  return {
    top: `rgb(${mix(24, 5)}, ${mix(28, 6)}, ${mix(66, 14)})`,
    bottom: `rgb(${mix(52, 9)}, ${mix(44, 10)}, ${mix(96, 26)})`,
  };
}
