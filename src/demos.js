// The interactive pieces of the three projects. Each one is filled into a `.demo` box:
//   demos[name](box, words, still) -> { play }   play() shows once, by itself, what can be done.
import { gsap } from 'gsap'
import { clamp } from './motion'

const html = (box, markup) => {
  box.innerHTML = markup
  return (query) => box.querySelector(query)
}
const slider = (label, min, max, step, value) =>
  `<label class="slider"><span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`
// Moves a slider by itself until the visitor takes hold of it.
function guide(input, show, steps) {
  const move = { v: +input.value },
    line = gsap.timeline({ onUpdate: () => ((input.value = move.v), show()) })
  for (const [v, duration] of steps) line.to(move, { v, duration, ease: 'sine.inOut' }, '>0.15')
  for (const type of ['pointerdown', 'keydown', 'input']) input.addEventListener(type, () => line.kill(), { once: true })
  return line
}

// ---- Sentiment: a tiny word list stands in for PhoBERT and DistilBERT ----
const WORDS = {
  vi: {
    'tuyệt vời': 2, 'xuất sắc': 2, 'nhiệt tình': 1.3, 'hài lòng': 1.4, 'hữu ích': 1.3, 'rõ ràng': 0.9, 'dễ hiểu': 1.1, 'dễ dùng': 1.1, 'ấn tượng': 1.3,
    tuyệt: 1.7, hay: 1.1, đẹp: 1.1, tốt: 1.1, thích: 1.2, yêu: 1.6, nhanh: 0.9, vui: 1, mượt: 1, ổn: 0.5, giỏi: 1.2, ngon: 1.1,
    'thất vọng': -1.8, 'khó chịu': -1.4, 'khó hiểu': -1.1, 'tồi tệ': -2, tệ: -1.6, chậm: -1, xấu: -1.1, chán: -1.3, lỗi: -1.1, khó: -0.7, kém: -1.3, buồn: -1, ghét: -1.7, dở: -1.3, rối: -0.9, đắt: -0.7,
  },
  en: {
    love: 1.7, great: 1.4, excellent: 2, amazing: 1.9, good: 1.1, nice: 1, clear: 0.9, clearly: 0.9, helpful: 1.3, fast: 0.9, beautiful: 1.3, easy: 0.9, happy: 1.2, best: 1.6, like: 0.8, smooth: 1, fun: 1, useful: 1.2, perfect: 1.9,
    hate: -1.8, bad: -1.3, terrible: -2, awful: -2, slow: -1, bug: -1, bugs: -1.1, crash: -1.3, crashes: -1.3, broken: -1.4, boring: -1.2, hard: -0.6, confusing: -1.2, poor: -1.2, worst: -2, sad: -1, ugly: -1.2, disappointed: -1.7, expensive: -0.7,
  },
}
const FLIP = new Set(['không', 'chưa', 'chẳng', 'đừng', 'not', 'no', 'never', "don't", "doesn't", "isn't", "didn't", "can't"])
const FORCE = { rất: 1.4, quá: 1.4, cực: 1.5, very: 1.4, really: 1.4, so: 1.3, hơi: 0.6, slightly: 0.6, bit: 0.6 }
function readMood(text) {
  const words = text.normalize('NFC').match(/[\p{L}\p{N}'’]+/gu) ?? []
  const low = words.map((w) => w.toLowerCase().replace('’', "'"))
  const vi = /[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹằắặẳẵầấậẩẫềếệểễồốộổỗờớợởỡừứựửữ]/i.test(text.normalize('NFC'))
  const list = WORDS[vi ? 'vi' : 'en'],
    tokens = []
  let sum = 0,
    force = 1,
    flip = 1
  for (let i = 0; i < low.length; i++) {
    const pair = low[i] + ' ' + low[i + 1],
      two = pair in list,
      key = two ? pair : low[i],
      known = Object.hasOwn(list, key) ? list[key] : 0
    const weight = known * force * flip
    tokens.push({ text: two ? words[i] + ' ' + words[i + 1] : words[i], weight })
    sum += weight
    if (known) force = flip = 1
    if (FLIP.has(low[i])) flip = -0.8
    if (Object.hasOwn(FORCE, low[i])) force = FORCE[low[i]]
    if (two) i++
  }
  return { lang: vi ? 'vi' : 'en', tokens, score: Math.tanh(sum / 1.8) }
}
function sentiment(box, words, still) {
  const $ = html(
    box,
    `<label class="ask"><span class="unseen">${words.input}</span><input type="text" maxlength="90" autocomplete="off" spellcheck="false" placeholder="${words.input}"></label>
    <div class="samples">${words.samples.map((_, i) => `<button data-i="${i}"></button>`).join('')}</div>
    <p class="tokens" aria-hidden="true"></p>
    <div class="route" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path data-l="vi" d="M0 50C16 50 14 24 30 24"/><path data-l="en" d="M0 50C16 50 14 76 30 76"/><path data-l="vi" d="M70 24C86 24 84 50 100 50"/><path data-l="en" d="M70 76C86 76 84 50 100 50"/></svg>
      <div data-l="vi"><b>PhoBERT</b><span>${words.languages[0]}</span></div><div data-l="en"><b>DistilBERT</b><span>${words.languages[1]}</span></div></div>
    <div class="mood"><output></output><div class="scale"><i></i></div></div>
    <small>${words.note}</small>`,
  )
  const input = $('input'),
    buttons = [...box.querySelectorAll('.samples button')]
  buttons.forEach((b, i) => (b.textContent = words.samples[i]))
  let typing
  function show() {
    const { lang, tokens, score } = readMood(input.value),
      empty = !tokens.length
    box.dataset.lang = empty ? '' : lang
    $('.tokens').replaceChildren(
      ...tokens.map(({ text, weight }) => {
        const span = document.createElement('span')
        span.textContent = text
        if (weight) span.className = weight > 0 ? 'good' : 'bad'
        return span
      }),
    )
    const mood = score > 0.2 ? 2 : score < -0.2 ? 0 : 1
    $('output').textContent = empty ? '…' : words.moods[mood]
    $('.scale i').style.left = 50 + (empty ? 0 : score) * 47 + '%'
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(words.samples[i] === input.value)))
  }
  const say = (text) => {
    typing?.kill()
    if (still) return (input.value = text), show()
    const at = { n: 0 }
    typing = gsap.to(at, {
      n: text.length,
      duration: 0.028 * text.length,
      ease: 'none',
      onUpdate() {
        const next = text.slice(0, Math.round(at.n))
        if (next !== input.value) (input.value = next), show()
      },
    })
  }
  input.addEventListener('input', () => (typing?.kill(), show()))
  buttons.forEach((b, i) => b.addEventListener('click', () => say(words.samples[i])))
  input.value = words.samples[0]
  show()
  return { play: () => say(words.samples[0]) }
}

// ---- Advisor: every dot is a student, placed by GPA ----
const STUDENTS = (() => {
  // Always the same class: a bell around 2.9 with a longer tail on the low side.
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const columns = {}
  return Array.from({ length: 64 }, () => {
    const bell = (random() + random() + random() + random()) / 4
    const gpa = clamp(2.85 + (bell - 0.5) * (bell < 0.5 ? 4.4 : 3.4), 1.1, 3.95)
    const column = Math.round((gpa - 1) / 0.125)
    columns[column] = (columns[column] ?? 0) + 1
    return { gpa: 1 + column * 0.125, row: columns[column] - 1 }
  }).filter((s) => s.row < 9)
})()
function advisor(box, words, still) {
  const x = (gpa) => 20 + ((gpa - 1) / 3) * 520
  const $ = html(
    box,
    `<p class="count"><output></output> <span>/ ${STUDENTS.length} ${words.found}</span></p>
    <svg class="class" viewBox="0 0 560 214" aria-hidden="true">
      <rect class="zone" x="0" y="0" height="190" rx="10"/>
      ${STUDENTS.map(({ gpa, row }) => `<circle cx="${x(gpa).toFixed(1)}" cy="${178 - row * 20.4}" r="8.4"/>`).join('')}
      <path class="ground" d="M0 191H560"/>${[1, 2, 3, 4].map((g) => `<text x="${x(g)}" y="210">${g}.0</text>`).join('')}
      <path class="limit" d="M0 0V191"/></svg>
    ${slider(words.slider, 1, 4, 0.05, 2)}
    <small>${words.note}</small>`,
  )
  const input = $('input'),
    dots = [...box.querySelectorAll('circle')]
  function show() {
    const limit = +input.value,
      low = STUDENTS.map((s) => s.gpa < limit - 0.001)
    dots.forEach((dot, i) => dot.classList.toggle('low', low[i]))
    $('output').textContent = low.filter(Boolean).length
    $('.zone').setAttribute('width', x(limit))
    $('.limit').setAttribute('transform', `translate(${x(limit)} 0)`)
    input.setAttribute('aria-valuetext', limit.toFixed(2))
  }
  input.addEventListener('input', show)
  show()
  return {
    play() {
      if (still) return
      input.value = 1
      return guide(input, show, [[2.7, 1.5], [2, 0.9]])
    },
  }
}

// ---- Panorama: two overlapping photos of one skyline ----
const WIDE = 1500,
  HIGH = 520,
  SEAM = [620, 880] // the part both photos show
let skyline
function drawSkyline() {
  if (skyline) return skyline
  const canvas = document.createElement('canvas')
  canvas.width = WIDE
  canvas.height = HIGH
  const c = canvas.getContext('2d'),
    shore = 392,
    corners = []
  let seed = 5
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const fill = (stops, x0, y0, x1, y1) => {
    const g = c.createLinearGradient(x0, y0, x1, y1)
    stops.forEach(([at, color]) => g.addColorStop(at, color))
    c.fillStyle = g
  }
  fill([[0, '#17337f'], [0.45, '#5a6fc4'], [0.74, '#f29a86'], [1, '#ffd08a']], 0, 0, 0, shore)
  c.fillRect(0, 0, WIDE, shore)
  c.fillStyle = '#fff1cf'
  c.beginPath()
  c.arc(1075, 292, 44, 0, 7)
  c.fill()
  for (const [x, y, w] of [[130, 96, 210], [470, 150, 150], [820, 82, 240], [1230, 130, 190]]) {
    c.fillStyle = '#ffffff26'
    c.beginPath()
    c.roundRect(x, y, w, 20, 10)
    c.roundRect(x + 46, y - 14, w * 0.5, 20, 10)
    c.fill()
  }
  const tower = (x, w, h, color, lights) => {
    c.fillStyle = color
    c.fillRect(x, shore - h, w, h)
    if (!lights) return
    corners.push([x, shore - h], [x + w, shore - h])
    for (let j = shore - h + 14; j < shore - 12; j += 17)
      for (let i = x + 9; i < x + w - 9; i += 15) {
        c.fillStyle = random() > 0.45 ? '#ffd98c' : '#2c4a94'
        c.fillRect(i, j, 7, 9)
      }
  }
  for (let x = -10; x < WIDE; x += 46 + random() * 26) tower(x, 44 + random() * 40, 70 + random() * 120, '#6d6fae')
  for (let x = 6; x < WIDE; ) {
    const w = 54 + random() * 46
    if (x < 640 || x > 800) tower(x, w, 88 + random() * 150, '#182c68', true)
    x += w + 8 + random() * 30
  }
  // The tall one, stepped like a bundle of tubes
  ;[[676, 120, 176], [688, 96, 236], [702, 68, 292], [716, 40, 330]].forEach(([x, w, h]) => tower(x, w, h, '#102052', true))
  c.fillStyle = '#102052'
  c.fillRect(734, shore - 372, 4, 46)
  corners.push([736, shore - 372])
  fill([[0, '#c97f86'], [0.4, '#4a559f'], [1, '#13265c']], 0, shore, 0, HIGH)
  c.fillRect(0, shore, WIDE, HIGH - shore)
  for (let i = 0; i < 150; i++) {
    c.fillStyle = i % 3 ? '#ffd98c42' : '#ffffff30'
    c.fillRect(random() * WIDE, shore + 8 + random() ** 1.4 * 112, 14 + random() * 46, 3)
  }
  const points = corners.filter(([x, y], i) => x > SEAM[0] + 10 && x < SEAM[1] - 10 && corners.findIndex((k) => Math.hypot(k[0] - x, k[1] - y) < 26) === i)
  return (skyline = { canvas, points })
}
function panorama(box, words, still) {
  const { canvas: view, points } = drawSkyline()
  const $ = html(
    box,
    `<p class="count"><output>${points.length}</output> <span>${words.found}</span></p>
    <canvas class="photos" width="1840" height="640" aria-hidden="true"></canvas>
    ${slider(words.slider, 0, 1, 0.005, 0)}
    <small>${words.note}</small>`,
  )
  const canvas = $('canvas'),
    c = canvas.getContext('2d'),
    input = $('input'),
    said = $('.count span')
  const left = SEAM[1],
    right = WIDE - SEAM[0]
  function show() {
    const s = +input.value,
      open = 1 - s,
      total = WIDE + (SEAM[1] - SEAM[0] + 50) * open,
      zoom = (canvas.width - 24) / total, // the joined view fills the frame
      x = -total / 2,
      y = -HIGH / 2,
      turn = 0.05 * open,
      drop = 26 * open
    const rx = x + total - right
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, canvas.width, canvas.height)
    c.setTransform(zoom, 0, 0, zoom, canvas.width / 2, canvas.height / 2)
    c.drawImage(view, 0, 0, left, HIGH, x, y, left, HIGH)
    c.save()
    c.translate(rx + right / 2, y + HIGH / 2 + drop)
    c.rotate(turn)
    c.drawImage(view, SEAM[0], 0, right, HIGH, -right / 2, -HIGH / 2, right, HIGH)
    c.fillStyle = `rgba(4,16,44,${0.2 * open})`
    c.fillRect(-right / 2, -HIGH / 2, right, HIGH)
    c.restore()
    const fade = clamp(open * 14)
    c.globalAlpha = fade
    c.strokeStyle = c.fillStyle = '#ff9d1c'
    c.lineWidth = 3
    for (const [px, py] of points) {
      const dx = px - SEAM[0] - right / 2,
        dy = py - HIGH / 2,
        bx = rx + right / 2 + dx * Math.cos(turn) - dy * Math.sin(turn),
        by = y + HIGH / 2 + drop + dx * Math.sin(turn) + dy * Math.cos(turn)
      c.beginPath()
      c.moveTo(x + px, y + py)
      c.lineTo(bx, by)
      c.stroke()
      for (const [a, b] of [[x + px, y + py], [bx, by]]) {
        c.beginPath()
        c.arc(a, b, 7, 0, 7)
        c.fill()
      }
    }
    c.globalAlpha = 1 - fade
    c.strokeStyle = '#1457e0'
    c.lineWidth = 6
    c.strokeRect(x, y, WIDE, HIGH)
    c.globalAlpha = 1
    const text = s > 0.99 ? words.done : words.found
    if (said.textContent !== text) said.textContent = text
    $('output').hidden = s > 0.99
    input.setAttribute('aria-valuetext', Math.round(s * 100) + '%')
  }
  input.addEventListener('input', show)
  if (still) input.value = 1
  show()
  return { play: () => (still ? undefined : guide(input, show, [[0, 0.5], [1, 2.4]])) }
}

export const demos = { sentiment, advisor, panorama }
