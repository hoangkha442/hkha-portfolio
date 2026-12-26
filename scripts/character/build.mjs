// Sculpts the character and writes src/three/kha.bin. Run: npm run character
// Units and joints match src/three/avatar.js. Each part is stored around its own joint.
import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { gzipSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
import {
  clamp, cone, ellipsoid, front, join, lerp, mirror, normal, roundBox, sculpt, sheet, smax, smin, smooth, strand,
  pebble, tube,
} from './sdf.mjs'

const NECK = 1.021, // neck above the hips
  HEAD = 1.12, // head joint above the hips
  THIGH = 0.738,
  SHIN = 0.927,
  ANKLE = 0.19,
  UPPER = 0.59,
  SLEEVE = 0.185,
  SHOULDER = [0.43, 0.775],
  HIP = 0.24
const R = Math.PI / 180
const parts = {},
  marks = { shoulder: SHOULDER, hip: HIP }
const move = (geo, x = 0, y = 0, z = 0, k = 1) => geo.scale(k, k, k).translate(x, y, z)
const save = (name, ...geos) => {
  const clean = geos.map((g) => {
    for (const key of Object.keys(g.attributes))
      if (!['position', 'normal', 'color'].includes(key)) g.deleteAttribute(key)
    return g
  })
  parts[name] = mergeVertices(clean.length > 1 ? mergeGeometries(clean) : clean[0], 1e-5)
}

/* ---------- head ---------- */
{
  const place = (g) => move(g, 0, NECK + 0.665 - HEAD, 0, 0.9)
  const skull = join(0.3, ellipsoid(0, 0.08, -0.02, 0.8, 0.76, 0.74), ellipsoid(0, -0.2, 0.04, 0.74, 0.56, 0.66))
  const face = join(0.05, skull, mirror(ellipsoid(0.8, -0.16, -0.02, 0.125, 0.17, 0.11, 0.1)))

  // Hair: short at the sides and back, and one smooth swept volume on top, rising to his left
  const centre = [0, 0.1, -0.02]
  const line = [[0, 52], [48, 49], [62, 32], [73, 4], [82, -16], [90, -2], [106, -4], [128, -32], [180, -42]]
  const hairline = (a) => {
    const i = Math.max(1, line.findIndex(([az]) => a <= az))
    return lerp(line[i - 1][1], line[i][1], smooth(line[i - 1][0], line[i][0], a))
  }
  const cap = (x, y, z) => {
    const dx = x - centre[0],
      dy = y - centre[1],
      dz = z - centre[2],
      r = Math.hypot(dx, dy, dz)
    const el = Math.asin(clamp(dy / (r || 1), -1, 1)) / R,
      az = Math.atan2(Math.abs(dx), dz) / R
    return smax(
      skull(x, y, z) - 0.036 - 0.06 * smooth(0, 60, el),
      r * Math.sin(clamp(hairline(az) - el, -80, 80) * R),
      0.05,
    )
  }
  const top = pebble(-0.115, 0.61, 0.06, 0.83, 0.365, 0.8, 0.29, 2.3)
  // A clear edge in front, flowing into the short hair at the back
  const hair = (x, y, z) => smin(cap(x, y, z), top(x, y, z), lerp(0.4, 0.012, smooth(-0.6, 0.1, z)))
  const skin = sculpt(face, [-1.05, -0.95, -0.9], [1.05, 1, 0.9], 0.041, {
    eps: 0.012,
    hidden: (...p) => hair(...p) < -0.03,
  })
  // Warm cheeks and ears
  const base = new T.Color('#ffd9bb'),
    cheek = new T.Color('#ffb193'),
    ear = new T.Color('#f6a98a'),
    c = new T.Color()
  const glow = (x, y, z, cx, cy, cz, r) =>
    Math.exp(-((Math.abs(x) - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (r * r))
  const { array } = skin.attributes.position,
    colors = []
  for (let i = 0; i < array.length; i += 3) {
    const p = array.slice(i, i + 3)
    c.copy(base).lerp(cheek, 0.3 * glow(...p, 0.5, -0.3, 0.5, 0.22)).lerp(ear, 0.5 * glow(...p, 0.88, -0.16, 0.04, 0.1))
    colors.push(c.r, c.g, c.b)
  }
  skin.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  save('face', place(skin))
  save(
    'hair',
    place(
      sculpt(hair, [-1.15, -0.75, -1.1], [1.1, 1.3, 1.1], 0.034, {
        eps: 0.03,
        hidden: (...p) => skull(...p) < -0.03,
      }),
    ),
  )

  // Eyebrows and closed lids lie on the skull
  const stroke = (points, r, taper, lift, sides = [-1, 1]) => {
    const curve = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, front(skull, x, y) + lift)))
    return sides.map((s) => {
      const p = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12,
          q = curve.getPoint(t)
        return [s * q.x, q.y, q.z, r * taper(t)]
      })
      const low = [0, 1, 2].map((i) => Math.min(...p.map((q) => q[i])) - 0.06),
        high = [0, 1, 2].map((i) => Math.max(...p.map((q) => q[i])) + 0.06)
      return place(sculpt(strand(p), low, high, 0.0135))
    })
  }
  const blunt = (t) => 1 - 0.18 * Math.abs(2 * t - 1) ** 6
  save('brows', ...stroke([[0.195, 0.112], [0.28, 0.13], [0.36, 0.108]], 0.031, blunt, 0))
  save('mouth', ...stroke([[-0.07, -0.4], [0, -0.418], [0.07, -0.4]], 0.0185, blunt, 0, [1]))
  save('lids', ...stroke([[0.185, -0.135], [0.29, -0.172], [0.395, -0.135]], 0.019, (t) => 1 - 0.5 * Math.abs(2 * t - 1) ** 3, 0.004))

  // An eye is stored flat on its own tangent plane, so the pupil can slide and the lid can close.
  const ex = 0.285,
    ey = -0.135,
    ez = front(skull, ex, ey),
    n = new T.Vector3(...normal(skull, ex, ey, ez, 0.02))
  const turn = new T.Quaternion().setFromEuler(new T.Euler(-Math.asin(n.y), Math.atan2(n.x, n.z), 0, 'YXZ'))
  const flat = new T.Matrix4().compose(new T.Vector3(ex, ey, ez), turn, new T.Vector3(1, 1, 1)).invert()
  const disc = (dx, dy, rx, ry, lift) => {
    const g = sheet(skull, 36, 4, (u, v) => {
      const a = u * Math.PI * 2
      return [ex + dx + Math.cos(a) * v * rx, ey + dy + Math.sin(a) * v * ry]
    }, lift)
    return g.applyMatrix4(flat).scale(0.9, 0.9, 0.9)
  }
  save('eye', disc(0, 0, 0.133, 0.15, 0.006))
  save('iris', disc(0.002, -0.003, 0.1, 0.116, 0.012))
  save('spark', disc(0.043, 0.055, 0.033, 0.036, 0.018))
  marks.eye = [0.9 * ex, 0.9 * ey + NECK + 0.665 - HEAD, 0.9 * ez, -Math.asin(n.y), Math.atan2(n.x, n.z)]

  // Thin angular glasses
  const outline = [[-0.98, 0.42], [-0.55, 0.86], [0.5, 0.9], [1, 0.45], [0.74, -0.56], [0.32, -0.92], [-0.4, -0.9], [-0.84, -0.5]]
  const x = 0.292, y = -0.13, w = 0.222, h = 0.2, r = 0.0135, z = front(skull, 0.29, y) + 0.075, tilt = 0.2
  const frame = [],
    lens = []
  for (const s of [-1, 1]) {
    const pose = new T.Matrix4().compose(
      new T.Vector3(s * x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(-0.05, s * tilt, 0)),
      new T.Vector3(1, 1, 1),
    )
    const rim = tube(outline.map(([a, b]) => [s * a * w, b * h, 0]), r, { closed: true, n: 72, tension: 0.3 })
    const shape = new T.Shape(rim.curve.getPoints(48).map((v) => new T.Vector2(v.x, v.y)))
    frame.push(rim.applyMatrix4(pose))
    lens.push(new T.ShapeGeometry(shape).applyMatrix4(pose))
    const e = new T.Vector3(s * w, h * 0.42, 0).applyMatrix4(pose)
    frame.push(
      tube([[e.x, e.y, e.z], [e.x + s * 0.045, e.y, e.z - 0.05], [s * 0.77, lerp(e.y, -0.03, 0.7), e.z * 0.45], [s * 0.8, -0.03, 0]], r * 0.95),
    )
  }
  const ix = x - w * Math.cos(tilt) * 0.96,
    iz = z + w * Math.sin(tilt) * 0.96
  frame.push(tube([[-ix, y + h * 0.38, iz], [-ix / 2, y + h * 0.56, iz + 0.03], [ix / 2, y + h * 0.56, iz + 0.03], [ix, y + h * 0.38, iz]], r * 0.95))
  save('frame', ...frame.map(place))
  save('lens', ...lens.map(place))
}

/* ---------- T-shirt ---------- */
{
  const place = (g) => move(g, 0, NECK, 0)
  const neck = 0.22, W = 0.445, depth = 0.31, torso = 1.1
  const trunk = (x, y, z) => {
    const k = lerp(1, 1.06, smooth(0, -torso, y)),
      slope = Math.max(0, Math.abs(x) - neck) * 0.3 * smooth(-0.75, -0.05, y)
    return 0.8 * roundBox(-torso / 2 - 0.27, W, torso / 2 + 0.27, depth, 0.27)(x / k, y + slope, z / k)
  }
  // The yoke ends in the same ball as the sleeve, so the shoulder stays closed however the arm turns.
  const [sx, sy] = SHOULDER,
    yoke = cone([-sx, sy - NECK, 0], [sx, sy - NECK, 0], SLEEVE - 0.004, SLEEVE - 0.004)
  const shirt = (x, y, z) => smax(join(0.1, trunk, yoke)(x, y, z), -(y + torso), 0.03)
  save('shirt', place(sculpt(shirt, [-0.72, -1.24, -0.45], [0.72, 0.15, 0.45], 0.048)))
  // Ribbed neckline
  const rib = new T.TorusGeometry(neck * 1.04, 0.05, 10, 40).rotateX(Math.PI / 2).translate(0, 0.075, -0.005)
  save('rib', place(rib))
  const throat = cone([0, 0.45, -0.04], [0, -0.12, 0], neck * 0.9, neck)
  save('throat', place(sculpt(throat, [-0.34, -0.3, -0.38], [0.34, 0.42, 0.34], 0.05, { hidden: (...p) => shirt(...p) < -0.04 })))
}

/* ---------- sleeve, along -y from the shoulder ---------- */
{
  const end = -0.37
  const sleeve = (x, y, z) => smax(cone([0, 0, 0], [0, -0.42, 0], SLEEVE, 0.205)(x, y, z), end - y, 0.035)
  save('sleeve', sculpt(sleeve, [-0.3, -0.48, -0.3], [0.3, 0.28, 0.3], 0.027))
  // The arm with its hand is one flexible tube, drawn in src/three/avatar.js.
}

/* ---------- legs, along -y from the hip, the knee and the ankle ---------- */
{
  const r = 0.21
  save('hips', sculpt(ellipsoid(0, -0.03, 0, 0.445, 0.2, 0.265), [-0.56, -0.4, -0.38], [0.56, 0.24, 0.38], 0.05))
  save('thigh', sculpt(cone([0, 0, 0], [0, -THIGH, 0], r * 1.06, r), [-0.3, -1.02, -0.3], [0.3, 0.3, 0.3], 0.048))
  const above = (height) => height - ANKLE - SHIN // from the floor to below the knee
  const hem = above(0.46)
  const leg = join(0.012, cone([0, 0, 0], [0, hem + 0.1, 0], r, r * 0.94), (x, y, z) =>
    smax(Math.hypot(x, z) - r * 1.05, Math.abs(y - hem - 0.07) - 0.07, 0.014),
  )
  save('shin', sculpt((x, y, z) => smax(leg(x, y, z), hem - y, 0.02), [-0.3, hem - 0.08, -0.3], [0.3, 0.3, 0.3], 0.038))
  save('ankle', sculpt(cone([0, hem + 0.12, 0], [0, above(0.2), 0], 0.125, 0.125), [-0.2, above(0) + 0.02, -0.2], [0.2, hem + 0.32, 0.2], 0.044))
  const band = (x, y, z) => smax(Math.hypot(x, z) - 0.15, Math.abs(y - above(0.33)) - 0.055, 0.045)
  save('sock', sculpt(band, [-0.22, above(0.2), -0.22], [0.22, above(0.46), 0.22], 0.036))

  // Low sneakers. y = 0 is the floor here.
  const shoe = (g) => move(g, 0, -ANKLE, 0)
  const last = join(0.13, ellipsoid(0, 0.17, -0.04, 0.205, 0.17, 0.235), ellipsoid(0, 0.12, 0.28, 0.215, 0.155, 0.3))
  const wider = (k) => join(0.13, ellipsoid(0, 0.17, -0.04, 0.205 + k, 0.17 + k, 0.235 + k), ellipsoid(0, 0.12, 0.28, 0.215 + k, 0.155 + k, 0.3 + k))
  const low = [-0.36, -0.06, -0.4],
    high = [0.36, 0.44, 0.74]
  save('shoe', shoe(sculpt((x, y, z) => smax(last(x, y, z), 0.05 - y, 0.03), low, high, 0.034)))
  // The toe cap leans back: low at the front, dark canvas above it
  const toe = wider(0.016)
  save('toe', shoe(sculpt((x, y, z) => smax(smax(toe(x, y, z), 0.05 - y, 0.02), 0.27 + 0.95 * y + 0.4 * x * x - z, 0.02), low, high, 0.034)))
  save(
    'sole',
    shoe(sculpt((x, y, z) => smax(ellipsoid(0, 0, 0.145, 0.24, 0.6, 0.465)(x, 0, z), Math.abs(y - 0.052) - 0.052, 0.035), low, high, 0.034)),
  )
}

/* ---------- file: header length, header, then deltas that compress well ---------- */
const header = { marks, parts: {} },
  chunks = []
let offset = 0,
  triangles = 0
const push = (array) => {
  const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength)
  const pad = Buffer.alloc((4 - (bytes.length % 4)) % 4)
  chunks.push(bytes, pad)
  offset += bytes.length + pad.length
}
for (const [name, geo] of Object.entries(parts)) {
  // Drop unused vertices and number the rest in drawing order.
  const order = new Map()
  const index = Uint16Array.from(geo.index.array, (i) => {
    if (!order.has(i)) order.set(i, order.size)
    return order.get(i)
  })
  const used = [...order.keys()],
    pick = (key, i, k) => geo.attributes[key].array[used[i] * 3 + k]
  if (used.length > 65535) throw new Error(name + ' is too large')
  const reach = Math.max(...used.flatMap((_, i) => [0, 1, 2].map((k) => Math.abs(pick('position', i, k)))))
  const channels = (key, Type, scale) => {
    const out = new Type(used.length * 3)
    for (let k = 0; k < 3; k++)
      for (let i = 0, last = 0; i < used.length; i++) {
        const v = Math.round(pick(key, i, k) * scale)
        out[k * used.length + i] = v - last
        last = v
      }
    return out
  }
  header.parts[name] = { at: offset, vertices: used.length, indices: index.length, reach, color: !!geo.attributes.color }
  push(channels('position', Int16Array, 32767 / reach))
  push(channels('normal', Int8Array, 127))
  if (geo.attributes.color) push(channels('color', Uint8Array, 255))
  push(index.map((v, i) => v - (i ? index[i - 1] : 0)))
  triangles += index.length / 3
  console.log(name.padEnd(9), used.length, 'vertices', index.length / 3, 'triangles')
}
let head = Buffer.from(JSON.stringify(header))
head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, ' ')])
const size = Buffer.alloc(4)
size.writeUInt32LE(head.length)
const file = gzipSync(Buffer.concat([size, head, ...chunks]), { level: 9 })
writeFileSync(new URL('../../src/three/kha.bin', import.meta.url), file)
console.log(triangles, 'triangles,', Math.round(file.length / 1024), 'KB')
