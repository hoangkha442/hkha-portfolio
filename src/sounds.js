// Quiet interface sounds: soft mallet notes and a breath of air, made on the spot.
// All notes come from the scale of the background music, so the two never clash.
const NOTES = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, D6: 1174.66, E6: 1318.51 }

function mallet(ctx, out, at, note, level = 1, ring = 0.22) {
  const length = ring * 1.9
  const amp = ctx.createGain()
  amp.gain.setValueAtTime(0, at)
  amp.gain.linearRampToValueAtTime(0.13 * level, at + 0.006)
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length)
  amp.connect(out)
  // The overtone gives the knock of the mallet and is gone at once.
  for (const [ratio, share, fade] of [[1, 1, length], [3.93, 0.16, 0.045]]) {
    const tone = ctx.createOscillator(),
      part = ctx.createGain()
    tone.frequency.value = NOTES[note] * ratio
    part.gain.setValueAtTime(share, at)
    part.gain.exponentialRampToValueAtTime(0.0001, at + fade)
    tone.connect(part).connect(amp)
    tone.start(at)
    tone.stop(at + length)
  }
}
function air(ctx, out, at, from, to, length, level = 1) {
  const size = Math.ceil(length * ctx.sampleRate),
    buffer = ctx.createBuffer(1, size, ctx.sampleRate),
    data = buffer.getChannelData(0)
  for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / size) ** 2
  const source = ctx.createBufferSource(),
    band = ctx.createBiquadFilter(),
    amp = ctx.createGain()
  source.buffer = buffer
  band.type = 'bandpass'
  band.Q.value = 0.9
  band.frequency.setValueAtTime(from, at)
  band.frequency.exponentialRampToValueAtTime(to, at + length)
  amp.gain.value = 0.075 * level
  source.connect(band).connect(amp).connect(out)
  source.start(at)
}

const TAPS = ['G5', 'A5', 'C6']
let turn = 0
const SOUNDS = {
  tap: (...a) => mallet(...a, TAPS[turn++ % TAPS.length], 0.8, 0.16),
  on(ctx, out, t) {
    mallet(ctx, out, t, 'G5', 0.8)
    mallet(ctx, out, t + 0.075, 'C6', 0.9, 0.3)
  },
  off(ctx, out, t) {
    mallet(ctx, out, t, 'C6', 0.7)
    mallet(ctx, out, t + 0.075, 'G5', 0.75, 0.26)
  },
  switch(ctx, out, t) {
    mallet(ctx, out, t, 'A5', 0.75, 0.16)
    mallet(ctx, out, t + 0.06, 'D6', 0.8, 0.26)
  },
  // The notes on the board: slipping off, picked up, pinned back
  slip(ctx, out, t) {
    mallet(ctx, out, t, 'D6', 0.6, 0.12)
    air(ctx, out, t + 0.1, 1500, 520, 0.9, 0.7)
  },
  lift: (ctx, out, t) => air(ctx, out, t, 900, 2100, 0.22, 0.8),
  pin(ctx, out, t) {
    mallet(ctx, out, t, 'C5', 0.9, 0.12)
    mallet(ctx, out, t + 0.05, 'G5', 0.75, 0.3)
  },
  // Moving to another part of the page
  glide(ctx, out, t) {
    air(ctx, out, t, 380, 1500, 0.62)
    mallet(ctx, out, t, 'E5', 0.7, 0.26)
    mallet(ctx, out, t + 0.09, 'A5', 0.6, 0.34)
  },
  open(ctx, out, t) {
    air(ctx, out, t, 420, 1900, 0.5, 0.9)
    ;['C5', 'G5', 'E6'].forEach((note, i) => mallet(ctx, out, t + i * 0.07, note, 0.75 - i * 0.1, 0.4))
  },
  close(ctx, out, t) {
    air(ctx, out, t, 1500, 360, 0.42, 0.8)
    mallet(ctx, out, t, 'D6', 0.55, 0.22)
    mallet(ctx, out, t + 0.07, 'G5', 0.65, 0.3)
  },
}

// Which sound belongs to what was pressed. Read before the click has changed anything.
function soundFor(element) {
  const on = (name) => element.getAttribute(name) === 'true'
  if (element.matches('[data-music]')) return on('aria-pressed') ? 'off' : 'on'
  if (element.matches('[data-lang]')) return on('aria-pressed') ? 'tap' : 'switch'
  if (element.matches('.note')) return 'slip'
  if (element.matches('.me')) return 'on'
  if (element.matches('.menu')) return on('aria-expanded') ? 'off' : 'on'
  if (element.matches('.back')) return 'close'
  const hash = element.getAttribute('href') ?? ''
  if (hash.startsWith('#project/')) return 'open'
  if (hash.startsWith('#')) return 'glide'
  return 'tap'
}

export function makeSounds(enabled) {
  let ctx, out
  function play(name) {
    if (!enabled) return
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' })
      // Rounded off, with a faint echo
      out = ctx.createBiquadFilter()
      out.type = 'lowpass'
      out.frequency.value = 5200
      out.connect(ctx.destination)
      const echo = ctx.createDelay(0.5),
        back = ctx.createGain()
      echo.delayTime.value = 0.11
      back.gain.value = 0.16
      out.connect(echo).connect(back).connect(echo)
      back.connect(ctx.destination)
    }
    const start = () => SOUNDS[name](ctx, out, ctx.currentTime + 0.005)
    if (ctx.state === 'running') start()
    else ctx.resume().then(start, () => {})
  }
  document.addEventListener(
    'click',
    (e) => {
      const element = e.target.closest('a, button')
      if (element && !element.matches('[data-sounds]')) play(soundFor(element))
    },
    true,
  )
  return {
    play,
    get enabled() {
      return enabled
    },
    toggle() {
      if (enabled) play('off')
      enabled = !enabled
      if (enabled) play('on')
    },
  }
}
