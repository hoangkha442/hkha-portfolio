import * as T from 'three'
import { clamp, glide, follow } from '../motion'
import { group, box, texture, shade, mix } from './shapes'

const REST = new T.Vector3(1.02, 1.832, 0.7) // on the desk
const LENGTH = 7.4 // seconds from the buzz until he types again
const axisX = new T.Vector3(1, 0, 0),
  axisY = new T.Vector3(0, 1, 0)

function drawChat(ctx, w, h) {
  ctx.fillStyle = '#e8f2ff'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#1457e0'
  ctx.fillRect(0, 0, w, 58)
  ctx.fillStyle = '#ffc53d'
  ctx.beginPath()
  ctx.arc(34, 32, 15, 0, 7)
  ctx.fill()
  const bubble = (x, y, bw, bh, c) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.roundRect(x, y, bw, bh, 16)
    ctx.fill()
  }
  bubble(14, 80, 126, 44, '#fff')
  bubble(14, 134, 92, 44, '#fff')
  bubble(76, 194, 102, 44, '#86dcff')
  bubble(14, 254, 138, 62, '#ffc53d')
}
function drawBubble(ctx, w) {
  ctx.fillStyle = '#1457e0'
  ctx.beginPath()
  ctx.roundRect(14, 40, 196, 128, 46)
  ctx.moveTo(62, 158)
  ctx.lineTo(56, 214)
  ctx.lineTo(116, 158)
  ctx.fill()
  ctx.fillStyle = '#eff5fd'
  for (const x of [66, 112, 158]) {
    ctx.beginPath()
    ctx.arc(x, 105, 13, 0, 7)
    ctx.fill()
  }
  ctx.fillStyle = '#ffc53d'
  ctx.beginPath()
  ctx.arc(w - 48, 44, 34, 0, 7)
  ctx.fill()
}

// Now and then a message arrives: the phone buzzes, he picks it up, reads and puts it back.
// If the page is scrolled while he holds it, the phone goes into his pocket.
export function makePhone(room, scene) {
  const phone = group(scene)
  phone.position.copy(REST)
  box(phone, '#1b2435', 0, 0, 0, 0.29, 0.036, 0.53, 0.017)
  const face = group(phone, 0, 0.0195, 0)
  face.rotation.y = Math.PI
  const dark = new T.MeshBasicMaterial({ color: '#2f3d58' })
  const lit = new T.MeshBasicMaterial({ map: texture(192, 368, drawChat) })
  const screen = new T.Mesh(new T.PlaneGeometry(0.255, 0.49), lit)
  screen.rotation.x = -Math.PI / 2
  face.add(screen)
  const shadow = shade(room, REST.x, 1.824, REST.z + 0.01, 0.62, 0.86, 0.4)
  const bubble = new T.Sprite(
    new T.SpriteMaterial({ map: texture(256, 224, drawBubble), transparent: true, depthTest: false }),
  )
  bubble.center.set(0.24, 0)
  scene.add(bubble)

  let wait = 3.6,
    clock = -1,
    back = 0,
    calm = 1,
    pocket = 0,
    pocketed = false
  const flat = new T.Quaternion().setFromAxisAngle(axisY, Math.PI - 0.16),
    held = new T.Quaternion(),
    tilt = new T.Quaternion(),
    away = new T.Vector3()
  // `hand` is where the right hand has to be, `reach` how much it follows.
  const out = { hand: new T.Vector3(), reach: 0, look: 0, reading: 0 }

  function update({ dt, t, pose, atDesk, unseen, still }) {
    let hold = 0,
      buzz = 0,
      pop = 0,
      wanted = 0
    if (unseen || still) {
      clock = -1
      pocketed = false
      pocket = back = 0
      calm = 1
      wait = Math.max(wait, 2.5)
    } else if (pocketed) {
      hold = 1
      if (atDesk) {
        // Back at the desk: take it out again and put it down.
        back += dt
        wanted = glide(0.5, 1, back)
        pocket = 1 - glide(1, 1.7, back)
        if (back > 1.75) {
          pocketed = false
          clock = 5.35
          calm = 1
        }
      } else {
        back = 0
        pocket = follow(pocket, 1, 6.5, dt)
        wanted = 1 - glide(0.8, 0.98, pocket)
      }
    } else if (clock < 0) {
      if (atDesk) wait -= dt
      if (wait < 0) {
        clock = 0
        calm = 1
      }
    } else {
      clock += dt
      hold = glide(1.25, 2.05, clock) * (1 - glide(5.6, 6.4, clock))
      wanted = glide(0.65, 1.2, clock) * (1 - glide(6.4, 7.1, clock))
      buzz = clock < 0.42 || (clock > 0.62 && clock < 1.04) ? 1 : 0
      pop = clamp(clock / 0.32) * (1 - glide(1.25, 1.55, clock))
      if (!atDesk && hold > 0.04) {
        pocketed = true
        back = 0
      } else calm = follow(calm, atDesk ? 1 : 0, 8, dt)
      if (clock > LENGTH) {
        clock = -1
        wait = 10 + 6 * Math.abs(Math.sin(t))
      }
    }
    out.reach = follow(out.reach, wanted * calm, 16, dt)
    out.look = out.reach * 0.8 + calm * 0.2 * glide(0.25, 0.6, clock) * (1 - glide(6, 6.6, clock))
    out.reading = hold * (1 - pocket) * out.reach

    // In front of the chest, turned to his face.
    const sin = Math.sin(pose.yaw),
      cos = Math.cos(pose.yaw)
    const place = (v, side, up, ahead) =>
      v.set(pose.x + cos * side + sin * ahead, pose.pelvis + up, pose.z - sin * side + cos * ahead)
    place(phone.position, -0.44, 0.86 + 0.012 * Math.sin(t * 1.9), 0.74)
    place(away, -0.47, 0.02, 0.1)
    phone.position.lerp(away, pocket)
    phone.position.lerp(REST, 1 - hold)
    phone.position.y += 0.16 * Math.sin(Math.PI * hold) * (1 - pocket)
    held.setFromAxisAngle(axisY, pose.yaw + 0.3)
    held.multiply(tilt.setFromAxisAngle(axisX, mix(-0.92, 1.5, pocket)))
    phone.quaternion.copy(flat).slerp(held, hold)
    if (buzz) phone.rotateY(0.05 * Math.sin(t * 70))
    phone.visible = !unseen && (!pocketed || pocket < 0.93)
    screen.material = clock >= 0 && clock < 6.6 && !pocketed ? lit : dark
    shadow.material.opacity = 0.4 * (1 - hold)
    // Fingers close over it on the desk and hold it from below in the air.
    out.hand.set(0.05 * (1 - hold), mix(0.13, -0.1, hold), mix(-0.1, -0.13, hold))
    out.hand.applyQuaternion(phone.quaternion).add(phone.position)

    bubble.visible = pop > 0.01 && calm > 0.2 && !unseen
    const size = 0.62 * calm * (pop + 0.34 * Math.sin(Math.PI * pop) * (clock < 0.4 ? 1 : 0))
    bubble.scale.set(size * 1.14, size, 1)
    bubble.position.set(REST.x, REST.y + 0.2 + 0.03 * Math.sin(t * 3), REST.z)
    return out
  }
  return {
    update,
    // Put the bubble and the lit screen in view once, so they are ready before the first message.
    warm() {
      bubble.visible = true
      bubble.scale.set(0.5, 0.5, 1)
    },
  }
}
