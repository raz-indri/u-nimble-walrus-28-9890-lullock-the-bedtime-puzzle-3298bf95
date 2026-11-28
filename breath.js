// breath.js — the closing breathing cue.
// One clear job: own the slow breath cycle that ends the session: about four
// seconds in, six seconds out, three breaths, then a soft closing line.
// The halo expands as you breathe in and settles as you breathe out.

export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_COUNT = 3;

export function makeBreath() {
  return {
    active: false,
    breath: 0, // breaths fully finished
    phase: 'in', // 'in' | 'out' | 'done'
    phaseTime: 0,
    halo: 0, // 0 contracted .. 1 expanded, eased every frame
  };
}

export function startBreath(breath) {
  breath.active = true;
  breath.breath = 0;
  breath.phase = 'in';
  breath.phaseTime = 0;
  breath.halo = 0;
}

// Advance the cue by dt seconds. Returns 'done' on the final exhale's end.
export function updateBreath(breath, dt) {
  if (!breath.active || breath.phase === 'done') return breath.phase;
  breath.phaseTime += dt;
  const length = breath.phase === 'in' ? BREATH_IN_SECONDS : BREATH_OUT_SECONDS;
  const progress = Math.min(1, breath.phaseTime / length);
  const target = breath.phase === 'in' ? progress : 1 - progress;
  breath.halo += (target - breath.halo) * Math.min(1, dt * 1.8);
  if (progress >= 1) {
    if (breath.phase === 'in') {
      breath.phase = 'out';
      breath.phaseTime = 0;
    } else {
      breath.breath += 1;
      if (breath.breath >= BREATH_COUNT) {
        breath.phase = 'done';
        breath.phaseTime = 0;
        return 'done';
      }
      breath.phase = 'in';
      breath.phaseTime = 0;
    }
  }
  return breath.phase;
}

export function breathLabel(breath) {
  if (breath.phase === 'in') return 'breathe in…';
  if (breath.phase === 'out') return 'breathe out…';
  return 'The night is yours — sleep well';
}

export function breathsLeft(breath) {
  return Math.max(0, BREATH_COUNT - breath.breath);
}
