import * as T from 'three'
import { group, mix, ease } from './shapes'
import { makeLook } from './figure'
import { clamp } from '../motion'

const up = new T.Vector3(0, 1, 0),
  down = new T.Vector3(0, -1, 0)
// Joints. The parts in scripts/character/build.mjs are sculpted around them.
const HEAD = 1.12,
  THIGH = 0.738,
  SHIN = 0.927,
  ANKLE = 0.19,
  UPPER = 0.59,
  FOREARM = 0.657 // elbow to palm

// An arm: one plain tube from the shoulder to a rounded mitten, bending softly at the elbow.
const RINGS = 35,
  SIDES = 20,
  HAND = 0.16 // half the length of the mitten
// Its radius, measured from the tip
function girth(e) {
  if (e < HAND) return 0.117 * Math.sqrt(Math.max(0, 1 - (1 - e / HAND) ** 2))
  return mix(mix(0.117, 0.1, ease(HAND, 0.36, e)), 0.118, ease(0.36, 0.8, e))
}
function makeArm(parent, material) {
  const count = RINGS * SIDES,
    position = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage),
    normal = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage),
    color = new Float32Array(count * 3),
    index = [],
    skin = new T.Color('#ffd9bb')
  for (let i = 0; i < count; i++) skin.toArray(color, i * 3)
  for (let i = 0; i < RINGS - 1; i++)
    for (let j = 0; j < SIDES; j++) {
      const p = i * SIDES + j,
        q = i * SIDES + ((j + 1) % SIDES)
      index.push(p, q, p + SIDES, q, q + SIDES, p + SIDES)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', position)
  geo.setAttribute('normal', normal)
  geo.setAttribute('color', new T.BufferAttribute(color, 3))
  geo.setIndex(index)
  const mesh = new T.Mesh(geo, material)
  mesh.frustumCulled = false
  parent.add(mesh)
  const u = new T.Vector3(),
    v = new T.Vector3(),
    flat = new T.Vector3(0, 0, 1),
    before = new T.Vector3(),
    after = new T.Vector3(),
    at = new T.Vector3(),
    along = new T.Vector3(),
    out = new T.Vector3(),
    radial = new T.Vector3()
  return (shoulder, elbow, palm) => {
    u.subVectors(elbow, shoulder)
    v.subVectors(palm, elbow)
    const soft = Math.min(0.2, u.length() * 0.45, v.length() * 0.45)
    if (out.crossVectors(u, v).lengthSq() > 1e-6) flat.copy(out).normalize()
    const reach = v.length()
    before.copy(elbow).addScaledVector(u.normalize(), -soft)
    after.copy(elbow).addScaledVector(v.normalize(), soft)
    const length = reach + HAND * 0.7 - soft
    for (let i = 0; i < RINGS; i++) {
      let e = 1
      if (i < 5) {
        at.lerpVectors(shoulder, before, i / 5)
        along.copy(u)
      } else if (i < 18) {
        const t = (i - 5) / 12,
          s = 1 - t
        at.copy(before).multiplyScalar(s * s).addScaledVector(elbow, 2 * s * t).addScaledVector(after, t * t)
        along.copy(u).multiplyScalar(s).addScaledVector(v, t).normalize()
        e = mix(1, length, t)
      } else {
        // Evenly along the forearm, then closer and closer around the tip
        e = i < 26 ? mix(length, HAND, (i - 17) / 9) : HAND * (1 - Math.sin(((i - 26) / 8) * Math.PI * 0.5))
        at.copy(after).addScaledVector(v, length - e)
        along.copy(v)
      }
      const r = girth(e),
        slope = i < 18 ? 0 : i === RINGS - 1 ? 50 : (girth(e + 1e-3) - girth(Math.max(0, e - 1e-3))) / 2e-3,
        level = 1 / Math.hypot(1, slope)
      out.crossVectors(along, flat)
      for (let j = 0; j < SIDES; j++) {
        const angle = (j / SIDES) * Math.PI * 2,
          k = i * SIDES + j
        radial.copy(flat).multiplyScalar(Math.cos(angle)).addScaledVector(out, Math.sin(angle))
        position.setXYZ(k, at.x + radial.x * r, at.y + radial.y * r, at.z + radial.z * r)
        radial.addScaledVector(along, slope).multiplyScalar(level)
        normal.setXYZ(k, radial.x, radial.y, radial.z)
      }
    }
    position.needsUpdate = normal.needsUpdate = true
  }
}

export function makeAvatar(scene, { shapes, marks }) {
  const look = makeLook()
  const root = group(scene)
  const body = group(root)
  const chest = group(body) // everything above the hips
  const put = (parent, name, material) => {
    const part = new T.Mesh(shapes[name], look[material])
    parent.add(part)
    return part
  }
  put(body, 'hips', 'pants')
  put(chest, 'shirt', 'tee')
  put(chest, 'rib', 'shirt')
  put(chest, 'throat', 'skin')
  const head = group(chest, 0, HEAD, 0)
  put(head, 'face', 'face')
  put(head, 'hair', 'hair')
  const brows = put(head, 'brows', 'brow')
  put(head, 'mouth', 'mouth')
  const lids = put(head, 'lids', 'brow')
  put(head, 'frame', 'frame')
  put(head, 'lens', 'lens')
  const [ex, ey, ez, pitch, yaw] = marks.eye
  const eyes = [-1, 1].map((s) => {
    const eye = group(head, s * ex, ey, ez)
    eye.rotation.set(pitch, s * yaw, 0, 'YXZ')
    put(eye, 'eye', 'white')
    const iris = group(eye)
    put(iris, 'iris', 'iris')
    put(iris, 'spark', 'white')
    return { eye, iris }
  })
  // Placed by the pose, solved as two-bone chains.
  const target = new T.Vector3(),
    pole = new T.Vector3(),
    dir = new T.Vector3(),
    side = new T.Vector3(),
    bone = new T.Vector3(),
    front = new T.Vector3(),
    basis = new T.Matrix4(),
    turn = new T.Quaternion(),
    pitchTurn = new T.Quaternion(),
    bodyTurn = new T.Quaternion(),
    euler = new T.Euler()
  // Bends a chain from `origin` to `target`. Leaves the first bone in `bone`,
  // the bending side in `front` and returns the distance reached.
  function bend(origin, l1, l2) {
    dir.subVectors(target, origin)
    const reach = clamp(dir.length(), 0.35, l1 + l2 - 0.003)
    dir.normalize()
    side.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize()
    const c = clamp((l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach), -1, 1),
      s = Math.sqrt(1 - c * c)
    bone.copy(dir).multiplyScalar(c).addScaledVector(side, s)
    front.copy(side).multiplyScalar(c).addScaledVector(dir, -s)
    return reach
  }
  const legs = [-1, 1].map((s) => {
    const leg = group(body, s * marks.hip, 0, 0)
    put(leg, 'thigh', 'pants')
    const shin = group(leg, 0, -THIGH, 0)
    put(shin, 'shin', 'pants')
    put(shin, 'ankle', 'skin')
    put(shin, 'sock', 'white')
    const shoe = group(shin, 0, -SHIN, 0)
    put(shoe, 'shoe', 'shoe')
    put(shoe, 'sole', 'white')
    put(shoe, 'toe', 'white')
    // `foot` is the point on the floor below the ankle, in world space.
    return (foot, yaw) => {
      const size = root.scale.x,
        pivot = foot.pitch > 0 ? 0.42 : -0.28,
        c = Math.cos(foot.pitch),
        n = Math.sin(foot.pitch)
      const ahead = (pivot - pivot * c + ANKLE * n) * size,
        rise = (ANKLE * c + pivot * n) * size
      target.set(foot.x + Math.sin(foot.yaw) * ahead, foot.y + rise, foot.z + Math.cos(foot.yaw) * ahead)
      body.worldToLocal(target)
      const open = 0.5 * Math.atan2(Math.sin(foot.yaw - yaw), Math.cos(foot.yaw - yaw)) + s * 0.03
      pole.set(Math.sin(open), 0.35, Math.cos(open))
      const reach = bend(leg.position, THIGH, SHIN)
      side.crossVectors(front, bone) // x axis of the leg
      basis.makeBasis(side, bone.negate(), front)
      leg.quaternion.setFromRotationMatrix(basis)
      shin.rotation.x =
        Math.PI -
        Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - reach * reach) / (2 * THIGH * SHIN), -1, 1))
      turn.copy(leg.quaternion).multiply(shin.quaternion).invert()
      turn.multiply(pitchTurn.copy(bodyTurn).invert())
      turn.multiply(pitchTurn.setFromAxisAngle(up, foot.yaw))
      shoe.quaternion.copy(turn).multiply(pitchTurn.setFromEuler(euler.set(foot.pitch, 0, 0)))
    }
  })
  const arms = [-1, 1].map((s, side01) => {
    const upper = group(chest, s * marks.shoulder[0], marks.shoulder[1], 0)
    put(upper, 'sleeve', 'shirt')
    const draw = makeArm(chest, look.arms[side01])
    const a = upper.position,
      b = new T.Vector3(),
      c = new T.Vector3(),
      aside = new T.Vector3()
    return ({ sit, swing, layers, tap, rest, greet, raise, t }) => {
      const reach = s * swing // opposite to the leg on the same side
      c.set(
        s * (0.76 - 0.03 * Math.abs(reach)),
        -0.42 + 0.1 * Math.max(0, reach) + 0.03 * Math.abs(reach),
        0.13 + reach * 0.46,
      )
      for (const { at, weight, arc = 0, local } of layers) {
        if (weight < 0.001) continue
        aside.copy(at)
        if (!local) chest.worldToLocal(aside)
        c.lerp(aside, weight)
        c.y += arc * Math.sin(Math.PI * weight)
      }
      // At rest the hands meet behind the back, going round the hips on the way.
      if (rest > 0) {
        c.lerp(aside.set(s * 0.2, -0.08, -0.42), rest)
        c.x += s * 0.3 * Math.sin(Math.PI * rest)
      }
      // A wave hello: the forearm swings around a quiet elbow.
      const swayed = 0.3 * Math.sin(t * 9)
      if (greet > 0) c.lerp(aside.set(s * (0.98 + 0.5 * swayed), 0.97 - 0.12 * Math.abs(swayed), 0.3), greet)
      c.y += 0.035 * Math.max(0, Math.sin(t * 13 + s * 1.3)) * tap // typing
      target.copy(c)
      pole.set(s * mix(0.42, 0.75, sit), -0.75, -0.55)
      // Hands behind the neck: the elbows go out and up.
      if (raise > 0) pole.lerp(aside.set(s * 1.1, 0.22, 0.3), raise)
      const got = bend(a, UPPER, FOREARM)
      c.copy(a).addScaledVector(dir, got)
      b.copy(a).addScaledVector(bone, UPPER)
      if (rest > 0) b.lerp(aside.set(s * 0.65, 0.22, -0.16), rest)
      if (greet > 0) b.lerp(aside.set(s * 0.82, 0.4, 0.12), greet)
      aim(upper, a, b, UPPER)
      draw(a, b, c)
      look.elbows[side01].copy(b).applyMatrix4(chest.matrixWorld)
      look.palms[side01].copy(c).applyMatrix4(chest.matrixWorld)
    }
  })
  function aim(part, from, to, length) {
    dir.subVectors(to, from)
    part.scale.y = dir.length() / length
    part.quaternion.setFromUnitVectors(down, dir.normalize())
  }
  const standingFeet = [-1, 1].map((s) => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, s }))
  const none = []
  function update({
    pelvis = 1.852, // height of the hips above the origin of `root`
    sit = 0,
    swing = 0,
    sway = 0,
    walking = 0,
    lean = 0,
    twist = 0,
    look: gaze = 0,
    lift = 0,
    nod = 0,
    tilt = 0, // of the head, to the side
    feet,
    hands = [none, none],
    tap = [0, 0],
    rest = 0, // hands behind the back
    greet = 0, // his right hand waves
    raise = none, // elbows, right and left
    sleep = 0,
    t,
    scan = -1,
    mx = 0,
    my = 0,
  }) {
    look.level.value = scan
    look.clock.value = t
    look.girth.value = 0.11 * root.scale.x
    const idle = (1 - sit) * (1 - walking)
    const breath = Math.sin(t * 2)
    // Standing still, the weight moves slowly from foot to foot. The feet stay put.
    const shift = idle * Math.sin(t * 0.8)
    body.position.set(sway + shift * 0.026, pelvis - idle * (0.012 - 0.006 * breath), 0)
    body.rotation.set(0, 0.11 * swing, sway * 0.5 + shift * 0.012)
    chest.rotation.set(
      lean + sleep * 0.065 + 0.008 * breath,
      twist - 0.24 * swing,
      -sway * 0.75 - shift * 0.02,
    )
    chest.position.y = 0.006 * breath
    head.rotation.x = 0.086 * sit + 0.38 * sleep + my * 0.12 + 0.023 * Math.sin(t * 2 - 0.5) - lean * 0.75 + nod
    head.rotation.y = mx * 0.281 + 0.035 * Math.sin(t * 1.27) + gaze - twist + 0.13 * swing
    head.rotation.z = -body.rotation.z - chest.rotation.z * 0.7 - (gaze - twist) * 0.1 + tilt
    root.updateMatrixWorld()
    if (!feet) {
      feet = standingFeet
      for (const foot of feet) {
        const yaw = root.rotation.y
        foot.x = root.position.x + Math.cos(yaw) * foot.s * 0.3
        foot.z = root.position.z - Math.sin(yaw) * foot.s * 0.3
        foot.y = root.position.y
        foot.yaw = yaw + foot.s * 0.2
      }
    }
    body.getWorldQuaternion(bodyTurn)
    const blink = ease(0.989, 1, Math.cos(t * 1.738 + 1))
    const closed = sleep > 0.65 || blink > 0.72
    // With no mouth, the eyebrows carry the expression.
    brows.position.y = 0.045 * lift - 0.02 * sleep - 0.012 * blink
    lids.visible = closed
    for (let j = 0; j < 2; j++) {
      const { eye, iris } = eyes[j]
      iris.position.set(0.024 * mx, -0.02 * my, 0)
      eye.scale.y = Math.max(0.05, 1 - blink)
      eye.visible = !closed
      legs[j](feet[j], root.rotation.y)
      arms[j]({ sit, swing, layers: hands[j], tap: tap[j], rest: rest * (j ? 1 : 1 - greet), greet: j ? 0 : greet, raise: raise[j] ?? 0, t })
    }
  }
  return { root, update, chest, palms: look.palms, make: look.make }
}
