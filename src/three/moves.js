import { clamp, glide } from '../motion'
import { mix, ease } from './shapes'

// Leaving the desk, as one sequence over p = 0..1:
// hands push off the desk, the chair rolls back, he swivels round with small steps,
// braces on his thighs, leans forward, stands up, then walks to the hologram stage.
// Feet are pinned to the floor between steps. The legs are solved from them in avatar.js.
export const LIFT = 0.459 // height of the hologram stage above the floor
const SEATED = 0.923 // scale of the character while sitting
const RUG = 0.09
const FACE = 0.8 // direction he faces when he gets up
const DISTANCE = 3.3
const STEPS = 4
const STRIDE = DISTANCE / STEPS
const START = 0.43
const END = 0.955

const seatYaw = (p) => mix(Math.PI, FACE, glide(0.13, 0.35, p))
const yawOf = (p, w) => (p < 0.4 ? seatYaw(p) : FACE * (1 - glide(0.46, 0.84, w)))
const yawAt = (p) => yawOf(p, p)
// A push: quick at first, then the wheels run out.
const push = (from, to, p) => {
  const x = clamp((p - from) / (to - from))
  return 1 - (1 - x * x * (3 - 2 * x)) ** 1.7
}
const seatCentre = (p) => {
  const roll = push(0.045, 0.23, p)
  return { x: 0.016 + 0.1 * roll, z: 1.878 + 0.62 * roll }
}
const ground = (x, z) => (x > -4.07 && x < 2.59 && z < 4.3 ? RUG : 0)

function plotPath() {
  const n = 320,
    points = []
  let x = 0,
    z = 0,
    d = 0
  for (let i = 0; i <= n; i++) {
    const p = mix(START, END, i / n)
    points.push({ x, z, d })
    const v = glide(START, 0.57, p) * (1 - glide(0.78, END, p))
    x += Math.sin(yawAt(p)) * v
    z += Math.cos(yawAt(p)) * v
    d += v
  }
  const k = DISTANCE / points[n].d
  points.forEach((a) => ((a.x *= k), (a.z *= k), (a.d *= k)))
  const at = (p) => {
    const f = clamp((p - START) / (END - START)) * n,
      i = Math.min(n - 1, Math.floor(f)),
      a = points[i],
      b = points[i + 1]
    return { x: mix(a.x, b.x, f - i), z: mix(a.z, b.z, f - i), d: mix(a.d, b.d, f - i) }
  }
  // Scroll position at which the body has walked a given distance.
  const when = (distance) => {
    const i = points.findIndex((a) => a.d >= distance - 1e-6)
    return mix(START, END, (i < 0 ? n : i) / n)
  }
  return { at, when }
}

export function makeMoves() {
  const path = plotPath()
  // `p` is how far he has got up, `w` how far he has walked.
  function pelvis(p, w = p) {
    const yaw = yawOf(p, w),
      c = seatCentre(p),
      ahead = 0.112 + 0.46 * glide(0.34, 0.47, p),
      walked = path.at(w)
    return {
      x: c.x + Math.sin(seatYaw(p)) * ahead + walked.x,
      z: c.z + Math.cos(seatYaw(p)) * ahead + walked.z,
      d: walked.d,
      yaw,
    }
  }
  const home = pelvis(1)
  // Foot position next to a body position.
  const stance = (at, yaw, side, ahead, spread, turnout) => ({
    x: at.x + Math.cos(yaw) * side * spread + Math.sin(yaw) * ahead,
    z: at.z - Math.sin(yaw) * side * spread + Math.cos(yaw) * ahead,
    yaw: yaw + side * turnout,
  })
  const levels = [RUG]
  const tracks = [-1, 1].map((side) => {
    const keys = [{ from: -1, to: -1, ...stance(pelvis(0), Math.PI, side, 0.62, 0.29, 0.16) }]
    // Shuffle round with the chair. He turns to his right, so the right foot opens the way.
    const seated = pelvis(0.36)
    const shuffle =
      side < 0
        ? [
            [0.105, 0.175, 2.35, 0.66],
            [0.215, 0.285, 0.95, 0.5],
          ]
        : [
            [0.155, 0.23, 1.75, 0.66],
            [0.265, 0.335, FACE, 0.5],
          ]
    for (const [from, to, yaw, ahead] of shuffle) {
      const c = seatCentre(to)
      keys.push({ from, to, lift: 0.1, ...stance(yaw > 1 ? c : seated, yaw, side, ahead, 0.28, 0.14) })
    }
    return keys
  })
  // Walk: each foot is placed ahead and the body passes over it.
  for (let k = 1; k <= STEPS + 1; k++) {
    const side = k % 2 ? -1 : 1,
      closing = k > STEPS,
      d = Math.min(k, STEPS) * STRIDE,
      at = path.when(d),
      last = k >= STEPS
    const spot = stance(
      last ? home : pelvis(at),
      last ? 0 : yawAt(at),
      side,
      last ? 0.02 : 0.05,
      last ? 0.28 : 0.215,
      last ? 0.16 : 0.07,
    )
    const y = Math.hypot(spot.x - home.x, spot.z - home.z) < 1.02 ? LIFT : ground(spot.x, spot.z)
    if (!closing) levels.push(y)
    tracks[side < 0 ? 0 : 1].push({
      from: k === 1 ? START - 0.005 : path.when(d - STRIDE * (closing ? 0.36 : 1.39)),
      to: closing ? 0.965 : path.when(d - STRIDE * 0.61),
      lift: 0.17,
      ...spot,
      y,
    })
  }
  const feet = tracks.map(() => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }))
  function placeFoot(foot, keys, seat, walk, body, lively, walking) {
    // The first three keys belong to the chair, the others to the walk.
    let i = keys.length - 1
    while (i && (i > 2 ? walk : seat) < keys[i].from) i--
    const p = i > 2 ? walk : seat
    const b = keys[i],
      a = keys[Math.max(0, i - 1)],
      u = i ? clamp((p - b.from) / (b.to - b.from)) : 1,
      move = u * u * (3 - 2 * u),
      y0 = a.y ?? RUG,
      y1 = b.y ?? RUG
    foot.x = mix(a.x, b.x, move)
    foot.z = mix(a.z, b.z, move)
    foot.yaw = mix(a.yaw, b.yaw, move)
    // Lift over the edge first when stepping up, stay high until past it when stepping down.
    foot.y =
      mix(y0, y1, y1 > y0 ? ease(0, 0.6, u) : ease(0.4, 1, u)) +
      (b.lift || 0) * Math.sin(Math.PI * u) * lively
    // Heel up behind the body, toes up in front of it.
    const behind =
      (body.x - foot.x) * Math.sin(foot.yaw) + (body.z - foot.z) * Math.cos(foot.yaw)
    foot.pitch = walking * (0.72 * ease(0.12, 0.62, behind) - 0.27 * ease(0.16, 0.46, -behind))
  }
  const pose = { feet, chair: {} }
  return {
    home,
    // `lively` fades to 0 when scrolling stops, so a raised foot comes down.
    // `w` is given when he does not walk off right away. At START he stands and waits.
    at(p, lively, w = p) {
      const body = pelvis(p, w),
        k = Math.min(STEPS - 1, Math.floor(body.d / STRIDE)),
        rise = glide(0.365, 0.485, p),
        walking = glide(START, 0.51, w) * (1 - glide(0.9, 0.965, w)),
        cycle = (Math.PI * body.d) / STRIDE
      tracks.forEach((keys, i) => placeFoot(feet[i], keys, p, w, body, lively, walking))
      const floor = mix(levels[k], levels[k + 1], glide(0.25, 1.1, body.d / STRIDE - k))
      pose.x = body.x
      pose.z = body.z
      pose.yaw = body.yaw
      pose.scale = mix(SEATED, 1, glide(0.1, 0.5, p))
      pose.floor = floor
      pose.sit = 1 - rise
      // Hips dip with the feet apart and shift over the standing foot.
      const standing = floor + 1.852 * pose.scale - walking * (0.062 - 0.03 * Math.cos(2 * cycle))
      pose.pelvis = mix(1.27, standing, rise)
      pose.sway = walking * 0.05 * Math.cos(cycle)
      pose.swing = walking * Math.sin(cycle) * (0.35 + 0.65 * lively)
      pose.walking = walking
      pose.lean =
        0.184 * (1 - glide(0.05, 0.16, p)) +
        0.05 * glide(0.1, 0.2, p) * (1 - glide(0.8, 0.96, w)) +
        0.5 * glide(0.3, 0.395, p) * (1 - glide(0.395, 0.52, p)) +
        0.1 * glide(0.72, 0.8, w) * (1 - glide(0.82, 0.92, w))
      // Eyes and head turn first, shoulders follow, hips come last.
      pose.look = (yawOf(p + 0.036, w + 0.036) - body.yaw) * 0.95
      pose.twist = (yawOf(p + 0.013, w + 0.013) - body.yaw) * 0.9
      pose.typing = 1 - glide(0.004, 0.045, p)
      pose.edge = glide(0.008, 0.05, p) * (1 - glide(0.115, 0.175, p))
      pose.thighs = glide(0.13, 0.2, p) * (1 - glide(0.405, 0.475, p))
      const c = seatCentre(p),
        shove = push(0.385, 0.56, p),
        yaw = seatYaw(p)
      pose.chair.x = c.x - Math.sin(yaw) * 0.36 * shove
      pose.chair.z = c.z - Math.cos(yaw) * 0.36 * shove
      // The empty seat keeps turning a little and swings back.
      pose.chair.yaw =
        yaw - Math.PI - 0.5 * shove + 0.17 * Math.sin(Math.PI * clamp((p - 0.5) / 0.2)) ** 2
      pose.chair.press = 1 - glide(0.37, 0.43, p)
      return pose
    },
  }
}
