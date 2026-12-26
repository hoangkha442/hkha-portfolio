// Timing shared by the page and the 3D scene, so both always move together.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
// Smootherstep: starts and stops without a visible kick.
export const glide = (from, to, v) => {
  const x = clamp((v - from) / (to - from))
  return x * x * x * (x * (x * 6 - 15) + 10)
}
// Moves a value towards its target at the same speed on 60 Hz and 144 Hz screens.
export const follow = (value, target, rate, dt) =>
  value + (target - value) * (1 - Math.exp(-rate * dt))

// Scroll distances, in viewport heights.
export const WALK = 1.9 // desk to hologram stage
export const SCAN = [1.75, 3.3] // scanner from feet to head

// Starts softly, keeps its pace and stops softly. `r` is the share of the time for each of the two.
const cruise = (u, r) => {
  const v = clamp(u)
  if (v < r) return (v * v) / (2 * r * (1 - r))
  if (v > 1 - r) return 1 - ((1 - v) * (1 - v)) / (2 * r * (1 - r))
  return (v - r / 2) / (1 - r)
}
// Off to work: what happens `t` seconds after he was pressed. He gets up (`seat`), puts on his badge
// (lanyard.js), walks to the stage (`walk`), and the page follows (`p`, then `on` to the text about him).
const STANDS = 0.424, // the part of the walk before the first step
  LEAVES = 4.75,
  ARRIVES = LEAVES + 2.95
export const WORK = ARRIVES + 2.7 // seconds
export function toWork(t) {
  const s = Math.max(0, t - 0.2),
    walked = cruise((t - LEAVES) / (ARRIVES - LEAVES), 0.2) * (1 - STANDS)
  return {
    seat: clamp(0.25 * (s < 0.4 ? (s * s) / 0.8 : s - 0.2)),
    walk: STANDS + walked,
    p: clamp(STANDS * cruise((t - 0.2) / 5.4, 0.36) + walked),
    on: cruise((t - ARRIVES + 0.15) / 2.75, 0.4),
  }
}

// The next scene rises over the previous one with a domed edge.
// `rise` is the height at the sides, `dome` the extra height in the centre.
export function hill(p) {
  const rise = glide(0.44, 0.97, p)
  return { rise: rise * 1.01, dome: 0.17 * Math.sin(Math.PI * rise) }
}
