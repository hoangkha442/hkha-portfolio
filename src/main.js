import '@fontsource-variable/unbounded'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource/space-mono/700.css'
import 'lenis/dist/lenis.css'
import './style.css'
import './sections.css'
import './responsive.css'
import { gsap } from 'gsap'
import Lenis from 'lenis'
import { mount, translate, projectPage } from './page'
import { content as words } from './profile'
import { makeMusic } from './music'
import { makeSounds } from './sounds'
import { makeSections } from './sections'
import { createWorld } from './three/world'
import { loadFigure } from './three/figure'
import { figure, loaded, breathe, finish } from './loading'
import { WALK, SCAN, WORK, toWork, clamp, glide, follow, hill } from './motion'

for (const part of ['styles', 'core', 'webgl', 'page']) loaded(part)
// Choices kept for the next visit. Storage can be blocked, which is fine.
const saved = {
  get(key) {
    try {
      return localStorage.getItem(key)
    } catch {}
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value)
    } catch {}
  },
}
// Language: a link with ?lang=vi or ?lang=en, then the last choice, then the browser.
let lang = [new URLSearchParams(location.search).get('lang'), saved.get('lang'), navigator.language?.slice(0, 2)].find(
  (l) => l === 'en' || l === 'vi',
)
lang ??= 'en'
mount(lang)
// The letters are there before the page is shown (no space in the sample: every alphabet has one), unless they take too long.
const letters = Promise.all(['--display', '--text', '--mono'].map((name) => document.fonts.load(`700 20px ${getComputedStyle(document.documentElement).getPropertyValue(name)}`, lang === 'vi' ? 'Khaế' : 'Kha'))).then(
  () => loaded('fonts'),
  () => {},
)
const $ = (q) => document.querySelector(q)
const stage = $('.stage'),
  header = $('header'),
  nav = $('nav'),
  menu = $('.menu'),
  dialog = $('dialog')
const story = $('.story'),
  hero = $('.hero'),
  content = $('.content'),
  contact = $('#contact')
const topOf = (element) => Math.round(element.getBoundingClientRect().top + window.scrollY)
const langButtons = [...document.querySelectorAll('[data-lang]')],
  musicButtons = [...document.querySelectorAll('[data-music]')],
  speaker = $('.speaker'),
  noteButtons = [...document.querySelectorAll('.note')],
  me = $('.me')
function markLanguage() {
  const { ui } = words(lang)
  document.documentElement.lang = lang
  document.title = ui.title
  $('meta[name=description]').content = ui.description
  langButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)))
}
markLanguage()
const navLinks = [...document.querySelectorAll('nav a')]
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const lenis = new Lenis({ lerp: 0.095, smoothWheel: !motion.matches, autoRaf: false })
const parts = makeSections({ words, still: motion.matches, scrollTo: (y) => glideTo(y) })
parts.mount(content, lang)
const badgeText = () => {
  const { firstLine, secondLine, badge } = words(lang).profile
  return [firstLine + ' ' + secondLine, badge]
}
let world
try {
  await breathe()
  const shapes = await loadFigure(figure)
  loaded('figure')
  await breathe()
  world = createWorld(stage, shapes, (name) => sounds.play(name))
  loaded('scene', 0.35)
  await breathe()
  world.label(...badgeText())
} catch (error) {
  console.error(error)
  document.documentElement.classList.add('fallback')
}
let w, h, tall, storyEnd, contactStart, mobile, sections
let active = -1,
  latestY = -1,
  shown = scrollY,
  snap = true,
  forceDraw = true
let targetX = 0,
  targetY = 0,
  mx = 0,
  my = 0,
  phase = 0,
  since = 0,
  awakeUntil = 0,
  wasContact = false
const intro = { v: motion.matches ? 1 : 0 }
// His way to work, started by pressing him
let trip = -1, // seconds since he left, or -1
  called = false
const stayHere = () => {
  trip = -1
  called = false
}

function measure() {
  parts.measure(h)
  contactStart = topOf(contact)
  // About shares its place with the opening scene. It starts once the walk is nearly done.
  sections = navLinks.map((a) => (a.hash === '#about' ? (SCAN[0] + 0.05) * h : topOf($(a.hash))))
  latestY = -1
}
// The address bar of a phone comes and goes while scrolling, which must not zoom the scenes or move the page.
// The height is taken once and kept until the phone is turned or its screen is split. Only the part behind the bar may grow.
const phone = matchMedia('(pointer: coarse)')
let heldWidth = 0,
  heldHeight = 0
const sameScreen = ({ clientWidth, clientHeight } = document.documentElement) =>
  clientWidth === heldWidth && Math.abs(clientHeight - heldHeight) < 150
function hold() {
  const { style, clientWidth, clientHeight } = document.documentElement
  if (!phone.matches) {
    style.removeProperty('--svh')
    style.removeProperty('--tall')
    heldWidth = 0
  } else if (!sameScreen()) {
    style.removeProperty('--svh')
    style.removeProperty('--tall')
    heldWidth = clientWidth
    heldHeight = clientHeight
    const least = hero.offsetHeight,
      most = Math.max(least, stage.offsetHeight, innerHeight)
    style.setProperty('--svh', least / 100 + 'px')
    style.setProperty('--tall', most + 'px')
  }
}
function reset() {
  hold()
  w = document.documentElement.clientWidth
  h = hero.offsetHeight
  document.documentElement.classList.toggle('low', w <= h && h <= 750)
  document.documentElement.classList.toggle('lower', w <= h && h <= 630)
  tall = stage.offsetHeight
  mobile = matchMedia('(max-aspect-ratio: 1/1), (max-width: 740px) and (min-height: 581px)').matches
  storyEnd = story.offsetHeight - h
  // The room may use everything beside the name, or below it on a phone.
  const name = $('.name').getBoundingClientRect(),
    top = name.bottom - hero.getBoundingClientRect().top
  world?.resize(
    w,
    h,
    mobile,
    mobile
      ? { left: w * 0.03, right: w * 0.97, top: top + h * 0.03, bottom: h * 0.97 }
      : { left: name.right + w * 0.02, right: w * 0.985, top: header.offsetHeight * 0.86, bottom: h * 0.985 },
    tall,
  )
  measure()
  movePill()
  snap = forceDraw = true
}
function movePill() {
  const link = navLinks[active]
  nav.classList.toggle('located', !!link)
  if (!link?.offsetWidth) return
  nav.style.setProperty('--x', link.offsetLeft + 'px')
  nav.style.setProperty('--y', link.offsetTop + 'px')
  nav.style.setProperty('--w', link.offsetWidth + 'px')
  nav.style.setProperty('--h', link.offsetHeight + 'px')
}
reset()
await world?.warm(async (share) => {
  loaded('scene', 0.35 + 0.65 * share)
  await breathe()
})
let resizing
window.addEventListener('resize', () => {
  clearTimeout(resizing)
  resizing = setTimeout(() => {
    if (!phone.matches || !sameScreen()) reset()
    else if (innerHeight > tall) {
      tall = innerHeight
      document.documentElement.style.setProperty('--tall', tall + 'px')
      world?.stretch(tall)
      forceDraw = true
    }
  }, 110)
})
new ResizeObserver(measure).observe(content)
document.fonts?.ready.then(reset)

function focusMenu(open) {
  header.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  if (open) movePill()
}
menu.addEventListener('click', () => focusMenu(!header.classList.contains('open')))
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') focusMenu(false)
})
document.addEventListener('pointerdown', (e) => {
  if (!header.contains(e.target)) focusMenu(false)
})
document.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return
  targetX = (e.clientX / w) * 2 - 1
  targetY = (e.clientY / h) * 2 - 1
})

// Long jumps are covered by a sheet with the same domed edge as the opening scene.
const curtain = $('.curtain'),
  sheet = curtain.querySelector('path'),
  sheetName = curtain.querySelector('b')
let covering = false
function drawSheet(t) {
  const covers = t <= 1,
    edge = 100 - 100 * (covers ? t : t - 1),
    peak = edge - 46 * Math.sin(Math.PI * t) ** 2
  sheet.setAttribute(
    'd',
    covers
      ? `M0 101V${edge}Q50 ${peak} 100 ${edge}V101Z`
      : `M0 -1V${edge}Q50 ${peak} 100 ${edge}V-1Z`,
  )
}
function coverTo(section, name) {
  if (covering) return
  covering = true
  const move = { t: 0 }
  sheetName.textContent = name
  curtain.classList.add('on')
  lenis.stop()
  gsap
    .timeline({
      onUpdate: () => drawSheet(move.t),
      onComplete() {
        curtain.classList.remove('on')
        covering = false
      },
    })
    .to(move, { t: 1, duration: 0.62, ease: 'power2.inOut' })
    .fromTo(sheetName, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.3)
    .add(() => {
      if (!dialog.open) lenis.start()
      lenis.scrollTo(destination(section), { immediate: true, force: true })
      snap = true
    })
    .to(sheetName, { y: -36, opacity: 0, duration: 0.35, ease: 'power2.in' }, '+=0.1')
    .to(move, { t: 2, duration: 0.72, ease: 'power2.inOut' }, '<0.08')
}
const destination = (section) =>
  section.id === 'about' ? Math.round((mobile ? SCAN[0] + 0.65 : SCAN[1]) * h) : topOf(section)
function go(hash, instant = false) {
  const section = document.getElementById(hash.slice(1))
  if (!section || covering) return
  stayHere()
  const from = scrollY,
    to = destination(section),
    screens = Math.abs(to - from) / h
  if (instant || motion.matches) {
    lenis.scrollTo(to, { immediate: true, force: true })
    snap = true
  } else if (screens > 1.9 && (from > storyEnd || to > storyEnd))
    coverTo(section, words(lang).ui.menu[section.id] ?? words(lang).ui.hello)
  else glideTo(to)
}
function glideTo(to) {
  lenis.scrollTo(to, {
    immediate: motion.matches,
    duration: clamp(0.8 + (0.72 * Math.abs(to - scrollY)) / h, 0.9, 3),
    easing: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t),
  })
}

let opener = null,
  leaving = null
function hideProject() {
  if (leaving) return
  dialog.classList.add('leaving')
  leaving = gsap.delayedCall(motion.matches ? 0 : 0.46, () => {
    leaving = null
    dialog.close()
    dialog.classList.remove('leaving')
    lenis.start()
    opener?.focus({ preventScroll: true })
    opener = null
    forceDraw = true
  })
}
function route(initial = false) {
  let hash = location.hash
  if (hash.startsWith('#project/') && projectPage(dialog, hash.slice(9), lang)) {
    parts.mount(dialog, lang)
    leaving?.kill()
    leaving = null
    dialog.classList.remove('leaving')
    if (initial) go('#projects', true)
    if (!dialog.open) {
      lenis.stop()
      dialog.showModal()
    }
    dialog.scrollTop = 0
    dialog.querySelector('button').focus({ preventScroll: true })
    return
  }
  if (dialog.open) return hideProject()
  if (hash.startsWith('#project/')) hash = '#projects'
  if (hash) go(hash, initial)
}
function closeProject() {
  if (leaving) return
  if (history.state?.project) history.back()
  else {
    history.replaceState(null, '', '#projects')
    route()
  }
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  if (!leaving) sounds.play('close')
  closeProject()
})
document.addEventListener('click', (e) => {
  if (e.target.closest('.back')) return closeProject()
  const soon = e.target.closest('[data-soon]')
  if (soon) {
    // This project has no page yet: say so on the button, for a moment.
    const note = soon.querySelector('.soon')
    clearTimeout(soon.timer)
    soon.classList.add('told')
    note.textContent = note.dataset.text
    soon.timer = setTimeout(() => {
      soon.classList.remove('told')
      note.textContent = ''
    }, 2600)
    return
  }
  const a = e.target.closest('a[href^="#"]')
  if (a) {
    e.preventDefault()
    focusMenu(false)
    const project = a.hash.startsWith('#project/')
    if (project && !dialog.open) {
      opener = a
      history.pushState({ project: true }, '', a.hash)
    } else history.replaceState(project ? history.state : null, '', a.hash)
    route()
    return
  }
  if (wasContact) awakeUntil = phase + 7
})
window.addEventListener('popstate', () => route())
route(true)

function setLanguage(next) {
  if (next === lang) return
  lang = next
  saved.set('lang', lang)
  // Lines wrap differently, so hold on to the section that is being read.
  const anchor = [...content.children].findLast((s) => s.getBoundingClientRect().top < h * 0.5),
    top = anchor?.getBoundingClientRect().top,
    past = scrollY - contactStart
  translate(lang)
  parts.mount(content, lang)
  markLanguage()
  world?.label(...badgeText())
  measure()
  if (past > -h * 0.5) lenis.scrollTo(contactStart + past, { immediate: true, force: true })
  else if (anchor && scrollY > storyEnd)
    lenis.scrollTo(scrollY + anchor.getBoundingClientRect().top - top, { immediate: true, force: true })
  movePill()
  document.fonts?.ready.then(movePill)
  snap = forceDraw = true
  if (!motion.matches)
    gsap.fromTo('main, nav a, .reach', { opacity: 0.15 }, { opacity: 1, duration: 0.45, ease: 'power1.out', clearProps: 'opacity' })
}
langButtons.forEach((b) => b.addEventListener('click', () => setLanguage(b.dataset.lang)))

const sounds = makeSounds(saved.get('sounds') !== 'off'),
  hush = $('[data-sounds]')
hush.setAttribute('aria-pressed', String(sounds.enabled))
hush.addEventListener('click', () => {
  sounds.toggle()
  hush.setAttribute('aria-pressed', String(sounds.enabled))
  saved.set('sounds', sounds.enabled ? 'on' : 'off')
})

const music = makeMusic(words(lang).profile.music)
function markMusic() {
  musicButtons.forEach((b) => b.setAttribute('aria-pressed', String(music.state.playing)))
}
musicButtons.forEach((b) =>
  b.addEventListener('click', () => {
    music.toggle().catch((error) => {
      console.error(error)
      markMusic()
    })
    markMusic()
  }),
)

// The notes on the board fall when pressed, and he puts them back.
noteButtons.forEach((b, i) => {
  b.addEventListener('click', () => world?.errand.drop(i))
  const hover = (on) => () => world && (world.errand.cards[i].hovered = on)
  b.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && hover(true)())
  b.addEventListener('pointerleave', hover(false))
})

// Press him and he goes to work: he puts on his badge and walks to the stage, and the page follows.
// Without that, scrolling moves him as before. Scrolling during the trip takes over at once.
me.addEventListener('click', () => {
  if (!world || trip >= 0) return
  if (motion.matches) {
    world.badge.wear()
    go('#about')
  } else called = true
})
const greets = (on) => (e) => world && e.pointerType !== 'touch' && (world.badge.called = on)
me.addEventListener('pointerenter', greets(true))
me.addEventListener('pointerleave', greets(false))
window.addEventListener('wheel', (e) => Math.abs(e.deltaY) > 3 && stayHere(), { capture: true, passive: true })
window.addEventListener('touchmove', stayHere, { capture: true, passive: true })
window.addEventListener('keydown', (e) => /^(Arrow|Page|Home|End|Escape| $)/.test(e.key) && trip > 0.3 && stayHere(), true)

// Sections settle into place the first time they are seen.
const reveal = new IntersectionObserver(
  (entries) => {
    let order = 0
    for (const { isIntersecting, boundingClientRect, target } of entries) {
      if (!isIntersecting && boundingClientRect.top > 0) continue
      target.style.setProperty('--order', isIntersecting ? order++ : 0)
      target.classList.add('seen')
      reveal.unobserve(target)
    }
  },
  { rootMargin: '0px 0px -9% 0px' },
)
document
  .querySelectorAll(
    '.heading, .lead, .stats > div, .group-name, .job, .project, .degree, .globe, .certs, .contact-body > *',
  )
  .forEach((element) => {
    element.classList.add('reveal')
    reveal.observe(element)
  })

const hem = $('.dome'),
  blocks = [...document.querySelectorAll('.bridge i')],
  readout = $('.readout'),
  progressBar = $('.progress'),
  room = $('.room')
const lines = [...document.querySelectorAll('.hero .row, .hero .label')]
const panels = [...document.querySelectorAll('.panel')]
function layoutPage(y, inContact) {
  const curr = sections.findLastIndex((top) => top <= y + h * 0.39)
  if (curr !== active) {
    navLinks.forEach((a, i) => {
      if (i === curr) a.setAttribute('aria-current', 'location')
      else a.removeAttribute('aria-current')
    })
    active = curr
    movePill()
  }
  stage.classList.toggle('mail', inContact)
  header.classList.toggle('over', y > storyEnd + h * 0.7 && y < contactStart - h * 0.12)
  // The page slides over the scene, which drifts away more slowly behind it.
  const drift = inContact ? 0.36 * (contactStart - y) : -0.3 * Math.max(0, y - storyEnd)
  stage.style.transform = `translate3d(0,${drift}px,0)`
  stage.style.visibility = !inContact && y > storyEnd + h ? 'hidden' : 'visible'
  parts.layout(y, h)
  // The city of data grows out of the hologram and turns into the page.
  const enter = (y - storyEnd) / h
  blocks.forEach((block, i) => (block.style.transform = `scaleY(${glide(i * 0.07, 0.62 + i * 0.09, enter).toFixed(4)})`))
  hem.style.transform = `scaleY(${Math.sin(Math.PI * clamp((y - contactStart + h) / h))})`
}
function layoutScene(y, p, progress) {
  const { rise, dome } = hill(p)
  header.classList.toggle('dark', rise + dome * 0.5 > 0.93 && y < storyEnd + h * 0.7)
  if (!world) {
    const edge = (1 - rise) * h
    room.style.clipPath = `path("M0 0H${w}V${edge}Q${w / 2} ${edge - 2 * dome * h} 0 ${edge}Z")`
  }
  lines.forEach((line, i) => {
    const out = glide(0.02 + i * 0.025, 0.22 + i * 0.025, p)
    line.style.translate = `0 ${-out * h * 0.17}px`
    line.style.opacity = 1 - out
  })
  hero.style.visibility = p > 0.42 ? 'hidden' : 'visible'
  const percent = Math.round(progress * 100)
  readout.textContent = String(percent).padStart(3, '0')
  readout.style.opacity = glide(0.9, 1, p)
  progressBar.style.setProperty('--scan', progress)
  progressBar.style.opacity = glide(0.9, 1, p)
  me.style.visibility = p > 0.02 || !world ? 'hidden' : 'visible'
  speaker.style.opacity = 1 - glide(0.01, 0.06, p)
  speaker.style.visibility = p > 0.06 || !world ? 'hidden' : 'visible'
  noteButtons.forEach((b) => (b.style.visibility = p > 0.02 || !world || motion.matches ? 'hidden' : 'visible'))
  progressBar.lastElementChild.textContent = percent + '%'
  panels.forEach((panel, i) => {
    const on = mobile
      ? i === 2
        ? progress > 0.68
        : progress > 0.05 && progress < 0.64
      : progress > [0.06, 0.36, 0.7][i]
    panel.classList.toggle('on', on)
  })
}

let slow = 0,
  quick = 0,
  pace = 16,
  paceBefore = 0,
  capped = false
function animate(time, delta) {
  const dt = Math.min(delta / 1000, 0.065)
  let work = null
  if (called && world.badge.ready) {
    called = false
    trip = 0
  }
  if (trip >= 0 && !document.hidden) {
    trip += dt
    work = toWork(trip)
    work.y = (work.p * WALK + work.on * (destination(story.querySelector('#about')) / h - WALK)) * h
    lenis.scrollTo(work.y, { immediate: true, force: true })
  }
  lenis.raf(time * 1000)
  if (document.hidden || (dialog.open && !leaving)) return
  const y = Math.max(0, scrollY)
  const inContact = y >= contactStart - tall
  parts.frame(dt)
  const offstage = !inContact && y > storyEnd + h
  if (!motion.matches) phase += dt
  if (latestY !== y || forceDraw) layoutPage(y, inContact)
  // The scene trails the scrollbar slightly, which rounds off every start and stop.
  const before = shown
  shown = work ? work.y : snap || offstage || inContact || motion.matches ? y : follow(shown, y, 7.5, dt)
  if (!work && Math.abs(shown - y) < 0.3) shown = y
  const moved = forceDraw || snap || latestY !== y || before !== shown
  const p = work?.p ?? clamp(shown / h / WALK)
  const progress = clamp((shown / h - SCAN[0]) / (SCAN[1] - SCAN[0]))
  if (moved) layoutScene(y, p, progress)
  latestY = y
  snap = forceDraw = false
  if (offstage) {
    wasContact = false
    return
  }
  if (!moved && motion.matches) return
  mx = follow(mx, targetX, 4.5, dt)
  my = follow(my, targetY, 4.5, dt)
  let wake = 0
  if (inContact) {
    if (!wasContact) since = phase
    const age = (phase - since) % 14
    wake =
      motion.matches || phase < awakeUntil
        ? 1
        : glide(1.2, 2.3, age) * (1 - glide(12.4, 13.9, age))
    stage.style.setProperty('--asleep', 1 - wake)
  }
  wasContact = inContact
  // Fewer pixels on slow machines. If that gains nothing, the browser itself holds
  // the frame rate down (battery saver), and the full sharpness comes back.
  // Before drawing, because it empties the canvas.
  pace += (Math.min(delta, 100) - pace) * 0.1
  if (delta > 30) {
    slow++
    quick = 0
  } else {
    slow = Math.max(0, slow - 2)
    if (++quick > 120) paceBefore = 0
  }
  if (slow > 50 && world && !capped) {
    slow = 0
    paceBefore ||= pace
    if (!world.lighten() && pace > paceBefore * 0.9) {
      capped = true
      world.sharpen()
    }
  }
  world?.render({
    p,
    work: work && { ...work, t: trip },
    progress,
    contact: inContact,
    wake,
    t: phase,
    dt,
    mx: motion.matches ? 0 : mx,
    my: motion.matches ? 0 : my,
    intro: intro.v,
    still: motion.matches,
    sound: music.state,
  })
  if (trip > WORK) trip = -1
  if (p < 0.06 && world) {
    const { x, y } = world.speaker()
    speaker.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`
    hero.classList.toggle('busy', world.errand.busy || trip >= 0)
    const him = world.him()
    me.style.width = him.width.toFixed(1) + 'px'
    me.style.height = him.height.toFixed(1) + 'px'
    me.style.translate = `${him.x.toFixed(1)}px ${him.y.toFixed(1)}px`
    me.style.pointerEvents = world.errand.busy || trip >= 0 ? 'none' : ''
    world.notes().forEach(({ x, y, size, pinned }, i) => {
      const b = noteButtons[i],
        wide = Math.max(44, size * 1.25),
        high = Math.max(44, size * 1.55)
      b.style.width = wide.toFixed(1) + 'px'
      b.style.height = high.toFixed(1) + 'px'
      // The pin sits near the upper left corner of the first note and at the top of the other.
      b.style.translate = `${(x - wide * (i ? 0.5 : 0.3)).toFixed(1)}px ${(y - high * 0.22).toFixed(1)}px`
      b.style.pointerEvents = pinned ? '' : 'none'
    })
  }
}
gsap.ticker.add(animate)
await Promise.race([letters, new Promise((next) => setTimeout(next, 1500))])
await finish()
const loader = $('.loader')
if (motion.matches) {
  hero.classList.add('ready')
  loader.remove()
} else {
  // The logo flies to its place in the header. Further down the page it just fades.
  const drawn = loader.querySelector('div'),
    logo = $('header .logo'),
    from = drawn.getBoundingClientRect(),
    to = logo.getBoundingClientRect(),
    flies = scrollY < 5 && to.width > 0
  if (flies) logo.style.visibility = 'hidden'
  loader.style.pointerEvents = 'none'
  gsap
    .timeline()
    .to(loader.querySelectorAll('em, .faint'), { opacity: 0, duration: 0.3, ease: 'power1.out' })
    .to(loader, { '--cover': 0, duration: 0.55, ease: 'power1.inOut' }, flies ? 0.42 : 0.12)
    .to(
      drawn,
      flies
        ? { x: to.left - from.left, y: to.top - from.top, scale: to.width / from.width, transformOrigin: '0 0', duration: 0.95, ease: 'power3.inOut' }
        : { opacity: 0, duration: 0.4 },
      0.05,
    )
    .add(() => {
      logo.style.visibility = ''
      loader.remove()
    })
    .to(intro, { v: 1, duration: 1.9, ease: 'power3.out' }, 0.4)
    .from('.hero .row > span', { yPercent: 112, duration: 1.15, stagger: 0.11, ease: 'power4.out' }, 0.55)
    .from('.hero .label', { scale: 0.6, autoAlpha: 0, duration: 0.8, ease: 'back.out(1.7)' }, 1.1)
    .add(() => hero.classList.add('ready'))
}
