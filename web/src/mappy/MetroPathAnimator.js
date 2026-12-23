// Moves Mappy along the real rails of a map, with a trail of light behind him.
const TRAIL = 150;
const SAMPLES = 18;
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Length along `path` where it reaches the horizontal position x. The line must only go to the right. */
export function lengthAt(path, x) {
  let [low, high] = [0, path.getTotalLength()];
  for (let i = 0; i < 22; i += 1) {
    const middle = (low + high) / 2;
    if (path.getPointAtLength(middle).x < x) low = middle;
    else high = middle;
  }
  return high;
}

/**
 * legs: [{ path, from, to }], pieces of SVG paths in the order of the trip; `to` can be before `from`.
 * onMove({ x, y, progress, leg, length, trail }) is called for each image. Returns a function that stops the trip.
 */
export function travel(legs, { onMove, onEnd, still = calm() }) {
  const trip = legs.filter((leg) => leg.path);
  const total = trip.reduce((sum, leg) => sum + Math.abs(leg.to - leg.from), 0);
  const find = (distance) => {
    let rest = Math.max(0, Math.min(total, distance));
    for (const leg of trip) {
      const size = Math.abs(leg.to - leg.from);
      if (rest <= size || leg === trip.at(-1)) {
        const length = leg.from + Math.sign(leg.to - leg.from) * Math.min(rest, size);
        const { x, y } = leg.path.getPointAtLength(length);
        return { x, y, leg, length };
      }
      rest -= size;
    }
    return null;
  };
  if (!trip.length) return () => {};
  if (still || total < 1) {
    onMove({ ...find(total), progress: 1, trail: "" });
    onEnd?.();
    return () => {};
  }
  const time = Math.max(600, Math.min(2400, total * 2.3));
  let frame;
  let begin;
  const step = (now) => {
    begin ??= now;
    const t = Math.min(1, (now - begin) / time);
    const distance = ease(t) * total;
    const tail = Math.min(TRAIL, distance) * (t < 0.85 ? 1 : (1 - t) / 0.15);
    const trail = Array.from({ length: SAMPLES }, (_, i) => find(distance - tail * (1 - i / (SAMPLES - 1)))).map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    onMove({ ...find(distance), progress: ease(t), trail: t === 1 ? "" : trail });
    if (t < 1) frame = requestAnimationFrame(step);
    else onEnd?.();
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}
