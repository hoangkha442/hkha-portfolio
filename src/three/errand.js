import * as T from 'three'
import { clamp, glide, follow } from '../motion'
import { group, pill, shade, texture, mix, ease } from './shapes'
import { BOARD } from './room'

// The two pinned notes on the board. Press one and it drifts to the floor. He gets up, fetches it,
// jumps up to pin it back and sits down again. Scrolling away at any time calls him back.
const FLOOR = 0.09, // the rug
  HIPS = FLOOR + 1.852,
  STAYS = 0.424, // before the first step of the walk in moves.js
  UP = 0.5, // where in moves.js he stands in front of his chair
  RISE = 1.8, // seconds
  FALL = 1.65,
  STEP = 0.29,
  STRIDE = 0.78,
  GRIP = 0.1 // from the palm to the paper
const CARDS = [
  // `land` is where the pin hole ends up on the floor, `over` how far aside the paper sails, `leap` where he jumps from
  { at: [-0.62, 0.055, 0.14], angle: 0.16, pin: [-0.813, 0.29], color: '#ffdf8a', land: [-0.95, 3.52], over: -2.3, turn: 0.25, face: -0.18, leap: [-1.42, 1.56] },
  { at: [0.91, -0.46, 0.13], angle: -0.16, pin: [0.875, -0.17], color: '#fffdf9', land: [1.5, 2.72], over: 2.3, turn: -0.35, face: 1.95, leap: [1.02, 1.56] },
]
const FORWARD = new T.Vector3(0, 0, 1),
  TOP = new T.Vector3(0, 1, 0),
  ASIDE = new T.Vector3(1, 0, 0)
const near = (angle, to) => angle + Math.PI * 2 * Math.round((to - angle) / (Math.PI * 2))

function makeCard(room, scene, frame, spec) {
  const [x, y, depth] = spec.at,
    base = new T.Quaternion().setFromAxisAngle(FORWARD, spec.angle),
    // The pin goes through the origin of the card, so it hangs and is held from there.
    hole = new T.Vector3(spec.pin[0] - x, spec.pin[1] - y, 0).applyQuaternion(base.clone().invert()),
    home = new T.Vector3(BOARD[0] + spec.pin[0], BOARD[1] + spec.pin[1], BOARD[2] + depth + 0.01)
  const face = texture(512, 730, (c, w, h) => {
    const k = w / 0.61
    c.fillStyle = spec.color
    c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(64,64,87,.17)'
    for (let i = 0; i < 5; i++) {
      const long = 0.386 - (i % 3) * 0.05
      c.fillRect(w / 2 + (-0.04 - (i % 3) * 0.025 - long / 2) * k, h / 2 - (0.086 - i * 0.089 + 0.0155) * k, long * k, 0.031 * k)
    }
  })
  const plain = { shininess: 14, specular: 0x11100f },
    edge = new T.MeshPhongMaterial({ color: spec.color, ...plain }),
    front = new T.MeshPhongMaterial({ map: face, ...plain })
  const geo = new T.BoxGeometry(0.61, 0.87, 0.02, 1, 10, 1).translate(-hole.x, -hole.y, 0),
    flat = geo.attributes.position.array.slice(),
    normals = geo.attributes.normal.array.slice()
  const card = new T.Mesh(geo, [edge, edge, edge, edge, front, edge])
  card.frustumCulled = false
  const boardShade = shade(frame, x + 0.05, y - 0.06, depth - 0.008, 1.22, 1.42, 0.51, 0x432524),
    floorShade = shade(room, 0, 0.114, 0, 1.05, 1.3, 0, 0x0b2150)
  boardShade.rotation.set(0, 0, spec.angle)
  const pin = group(frame, spec.pin[0], spec.pin[1], 0.19)
  pin.rotation.x = Math.PI / 2
  shade(pin, 0.02, 0.006, 0.045, 0.58, 0.41, 0.49, 0x461b29)
  pill(pin, '#c84050', 0, 0.02, 0, 0.13, 0.13, 0.06)
  pill(pin, '#de5963', 0, 0.1, 0, 0.075, 0.075, 0.12)
  pill(pin, '#ff6974', 0, 0.185, 0, 0.118, 0.118, 0.075)

  let bent = 0
  // Curls the paper, more and more away from the pin.
  function curl(amount) {
    if (Math.abs(amount - bent) < 1e-4) return
    bent = amount
    const { position, normal } = geo.attributes
    for (let i = 0; i < position.count; i++) {
      const v = flat[i * 3 + 1]
      position.array[i * 3 + 2] = flat[i * 3 + 2] + amount * v * v
      if (normals[i * 3 + 2]) {
        const slope = 2 * amount * v,
          k = normals[i * 3 + 2] / Math.hypot(1, slope)
        normal.array[i * 3 + 1] = -slope * k
        normal.array[i * 3 + 2] = k
      }
    }
    position.needsUpdate = normal.needsUpdate = true
  }
  const land = new T.Vector3(spec.land[0], 0.108, spec.land[1]),
    lying = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, spec.turn)),
    from = new T.Vector3(),
    fromTurn = new T.Quaternion(),
    turn = new T.Quaternion(),
    held = new T.Quaternion(),
    palmed = new T.Vector3()
  const self = {
    spec,
    home,
    land,
    card,
    mode: 'pinned', // falling, lying, held, returning
    clock: 9,
    hover: 0,
    hovered: false,
    drop() {
      self.mode = 'falling'
      self.clock = 0
    },
    // Without him: it sails back to the board.
    recall() {
      if (self.mode === 'pinned' || self.mode === 'returning') return
      from.copy(card.position)
      fromTurn.copy(card.quaternion)
      self.mode = 'returning'
      self.clock = 0
    },
    hold() {
      from.copy(card.position)
      fromTurn.copy(card.quaternion)
      self.mode = 'held'
      self.clock = 0
    },
    fix() {
      self.mode = 'pinned'
      self.clock = 0
    },
    reset() {
      self.mode = 'pinned'
      self.clock = 9
    },
    // `palm`, `yaw` and `reach` (0 carried, 1 at the board) matter only while he holds it.
    update(dt, t, palm, yaw, reach) {
      self.clock += dt
      self.hover = follow(self.hover, self.hovered && self.mode === 'pinned' ? 1 : 0, 9, dt)
      const c = self.clock
      let bend = 0,
        out = 0 // how far the pin is pulled
      if (self.mode === 'pinned') {
        // It swings to rest. A little flutter now and then shows that it is loose.
        const flutter = Math.max(0, Math.sin(t * 0.7 + spec.pin[0] * 2) - 0.9) * 10
        const swing = 0.16 * Math.exp(-4.5 * c) * Math.sin(c * 13) + 0.05 * flutter * Math.sin(t * 9) + 0.07 * self.hover * Math.sin(t * 7)
        card.position.copy(home)
        card.quaternion.setFromAxisAngle(FORWARD, spec.angle + swing)
        bend = 0.16 * self.hover + 0.1 * flutter + 0.4 * Math.exp(-7 * c)
        out = 0.05 * self.hover
        if (c < 0.12) out = 0.1 * (1 - c / 0.12)
      } else if (self.mode === 'falling') {
        // Slips off the pin, sails out over the desk and rocks down to the rug.
        const u = clamp((c - 0.14) / FALL),
          e = u * u * (3 - 2 * u) * 0.75 + u * 0.25,
          air = Math.sin(Math.PI * u),
          rest = 1 - e
        out = 0.13 * ease(0, 0.1, c) * (1 - ease(0.35, 0.6, c))
        for (const axis of ['x', 'y', 'z']) {
          const over = axis === 'x' ? spec.over : axis === 'y' ? home.y + 0.05 : 1.75
          card.position[axis] = rest * rest * home[axis] + 2 * rest * e * over + e * e * land[axis]
        }
        const rock = Math.sin(u * 13.5)
        card.position.x += 0.24 * air * rock
        card.position.y += 0.1 * air * Math.abs(Math.cos(u * 13.5)) * (1 - u)
        card.quaternion.setFromAxisAngle(FORWARD, spec.angle + 0.5 * ease(0, 0.14, c) * rest).slerp(lying, ease(0.08, 0.96, u))
        card.quaternion.multiply(turn.setFromAxisAngle(TOP, 0.55 * air * rock))
        card.quaternion.multiply(turn.setFromAxisAngle(ASIDE, 0.42 * air * Math.cos(u * 11)))
        bend = 0.5 * air * Math.sin(u * 12 + 0.6) + 0.14 * e
        if (u === 1) self.mode = 'lying'
      } else if (self.mode === 'lying') {
        card.position.copy(land)
        card.quaternion.copy(lying)
        bend = 0.14
      } else if (self.mode === 'held') {
        const k = ease(0, 0.3, c)
        // Upright in front of him, the printed side towards his face
        held.setFromAxisAngle(TOP, yaw - Math.PI).multiply(turn.setFromAxisAngle(ASIDE, -0.12))
        held.multiply(turn.setFromAxisAngle(FORWARD, 0.07 * Math.sin(t * 7)))
        held.slerp(turn.setFromAxisAngle(FORWARD, spec.angle), ease(0.1, 0.9, reach))
        card.quaternion.copy(fromTurn).slerp(held, k)
        palmed.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(GRIP).add(palm)
        card.position.copy(from).lerp(palmed, k).lerp(home, ease(0.72, 1, reach))
        bend = mix(0.14, 0.2 + 0.1 * Math.sin(t * 6.3), k) * (1 - reach) - 0.25 * Math.sin(Math.PI * reach)
        out = 0.13 * ease(0.3, 0.8, reach)
      } else {
        const k = glide(0, 0.7, c)
        card.position.copy(from).lerp(home, k)
        card.position.y += 0.5 * Math.sin(Math.PI * k)
        card.quaternion.copy(fromTurn).slerp(turn.setFromAxisAngle(FORWARD, spec.angle), k)
        bend = 0.4 * Math.sin(Math.PI * k)
        if (c > 0.7) self.fix()
      }
      curl(bend)
      pin.position.z = 0.19 + out
      // Things in `scene` are drawn over the room, so it belongs there once it is in front of the desk.
      const parent = self.mode === 'held' || self.mode === 'lying' || (self.mode !== 'pinned' && card.position.z > 0.4) ? scene : room
      if (card.parent !== parent) parent.add(card)
      const off = Math.min(1, card.position.distanceTo(home) / 0.5)
      boardShade.material.opacity = 0.51 * (1 - off)
      floorShade.position.set(card.position.x, 0.114, card.position.z + 0.18)
      floorShade.material.opacity = 0.42 * clamp(1 - (card.position.y - 0.1) / 2.6) ** 2 * ease(0.2, 1.4, card.position.z)
    },
  }
  return self
}

const FIELDS = ['x', 'z', 'floor', 'scale', 'pelvis', 'sit', 'swing', 'sway', 'walking', 'lean', 'look', 'twist', 'typing', 'edge', 'thighs', 'nod', 'brow', 'shadow']
export const blank = () => ({
  feet: [0, 1].map(() => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 })),
  chair: {},
  grab: [0, 1].map(() => ({ at: new T.Vector3(), weight: 0 })),
  nod: 0,
  brow: 0,
  shadow: 1,
})
export function copyPose(to, from) {
  for (const f of FIELDS) to[f] = from[f] ?? (f === 'shadow' ? 1 : 0)
  to.yaw = from.yaw
  Object.assign(to.chair, from.chair)
  from.feet.forEach((foot, i) => Object.assign(to.feet[i], foot))
  to.grab.forEach((g, i) => {
    g.weight = from.grab?.[i].weight ?? 0
    if (from.grab) g.at.copy(from.grab[i].at)
  })
}
export function mixPose(to, a, b, k) {
  for (const f of FIELDS) to[f] = mix(a[f], b[f] ?? (f === 'shadow' ? 1 : 0), k)
  to.yaw = mix(near(a.yaw, b.yaw), b.yaw, k)
  for (const f of ['x', 'z', 'yaw', 'press']) to.chair[f] = mix(a.chair[f], b.chair[f], k)
  to.feet.forEach((foot, i) => {
    const from = a.feet[i],
      goal = b.feet[i]
    foot.x = mix(from.x, goal.x, k)
    foot.y = mix(from.y, goal.y, k) + 0.12 * Math.sin(Math.PI * k)
    foot.z = mix(from.z, goal.z, k)
    foot.yaw = mix(near(from.yaw, goal.yaw), goal.yaw, k)
    foot.pitch = mix(from.pitch, goal.pitch, k)
    to.grab[i].weight = a.grab[i].weight * (1 - k)
    to.grab[i].at.copy(a.grab[i].at)
  })
}

export function makeErrand(room, scene, moves, shoulder, cue = () => {}) {
  const frame = group(room, ...BOARD)
  const cards = CARDS.map((spec) => makeCard(room, scene, frame, spec))
  const pose = blank(),
    old = blank()
  const queue = []
  let stage = null,
    clock = 0,
    card = null,
    walk = null,
    q = 0,
    leaving = 0, // seconds left of the way back into the scroll sequence
    look = 0,
    nod = 0,
    reach = 0,
    turning = 0, // of the shoulders, ahead of the hips
    from = 0
  const focus = new T.Vector3(),
    apex = new T.Vector3(),
    carry = new T.Vector3(),
    spot = new T.Vector3()

  const start = (name) => {
    stage = name
    clock = 0
  }
  const stance = (x, z, yaw, side, ahead = 0.02, spread = 0.25, turnout = 0.14) => ({
    x: x + Math.cos(yaw) * side * spread + Math.sin(yaw) * ahead,
    z: z - Math.sin(yaw) * side * spread + Math.cos(yaw) * ahead,
    yaw: yaw + side * turnout,
  })
  const settle = () => moves.at(UP, 0, STAYS)

  // Plans a walk: a smooth path round the chair and a row of steps that carry the body along it.
  function plan(x, z, yaw, next, feet) {
    const points = [[pose.x, pose.z]],
      left = (at) => at < -0.25
    if (left(pose.x) && pose.z < 2.3) points.push([-1.32, 2.55])
    if (left(pose.x) !== left(x)) points.push(left(x) ? [0, 3.24] : [-0.42, 3.42])
    if (!left(pose.x) && left(x) && pose.z < 2.3) points.splice(1, 0, [0.85, 2.75])
    points.push([x, z])
    const curve = new T.CatmullRomCurve3(points.map(([a, b]) => new T.Vector3(a, 0, b)), false, 'centripetal')
    const length = Math.max(curve.getLength(), 0.001),
      n = 40,
      turns = []
    let heading = pose.yaw
    for (let i = 0; i <= n; i++) {
      const way = curve.getTangentAt(i / n)
      heading = near(Math.atan2(way.x, way.z), heading)
      turns.push(heading)
    }
    const last = near(yaw, turns[n]),
      follows = ease(0.35, 0.9, length) // hardly turns into the path for a single step
    const spin = Math.abs(last - pose.yaw) + (follows > 0.5 ? Math.abs(turns[0] - pose.yaw) * 0.5 : 0),
      steps = Math.max(2, Math.ceil(length / STRIDE), Math.ceil(spin / 1.25)),
      begin = pose.yaw,
      time = steps * STEP + 0.12
    const at = (s) => {
      const v = clamp(s / time),
        // Quick to start, steady, quick to stop
        u = v < 0.25 ? (v * v) / 0.375 : v > 0.75 ? 1 - ((1 - v) * (1 - v)) / 0.375 : (v - 0.125) / 0.75,
        w = clamp(u),
        p = curve.getPointAt(w),
        i = Math.min(n - 1, Math.floor(w * n)),
        along = mix(turns[i], turns[i + 1], w * n - i),
        path = mix(mix(begin, along, ease(0, 0.42, v)), last, ease(0.5, 1, v))
      return { x: p.x, z: p.z, yaw: mix(mix(begin, last, ease(0, 1, v)), path, follows) }
    }
    // The foot on the inside of the turn opens the way.
    const way = follows > 0.5 ? turns[Math.floor(n / 4)] : last,
      first = way > begin ? 1 : 0
    const tracks = [0, 1].map((i) => [{ from: -1, to: -1, ...pose.feet[i], y: FLOOR }])
    for (let k = 0; k <= steps; k++) {
      const i = (first + k) % 2,
        ends = (k + 1) * STEP,
        final = k >= steps - 1,
        body = final ? at(time) : at(ends + STEP * 0.55)
      tracks[i].push({
        from: k * STEP + (k ? 0.01 : 0),
        to: k === steps ? k * STEP + 0.26 : ends + 0.02,
        ...(final && feet ? { x: feet[i].x, z: feet[i].z, yaw: near(feet[i].yaw, body.yaw) } : stance(body.x, body.z, body.yaw, i ? 1 : -1)),
      })
    }
    walk = { at, tracks, time, end: steps * STEP + 0.27, first, next, brisk: Math.min(1, length / steps / 0.6) }
    start('walk')
  }
  const fetch = () => {
    card = cards[queue.shift()]
    const { land, spec } = card,
      sin = Math.sin(spec.face),
      cos = Math.cos(spec.face)
    // The paper ends up in front of his right foot.
    plan(land.x - sin * 0.6 + cos * 0.27, land.z - cos * 0.6 - sin * 0.27, spec.face, 'pick')
  }
  const goHome = () => {
    const goal = settle()
    plan(goal.x, goal.z, goal.yaw, 'sit', goal.feet)
  }

  const place = (v, side, up, ahead) =>
    v.set(
      pose.x + Math.cos(pose.yaw) * side + Math.sin(pose.yaw) * ahead,
      pose.pelvis + up,
      pose.z - Math.sin(pose.yaw) * side + Math.cos(pose.yaw) * ahead,
    )
  function standing() {
    const { chair } = settle()
    Object.assign(pose.chair, chair)
    Object.assign(pose, { floor: FLOOR, scale: 1, sit: 0, typing: 0, edge: 0, thighs: 0, swing: 0, sway: 0, walking: 0, twist: 0, lean: 0.05, pelvis: HIPS, shadow: 1, brow: 0 })
    pose.grab[1].weight = 0
  }

  // One moment of the errand, in place of the pose that belongs to the scroll position.
  function act(dt) {
    clock += dt
    const c = clock
    let gaze = null
    if (stage === 'notice' || stage === 'rise' || stage === 'sit') {
      if (stage === 'rise') q = UP * mix(c / RISE, glide(0, 1, c / RISE), 0.6)
      if (stage === 'sit') q = UP * (1 - mix(c / RISE, glide(0, 1, c / RISE), 0.6))
      q = clamp(q, 0, UP)
      copyPose(pose, moves.at(q, 1, Math.min(q, STAYS)))
      if (stage === 'notice') {
        gaze = card.card.position
        pose.brow = ease(0.1, 0.3, c)
        if (c > 0.55) start('rise')
      } else if (stage === 'rise') {
        gaze = card.card.position
        pose.brow = 1 - ease(0.3, 1, c)
        if (c >= RISE) {
          queue.unshift(cards.indexOf(card))
          fetch()
        }
      } else if (c >= RISE) stage = null
    } else {
      standing()
      const hand = pose.grab[0]
      if (stage === 'walk') {
        const { at, tracks, time, end, first, brisk } = walk,
          body = at(c),
          walking = ease(0, 0.2, c) * (1 - ease(time - 0.2, time, c)),
          cycle = Math.PI * (c / STEP - 0.5)
        pose.x = body.x
        pose.z = body.z
        pose.yaw = body.yaw
        pose.walking = walking
        // The hips go with the leading leg and over the standing foot.
        const side = first ? -1 : 1
        pose.swing = side * walking * brisk * 0.85 * Math.sin(cycle)
        pose.sway = side * walking * 0.045 * Math.cos(cycle)
        pose.pelvis = HIPS - walking * (0.07 - 0.03 * Math.cos(2 * cycle))
        pose.lean = 0.05 + 0.07 * walking * brisk
        const ahead = at(c + 0.22).yaw - body.yaw
        turning = follow(turning, clamp(ahead * 0.35, -0.3, 0.3) * walking, 11, dt)
        pose.twist = turning
        tracks.forEach((keys, i) => {
          let k = keys.length - 1
          while (k && c < keys[k].from) k--
          const b = keys[k],
            a = keys[Math.max(0, k - 1)],
            u = k ? clamp((c - b.from) / (b.to - b.from)) : 1,
            move = u * u * (3 - 2 * u),
            foot = pose.feet[i]
          foot.x = mix(a.x, b.x, move)
          foot.z = mix(a.z, b.z, move)
          foot.yaw = mix(a.yaw, b.yaw, move)
          foot.y = FLOOR + 0.13 * Math.sin(Math.PI * u)
          const behind = (body.x - foot.x) * Math.sin(foot.yaw) + (body.z - foot.z) * Math.cos(foot.yaw)
          foot.pitch = walking * (0.7 * ease(0.12, 0.6, behind) - 0.25 * ease(0.16, 0.46, -behind))
        })
        if (walk.next === 'pick') gaze = card.card.position
        else if (walk.next === 'leap') gaze = card.home
        else pose.look = clamp(ahead, -0.6, 0.6)
        hand.weight = card && card.mode === 'held' ? 1 : follow(hand.weight, 0, 12, dt)
        if (hand.weight === 1) place(hand.at, 0.4 * -1, 0.62 + 0.02 * Math.cos(2 * cycle), 0.58)
        // Wait for a paper that is still in the air.
        if (c >= end && (walk.next !== 'pick' || card.mode === 'lying')) start(walk.next)
      } else if (stage === 'pick') {
        const down = glide(0, 0.5, c) * (1 - glide(0.56, 1.08, c))
        pose.pelvis = HIPS - 1.0 * down
        pose.lean = 0.05 + 0.8 * down
        pose.twist = 0.18 * down
        gaze = card.card.position
        place(carry, -0.4, 0.62, 0.58)
        spot.copy(card.land)
        spot.y += 0.11
        hand.at.copy(spot).lerp(carry, ease(0.53, 1.06, c))
        hand.weight = ease(0.05, 0.42, c)
        pose.grab[1].weight = 0.8 * down
        place(pose.grab[1].at, 0.52, 0.12, 0.34) // the other hand on his knee
        if (c > 0.5 && card.mode === 'lying') {
          card.hold()
          cue('lift')
        }
        if (c > 1.08) plan(...card.spec.leap, near(Math.PI, pose.yaw), 'leap')
      } else if (stage === 'leap') {
        const [x, z] = card.spec.leap,
          { home } = card
        // High enough for his right arm to reach the pin
        apex.set(home.x - shoulder[0] - 0.02, home.y - 0.95 - shoulder[1] * 0.92, home.z + 0.8 + shoulder[1] * 0.38)
        const up = clamp((c - 0.3) / 0.44),
          fall = clamp((c - 0.92) / 0.4),
          over = glide(0.26, 0.78, c) * (1 - glide(0.9, 1.34, c)),
          low = HIPS - 0.42 * ease(0, 0.3, c)
        pose.x = mix(x, apex.x, over)
        pose.z = mix(z, apex.z, over)
        if (c < 0.92) pose.pelvis = mix(low, apex.y, 1 - (1 - up) ** 2.1) + 0.03 * Math.sin(Math.PI * clamp((c - 0.7) / 0.22))
        else if (fall < 1) pose.pelvis = mix(apex.y, HIPS - 0.16, fall ** 1.9)
        else {
          const s = c - 1.32
          pose.pelvis = HIPS - 0.16 * (1 - ease(0.1, 0.42, s)) - 0.24 * Math.sin(Math.PI * clamp(s / 0.42)) ** 1.0
        }
        const crouch = ease(0, 0.28, c) * (1 - ease(0.32, 0.5, c)),
          landing = ease(1.25, 1.42, c) * (1 - ease(1.45, 1.74, c)),
          aloft = ease(0.38, 0.66, c) * (1 - ease(0.96, 1.26, c))
        pose.lean = 0.05 + 0.42 * crouch + 0.34 * aloft + 0.34 * landing
        pose.twist = 0.22 * aloft
        pose.shadow = 1 - 0.75 * aloft
        gaze = c < 1 ? home : null
        for (const [i, side] of [[0, -1], [1, 1]]) {
          const foot = pose.feet[i],
            stand = stance(x, z, pose.yaw, side),
            tuck = aloft * (i ? 1 : 0.86)
          foot.x = mix(stand.x, pose.x - side * 0.2, tuck)
          foot.z = mix(stand.z, pose.z + 0.62, tuck)
          foot.y = Math.max(FLOOR, mix(Math.max(FLOOR, pose.pelvis - 1.86), pose.pelvis - 1.14, tuck))
          foot.yaw = mix(stand.yaw, pose.yaw, tuck)
          foot.pitch = 0.95 * tuck + 0.5 * ease(0.3, 0.42, c) * (1 - tuck) * (1 - ease(1.1, 1.3, c))
        }
        reach = ease(0.4, 0.78, c)
        place(carry, -0.4, 0.62 - 0.2 * crouch, 0.58)
        spot.copy(home)
        spot.z += GRIP
        hand.at.copy(carry).lerp(spot, reach)
        hand.at.z += 0.1 * ease(0.88, 1, c)
        hand.weight = 1 - ease(0.92, 1.22, c)
        // The other arm keeps the balance.
        const balance = pose.grab[1]
        balance.weight = Math.max(crouch * 0.8, aloft, landing * 0.7)
        place(balance.at, 0.95, mix(0.35, 0.85, aloft), -0.1)
        if (c > 0.79 && card.mode === 'held') {
          card.fix()
          cue('pin')
        }
        if (c > 1.76) {
          reach = 0
          card = null
          if (queue.length) fetch()
          else goHome()
        }
      }
    }
    // Head and eyes follow the paper.
    let side = pose.look,
      tip = 0
    if (gaze) {
      focus.copy(gaze)
      const dx = focus.x - pose.x,
        dz = focus.z - pose.z,
        dy = focus.y - (pose.pelvis + 1.5)
      side = clamp(near(Math.atan2(dx, dz) - pose.yaw, 0), -0.95, 0.95)
      tip = clamp(-0.55 * Math.atan2(dy, Math.hypot(dx, dz) + 0.35), -0.42, 0.4)
    }
    // Even a quick look back takes its time.
    look += clamp(follow(look, side, 9, dt) - look, -5.5 * dt, 5.5 * dt)
    nod = follow(nod, tip, 9, dt)
    pose.look = look
    pose.nod = nod
  }

  function reset() {
    stage = card = walk = null
    queue.length = leaving = look = nod = reach = 0
    cards.forEach((c) => c.reset())
  }
  return {
    cards,
    get busy() {
      return stage !== null || leaving > 0
    },
    get stage() {
      return stage
    },
    drop(i) {
      if (cards[i].mode !== 'pinned' || leaving > 0) return false
      cards[i].drop()
      if (stage === null) {
        card = cards[i]
        look = nod = q = 0
        start('notice')
      } else if (stage === 'sit') {
        // Halfway into the chair: up again, from where he is.
        card = cards[i]
        clock = 0
        while (UP * mix(clock / RISE, glide(0, 1, clock / RISE), 0.6) < q && clock < RISE) clock += 0.01
        stage = 'rise'
      } else {
        queue.push(i)
        // On his way back to the chair: turn round for the next one.
        if (stage === 'walk' && walk.next === 'sit') fetch()
      }
      return true
    },
    reset,
    // `p` is the scroll position, `scrolled` gives the pose that belongs to it. Returns the pose to show, or null when he just works.
    pose(p, dt, scrolled) {
      if (stage !== null && p > 0.03) {
        copyPose(old, pose)
        stage = null
        card = null
        queue.length = reach = 0
        leaving = from = 0.6
        cards.forEach((c) => c.recall())
      }
      if (stage !== null) {
        act(dt)
        if (stage !== null) return pose
      }
      if (leaving > 0) {
        leaving -= dt
        if (leaving > 0) {
          mixPose(pose, old, scrolled(), glide(0, 1, 1 - leaving / from))
          return pose
        }
      }
      return null
    },
    // After the arms are placed: the papers follow his hand.
    follow(dt, t, palm) {
      cards.forEach((c) => c.update(dt, t, palm, pose.yaw, c === card ? reach : 0))
    },
  }
}
