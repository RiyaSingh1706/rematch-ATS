// A small seeded random generator (mulberry32). The same seed always gives the
// same numbers, which is what makes the seed data repeatable.
export function createRandom(seed) {
  let state = seed >>> 0;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  const int = (min, max) => Math.floor(next() * (max - min + 1)) + min;
  const decimal = (min, max) => Math.round((next() * (max - min) + min) * 10) / 10;
  const pick = (list) => list[int(0, list.length - 1)];
  const chance = (probability) => next() < probability;

  function shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = int(0, i);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  const sample = (list, count) => shuffle(list).slice(0, count);

  // Replaces ranges such as {20-60} in a sentence with a number from that range.
  const fill = (text) => text.replace(/\{(\d+)-(\d+)\}/g, (_, a, b) => String(int(Number(a), Number(b))));

  return { int, decimal, pick, chance, shuffle, sample, fill };
}
