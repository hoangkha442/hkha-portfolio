import * as T from 'three'
import { studio, shade, fuse, mix, ease } from './shapes'
import { makeRoom, liveDesk, chair } from './room'
import { makeAvatar } from './avatar'
import { makeLab, mailRoom } from './stages'
import { makeMoves, LIFT } from './moves'
import { makePhone } from './phone'
import { makeErrand, blank, copyPose, mixPose } from './errand'
import { makeLanyard } from './lanyard'
import { glide, follow, hill } from '../motion'

// The room never moves, so its meshes are joined once.
function bake(scene) {
  const still = []
  scene.traverse((m) => m.isMesh && !m.material.transparent && still.push(m))
  fuse(scene, still)
}

// The corners of everything solid in the room, with the rug apart. Used to frame the first scene.
function outline(room) {
  const solid = [],
    rug = []
  room.updateMatrixWorld(true)
  room.traverse((m) => {
    if (!m.isMesh || m.material.transparent) return
    m.geometry.computeBoundingBox()
    const { min, max } = m.geometry.boundingBox
    for (let i = 0; i < 8; i++)
      (m.parent.name === 'rug' ? rug : solid).push(
        new T.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(m.matrixWorld),
      )
  })
  return { solid, rug }
}

// Clears everything below the domed edge and marks it in the stencil buffer.
function makeEraser() {
  const columns = 64,
    points = [],
    index = []
  for (let i = 0; i <= columns; i++) {
    points.push(i / columns, 0, 0, i / columns, 1, 0)
    if (i < columns) index.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setIndex(index)
  const material = new T.ShaderMaterial({
    uniforms: { rise: { value: 0 }, dome: { value: 0 } },
    vertexShader: `uniform float rise,dome; void main(){
      float top=rise+dome*4.*position.x*(1.-position.x);
      gl_Position=vec4(position.x*2.-1.,mix(-1.,top*2.-1.,position.y),0.,1.);}`,
    fragmentShader: `void main(){gl_FragColor=vec4(0.);}`,
    blending: T.NoBlending,
    side: T.DoubleSide,
    depthTest: false,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: 1,
    stencilZPass: T.ReplaceStencilOp,
  })
  const quad = new T.Mesh(geo, material)
  quad.frustumCulled = false
  const scene = new T.Scene()
  scene.add(quad)
  // A line of light along the edge, glowing upwards into the room
  const edge = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: material.uniforms,
      vertexShader: `uniform float rise,dome; varying float v; void main(){
        v=position.y;
        float top=rise+dome*4.*position.x*(1.-position.x);
        gl_Position=vec4(position.x*2.-1.,(top-.006+v*.2)*2.-1.,0.,1.);}`,
      fragmentShader: `varying float v; void main(){
        float a=.42*pow(1.-v,3.)+(1.-smoothstep(.024,.036,v));
        gl_FragColor=vec4(mix(vec3(.12,.45,1.),vec3(.6,.9,1.),step(v,.036)),a);}`,
      transparent: true,
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
    }),
  )
  edge.frustumCulled = false
  edge.renderOrder = 1
  scene.add(edge)
  return { scene, uniforms: material.uniforms }
}

export function createWorld(stage, figure, cue) {
  const canvas = stage.querySelector('#webgl')
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    stencil: true,
    powerPreference: 'low-power',
  })
  renderer.autoClear = false
  const ground = new T.Color(
    getComputedStyle(document.documentElement).getPropertyValue('--paper').trim(),
  )
  const scene = studio(),
    room = makeRoom(),
    camera = new T.PerspectiveCamera(34, 1, 0.1, 70)
  const extent = outline(room)
  bake(room)
  const chairShade = shade(room, 0, 0.108, 1.86, 2.5, 2.1, 0.36, 0x0b2150)
  const footShade = shade(room, 0, 0.112, 1.8, 1.9, 1.5, 0.3, 0x0b2150)
  const desk = liveDesk(room)
  const seat = chair(scene)
  const avatar = makeAvatar(scene, figure)
  const phone = makePhone(room, scene)
  const { lab, update: animateLab } = makeLab(scene)
  const { mail: post, update: animatePost } = mailRoom(scene)
  const eraser = makeEraser()
  const moves = makeMoves()
  const errand = makeErrand(room, scene, moves, figure.marks.shoulder, cue)
  const lanyard = makeLanyard(room, scene, avatar, cue)
  const home = moves.home
  // The stage stands on the same floor as the room, so he walks across and steps up.
  lab.position.set(home.x, LIFT, home.z)
  const floorShade = shade(scene, 0, 0.012, 0, 1.9, 1.5, 0.5, 0x020c26)
  const masked = new Set()
  lab.traverse((m) => m.material && masked.add(m.material))
  masked.add(floorShade.material)
  masked.forEach((m) => {
    m.stencilWrite = true
    m.stencilRef = 1
  })

  let width,
    height,
    tall, // of the canvas, which goes on behind the address bar of a phone
    mobile,
    short = 0,
    awake = 0, // seconds since he opened his eyes
    view = { radius: 12, x: 0.68, y: 0.58 }, // of the first scene
    lastP = 0,
    lively = 0,
    working = false,
    handing = 0, // seconds left of the change between scrolling and going to work
    glance = 0,
    density = 1
  // Where each hand can be, in world space. Right hand first, like in the avatar.
  const spots = [-1, 1].map((s) => ({
    keys: { at: new T.Vector3(), weight: 0 },
    mouse: { at: new T.Vector3(), weight: 0, arc: 0.06 },
    edge: { at: new T.Vector3(0.016 - s * 0.6, 1.93, 0.99), weight: 0, arc: 0.08 },
    thigh: { at: new T.Vector3(), weight: 0, arc: 0.05 },
    phone: { at: new T.Vector3(), weight: 0, arc: 0.1 },
    paper: { at: new T.Vector3(), weight: 0 },
  }))
  const latest = blank(),
    before = blank(),
    between = blank()
  const hands = spots.map((h, i) => [...Object.values(h), ...Object.values(lanyard.layers[i])])
  function placeHands(pose, t, dt, held, sound, free) {
    // Typing comes in bursts. Now and then the right hand goes to the mouse.
    const burst = ease(-0.35, 0.3, Math.sin(t * 0.9) + 0.5 * Math.sin(t * 2.3))
    const atMouse = ease(0.55, 0.85, Math.sin(t * 0.37 + 4.2)) * pose.typing * (1 - held.reach)
    const taps = [
      pose.typing * burst * (1 - atMouse) * (1 - held.reach) * free[0],
      pose.typing * burst * (1 - 0.8 * atMouse) * (1 - held.reach) * free[1],
    ]
    desk.mouse.position.x = 0.7 + 0.06 * atMouse * Math.sin(t * 1.7)
    desk.mouse.position.z = 0.56 + 0.045 * atMouse * Math.sin(t * 2.3 + 1)
    desk.update(t, dt, (taps[0] + taps[1]) / 2, sound)
    const sin = Math.sin(pose.yaw),
      cos = Math.cos(pose.yaw)
    ;[-1, 1].forEach((s, i) => {
      const h = spots[i],
        right = i === 0
      h.keys.weight = pose.typing
      h.keys.at.set(
        -0.13 - s * 0.29 + 0.07 * taps[i] * Math.sin(t * 1.9 + s),
        2.01 + 0.022 * taps[i] * Math.sin(t * 15 + s * 1.3),
        0.68 + 0.02 * taps[i] * Math.sin(t * 2.7 + s),
      )
      h.mouse.weight = right ? atMouse : 0
      h.mouse.at.set(desk.mouse.position.x, 2.0, desk.mouse.position.z + 0.11)
      h.edge.weight = pose.edge
      h.thigh.weight = pose.thighs
      h.thigh.at.set(
        pose.x + cos * s * 0.27 + sin * 0.6,
        pose.pelvis + 0.27,
        pose.z - sin * s * 0.27 + cos * 0.6,
      )
      h.phone.weight = right ? held.reach : 0
      h.phone.at.copy(held.hand)
      h.paper.weight = pose.grab?.[i].weight ?? 0
      if (pose.grab) h.paper.at.copy(pose.grab[i].at)
    })
    return taps
  }
  function frame(radius, yaw, tilt, tx, ty, tz, x, y) {
    camera.position.setFromSphericalCoords(radius, Math.PI / 2 - tilt, yaw)
    camera.position.x += tx
    camera.position.y += ty
    camera.position.z += tz
    camera.lookAt(tx, ty, tz)
    camera.setViewOffset(width, height, (0.5 - x) * width, (0.5 - y) * height, width, tall)
  }
  // The closest view of the room that shows all of it on any screen. `free` is the part of the
  // page beside or below the name. Only the rug may reach under the name and a little over the edge.
  const YAW = 0.51,
    TILT = 0.328,
    AIM = new T.Vector3(0, 2.228, 0.61)
  function fitRoom(free) {
    const back = new T.Vector3().setFromSphericalCoords(1, Math.PI / 2 - TILT, YAW),
      right = new T.Vector3(Math.cos(YAW), 0, -Math.sin(YAW)),
      up = new T.Vector3().crossVectors(back, right),
      zoom = height / 2 / Math.tan((camera.fov * Math.PI) / 360),
      from = new T.Vector3()
    const bounds = (points, radius) => {
      const b = [Infinity, -Infinity, Infinity, -Infinity]
      for (const point of points) {
        from.subVectors(point, AIM)
        const k = zoom / (radius - from.dot(back)),
          x = from.dot(right) * k,
          y = -from.dot(up) * k
        b[0] = Math.min(b[0], x)
        b[1] = Math.max(b[1], x)
        b[2] = Math.min(b[2], y)
        b[3] = Math.max(b[3], y)
      }
      return b
    }
    // Where the aim point may lie on the page: [least, most] across and down
    const room = (radius) => {
      const s = bounds(extent.solid, radius),
        c = bounds(extent.rug, radius)
      return [
        [Math.max(free.left - s[0], width * (mobile ? -0.17 : 0.015) - c[0]), Math.min(free.right - s[1], width * 0.99 - c[1])],
        [free.top - s[2], Math.min(free.bottom - s[3], height * (mobile ? 0.98 : 1.1) - c[3])],
      ]
    }
    let near = 10.6,
      far = 90
    for (let i = 0; i < 24; i++) {
      const radius = (near + far) / 2
      if (room(radius).every(([least, most]) => least <= most)) far = radius
      else near = radius
    }
    const [x, y] = room(far).map(([least, most], down) => mix(least, most, mobile && down ? 0.38 : 0.5))
    view = { radius: far, x: x / width, y: y / height }
  }
  function heroCamera(p, intro, mx, my) {
    const turn = glide(0.06, 0.94, p),
      free = 1 - turn
    frame(
      mix(view.radius, mobile ? 15.7 : 11.64, turn) * (1 + 0.09 * (1 - intro)),
      YAW * free + 0.2 * (1 - intro) + mx * 0.022 * free,
      mix(TILT, 0.247, turn) - my * 0.012 * free,
      home.x * turn,
      mix(AIM.y, 2.079 + LIFT, turn),
      mix(AIM.z, home.z, turn),
      mix(view.x, 0.5, turn),
      mix(view.y, mobile ? 0.38 : 0.515, turn),
    )
  }
  function resize(w, h, isMobile, free, canvasHeight = h) {
    width = w
    height = h
    tall = canvasHeight
    mobile = isMobile
    // On short phones he stands further away, clear of the address above him.
    short = Math.min(1, Math.max(0, (880 - h) / 180))
    if (free) fitRoom(free)
    fill()
  }
  function fill() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 2 : 1.5) * density)
    renderer.setSize(width, tall, false)
  }
  function stretch(canvasHeight) {
    tall = canvasHeight
    fill()
  }
  // Trade sharpness for a steady frame rate on slow graphics chips.
  function lighten() {
    if (density < 0.7) return false
    density *= 0.8
    fill()
    return true
  }
  function sharpen() {
    density = 1
    fill()
  }
  function drawRoom(p) {
    renderer.setClearColor(ground, 1)
    renderer.clear()
    renderer.render(room, camera)
    renderer.clearDepth()
    const { rise, dome } = hill(p)
    eraser.uniforms.rise.value = rise
    eraser.uniforms.dome.value = dome
    if (rise > 0) renderer.render(eraser.scene, camera)
  }
  function render({ p, work, progress, contact, wake, t, dt, mx, my, intro, still, sound }) {
    const actor = avatar.root,
      up = work?.seat ?? p,
      walk = work?.walk ?? p
    const inRoom = !contact && p < 0.975
    lab.visible = !contact && p > 0.4
    post.visible = contact
    seat.base.visible = inRoom
    masked.forEach((m) => (m.stencilFunc = inRoom ? T.EqualStencilFunc : T.AlwaysStencilFunc))
    if (!inRoom && errand.busy) errand.reset()
    if (contact) {
      floorShade.visible = false
      frame(
        mobile ? 18.8 + 3.2 * short : 11.83,
        0.134 + mx * 0.02,
        0.198,
        0,
        2.046,
        0,
        mobile ? 0.434 : 0.514,
        mobile ? 0.727 + 0.038 * short : 0.56,
      )
      animatePost(t)
      actor.position.set(0, 0.002, 0)
      actor.scale.setScalar(1)
      actor.rotation.y = 0.172
      phone.update({ dt, t, pose: moves.at(1, 0), unseen: true })
      // He wakes up, waves hello and then puts his hands behind his back.
      awake = wake > 0.05 ? awake + dt : 0
      const greet = still ? 0 : wake * ease(0.35, 1.05, awake) * (1 - ease(3.4, 4.2, awake)),
        rest = still ? 1 : wake * ease(3.7, 4.7, awake)
      avatar.update({ t, mx, my, rest, greet, sleep: 1 - wake })
      lanyard.update(dt, t, avatar.palms, actor.rotation.y, { away: true, still })
      working = false
      handing = 0
    } else {
      heroCamera(p, intro, mx, my)
      // Feet lift only while the page is moving. When it stops, they come down.
      const wanted = still ? 0 : Math.min(1, (Math.abs(up + walk - lastP) / 2 / Math.max(dt, 0.004)) * 9)
      lively = follow(lively, wanted, wanted > lively ? 14 : 5, dt)
      const scrolled = () => moves.at(up, lively, walk)
      let pose = (inRoom && errand.pose(p, dt, scrolled)) || scrolled()
      // He never jumps when the page takes over from the scrollbar or gives it back.
      if (working !== !!work) {
        working = !!work
        handing = p > 0.0015 && inRoom ? 0.6 : 0
        copyPose(before, latest)
      }
      if (handing > 0) {
        handing -= dt
        mixPose(between, before, pose, glide(0, 1, 1 - handing / 0.6))
        pose = between
      }
      copyPose(latest, pose)
      const calm = !work && !errand.busy && p < 0.012
      const tie = lanyard.act(work ? work.t : null, dt, { seated: calm && intro > 0.95, sit: pose.sit, still })
      actor.position.set(pose.x, pose.floor, pose.z)
      actor.scale.setScalar(pose.scale)
      actor.rotation.y = pose.yaw
      const held = phone.update({
        dt,
        t,
        pose,
        atDesk: p < 0.012 && intro > 0.95 && !errand.busy && !work && lanyard.ready,
        unseen: !inRoom || p > 0.9,
        still,
      })
      const tap = placeHands(pose, t, dt, held, sound, tie.free)
      glance = follow(glance, calm && lanyard.called ? 1 : 0, 6, dt)
      const scan = mix(-0.219, 4.822, progress)
      // At work his eyes wander between the screens.
      const screens = pose.typing * (1 - held.look) * 0.17 * Math.tanh(3 * Math.sin(t * 0.33 + 0.4))
      avatar.update({
        t,
        mx: mx * (1 - held.look),
        my: my * (1 - held.look),
        scan: scan + pose.floor,
        pelvis: (pose.pelvis - pose.floor) / pose.scale - tie.dip,
        sit: pose.sit,
        swing: pose.swing,
        sway: pose.sway + tie.sway,
        walking: pose.walking,
        lean: pose.lean + tie.lean + 0.05 * held.reach * (1 - held.reading),
        twist: pose.twist + tie.twist - 0.12 * held.reach - 0.1 * glance,
        look: pose.look + tie.look + screens * (1 - glance) - 0.5 * held.look - 0.62 * glance,
        tilt: tie.tilt + 0.05 * glance,
        lift: held.look + (pose.brow ?? 0) + tie.brow + glance,
        nod: (pose.nod ?? 0) + tie.nod + 0.2 * held.look + 0.05 * held.reading * Math.sin(t * 2.6),
        feet: pose.feet,
        hands,
        tap,
        raise: tie.raise,
      })
      lanyard.update(dt, t, avatar.palms, pose.yaw, { swing: pose.swing, still })
      if (inRoom) errand.follow(dt, t, avatar.palms[0])
      seat.base.position.set(pose.chair.x, -0.012 * pose.chair.press, pose.chair.z)
      seat.seat.position.y = -0.03 * pose.chair.press
      seat.seat.rotation.y = pose.chair.yaw
      // Once he is clear of the chair it belongs to the room.
      const parked = p > 0.47
      if (parked !== (seat.base.parent === room)) (parked ? room : scene).add(seat.base)
      chairShade.position.set(pose.chair.x, 0.108, pose.chair.z)
      footShade.position.set(pose.x, 0.112, pose.z + 0.05)
      footShade.material.opacity = (0.3 + 0.12 * (1 - pose.sit)) * (pose.shadow ?? 1)
      const onStage = pose.floor / LIFT
      floorShade.visible = p > 0.4 && onStage < 1
      floorShade.position.set(pose.x, 0.012, pose.z)
      floorShade.material.opacity = 0.5 * (1 - onStage)
      animateLab(t, scan)
    }
    lastP = up + walk
    if (inRoom) drawRoom(p)
    else {
      renderer.setClearColor(0, 0)
      renderer.clear()
    }
    renderer.render(scene, camera)
  }
  // Where the speaker is on the page, for the button that lies over it.
  const corner = new T.Vector3()
  function speaker() {
    corner.copy(desk.speaker).project(camera)
    return { x: (corner.x * 0.5 + 0.5) * width, y: (0.5 - corner.y * 0.5) * tall }
  }
  // The part of the page he covers while he sits at the desk
  function him() {
    const box = [Infinity, -Infinity, Infinity, -Infinity]
    for (const [x, y] of [[-0.62, 1.5], [0.62, 1.5], [0, 2.27], [0, -0.35]]) {
      // Across is measured along the screen, whichever way he sits.
      corner.set(0, y, 0)
      avatar.chest.localToWorld(corner)
      corner.x += x * Math.cos(YAW)
      corner.z -= x * Math.sin(YAW)
      corner.project(camera)
      box[0] = Math.min(box[0], corner.x)
      box[1] = Math.max(box[1], corner.x)
      box[2] = Math.min(box[2], corner.y)
      box[3] = Math.max(box[3], corner.y)
    }
    return { x: (box[0] * 0.5 + 0.5) * width, y: (0.5 - box[3] * 0.5) * tall, width: ((box[1] - box[0]) / 2) * width, height: ((box[3] - box[2]) / 2) * tall }
  }
  // Where the pinned notes are on the page, for the buttons that lie over them.
  function notes() {
    return errand.cards.map(({ home, mode }) => {
      corner.copy(home).project(camera)
      const x = (corner.x * 0.5 + 0.5) * width,
        y = (0.5 - corner.y * 0.5) * tall
      corner.copy(home)
      corner.y -= 0.6
      corner.project(camera)
      return { x, y, size: (0.5 - corner.y * 0.5) * tall - y, pinned: mode === 'pinned' }
    })
  }
  // Draw every scene once behind the loader, so none of them stalls the first scroll.
  // `rest` is called in between with the share that is done.
  async function warm(rest) {
    const idle = { progress: 0.5, wake: 0, t: 0, dt: 0.016, mx: 0, my: 0, intro: 1, still: true }
    render({ ...idle, p: 0 })
    await rest(0.4)
    phone.warm()
    renderer.render(scene, camera)
    render({ ...idle, p: 0.6 })
    await rest(0.7)
    render({ ...idle, p: 1 })
    lanyard.wear()
    await rest(0.85)
    render({ ...idle, p: 1, contact: true })
    lanyard.reset()
    lastP = 0
  }
  return { resize, stretch, render, lighten, sharpen, warm, speaker, notes, him, errand, badge: lanyard, label: lanyard.label }
}
