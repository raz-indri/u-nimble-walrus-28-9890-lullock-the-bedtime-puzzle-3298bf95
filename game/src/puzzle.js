// puzzle.js — the slow-turning lantern rings.
// One clear job: own the three concentric rings, their gentle turning, and
// settling a ring when its lanterns meet the faint constellation marks.
// There is no score, no timer and no fail state: a ring is either still
// turning, aligned, or settled — and settling only ever dims the night.

export const RING_COUNT = 3;
export const ALIGN_TOLERANCE = 0.11; // radians either side of the mark
export const MAX_TURN_SPEED = 0.55; // radians per second, deliberately slow
export const KEY_TURN_SPEED = 0.45; // arrow keys turn a touch slower than drag

// Build the rings: each carries a small arc of lanterns and one quiet target.
export function makePuzzle(seed) {
  const rand = ((s) => {
    let a = s >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })(seed + 7);
  const radii = [118, 178, 238];
  const rings = radii.map((radius, i) => {
    const lanternCount = 3 + i; // inner ring 3 lanterns, then 4, then 5
    const lanterns = [];
    for (let k = 0; k < lanternCount; k++) {
      lanterns.push((k / lanternCount) * Math.PI * 2 + 0.35);
    }
    return {
      index: i,
      radius,
      angle: rand() * Math.PI * 2,
      target: rand() * Math.PI * 2,
      lanterns,
      settled: false,
      glow: 0, // 0..1, eases up while the ring sits near its mark
    };
  });
  return { rings, selected: 0, settledCount: 0, drift: 0.012 };
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// How far a ring's first lantern sits from its constellation mark, in radians.
export function ringError(ring) {
  return Math.abs(wrapAngle(ring.angle + ring.lanterns[0] - ring.target));
}

export function ringAligned(ring) {
  return !ring.settled && ringError(ring) <= ALIGN_TOLERANCE;
}

// Turn the selected ring by `delta` radians, capped at a gentle pace.
export function turnRing(puzzle, delta, dt) {
  const ring = puzzle.rings[puzzle.selected];
  if (ring.settled) return;
  const cap = MAX_TURN_SPEED * dt;
  const step = Math.max(-cap, Math.min(cap, delta));
  ring.angle = wrapAngle(ring.angle + step);
}

// The rings drift on their own, barely — the piece is always slowly turning.
export function idleDrift(puzzle, dt) {
  for (const ring of puzzle.rings) {
    if (ring.settled) continue;
    ring.angle = wrapAngle(ring.angle + puzzle.drift * dt * (ring.index % 2 === 0 ? 1 : -1));
  }
}

// Ease each ring's glow toward its aligned state; called every frame.
export function updateGlow(puzzle, dt) {
  for (const ring of puzzle.rings) {
    const want = ring.settled ? 1 : ringAligned(ring) ? 1 : 0;
    ring.glow += (want - ring.glow) * Math.min(1, dt * 1.4);
  }
}

// Settle the selected ring if it is aligned. Returns true when one settles.
export function settleSelected(puzzle) {
  const ring = puzzle.rings[puzzle.selected];
  if (!ring || ring.settled || !ringAligned(ring)) return false;
  ring.settled = true;
  ring.glow = 1;
  puzzle.settledCount += 1;
  // Offer the next unsettled ring, so the player never has to hunt for it.
  const next = puzzle.rings.find((r) => !r.settled);
  if (next) puzzle.selected = next.index;
  return true;
}

export function allSettled(puzzle) {
  return puzzle.settledCount >= RING_COUNT;
}
