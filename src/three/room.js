import * as T from 'three'
import { follow } from '../motion'
import { studio, group, oval, box, pill, flatPlate, shade, texture, decal, line, mesh, fuse } from './shapes'

const snow = '#fffdf9',
  ink = '#2b3547',
  wood = '#cb9158',
  orange = '#ffc247'
const deskY = 1.81
export const BOARD = [0.36, 4.52, -1.08] // its middle. The notes on it are in errand.js.
function monitor(parent, x, angle, code) {
  const p = group(parent, x, deskY, -0.34)
  p.rotation.y = angle
  shade(p, 0, 0.006, 0.08, 1.75, 0.85, 0.42, 0x381b32)
  box(p, ink, 0, 0.036, 0, 0.73, 0.068, 0.41, 0.03)
  box(p, ink, 0, 0.24, -0.055, 0.32, 0.45, 0.14, 0.042).rotation.x = -0.2
  flatPlate(p, '#35415a', 0, 0.925, 0, 2.12, 1.37, 0.126, 0.15)
  const map = texture(768, 480, (ctx, w, h) => {
    ctx.fillStyle = '#35383f'
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, 40)
    ctx.fill()
    ctx.clip()
    ctx.fillStyle = '#292d34'
    ctx.fillRect(0, 0, code ? 122 : 214, h)
    if (code) {
      const cols = ['#ab75d1', '#e1a589', '#e6b942', '#848994', '#b0c94c', '#789da8']
      const lens = [
        175, 261, 170, 0, 144, 275, 300, 175, 140, 168, 280, 0, 215, 344, 162, 222, 0, 0, 168,
        200,
      ]
      lens.forEach((l, i) => {
        ctx.fillStyle = cols[(i * 7 + 3) % 6]
        ctx.fillRect(140 + (i % 5) * 13, 23 + 22 * i, l, 8)
        if (i === 13) {
          ctx.fillStyle = '#e5b46a'
          ctx.fillRect(520, 23 + 22 * i, 120, 8)
        }
      })
    } else {
      ctx.fillStyle = '#1e2227'
      ctx.fillRect(0, 0, 70, h)
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i ? '#34383a' : '#3d8bff'
        ctx.beginPath()
        ctx.roundRect(14, 32 + 59 * i, 42, 42, 11)
        ctx.fill()
      }
      ctx.fillStyle = '#e67c55'
      ctx.beginPath()
      ctx.arc(57, 87, 7, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#878b96'
      for (let j = 0; j < 9; j++) ctx.fillRect(89, 36 + 25 * j, 50 + ((j * 53) % 56), 4)
      ctx.fillStyle = '#464b54'
      ctx.beginPath()
      ctx.roundRect(249, 397, 480, 49, 14)
      ctx.fill()
      // The page he is building
      const block = (c, x, y, bw, bh, r = 10) => {
        ctx.fillStyle = c
        ctx.beginPath()
        ctx.roundRect(x, y, bw, bh, r)
        ctx.fill()
      }
      block('#eff5fd', 249, 34, 480, 338, 16)
      block('#1457e0', 249, 34, 480, 40, 16)
      block('#86dcff', 268, 49, 60, 10, 5)
      block('#ffc53d', 646, 46, 64, 16, 8)
      block('#0d1f3f', 278, 104, 176, 22, 6)
      block('#0d1f3f', 278, 136, 132, 22, 6)
      block('#a9bedb', 278, 176, 150, 8, 4)
      block('#a9bedb', 278, 192, 118, 8, 4)
      block('#1457e0', 500, 98, 196, 118, 20)
      block('#ffc53d', 560, 128, 74, 58, 29)
      block('#d3e5ff', 278, 246, 128, 100, 14)
      block('#86dcff', 424, 246, 128, 100, 14)
      block('#bfd4f3', 570, 246, 128, 100, 14)
    }
  })
  decal(p, map, 0, 0.925, 0.065, 2, 1.25)
}
function plant(parent, x, y, z, k) {
  const p = group(parent, x, y, z)
  p.scale.setScalar(k)
  shade(p, 0, 0.006, 0, 1.68, 1.25, 0.55)
  pill(p, snow, 0, 0.318, 0, 0.44, 0.35, 0.56)
  pill(p, '#cabbab', 0, 0.32, 0, 0.42, 0.386, 0.22)
  pill(p, snow, 0, 0.59, 0, 0.47, 0.47, 0.094)
  pill(p, '#61422c', 0, 0.642, 0, 0.395, 0.395, 0.025)
  ;[
    [-0.68, 0.26, 0.82],
    [-0.28, -0.55, 0.92],
    [0.12, 0.18, 1],
    [0.54, -0.5, 0.85],
    [0.77, 0.24, 0.68],
    [-0.45, 0.85, 0.57],
    [0.4, 0.83, 0.78],
  ].forEach(([a, b, size], i) => {
    const stem = group(p, 0, 0.6, 0)
    stem.rotation.z = a
    stem.rotation.x = b
    const leaf = oval(
      stem,
      ['#4fae6b', '#6cc27a', '#87d18a', '#2f8f5b'][i % 4],
      0,
      0.67 * size,
      0,
      0.154,
      0.74 * size,
      0.065,
    )
    leaf.rotation.y = i * 1.6
  })
}
function wall(parent) {
  const p = group(parent, -0.34, 0, -1.16)
  shade(p, -2.21, 3.73, -0.04, 2.2, 1.48, 0.28).rotation.x = 0
  const shelf = flatPlate(p, '#eed2a3', -2.12, 4.04, 0.17, 1.62, 0.61, 0.124, 0.138)
  shelf.rotation.x = -Math.PI / 2
  for (let i = 0; i < 3; i++) {
    box(
      p,
      ['#1f62dc', '#f0a79a', '#ffc247'][i],
      -2.65 + 0.2 * i,
      4.472,
      0.18,
      0.19,
      0.74,
      0.37,
      0.034,
    )
    box(p, '#ffefd6', -2.65 + 0.2 * i, 4.842, 0.185, 0.154, 0.009, 0.31)
  }
  plant(p, -1.67, 4.11, 0.24, 0.352)
  const board = group(p, BOARD[0] + 0.34, BOARD[1], BOARD[2] + 1.16)
  shade(board, 0, -0.17, -0.04, 4.56, 2.75, 0.29).rotation.x = 0
  flatPlate(board, '#e3c9a0', 0, 0, 0, 2.9, 1.76, 0.14, 0.18)
  flatPlate(board, '#14387e', 0, 0, 0.076, 2.74, 1.61, 0.03, 0.123)
  function note(x, y, a, c, depth) {
    const card = group(board, x, y, depth)
    card.rotation.z = a
    shade(card, 0.05, -0.06, -0.008, 1.22, 1.42, 0.51, 0x432524).rotation.x = 0
    box(card, c, 0, 0, 0.01, 0.61, 0.87, 0.02, 0.01)
    const mark = new T.MeshBasicMaterial({ color: 0x404057, transparent: true, opacity: 0.17 })
    for (let i = 0; i < 5; i++)
      box(
        card,
        mark,
        -0.04 - (i % 3) * 0.025,
        0.086 - i * 0.089,
        0.022,
        0.386 - (i % 3) * 0.05,
        0.031,
        0.003,
      )
  }
  note(-0.71, 0.044, -0.035, snow, 0.105)
  flatPlate(p, '#f0b9ae', 3.42, 3.28, 0, 1.57, 1.1, 0.125, 0.159)
  flatPlate(p, '#fbdcd4', 3.42, 3.28, 0.069, 1.42, 0.96, 0.025, 0.114)
  oval(p, snow, 3.27, 3.15, 0.083, 0.2, 0.1, 0.015)
  oval(p, snow, 3.47, 3.21, 0.084, 0.18, 0.162, 0.015)
  oval(p, '#ffec9c', 3.76, 3.48, 0.085, 0.12, 0.12, 0.015)
}
function props(desk) {
  // A tiny porcelain penguin
  const pet = group(desk, -1.87, 0, 0.665)
  shade(pet, 0, 0.008, 0, 0.63, 0.46, 0.44)
  oval(pet, ink, 0, 0.213, 0, 0.176, 0.216, 0.155)
  oval(pet, 'white', 0, 0.164, 0.067, 0.15, 0.162, 0.122)
  for (const s of [-1, 1]) {
    oval(pet, ink, s * 0.164, 0.165, 0, 0.045, 0.11, 0.049).rotation.z = s * 0.46
    oval(pet, snow, s * 0.056, 0.238, 0.106, 0.079, 0.09, 0.065)
    oval(pet, '#291f2b', s * 0.066, 0.249, 0.162, 0.02, 0.028, 0.016)
    oval(pet, orange, s * 0.078, 0.023, 0.08, 0.053, 0.024, 0.06)
  }
  oval(pet, orange, 0, 0.195, 0.184, 0.041, 0.024, 0.026)
  const cup = group(desk, -2.11, 0, 0.088)
  shade(cup, 0, 0.005, 0, 0.79, 0.52, 0.39)
  pill(cup, '#d8bc9f', 0, 0.2, 0, 0.16, 0.136, 0.39)
  pill(cup, '#a67d65', 0, 0.398, 0, 0.14, 0.14, 0.005)
  for (const s of [-1, 1]) {
    const pencil = group(cup, s * 0.047, 0.35, 0)
    pencil.rotation.z = -s * 0.265
    pill(pencil, s === 1 ? '#ef6077' : '#84bdde', 0, 0.14, 0, 0.048, 0.048, 0.5, 8)
    pill(pencil, wood, 0, 0.45, 0, 0, 0.049, 0.121, 8)
  }
  const cube = group(desk, 1.56, 0.158, 0.28)
  cube.rotation.y = 0.24
  cube.rotation.x = -0.07
  shade(desk, 1.57, 0.004, 0.27, 0.6, 0.51, 0.38)
  box(cube, snow, 0, 0, 0, 0.296, 0.296, 0.296, 0.018)
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      box(cube, '#1f62dc', i * 0.097, j * 0.097, 0.148, 0.088, 0.088, 0.01, 0.004)
      box(cube, orange, 0.148, i * 0.097, j * 0.097, 0.01, 0.088, 0.088, 0.004)
    }
  const radio = group(desk, 2.093, 0, 0.258)
  shade(radio, 0, 0.004, 0, 0.87, 0.61, 0.48)
  box(radio, '#f0a79a', 0, 0.24, 0, 0.39, 0.48, 0.28, 0.042)
  box(radio, '#ece8ec', 0, 0.24, 0.14, 0.324, 0.423, 0.02, 0.01)
  shade(desk, -0.2, 0.005, 0.519, 2, 0.592, 0.34)
  box(desk, '#dbdbe3', -0.152, 0.035, 0.53, 1.26, 0.07, 0.395, 0.03)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 14; i++)
      box(desk, snow, i * 0.086 - 0.711, 0.078, 0.409 + j * 0.078, 0.075, 0.018, 0.06)
  // Desk mat
  flatPlate(desk, '#2a62c8', 0.03, 0.004, 0.55, 1.78, 0.66, 0.012, 0.07).rotation.x = -Math.PI / 2
  // Coffee
  const mug = group(desk, -1.16, 0, 0.5)
  shade(mug, 0.02, 0.006, 0.01, 0.56, 0.44, 0.46)
  pill(mug, '#e9b7a9', 0, 0.02, 0, 0.17, 0.17, 0.02)
  pill(mug, orange, 0, 0.155, 0, 0.115, 0.1, 0.25)
  pill(mug, '#fff3d6', 0, 0.278, 0, 0.118, 0.115, 0.014)
  pill(mug, '#5b3524', 0, 0.284, 0, 0.1, 0.1, 0.008)
  mesh(mug, new T.TorusGeometry(0.066, 0.02, 10, 24), orange, -0.118, 0.158, 0.03).rotation.y = 0.3
  // Notebook and pen
  const book = group(desk, -1.5, 0.005, 0.74)
  book.rotation.y = 0.22
  shade(book, 0, 0.002, 0.01, 0.66, 0.6, 0.38)
  box(book, '#1457e0', 0, 0.018, 0, 0.44, 0.034, 0.36, 0.012)
  box(book, snow, 0.012, 0.03, 0, 0.42, 0.024, 0.34, 0.006)
  box(book, '#1457e0', 0, 0.047, 0, 0.44, 0.012, 0.36, 0.005)
  box(book, orange, 0.15, 0.055, 0, 0.026, 0.008, 0.364)
  const pen = pill(book, ink, -0.05, 0.07, 0.02, 0.014, 0.014, 0.32, 10)
  pen.rotation.set(Math.PI / 2, 0, 0.9)
  // Lamp over the right screen
  const lamp = group(desk, 2.36, 0, -0.42)
  shade(lamp, 0, 0.005, 0, 0.84, 0.66, 0.42)
  pill(lamp, orange, 0, 0.03, 0, 0.2, 0.22, 0.06)
  line(lamp, ink, [[0, 0.05, 0], [0.09, 0.45, 0.01], [0.1, 0.86, 0.02]], 0.022)
  line(lamp, ink, [[0.1, 0.86, 0.02], [-0.06, 1.12, 0.06], [-0.24, 1.3, 0.1]], 0.022)
  oval(lamp, ink, 0.1, 0.87, 0.02, 0.042, 0.042, 0.042)
  const shadeCone = group(lamp, -0.3, 1.27, 0.12)
  shadeCone.rotation.set(0.25, 0, -0.62)
  pill(shadeCone, orange, 0, 0, 0, 0.075, 0.21, 0.25)
  oval(shadeCone, '#fff2c4', 0, -0.12, 0, 0.17, 0.05, 0.17)
  // Notes stuck on the left screen
  for (const [x, y, z, c, a] of [
    [-2.03, 0.47, -0.02, '#ffdf8a', 0.05],
    [-1.8, 0.4, -0.06, '#f8c9bd', -0.08],
  ]) {
    const note = box(desk, c, x, y, z, 0.19, 0.19, 0.008)
    note.rotation.set(-0.08, 0.184, a, 'YXZ')
  }
}
function drawers(room) {
  const p = group(room, -1.62, 0.1, 0.02)
  shade(p, 0, 0.004, 0.1, 1.5, 1.9, 0.4)
  box(p, snow, 0, 0.74, 0, 0.84, 1.36, 1.24, 0.05)
  for (let i = 0; i < 3; i++) {
    box(p, i === 1 ? '#c2dbff' : '#f3ece2', 0, 1.18 - i * 0.43, 0.62, 0.72, 0.38, 0.03, 0.02)
    box(p, wood, 0, 1.23 - i * 0.43, 0.65, 0.2, 0.034, 0.04, 0.012)
  }
}
function bin(room) {
  const p = group(room, 1.62, 0.1, 0.1)
  shade(p, 0, 0.004, 0, 1.1, 0.9, 0.44)
  const side = mesh(
    p,
    new T.CylinderGeometry(0.3, 0.235, 0.58, 32, 1, true),
    new T.MeshPhongMaterial({ color: '#f0a79a', side: T.DoubleSide }),
    0,
    0.3,
    0,
  )
  side.material.shininess = 10
  pill(p, '#d98d80', 0, 0.02, 0, 0.235, 0.235, 0.03)
  oval(p, snow, -0.08, 0.5, 0.04, 0.14, 0.12, 0.13)
  oval(p, '#ffdf8a', 0.11, 0.53, -0.04, 0.12, 0.11, 0.12)
}
export function makeRoom() {
  const room = studio()
  wall(room)
  shade(room, 0, -0.01, 0.36, 8.95, 5.54, 0.36)
  shade(room, 0, 0.001, 2.3, 10.9, 6.5, 0.15)
  const rug = group(room, -0.74, 0.02, 2.29)
  rug.name = 'rug'
  ;['#1f62dc', '#c2dbff', '#5b9df5', '#e2efff'].forEach((c, i) => {
    flatPlate(rug, c, 0, i * 0.018, 0, 6.66 - i * 0.96, 4.24 - i * 0.92, 0.034, 0.27).rotation.x =
      -Math.PI / 2
  })
  shade(room, 0, 0.105, 1.18, 7.6, 3.67, 0.24)
  for (const x of [-2.28, 2.28])
    for (const z of [-0.613, 0.685]) {
      pill(room, wood, x, 0.881, z, 0.127, 0.091, 1.6)
      shade(room, x, 0.106, z, 0.71, 0.471, 0.53)
    }
  flatPlate(room, snow, -0.108, deskY - 0.095, 0, 5.46, 1.98, 0.19, 0.322).rotation.x = -Math.PI / 2
  monitor(room, -1.201, 0.184, false)
  monitor(room, 1.113, -0.115, true)
  props(group(room, 0, deskY, 0))
  drawers(room)
  bin(room)
  plant(room, 3.036, 0, 0.636, 1.13)
  return room
}
// Things on the desk that move while he works.
export function liveDesk(room) {
  const mouse = group(room, 0.7, deskY + 0.012, 0.56)
  shade(mouse, 0.01, 0.002, 0.01, 0.34, 0.44, 0.4)
  oval(mouse, '#f2f3f5', 0, 0.03, 0, 0.1, 0.06, 0.155)
  box(mouse, '#1457e0', 0, 0.083, -0.075, 0.016, 0.014, 0.05, 0.006)
  // A line of code that is typed, corrected and typed again
  const screen = group(room, 1.113, deskY, -0.34)
  screen.rotation.y = -0.115
  const left = -1 + (166 / 768) * 2,
    y = 0.925 + 0.625 - (379 / 480) * 1.25
  const code = box(screen, new T.MeshBasicMaterial({ color: '#8fd8ff' }), 0, y, 0.072, 1, 0.024, 0.002)
  const caret = box(screen, new T.MeshBasicMaterial({ color: '#ffc53d' }), 0, y, 0.073, 0.014, 0.05, 0.002)
  // Steam
  const soft = texture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,.9)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  })
  const steam = [0, 1, 2].map(() => {
    const puff = new T.Sprite(
      new T.SpriteMaterial({ map: soft, color: '#b7c9e2', transparent: true, depthWrite: false }),
    )
    room.add(puff)
    return puff
  })
  // Speaker: the cone jumps on the beat, a light comes on and notes drift up while music plays
  const speaker = group(room, 2.093, deskY, 0.415)
  const cone = group(speaker, 0, 0.281, 0)
  pill(cone, '#2b3547', 0, 0, 0, 0.136, 0.136, 0.044).rotation.x = Math.PI / 2
  pill(cone, '#46587a', 0, 0, 0.024, 0.088, 0.07, 0.02).rotation.x = Math.PI / 2
  oval(cone, orange, 0, 0, 0.03, 0.036, 0.036, 0.018)
  const lamp = oval(speaker, new T.MeshBasicMaterial({ color: '#99a5b8' }), 0, 0.085, 0.004, 0.018, 0.018, 0.01)
  const off = new T.Color('#99a5b8'),
    on = new T.Color('#22b8ff')
  const noteMap = texture(96, 96, (ctx) => {
    ctx.fillStyle = ctx.strokeStyle = '#ffc53d'
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(36, 70)
    ctx.lineTo(36, 22)
    ctx.lineTo(74, 14)
    ctx.lineTo(74, 60)
    ctx.stroke()
    for (const [x, y] of [[26, 71], [64, 62]]) {
      ctx.beginPath()
      ctx.ellipse(x, y, 14, 11, -0.3, 0, 7)
      ctx.fill()
    }
  })
  const notes = [0, 1, 2].map(() => {
    const note = new T.Sprite(new T.SpriteMaterial({ map: noteMap, transparent: true, depthWrite: false }))
    speaker.add(note)
    return note
  })
  let length = 0.55,
    erase = false,
    volume = 0
  return {
    mouse,
    speaker: new T.Vector3(2.093, deskY + 0.26, 0.4),
    update(t, dt, typing, { playing = false, beat = 0 } = {}) {
      volume = follow(volume, playing ? 1 : 0, 4, dt)
      const kick = volume * Math.exp(-5 * (beat % 1))
      cone.scale.setScalar(1 + 0.1 * kick)
      cone.position.z = 0.02 * kick
      lamp.material.color.lerpColors(off, on, volume)
      notes.forEach((note, i) => {
        const u = (t * 0.28 + i / 3) % 1
        note.visible = volume > 0.02
        note.position.set(0.12 * Math.sin(u * 5 + i * 2.1) + (i - 1) * 0.09, 0.56 + u * 0.72, 0)
        note.scale.setScalar(0.19 + 0.05 * u)
        note.material.rotation = 0.25 * Math.sin(u * 6 + i)
        note.material.opacity = volume * Math.sin(Math.PI * u)
      })
      if (erase) length = follow(length, 0, 7, dt)
      else length += typing * dt * 0.13
      if (length > 0.94) erase = true
      if (length < 0.06) erase = false
      // Whole characters at a time
      const shown = Math.max(0.02, Math.round(length * 34) / 34)
      code.scale.x = shown
      code.position.x = left + shown / 2
      caret.position.x = left + shown + 0.03
      caret.visible = typing > 0.3 || Math.sin(t * 5) > 0
      steam.forEach((puff, i) => {
        const u = (t * 0.27 + i / 3) % 1
        puff.position.set(-1.16 + 0.045 * Math.sin(u * 6 + i * 2), deskY + 0.32 + u * 0.46, 0.5)
        puff.scale.setScalar(0.11 + u * 0.17)
        puff.material.opacity = 0.5 * Math.sin(Math.PI * u)
      })
    },
  }
}
// Office chair. The seat turns on its column above a rolling base.
export function chair(parent) {
  const base = group(parent)
  const metal = '#8c96a6'
  for (let i = 0; i < 5; i++) {
    const arm = group(base)
    arm.rotation.y = 0.3 + (i * Math.PI * 2) / 5
    line(arm, metal, [[0, 0.3, 0], [0, 0.27, 0.25], [0, 0.225, 0.5]], 0.04)
    pill(arm, ink, -0.035, 0.155, 0.5, 0.066, 0.066, 0.045, 20).rotation.z = Math.PI / 2
    pill(arm, ink, 0.035, 0.155, 0.5, 0.066, 0.066, 0.045, 20).rotation.z = Math.PI / 2
  }
  pill(base, metal, 0, 0.34, 0, 0.07, 0.09, 0.18)
  pill(base, '#c8d0dc', 0, 0.58, 0, 0.042, 0.042, 0.5)
  fuse(base)
  fuse(base, [...base.children].flatMap((o) => (o.isGroup ? o.children : o)))
  const seat = group(base)
  box(seat, ink, 0, 0.83, 0, 0.5, 0.06, 0.5, 0.025)
  box(seat, snow, 0, 0.94, -0.06, 1.16, 0.17, 1.08, 0.083)
  box(seat, '#e2ecfb', 0, 1.02, -0.08, 1.0, 0.05, 0.9, 0.024)
  line(seat, ink, [[0, 0.84, 0.2], [0, 0.86, 0.52], [0, 1.05, 0.64], [0, 1.4, 0.62]], 0.045)
  const back = group(seat, 0, 1.52, 0.53)
  back.rotation.x = 0.09
  flatPlate(back, snow, 0, 0, 0, 1.08, 0.86, 0.12, 0.24)
  flatPlate(back, '#e2ecfb', 0, 0, 0.066, 0.86, 0.64, 0.02, 0.18)
  box(back, '#1457e0', 0, 0.29, 0.08, 0.2, 0.055, 0.012, 0.005)
  fuse(back)
  fuse(seat)
  return { base, seat }
}
