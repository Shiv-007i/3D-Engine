// Whether a strike feels like one, in numbers. The limits come from moves a player liked and moves the same player called boring
// (see docs/animation.md). tips: where the end of the blade is, one place for every `gap` seconds.
export const LIMITS = { blade: 35, strike: 0.13, lands: 0.32, free: 0.5, step: 0.5 };

export function feel(tips, gap, { free, step } = {}) {
  const speed = tips.slice(1).map((p, i) => p.distanceTo(tips[i]) / gap),
    blade = Math.max(...speed),
    at = speed.indexOf(blade);
  let from = at,
    to = at;
  while (from > 0 && speed[from - 1] > blade / 2) from--;
  while (to < speed.length - 1 && speed[to + 1] > blade / 2) to++;
  return {
    blade: +blade.toFixed(1),
    strike: +((to - from + 1) * gap).toFixed(3),
    lands: +((at + 1) * gap).toFixed(2),
    free: free ?? null,
    step: step ? +((step[1] - step[0]) * step[2]).toFixed(2) : 0,
  };
}

export function dull(f, own = {}) {
  const l = { ...LIMITS, ...own },
    out = [];
  if (f.blade < l.blade)
    out.push(`the blade reaches only ${f.blade} m/s, wanted ${l.blade}: fewer pictures between wind-up and end`);
  if (f.strike > l.strike) out.push(`the strike takes ${f.strike} s, wanted ${l.strike}: slow in, sudden through`);
  if (f.lands > l.lands) out.push(`it lands after ${f.lands} s, wanted ${l.lands}: a shorter wind-up`);
  if (f.free === null || f.free > l.free)
    out.push(`the player is locked for ${f.free ?? 'the whole clip,'} s, wanted ${l.free}: set "free" earlier`);
  if (f.step < l.step) out.push(`he moves only ${f.step} m into it, wanted ${l.step}: set "step"`);
  return out;
}
