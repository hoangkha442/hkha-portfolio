// Signed distance fields: shapes that melt into each other, and a mesher for them.
import * as T from 'three'

const H = Math.hypot
export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Every shape is a function (x, y, z) => distance to its surface, negative inside.
export const ellipsoid = (cx, cy, cz, a, b, c, tilt = 0) => {
  const C = Math.cos(tilt),
    S = Math.sin(tilt)
  return (x, y, z) => {
    x -= cx
    y -= cy
    z -= cz
    if (tilt) [x, y] = [x * C + y * S, y * C - x * S]
    const k = H(x / a, y / b, z / c)
    if (k < 1e-6) return -Math.min(a, b, c)
    return (k * (k - 1)) / H(x / (a * a), y / (b * b), z / (c * c))
  }
}
// An ellipsoid with fuller ends: `p` = 2 is a plain one, higher is squarer.
export const pebble = (cx, cy, cz, a, b, c, tilt, p) => {
  const C = Math.cos(tilt),
    S = Math.sin(tilt)
  return (x, y, z) => {
    x -= cx
    y -= cy
    z -= cz
    const u = Math.abs(x * C + y * S) / a,
      v = Math.abs(y * C - x * S) / b,
      w = Math.abs(z) / c,
      k = (u ** p + v ** p + w ** p) ** (1 / p)
    if (k < 1e-4) return -Math.min(a, b, c)
    const q = p - 1
    return ((k - 1) * k ** q) / H(u ** q / a, v ** q / b, w ** q / c)
  }
}
export const cone = (a, b, r1, r2) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    l = dx * dx + dy * dy + dz * dz
  return (x, y, z) => {
    const px = x - a[0],
      py = y - a[1],
      pz = z - a[2],
      t = clamp((px * dx + py * dy + pz * dz) / l)
    return H(px - dx * t, py - dy * t, pz - dz * t) - lerp(r1, r2, t)
  }
}
export const roundBox = (cy, a, b, c, r) => (x, y, z) => {
  const X = Math.abs(x) - a + r,
    Y = Math.abs(y - cy) - b + r,
    Z = Math.abs(z) - c + r
  return H(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r
}
export const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - (h * h * k) / 4
}
export const smax = (a, b, k) => -smin(-a, -b, k)
export const join = (k, ...shapes) => (x, y, z) =>
  shapes.reduce((d, f) => (d === null ? f(x, y, z) : smin(d, f(x, y, z), k)), null)
export const mirror = (f) => (x, y, z) => f(Math.abs(x), y, z)

// A tapering strand through [x, y, z, radius] points.
export function strand(points) {
  const n = points.length,
    parts = points.slice(1).map((p, i) => cone(points[i], p, points[i][3], p[3]))
  const f = (x, y, z) => {
    let nearest = 1e9,
      k = 0
    for (let i = 0; i < n; i++) {
      const p = points[i],
        d = (x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2
      if (d < nearest) {
        nearest = d
        k = i
      }
    }
    let d = 1e9
    for (let i = Math.max(0, k - 6); i < Math.min(n - 1, k + 6); i++) d = Math.min(d, parts[i](x, y, z))
    return d
  }
  return f
}
function hit(f, o, d, max = 4) {
  let t = 0
  for (let i = 0; i < 120; i++) {
    const v = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t)
    if (v < 5e-4) break
    t += v * 0.7
    if (t > max) break
  }
  return [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]
}
export const front = (f, x, y) => hit(f, [x, y, 2.4], [0, 0, -1])[2]
export function normal(f, x, y, z, e = 0.004) {
  const a = f(x + e, y, z) - f(x - e, y, z),
    b = f(x, y + e, z) - f(x, y - e, z),
    c = f(x, y, z + e) - f(x, y, z - e),
    l = H(a, b, c) || 1
  return [a / l, b / l, c / l]
}

const EDGES = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]]
// Surface nets. Normals come from the field itself, so coarse meshes still shade smoothly.
// Triangles for which `hidden` holds at all corners are left out.
export function sculpt(f, min, max, h, { eps = 0.004, hidden } = {}) {
  const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / h) + 1)
  const field = new Float32Array(nx * ny * nz),
    id = (i, j, k) => i + nx * (j + ny * k)
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) field[id(i, j, k)] = f(min[0] + i * h, min[1] + j * h, min[2] + k * h)
  const map = new Int32Array(nx * ny * nz).fill(-1),
    P = [],
    v = new Array(8)
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let inside = 0
        for (let c = 0; c < 8; c++) {
          v[c] = field[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]
          if (v[c] < 0) inside++
        }
        if (!inside || inside === 8) continue
        let x = 0,
          y = 0,
          z = 0,
          n = 0
        for (const [a, b] of EDGES) {
          if (v[a] < 0 === v[b] < 0) continue
          const t = v[a] / (v[a] - v[b])
          x += lerp(a & 1, b & 1, t)
          y += lerp((a >> 1) & 1, (b >> 1) & 1, t)
          z += lerp(a >> 2, b >> 2, t)
          n++
        }
        map[id(i, j, k)] = P.length / 3
        P.push(min[0] + (i + x / n) * h, min[1] + (j + y / n) * h, min[2] + (k + z / n) * h)
      }
  const N = []
  for (let q = 0; q < P.length; q += 3)
    for (let round = 0; round < 3; round++) {
      const d = f(P[q], P[q + 1], P[q + 2]),
        n = normal(f, P[q], P[q + 1], P[q + 2], eps)
      if (Math.abs(d) < h && round < 2) for (let i = 0; i < 3; i++) P[q + i] -= n[i] * d * 0.8
      for (let i = 0; i < 3; i++) N[q + i] = n[i]
    }
  const I = [],
    out = P.length / 3 ? Array.from({ length: P.length / 3 }, (_, i) => hidden?.(...P.slice(3 * i, 3 * i + 3))) : []
  const face = (a, b, c) => {
    if (!(out[a] && out[b] && out[c])) I.push(a, b, c)
  }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) [b, d] = [d, b]
    face(a, b, c)
    face(a, c, d)
  }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = field[id(i, j, k)] < 0,
          at = (a, b, c) => map[id(i - a, j - b, k - c)]
        if (s !== field[id(i + 1, j, k)] < 0) quad(at(0, 1, 1), at(0, 0, 1), at(0, 0, 0), at(0, 1, 0), !s)
        if (s !== field[id(i, j + 1, k)] < 0) quad(at(1, 0, 1), at(1, 0, 0), at(0, 0, 0), at(0, 0, 1), !s)
        if (s !== field[id(i, j, k + 1)] < 0) quad(at(1, 1, 0), at(0, 1, 0), at(0, 0, 0), at(1, 0, 0), !s)
      }
  return geometry(P, N, I)
}
export function geometry(P, N, I) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(P, 3))
  geo.setIndex(I)
  if (N) geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3))
  else geo.computeVertexNormals()
  return geo
}
// A thin sheet laid on a surface from the front. shape(u, v) => [x, y]
export function sheet(f, nu, nv, shape, lift) {
  const P = [],
    I = []
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [x, y] = shape(i / nu, j / nv)
      P.push(x, y, front(f, x, y) + lift)
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i,
          b = a + nu + 1
        I.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  return geometry(P, null, I)
}
export function tube(points, r, { closed = false, n = 24, sides = 8, tension = 0.5 } = {}) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)), closed, 'catmullrom', tension)
  return Object.assign(new T.TubeGeometry(curve, n, r, sides, closed), { curve })
}
