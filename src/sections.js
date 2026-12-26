// Everything that moves in the page between the hologram and the contact scene.
import { demos } from './demos'
import { clamp, follow } from './motion'

export function makeSections({ words, still, scrollTo }) {
  const $ = (q) => document.querySelector(q),
    all = (q) => [...document.querySelectorAll(q)]
  const topOf = (e) => e.getBoundingClientRect().top + scrollY

  // ---- Skills: scrolling opens the tower one layer at a time ----
  const stack = $('.stack'),
    layers = all('.layers li'),
    slabs = all('.slab')
  let stackTop = 0,
    stackRoom = 0,
    layer = -1
  function openLayer(next) {
    if (next === layer) return
    layer = next
    layers.forEach((li, i) => {
      li.classList.toggle('on', i === next)
      li.firstElementChild.setAttribute('aria-pressed', String(i === next))
    })
    slabs.forEach((slab, i) => {
      slab.classList.toggle('on', i === next)
      slab.classList.toggle('lifted', i < next)
    })
  }
  openLayer(0)
  layers.forEach((li, i) =>
    li.firstElementChild.addEventListener('click', () => {
      if (stackRoom > 40) scrollTo(stackTop + ((i + 0.5) / layers.length) * stackRoom)
      else openLayer(i)
    }),
  )

  // ---- Projects ----
  // The cards lie on top of each other. With the keyboard, bring the right one forward.
  const cards = all('.project')
  cards.forEach((card, i) =>
    card.addEventListener('focusin', (e) => {
      if (!e.target.matches(':focus-visible') || getComputedStyle(card).position !== 'sticky') return
      const gap = parseFloat(getComputedStyle(card.parentElement).rowGap)
      const above = cards.slice(0, i).reduce((sum, c) => sum + c.offsetHeight + gap, 0)
      scrollTo(topOf(card.parentElement) + above - parseFloat(getComputedStyle(card).top))
    }),
  )
  const seen = new WeakSet()
  const watch = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        target.classList.toggle('near', isIntersecting)
        if (!isIntersecting || seen.has(target)) continue
        seen.add(target)
        target.piece?.play()
      }
    },
    { threshold: 0.45 },
  )
  function mount(root, lang) {
    for (const box of root.querySelectorAll('[data-demo]')) {
      const name = box.dataset.demo
      box.piece = demos[name]?.(box, words(lang).ui.demo[name], still)
      // Whoever is already trying it out does not need to be shown.
      box.addEventListener('input', () => seen.add(box), { once: true })
      watch.observe(box)
    }
  }

  // ---- Education: the research areas on a turning globe of points ----
  const globe = $('.globe'),
    canvas = globe.querySelector('canvas'),
    pen = canvas.getContext('2d'),
    names = [...globe.querySelectorAll('span')]
  const COUNT = 190,
    dots = Array.from({ length: COUNT }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / COUNT,
        r = Math.sqrt(1 - y * y),
        a = i * 2.39996
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }),
    links = []
  dots.forEach((a, i) => {
    for (let j = i + 1; j < COUNT; j++) {
      const b = dots[j]
      if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.29) links.push([i, j])
    }
  })
  const hubs = names.map((_, i) => {
    const a = (i / names.length) * Math.PI * 2,
      y = [0.62, 0, -0.62][i % 3],
      r = Math.sqrt(1 - y * y)
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  })
  let size = 0,
    wide = 0,
    high = 0,
    lean = 0
  function sizeGlobe() {
    const ratio = Math.min(devicePixelRatio || 1, 2)
    wide = globe.clientWidth
    high = globe.clientHeight
    size = Math.min(wide * 0.36, high * 0.42)
    canvas.width = wide * ratio
    canvas.height = high * ratio
    pen.setTransform(ratio, 0, 0, ratio, (wide / 2) * ratio, (high / 2) * ratio)
  }
  function drawGlobe(t) {
    const turn = t * 0.16 + lean,
      sin = Math.sin(turn),
      cos = Math.cos(turn)
    const place = ([x, y, z], k = 1) => {
      const u = x * cos + z * sin,
        w = z * cos - x * sin,
        v = -y * 0.99 - w * 0.14,
        depth = w * 0.99 - y * 0.14,
        near = (size * k * 3.4) / (3.4 - depth)
      return [u * near, v * near, depth]
    }
    pen.clearRect(-wide / 2, -high / 2, wide, high)
    const at = dots.map((d) => place(d))
    // Two passes, so that the far side stays faint.
    for (const front of [false, true]) {
      pen.strokeStyle = front ? '#1457e075' : '#1457e024'
      pen.beginPath()
      for (const [i, j] of links) {
        if (at[i][2] + at[j][2] > 0 !== front) continue
        pen.moveTo(at[i][0], at[i][1])
        pen.lineTo(at[j][0], at[j][1])
      }
      pen.stroke()
      pen.fillStyle = front ? '#0d3fae' : '#1457e05c'
      for (const [x, y, z] of at) if (z > 0 === front) pen.fillRect(x - 1.2, y - 1.2, 2.4, 2.4)
    }
    const spots = hubs.map((h) => place(h, 1.03))
    // Light runs between the areas, above the surface.
    hubs.forEach((a, i) => {
      const b = hubs[(i + 1) % hubs.length]
      const arc = (u) => {
        const p = a.map((v, k) => v + (b[k] - v) * u),
          l = Math.hypot(...p)
        return place(p.map((v) => v / l), 1.03 + 0.2 * Math.sin(Math.PI * u))
      }
      pen.lineWidth = 1.6
      pen.strokeStyle = '#1457e080'
      pen.beginPath()
      for (let k = 0; k <= 26; k++) pen.lineTo(...arc(k / 26).slice(0, 2))
      pen.stroke()
      pen.lineWidth = 1
      const [x, y] = arc((t * 0.32 + i / hubs.length) % 1)
      pen.fillStyle = '#f08a00'
      pen.beginPath()
      pen.arc(x, y, 4, 0, 7)
      pen.fill()
    })
    spots.forEach(([x, y, z], i) => {
      pen.fillStyle = z > 0 ? '#0d1f3f' : '#7ea6ea'
      pen.beginPath()
      pen.arc(x, y, z > 0 ? 7 : 4.5, 0, 7)
      pen.fill()
      const half = names[i].offsetWidth / 2 + 4
      names[i].style.transform = `translate(${clamp(x, half - wide / 2, wide / 2 - half).toFixed(1)}px,${(y - 27).toFixed(1)}px) translate(-50%,-50%)`
      names[i].style.opacity = 0.72 + 0.28 * clamp(z * 2 + 0.5)
      names[i].style.zIndex = z > 0 ? 2 : 1
    })
  }
  let globeOn = false,
    globeTime = 2
  new IntersectionObserver(([e]) => (globeOn = e.isIntersecting)).observe(globe)
  globe.addEventListener('pointermove', (e) => {
    if (e.buttons || e.pointerType === 'mouse') lean += e.movementX * 0.006
  })

  // ---- Certificates: badges that hang from a rod and swing ----
  const rack = $('.certs'),
    hanging = all('.badge').map((badge, i) => ({ badge, angle: 0, speed: 0, side: i % 2 ? -1 : 1, pull: 0.7 + ((i * 7) % 5) * 0.13 }))
  let rackOn = false,
    lastY = scrollY
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !rackOn) hanging.forEach((h) => (h.speed += h.side * h.pull * 0.75))
    rackOn = e.isIntersecting
  }, { threshold: 0.2 }).observe(rack)
  if (!still)
    hanging.forEach((h) =>
      h.badge.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'mouse') h.speed -= clamp(e.movementX, -30, 30) * 0.012
      }),
    )
  function swing(dt) {
    const moved = clamp(scrollY - lastY, -60, 60)
    lastY = scrollY
    if (!rackOn) return
    for (const h of hanging) {
      h.speed += moved * 0.0024 * h.side * h.pull
      // A damped pendulum. Longer straps swing more slowly.
      h.speed += (-(19 + 9 * h.pull) * h.angle - 1.15 * h.speed) * dt
      h.angle = clamp(h.angle + h.speed * dt, -0.2, 0.2)
      h.badge.style.rotate = h.angle.toFixed(4) + 'rad'
    }
  }

  // Diagrams only run while they can be seen.
  const awake = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('near', e.isIntersecting)))
  all('.job').forEach((e) => awake.observe(e))

  // The rail at the side: how far the reader is, with a stop for every section
  const rail = $('.rail'),
    stops = [...rail.querySelectorAll('a')]
  let tops = [],
    railHeight = 0,
    wanted = 0, // where the line should be, and where it is
    reached = -1
  function moveRail(dt) {
    if (reached === wanted) return
    reached = still || reached < 0 ? wanted : follow(reached, wanted, 6, dt)
    if (Math.abs(reached - wanted) < 0.0002) reached = wanted
    rail.style.setProperty('--read', reached.toFixed(4))
    rail.style.setProperty('--head', (reached * railHeight).toFixed(2) + 'px')
    stops.forEach((a, k) => a.classList.toggle('past', k / (stops.length - 1) <= reached + 0.004))
  }
  return {
    mount,
    measure(h) {
      stackTop = topOf(stack)
      stackRoom = stack.offsetHeight - h
      tops = stops.map((a) => topOf($(a.hash)))
      railHeight = rail.clientHeight
      reached = -1
      sizeGlobe()
      drawGlobe(globeTime)
    },
    layout(y, h) {
      if (stackRoom > 40 && y > stackTop - h) openLayer(Math.floor(clamp((y - stackTop) / stackRoom, 0, 0.999) * layers.length))
      // The stops are evenly spaced, and the line reaches each one as its section begins.
      const at = y + h * 0.39,
        i = tops.findLastIndex((top) => top <= at),
        last = tops.length - 1
      wanted = i < 0 ? 0 : i >= last ? 1 : (i + (at - tops[i]) / (tops[i + 1] - tops[i])) / last
      rail.classList.toggle('shown', y > tops[0] - h * 0.3 && y < tops[last] + h * 0.12)
      stops.forEach((a, k) => a.classList.toggle('here', k === Math.max(0, i)))
    },
    frame(dt) {
      moveRail(dt)
      if (!still) swing(dt)
      if (!globeOn || still) return
      globeTime += dt
      drawGlobe(globeTime)
    },
  }
}
