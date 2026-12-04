// A tiny seeded random generator (mulberry32): the same seed always deals the same
// starfield, nebulae and asteroid belt, so a screenshot can be staged again exactly.

/** Returns a function that yields a deterministic number in [0, 1) on every call. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
