import kha from './three/kha.bin?url'

// The loading screen in index.html. The logo is drawn from left to right as the parts arrive.
const loader = document.querySelector('.loader'),
  number = loader.querySelector('i')
// Share of each part, roughly by the time it takes. The files of the page are recognised by name.
const PARTS = { styles: 3, core: 9, webgl: 13, page: 13, figure: 30, fonts: 10, scene: 22 }
const FILES = { styles: /\/main-[\w-]+\.css/, core: /three-core/, webgl: /three-webgl/, page: /\/main-[\w-]+\.js/ }
const done = {}
let shown = 0,
  since = performance.now(), // the last part arrived
  before = since,
  arrive

export function loaded(name, share = 1) {
  if (share <= (done[name] ?? 0)) return
  done[name] = share
  since = performance.now()
}
const watch = new PerformanceObserver((list) => {
  for (const { name } of list.getEntries()) for (const part in FILES) if (FILES[part].test(name)) loaded(part)
})
watch.observe({ type: 'resource', buffered: true })

// The character is the largest file. It is fetched next to the code and counted as it comes in.
export const figure = fetch(kha).then((response) => {
  if (!response.ok) return response
  const total = +response.headers.get('content-length') || 250000
  let got = 0
  const counted = new TransformStream({
    transform(piece, out) {
      loaded('figure', Math.min(1, (got += piece.length) / total))
      out.enqueue(piece)
    },
  })
  return new Response(response.body.pipeThrough(counted, { highWaterMark: 1e6 }))
})
figure.catch(() => {}) // main.js deals with it

function draw(now) {
  const dt = Math.min(now - before, 50)
  before = now
  let sum = 0,
    next = 0
  for (const part in PARTS) {
    const share = done[part] ?? 0
    sum += PARTS[part] * share
    if (share < 1) next = Math.max(next, PARTS[part] * (1 - share))
  }
  // While a large part is on its way, it moves on a little, slower and slower.
  const goal = sum + 0.6 * next * (1 - Math.exp((since - now) / 5000))
  // At least 0.7 seconds from start to end, so the eye can follow
  shown = Math.max(shown, Math.min(goal, shown + dt / 7, shown + (goal - shown) * (1 - Math.exp(-dt / 90)) + dt / 60))
  const percent = Math.floor(shown + 1e-6)
  loader.style.setProperty('--done', (shown / 100).toFixed(4))
  if (loader.ariaValueNow !== String(percent)) {
    loader.ariaValueNow = percent
    number.textContent = String(percent).padStart(3, '0')
  }
  if (shown < 100) requestAnimationFrame(draw)
  else arrive?.()
}
requestAnimationFrame(draw)

// Lets the screen catch up before a long piece of work. In a hidden tab there are no frames to wait for.
export const breathe = () =>
  new Promise((next) => {
    requestAnimationFrame(() => setTimeout(next))
    setTimeout(next, 80)
  })
// Everything is there: resolves when the logo is drawn to the end.
export function finish() {
  for (const part in PARTS) loaded(part)
  watch.disconnect()
  return new Promise((next) => (shown >= 100 ? next() : (arrive = next)))
}
export function failed(error) {
  console.error(error)
  loader.classList.add('failed')
}
