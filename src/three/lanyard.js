import * as T from 'three'
import { clamp, glide, follow } from '../motion'
import { group, box, flatPlate, shade, texture, mix, ease } from './shapes'

// His name badge. It lies on the desk until he is sent to work: then he picks it up, looks at it while
// he turns round and stands up, ties it behind his neck, straightens it and walks off.
// Back at the desk he takes it off again.
const W = 0.28,
  H = 0.37,
  RINGS = 28, // of each half of the strap
  GRIP = 20, // the ring he holds
  WIDE = 0.021,
  THICK = 0.005
const DESK = new T.Vector3(0.66, 1.832, 0.845)
const FORWARD = new T.Vector3(0, 0, 1),
  ACROSS = new T.Vector3(1, 0, 0),
  TOP = new T.Vector3(0, 1, 0)
// Around the neck, seen from the chest: from the clip up to the collar and round to the back.
const WORN = new T.CatmullRomCurve3(
    [[0, 0.44, 0.36], [0.052, 0.66, 0.345], [0.122, 0.86, 0.335], [0.2, 0.985, 0.27], [0.3, 1.05, 0.13], [0.325, 1.07, -0.05], [0.23, 1.06, -0.24], [0, 1.03, -0.33]].map((v) => new T.Vector3(...v)),
    false,
    'centripetal',
  ),
  OUTWARD = [[0, 0, 1], [0.05, 0.1, 1], [0.1, 0.25, 1], [0.25, 0.7, 0.8], [0.4, 1, 0.3], [0.45, 1, -0.1], [0.3, 0.7, -0.8], [0, 0.4, -1]].map((v) => new T.Vector3(...v).normalize())

// Where his hands go, by the second, from the chest. x is mirrored for the right hand, which is a
// little ahead of the left. They never stop on the way: the path runs through these points.
const RIGHT = [
    [1.1, 0.24, 0.6, 0.72], // the badge in front of him
    [1.7, 0.13, 0.76, 0.7],
    [2.12, 0.16, 0.8, 0.7],
    [2.42, 0.33, 0.74, 0.7], // pulls the strap apart
    [2.64, 0.4, 0.62, 0.7], // takes a swing
    [2.86, 0.7, 0.9, 0.5],
    [3.05, 0.83, 1.1, 0.02],
    [3.27, 0.27, 1.02, -0.46], // behind the neck
    [3.42, 0.15, 0.97, -0.49],
    [3.56, 0.21, 1.02, -0.47],
    [3.68, 0.3, 1.04, -0.44],
    [3.86, 0.84, 1.06, -0.08],
    [4.03, 0.74, 0.62, 0.36],
    [4.21, 0.2, 0.31, 0.55], // to the card
    [4.36, 0.06, 0.19, 0.48],
    [4.48, 0.1, 0.25, 0.5],
    [4.6, 0.05, 0.18, 0.48],
    [4.95, 0.3, 0.05, 0.5],
  ],
  LEFT = [
    [1.85, 0.5, 0.35, 0.5],
    [2.2, 0.2, 0.7, 0.66],
    [2.48, 0.33, 0.74, 0.7],
    [2.7, 0.41, 0.61, 0.7],
    [2.93, 0.7, 0.9, 0.5],
    [3.12, 0.83, 1.1, 0.02],
    [3.34, 0.26, 1, -0.46],
    [3.48, 0.17, 1.03, -0.48],
    [3.62, 0.23, 0.98, -0.47],
    [3.75, 0.32, 1.03, -0.43],
    [3.95, 0.84, 1.03, -0.06],
    [4.15, 0.8, 0.5, 0.24],
    [4.5, 0.76, -0.1, 0.2],
  ]
const FRONT = [0.33, 0.74, 0.7]
// Up between a and b, down between c and d
const wave = (a, b, c, d, t) => glide(a, b, t) * (1 - glide(c, d, t))
function along(keys, t, side, out) {
  let i = 0
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++
  const a = keys[i],
    b = keys[i + 1],
    span = b[0] - a[0],
    u = clamp((t - a[0]) / span),
    v = u * u,
    c = v * u
  const pace = (k, axis) => {
    const before = keys[k - 1],
      after = keys[k + 1]
    return before && after ? ((after[axis] - before[axis]) / (after[0] - before[0])) * span : 0
  }
  const value = (axis) => (2 * c - 3 * v + 1) * a[axis] + (c - 2 * v + u) * pace(i, axis) + (3 * v - 2 * c) * b[axis] + (c - v) * pace(i + 1, axis)
  return out.set(side * value(1), value(2), value(3))
}

function drawFace(name, role) {
  return (c, w, h) => {
    const main = '#1457e0'
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, w, h)
    c.fillStyle = main
    c.fillRect(0, 0, w, h * 0.2)
    c.fillStyle = '#ffffff'
    c.font = '700 40px "Space Mono"'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('<KHA/>', w / 2, h * 0.12)
    // His portrait
    const x = w / 2,
      y = h * 0.43,
      r = w * 0.225
    c.save()
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    c.fillStyle = '#cfe2ff'
    c.fill()
    c.clip()
    const blob = (colour, ...a) => {
      c.fillStyle = colour
      c.beginPath()
      c.ellipse(...a, 0, 7)
      c.fill()
    }
    blob('#3a3d45', x, y + r * 1.02, r * 0.72, r * 0.5, 0)
    blob('#ffd9bb', x, y + r * 0.12, r * 0.52, r * 0.5, 0)
    blob('#86503b', x - r * 0.04, y - r * 0.38, r * 0.6, r * 0.3, -0.18)
    c.strokeStyle = '#232327'
    c.lineWidth = 4
    for (const s of [-1, 1]) {
      blob('#451a21', x + s * r * 0.22, y + r * 0.14, r * 0.07, r * 0.09, 0)
      c.beginPath()
      c.arc(x + s * r * 0.22, y + r * 0.14, r * 0.17, 0, 7)
      c.stroke()
    }
    c.restore()
    c.fillStyle = '#0d1f3f'
    c.font = '700 30px "Plus Jakarta Sans Variable", sans-serif'
    c.fillText(name, x, h * 0.695, w * 0.88)
    c.fillStyle = main
    c.fillRect(0, h * 0.79, w, h * 0.21)
    c.fillStyle = '#ffffff'
    c.font = '800 40px "Plus Jakarta Sans Variable", sans-serif'
    c.fillText(role.toUpperCase(), x, h * 0.9, w * 0.9)
  }
}

export function makeLanyard(room, scene, avatar, cue = () => {}) {
  const { make, chest } = avatar
  const shadow = shade(room, DESK.x, 1.826, DESK.z + 0.01, 0.66, 0.5, 0.36)
  const strapGeo = new T.BufferGeometry(),
    count = RINGS * 2 * 8,
    position = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage),
    normal = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage),
    index = []
  // Each ring has two corners for every one of the four sides.
  for (let s = 0; s < 2; s++)
    for (let i = 0; i < RINGS - 1; i++)
      for (let side = 0; side < 4; side++) {
        const a = (s * RINGS + i) * 8 + side * 2,
          b = a + 8
        index.push(a, a + 1, b, a + 1, b + 1, b)
      }
  strapGeo.setAttribute('position', position)
  strapGeo.setAttribute('normal', normal)
  strapGeo.setIndex(index)
  const strap = new T.Mesh(strapGeo, make('#2f7bff', { soft: 0x0a1c40, glow: 0.55, side: T.DoubleSide }))
  strap.frustumCulled = false
  scene.add(strap)

  // The card hangs from its clip.
  const card = group(scene),
    metal = make('#c3ccd9', { shininess: 60, specular: 0x555555 }),
    face = make('#ffffff', { soft: 0x101820, glow: 0.4 })
  face.map = texture(384, 508, () => {})
  face.map.anisotropy = 8
  box(card, metal, 0, -0.012, 0.004, 0.05, 0.05, 0.02, 0.008)
  flatPlate(card, make('#e8eefb', { soft: 0x101820 }), 0, -0.035 - H / 2, 0, W, H, 0.014, 0.026)
  const plate = flatPlate(card, face, 0, -0.035 - H / 2, 0.0078, W - 0.004, H - 0.004, 0.001, 0.025)
  const uv = plate.geometry.attributes.uv,
    flat = plate.geometry.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, flat.getX(i) / W + 0.5, flat.getY(i) / H + 0.5)
  const rear = plate.clone()
  rear.position.z *= -1
  rear.rotation.y = Math.PI
  card.add(rear)
  card.traverse((m) => (m.frustumCulled = false))

  const round = [0, 1].map(() => []),
    outward = [0, 1].map(() => [])
  for (let i = 0; i < RINGS; i++) {
    const u = i / (RINGS - 1),
      v = WORN.getUtoTmapping(u) * (OUTWARD.length - 1),
      k = Math.min(OUTWARD.length - 2, Math.floor(v))
    ;[-1, 1].forEach((s, j) => {
      const a = WORN.getPointAt(u),
        n = OUTWARD[k].clone().lerp(OUTWARD[k + 1], v - k)
      a.x *= s
      n.x *= s
      round[j].push(a)
      outward[j].push(n)
    })
  }

  const points = [0, 1].map(() => Array.from({ length: RINGS }, () => new T.Vector3())),
    faces = [0, 1].map(() => Array.from({ length: RINGS }, () => new T.Vector3()))
  const a = new T.Vector3(),
    b = new T.Vector3(),
    n = new T.Vector3(),
    way = new T.Vector3(),
    wide = new T.Vector3(),
    side = new T.Vector3(),
    out = new T.Vector3(),
    up = new T.Vector3(),
    ahead = new T.Vector3(),
    hand = new T.Vector3(),
    upright = new T.Quaternion(),
    onChest = new T.Quaternion(),
    more = new T.Quaternion(),
    lying = new T.Quaternion().setFromAxisAngle(ACROSS, -Math.PI / 2).premultiply(more.setFromAxisAngle(TOP, Math.PI / 2 - 0.12))
  const layers = [0, 1].map(() => ({ pick: { at: new T.Vector3(DESK.x - 0.06, DESK.y + 0.13, DESK.z), weight: 0, arc: 0.12 }, wear: { at: new T.Vector3(), weight: 0, local: true } }))
  const act = { raise: [0, 0], free: [1, 1], nod: 0, lean: 0, look: 0, twist: 0, sway: 0, dip: 0, tilt: 0, brow: 0 },
    MOVES = ['nod', 'lean', 'look', 'twist', 'sway', 'dip', 'tilt', 'brow']
  // How far the badge is lifted, opened and round his neck, how firmly each hand holds it,
  // and how far the card is pulled up by the strap
  const now = { lift: 0, spread: 0, tie: 0, holds: [0, 0], pull: 0 }
  // The card swings from its clip: to the sides and to the front.
  const swing = { side: 0, sideways: 0, front: 0, forwards: 0 },
    last = new T.Vector3(),
    speed = new T.Vector3(),
    push = new T.Vector3()
  let worn = false,
    clock = null, // seconds, the same as for going to work
    removing = -1,
    waited = 0,
    drawn = false // drawn once, nothing to do until it is picked up

  // Badge, hands and body `t` seconds after he left. `stands` is 0 while he sits.
  function at(t, stands) {
    const [right, left] = layers
    now.lift = glide(0.88, 1.32, t)
    now.spread = glide(2.05, 2.46, t)
    now.tie = glide(2.72, 3.3, t)
    const lets = 1 - ease(3.02, 3.28, t)
    now.holds[0] = ease(2.05, 2.25, t) * lets
    now.holds[1] = ease(2.2, 2.42, t) * lets
    now.pull = t < 3.72 ? 0.075 * glide(3.1, 3.4, t) : 0.075 * Math.exp(-6 * (t - 3.72)) * Math.cos(14 * (t - 3.72))
    right.pick.weight = glide(0.22, 0.88, t) * (1 - glide(1.0, 1.72, t))
    right.wear.weight = wave(0.8, 1.72, 4.62, 5.05, t)
    left.wear.weight = wave(1.62, 2.4, 3.98, 4.5, t)
    along(RIGHT, t, -1, right.wear.at)
    along(LEFT, t, 1, left.wear.at)
    act.raise[0] = ease(2.72, 3.05, t) * (1 - ease(3.72, 4.05, t))
    act.raise[1] = ease(2.79, 3.12, t) * (1 - ease(3.8, 4.15, t))
    // He looks at the badge, bows for the strap, checks the card and looks up to go.
    act.nod = 0.17 * wave(1.05, 1.6, 2.1, 2.6, t) + 0.24 * wave(2.62, 3.05, 3.45, 3.95, t) + 0.25 * wave(3.95, 4.25, 4.45, 4.8, t) - 0.07 * wave(4.5, 4.85, 5, 5.6, t)
    act.look = -0.2 * wave(0.2, 0.6, 0.95, 1.45, t) - 0.14 * wave(1.3, 1.7, 2, 2.45, t) + 0.16 * wave(2.75, 3.1, 3.2, 3.6, t) - 0.12 * wave(3.35, 3.65, 3.75, 4.1, t)
    act.tilt = 0.07 * wave(1.3, 1.8, 2, 2.5, t) - 0.1 * wave(2.8, 3.15, 3.25, 3.55, t) + 0.1 * wave(3.25, 3.55, 3.65, 4, t) - 0.05 * wave(4, 4.3, 4.4, 4.7, t)
    act.lean = 0.05 * wave(0.25, 0.7, 0.8, 1.3, t) - 0.05 * wave(2.42, 2.66, 2.68, 2.9, t) + stands * 0.13 * wave(2.72, 3.1, 3.45, 3.9, t) + 0.05 * wave(3.95, 4.25, 4.4, 4.75, t)
    act.twist = 0.12 * wave(0.25, 0.7, 0.85, 1.4, t) - 0.13 * wave(2.4, 2.72, 2.75, 3.1, t) + 0.15 * wave(2.8, 3.2, 3.3, 3.6, t) - 0.1 * wave(3.35, 3.65, 3.75, 4.1, t) + 0.12 * wave(3.95, 4.25, 4.45, 4.85, t)
    act.brow = 0.8 * wave(0.05, 0.3, 0.6, 1.1, t) + wave(4.5, 4.8, 5, 5.5, t)
    // His weight moves from foot to foot, the knees give and spring back.
    act.sway = stands * (-0.05 * wave(2, 2.5, 2.6, 3.05, t) + 0.05 * wave(2.65, 3.15, 3.35, 3.85, t) - 0.035 * wave(3.5, 3.85, 3.95, 4.3, t) + 0.055 * wave(4, 4.4, 4.5, 4.85, t))
    act.dip = stands * (0.085 * wave(2.36, 2.66, 2.68, 2.98, t) + 0.03 * wave(3.1, 3.35, 3.4, 3.65, t) + 0.06 * wave(3.68, 3.92, 3.94, 4.3, t) + 0.03 * wave(4.25, 4.45, 4.5, 4.7, t))
  }
  function settle(rate, dt) {
    const goal = worn ? 1 : 0,
      near = (v, to) => (Math.abs(v - to) < 0.002 ? to : follow(v, to, rate, dt))
    for (const k of ['lift', 'spread', 'tie']) now[k] = near(now[k], goal)
    now.pull = near(now.pull, 0)
    for (let i = 0; i < 2; i++) {
      now.holds[i] = near(now.holds[i], 0)
      act.raise[i] = near(act.raise[i], 0)
      for (const layer of Object.values(layers[i])) layer.weight = near(layer.weight, 0)
    }
    for (const k of MOVES) act[k] = near(act[k], 0)
  }

  return {
    layers,
    called: false, // the pointer is on him
    // On the desk, free to be picked up
    get ready() {
      return !worn && removing < 0 && now.lift === 0
    },
    wear() {
      worn = true
      settle(1e9, 1)
    },
    reset() {
      worn = false
      removing = -1
      clock = null
      settle(1e9, 1)
    },
    // What his body does for it. `t` counts from the moment he was sent to work, or is null.
    act(t, dt, { seated, sit, still }) {
      if (t !== null) {
        if (t > 2) t = 2 + (t - 2) / 1.15 // takes his time once he stands
        if (clock !== null && clock < 0.95 && t >= 0.95) cue('lift')
        if (clock !== null && clock < 3.55 && t >= 3.55) cue('pin')
        removing = -1
        clock = t
        at(t, 1 - sit)
      } else {
        // Called back on the way: past his neck it stays there, before that it goes back to the desk.
        if (clock !== null) worn = clock > 3.05
        clock = null
        waited = worn && seated ? waited + dt : 0
        if (waited > 0.7 && removing < 0) removing = 0
        if (removing >= 0) {
          removing += dt / 2
          const back = 3.5 - 3.3 * glide(-0.25, 1.1, removing) / glide(-0.25, 1.1, 1)
          if (!seated) {
            worn = back > 3.05
            removing = -1
          } else if (removing >= 1) {
            worn = false
            removing = -1
          } else {
            const share = ease(0, 0.16, removing)
            at(back, 0)
            now.pull *= share
            if (removing < 0.16) {
              for (let i = 0; i < 2; i++) {
                layers[i].wear.weight *= share
                act.raise[i] *= share
              }
              for (const k of MOVES) act[k] *= share
            }
          }
        }
        if (removing < 0) settle(still ? 1e9 : 8, dt)
      }
      for (let i = 0; i < 2; i++) act.free[i] = 1 - Math.max(layers[i].pick.weight, layers[i].wear.weight)
      return act
    },
    // The texts on the card, drawn again when the language changes
    async label(name, role) {
      await Promise.all(['700 40px "Space Mono"', '800 40px "Plus Jakarta Sans Variable"'].map((font) => document.fonts.load(font, name + role).catch(() => {})))
      const { image } = face.map
      drawFace(name, role)(image.getContext('2d'), image.width, image.height)
      face.map.needsUpdate = true
    },
    // What his body does for it at scroll position `x`.
    pose(x) {
      const [right, left] = layers
      right.pick.weight = ease(0.14, 0.24, x)
      right.pick.at.set(DESK.x - 0.06, DESK.y + 0.13, DESK.z)
      right.wear.weight = glide(0.27, 0.46, x) * (1 - ease(1.5, 1.64, x))
      along(RIGHT, x, right.wear.at).x *= -1
      if (x > 1.5) right.pick.weight = 0
      left.wear.weight = glide(0.84, 0.99, x) * (1 - ease(1.32, 1.48, x))
      along(LEFT, x, left.wear.at)
      const tie = ease(1.0, 1.14, x)
      pose.raise[0] = tie * (1 - ease(1.28, 1.42, x))
      pose.raise[1] = tie * (1 - ease(1.28, 1.42, x))
      // He glances at it, bows his head for the strap and checks that it hangs straight.
      pose.nod =
        0.17 * ease(0.3, 0.45, x) * (1 - ease(0.62, 0.8, x)) + 0.2 * ease(0.86, 1.02, x) * (1 - ease(1.2, 1.34, x)) + 0.24 * ease(1.36, 1.45, x) * (1 - ease(1.5, 1.66, x))
      pose.look = -0.22 * ease(0.16, 0.24, x) * (1 - ease(0.3, 0.42, x))
      pose.lean = 0.07 * tie * (1 - ease(1.22, 1.36, x))
      return pose
    },
    // After the arms are placed
    update(dt, t, palms, yaw, { swing: step = 0, away = false, still }) {
      const { lift, spread, tie, holds, pull } = now,
        shows = lift > 0 || !away
      strap.visible = card.visible = shows
      if (!shows) return
      // On the desk it is part of the room, which disappears behind the next scene.
      const parent = lift > 0 ? scene : room
      if (strap.parent !== parent) parent.add(strap, card)
      if (lift === 0 && drawn) return
      drawn = lift === 0
      const world = chest.matrixWorld,
        sway = still ? 0 : Math.sin(t * 2.1)
      ahead.set(Math.sin(yaw), 0, Math.cos(yaw))
      side.set(Math.cos(yaw), 0, -Math.sin(yaw))
      hand.copy(palms[0]).addScaledVector(ahead, 0.1)
      points.forEach((row, j) => {
        const s = j ? 1 : -1
        row.forEach((point, i) => {
          const u = i / (RINGS - 1),
            face = faces[j][i]
          // Rolled up on the card
          const turn = s * u * 7.5,
            r = 0.055 + 0.035 * u
          point.set(DESK.x - 0.16 + 0.17 * ease(0, 0.12, u) + (Math.cos(turn) - 1) * r * ease(0, 0.2, u) + 0.06 * ease(0, 0.2, u), DESK.y + 0.013 + 0.012 * u + 0.004 * j, DESK.z + Math.sin(turn) * r)
          face.set(0, 1, 0)
          if (lift > 0) {
            // Over his right hand, both ends hanging down
            const v = Math.max(0, (u - 0.2) / 0.8),
              loop = Math.sin(Math.PI * v)
            a.copy(hand)
            a.y += u < 0.2 ? -0.2 * (1 - u / 0.2) : -0.3 * loop
            a.addScaledVector(side, s * (0.012 + 0.075 * loop) + 0.02 * sway * loop).addScaledVector(ahead, 0.03 * loop)
            // Stretched between his hands
            if (spread > 0) {
              const grip = GRIP / (RINGS - 1),
                [hx, hy, hz] = FRONT
              if (u < grip) {
                const k = u / grip
                b.set(s * hx * k, mix(0.02, hy, k) - 0.06 * Math.sin(Math.PI * k), hz + 0.06)
              } else b.set(s * (hx + 0.05 * Math.sin((Math.PI * (u - grip)) / (1 - grip))), hy - (u - grip) * 0.8, hz + 0.07)
              b.x += 0.012 * sway * (1 - u)
              if (tie > 0) {
                // Round the outside of his neck, never through it
                const c = round[j][i],
                  outside = ease(0.42, 0.72, u),
                  k = tie,
                  q = 1 - k
                n.set(mix((b.x + c.x) / 2, s * 0.74, outside), mix((b.y + c.y) / 2 + 0.03, 1.0, outside), mix((b.z + c.z) / 2 + 0.1, 0.3, outside))
                b.multiplyScalar(q * q).addScaledVector(n, 2 * q * k).addScaledVector(c, k * k)
              }
              b.y += pull * tie * (1 - u)
              b.applyMatrix4(world)
              a.lerp(b, spread)
            }
            point.lerp(a, lift)
            point.y += 0.12 * Math.sin(Math.PI * lift) * (1 - u) * 0.5
            face.lerp(ahead, lift)
            if (tie > 0) face.lerp(n.copy(outward[j][i]).transformDirection(world), tie)
            face.normalize()
          }
        })
        if (holds[j] > 0) {
          n.copy(palms[j]).addScaledVector(ahead, 0.07 * (1 - tie)).sub(row[GRIP])
          row.forEach((point, i) => point.addScaledVector(n, holds[j] * Math.min(1, i / GRIP) ** 1.4))
        }
      })
      points.forEach((row, j) =>
        row.forEach((point, i) => {
          way.subVectors(row[Math.min(RINGS - 1, i + 1)], row[Math.max(0, i - 1)]).normalize()
          wide.crossVectors(way, faces[j][i])
          if (wide.lengthSq() < 1e-4) wide.copy(side)
          wide.normalize()
          out.crossVectors(wide, way).normalize()
          const at = (j * RINGS + i) * 8
          for (let k = 0; k < 4; k++) {
            const flatSide = k % 2 === 0,
              sign = k < 2 ? 1 : -1
            up.copy(flatSide ? out : wide).multiplyScalar(sign)
            for (let e = 0; e < 2; e++) {
              const edge = e ? 1 : -1
              n.copy(point)
                .addScaledVector(wide, WIDE * (flatSide ? edge : sign))
                .addScaledVector(out, THICK * (flatSide ? sign : edge))
              position.setXYZ(at + k * 2 + e, n.x, n.y, n.z)
              normal.setXYZ(at + k * 2 + e, up.x, up.y, up.z)
            }
          }
        }),
      )
      position.needsUpdate = normal.needsUpdate = true
      // The card
      card.position.addVectors(points[0][0], points[1][0]).multiplyScalar(0.5)
      // It lags behind when the clip moves and swings to rest. On his chest the shirt stops it.
      speed.subVectors(card.position, last)
      if (still || dt <= 0 || speed.length() > 0.6) {
        speed.set(0, 0, 0)
        swing.side = swing.front = swing.sideways = swing.forwards = 0
      } else speed.divideScalar(dt)
      last.copy(card.position)
      push.sub(speed).multiplyScalar(still || dt <= 0 ? 0 : -1 / dt).clampLength(0, 26)
      const across = push.dot(side) * 0.6 * lift,
        along = push.dot(ahead) * 0.8 * lift,
        pace = mix(8.5, 11.5, tie),
        damp = mix(2.6, 4.2, tie),
        n4 = Math.max(1, Math.round(dt * 240)),
        h = dt / n4
      for (let i = 0; i < n4; i++) {
        swing.sideways += (-pace * pace * swing.side - damp * swing.sideways - across) * h
        swing.side += swing.sideways * h
        swing.forwards += (-pace * pace * swing.front - damp * swing.forwards + along) * h
        swing.front += swing.forwards * h
        if (tie > 0.8 && swing.front > 0) {
          swing.front = 0
          swing.forwards *= -0.35
        }
      }
      swing.side = clamp(swing.side, -0.7, 0.7)
      swing.front = clamp(swing.front, -0.6, 0.6)
      push.copy(speed)
      upright.setFromAxisAngle(TOP, yaw)
      chest.getWorldQuaternion(onChest)
      card.quaternion.copy(upright).slerp(onChest, tie)
      card.quaternion.multiply(more.setFromAxisAngle(FORWARD, swing.side + 0.07 * step + 0.012 * sway)).multiply(more.setFromAxisAngle(ACROSS, swing.front - 0.06 * tie - 0.05 * Math.abs(step)))
      upright.copy(card.quaternion)
      card.quaternion.copy(lying).slerp(upright, lift)
      shadow.material.opacity = 0.36 * (1 - lift)
    },
  }
}
