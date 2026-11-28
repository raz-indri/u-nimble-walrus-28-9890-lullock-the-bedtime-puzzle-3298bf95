// stars.js — the night sky: a seeded field of quiet stars and drifting fireflies.
// One clear job: own the sky's positions and their slow drift, nothing else.

export function makeSeededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeSky(seed, width, height) {
  const rand = makeSeededRandom(seed);
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: rand() * width,
      y: rand() * height * 0.92,
      r: 0.6 + rand() * 1.5,
      twinkle: rand() * Math.PI * 2,
      speed: 0.25 + rand() * 0.6,
    });
  }
  const fireflies = [];
  for (let i = 0; i < 26; i++) {
    fireflies.push({
      x: rand() * width,
      y: height * 0.15 + rand() * height * 0.75,
      r: 1.4 + rand() * 1.6,
      phase: rand() * Math.PI * 2,
      drift: 4 + rand() * 9,
      bob: 6 + rand() * 14,
    });
  }
  return { stars, fireflies };
}

// Advance the sky's slow motion by dt seconds; positions wrap softly at edges.
export function driftSky(sky, dt, width, height) {
  for (const s of sky.stars) s.twinkle += dt * s.speed;
  for (const f of sky.fireflies) {
    f.phase += dt * 0.22;
    f.x += Math.cos(f.phase * 0.6) * f.drift * dt * 0.12;
    f.y += Math.sin(f.phase * 0.8) * f.bob * dt * 0.06;
    if (f.x < -10) f.x = width + 8;
    if (f.x > width + 10) f.x = -8;
    if (f.y < 8) f.y = 12;
    if (f.y > height - 8) f.y = height - 12;
  }
}
