import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const mix = T.MathUtils.lerp
export const ease = (from, to, v) => T.MathUtils.smoothstep(v, from, to)
export function at(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}
export const group = (p, ...pos) => at(p, new T.Group(), ...pos)

export function studio() {
  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xfffaff, 0xffdec9, 1.75))
  at(scene, new T.DirectionalLight(0xfff4dc, 1.72), 4, 7, 4)
  at(scene, new T.DirectionalLight(0xe0ecff, 1.12), -5, 3, -4)
  return scene
}

const materials = new Map()
function paint(color) {
  if (color.isMaterial) return color
  if (!materials.has(color))
    materials.set(color, new T.MeshPhongMaterial({ color, shininess: 14, specular: 0x11100f }))
  return materials.get(color)
}
export function mesh(p, geo, c, ...pos) {
  return at(p, new T.Mesh(geo, paint(c)), ...pos)
}
const sphere = new T.SphereGeometry(1, 32, 22)
export function oval(p, c, x, y, z, a, b, d) {
  const o = mesh(p, sphere, c, x, y, z)
  o.scale.set(a, b, d)
  return o
}
export function box(p, c, x, y, z, w, h, d, r = 0) {
  return mesh(p, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), c, x, y, z)
}
export function pill(p, c, x, y, z, rt, rb, h, n = 32) {
  return mesh(p, new T.CylinderGeometry(rt, rb, h, n), c, x, y, z)
}
export function line(p, c, points, r) {
  const path = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)))
  return mesh(p, new T.TubeGeometry(path, 24, r, 10, false), c)
}
export function flatPlate(p, c, x, y, z, w, h, d, r) {
  const u = w / 2,
    v = h / 2,
    s = new T.Shape()
  s.moveTo(-u + r, -v)
  s.lineTo(u - r, -v)
  s.quadraticCurveTo(u, -v, u, -v + r)
  s.lineTo(u, v - r)
  s.quadraticCurveTo(u, v, u - r, v)
  s.lineTo(-u + r, v)
  s.quadraticCurveTo(-u, v, -u, v - r)
  s.lineTo(-u, -v + r)
  s.quadraticCurveTo(-u, -v, -u + r, -v)
  const geo = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 })
  geo.translate(0, 0, -d / 2)
  return mesh(p, geo, c, x, y, z)
}
export function texture(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function decal(p, map, x, y, z, w, h) {
  return mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    x,
    y,
    z,
  )
}
const shadowMap = texture(128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [t, v] of [
    [0, 1],
    [0.25, 0.78],
    [0.5, 0.36],
    [0.75, 0.09],
    [1, 0],
  ])
    g.addColorStop(t, `rgba(255,255,255,${v})`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
})
export function shade(p, x, y, z, w, d, opacity = 0.3, color = 0x844c28) {
  const m = decal(p, shadowMap, x, y, z, w, d)
  m.material.color.set(color)
  m.material.opacity = opacity
  m.rotation.x = -Math.PI / 2
  return m
}

// Join meshes that share a material into one per material, to keep the draw calls low.
export function fuse(parent, meshes = parent.children.filter((m) => m.isMesh)) {
  const batches = new Map()
  for (const m of meshes) {
    if (!batches.has(m.material)) batches.set(m.material, [])
    batches.get(m.material).push(m)
  }
  parent.updateWorldMatrix(true, true)
  const inverse = parent.matrixWorld.clone().invert()
  for (const [material, list] of batches) {
    const parts = list.map((m) => {
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      return geo.applyMatrix4(inverse.clone().multiply(m.matrixWorld))
    })
    list.forEach((m) => m.removeFromParent())
    parent.add(new T.Mesh(mergeGeometries(parts), material))
  }
}
