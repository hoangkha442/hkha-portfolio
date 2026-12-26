// Composes and synthesises public/music.aac: a slow lo-fi loop of 16 bars, made for this site.
// Needs Chrome, whose audio engine and encoder do the work. Run: npm run music
import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'

// Everything in here runs inside the browser.
const studio = () => {
  const BPM = 74,
    BEAT = 60 / BPM,
    BARS = 16,
    LENGTH = BARS * 4 * BEAT,
    TAIL = 3,
    RATE = 44100
  const pitch = (midi) => 440 * 2 ** ((midi - 69) / 12)

  // Bass note, then the chord above it
  const CHORDS = [
    [41, 57, 60, 64, 67], // Fmaj9
    [40, 55, 59, 62, 67], // Em7
    [38, 57, 60, 64, 65], // Dm9
    [43, 57, 59, 64, 65], // G13
    [36, 55, 59, 62, 64], // Cmaj9
    [45, 55, 60, 62, 64], // Am11
    [38, 57, 60, 64, 65], // Dm9
    [43, 57, 60, 62, 65], // G7sus4
  ]
  // [bar, beat, note, beats]
  const MELODY = [
    [0, 1.5, 76, 1], [0, 2.5, 79, 1.5], [1, 1, 74, 2], [2, 0.5, 72, 1], [2, 1.5, 76, 0.5], [2, 2, 74, 2],
    [4, 1.5, 79, 1], [4, 2.5, 76, 0.5], [4, 3, 74, 1.5], [5, 1, 72, 2.5], [6, 1.5, 69, 1], [6, 2.5, 72, 1.5],
    [7, 1, 74, 2.5], [8, 0.5, 76, 0.5], [8, 1, 79, 1], [8, 2, 81, 2], [9, 1, 79, 1], [9, 2, 74, 2],
    [10, 1.5, 77, 0.5], [10, 2, 76, 1], [10, 3, 72, 1], [11, 1, 74, 2.5], [12, 1.5, 76, 2], [13, 1.5, 72, 0.5],
    [13, 2, 74, 0.5], [13, 2.5, 72, 1.5], [14, 1, 69, 3],
  ]

  // One bar with everything that rings on after it. Bars are rendered apart, which is much faster.
  async function render(bar) {
    const ctx = new OfflineAudioContext(2, Math.ceil((4 * BEAT + TAIL) * RATE), RATE)
    // The same "random" numbers every time
    let seed = 7 + bar * 101
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const gain = (value, to) => {
      const g = ctx.createGain()
      g.gain.value = value
      g.connect(to)
      return g
    }
    const filter = (type, frequency, to, q = 0.5) => {
      const f = ctx.createBiquadFilter()
      f.type = type
      f.frequency.value = frequency
      f.Q.value = q
      f.connect(to)
      return f
    }
    const master = filter('lowpass', 8000, gain(1, ctx.destination))
    // A small, dark room
    const room = ctx.createConvolver(),
      echo = ctx.createBuffer(2, 2.2 * RATE, RATE)
    for (let c = 0; c < 2; c++) {
      const data = echo.getChannelData(c)
      for (let i = 0; i < data.length; i++) data[i] = (random() * 2 - 1) * (1 - i / data.length) ** 3.2
    }
    room.buffer = echo
    room.connect(filter('lowpass', 2600, gain(0.5, master)))
    // Keys go through a slightly worn tape
    const tape = ctx.createDelay(0.1)
    tape.delayTime.value = 0.02
    const keys = gain(1, tape)
    for (const [speed, depth] of [[0.4 + 0.02 * (bar % 5), 0.0009], [4.1, 0.00008]]) {
      const lfo = ctx.createOscillator()
      lfo.frequency.value = speed
      lfo.connect(gain(depth, tape.delayTime))
      lfo.start()
    }
    const warm = filter('lowpass', 3400, master)
    tape.connect(warm)
    tape.connect(gain(0.3, room))

    // Electric piano: a sine whose overtone rings out quickly
    function key(at, midi, beats, level, pan = 0) {
      const hz = pitch(midi),
        end = at + beats * BEAT + 0.9
      const amp = gain(0, keys)
      amp.gain.setValueAtTime(0, at)
      amp.gain.linearRampToValueAtTime(level, at + 0.012)
      amp.gain.setTargetAtTime(level * 0.42, at + 0.012, 0.45)
      amp.gain.setTargetAtTime(0, at + beats * BEAT, 0.16)
      const place = ctx.createStereoPanner()
      place.pan.value = pan
      place.connect(amp)
      const tone = ctx.createOscillator(),
        bell = ctx.createOscillator()
      tone.frequency.value = hz
      bell.frequency.value = hz * 2
      const bright = gain(0, tone.frequency)
      bright.gain.setValueAtTime(hz * 0.9, at)
      bright.gain.setTargetAtTime(hz * 0.12, at, 0.22)
      bell.connect(bright)
      tone.connect(place)
      for (const o of [tone, bell]) {
        o.start(at)
        o.stop(end)
      }
    }
    function bass(at, midi, beats) {
      const o = ctx.createOscillator(),
        amp = gain(0, filter('lowpass', 420, master))
      o.type = 'triangle'
      o.frequency.value = pitch(midi)
      amp.gain.setValueAtTime(0, at)
      amp.gain.linearRampToValueAtTime(0.2, at + 0.02)
      amp.gain.setTargetAtTime(0.11, at + 0.02, 0.3)
      amp.gain.setTargetAtTime(0, at + beats * BEAT, 0.06)
      o.connect(amp)
      o.start(at)
      o.stop(at + beats * BEAT + 0.4)
    }
    const hiss = ctx.createBuffer(1, RATE, RATE)
    hiss.getChannelData(0).forEach((_, i, data) => (data[i] = random() * 2 - 1))
    function noise(at, type, hz, level, decay, q) {
      const source = ctx.createBufferSource(),
        amp = gain(0, master)
      source.buffer = hiss
      amp.gain.setValueAtTime(level, at)
      amp.gain.exponentialRampToValueAtTime(0.0001, at + decay)
      source.connect(filter(type, hz, amp, q))
      source.start(at, random() * 0.5, decay + 0.01)
    }
    function kick(at, level) {
      const o = ctx.createOscillator(),
        amp = gain(0, master)
      o.frequency.setValueAtTime(118, at)
      o.frequency.exponentialRampToValueAtTime(44, at + 0.11)
      amp.gain.setValueAtTime(level, at)
      amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.3)
      o.connect(amp)
      o.start(at)
      o.stop(at + 0.32)
    }

    const [root, ...chord] = CHORDS[bar % CHORDS.length]
    // Off-beats arrive late
    const time = (beat) => (beat + (beat % 1 === 0.5 ? 0.09 : 0)) * BEAT
    chord.forEach((n, i) => {
      key(time(0) + i * 0.018, n, 2.3, 0.15, (i - 1.5) * 0.25)
      key(time(2.5) + i * 0.012, n, 1.1, 0.1, (i - 1.5) * 0.25)
    })
    bass(time(0), root, 1.4)
    bass(time(1.5), root, 0.8)
    bass(time(2.5), root + (bar % 2 ? 7 : 12), 1)
    for (const [at, beat, note, beats] of MELODY) if (at === bar) key(time(beat), note, beats, 0.2, 0.12)
    // Drums come in after two bars and rest for the last one
    if (bar > 1 && bar < BARS - 1) {
      kick(time(0), 0.42)
      kick(time(2.5), 0.32)
      if (bar % 4 === 3) kick(time(1.5), 0.24)
      for (const beat of [1, 3]) {
        noise(time(beat) + 0.012, 'bandpass', 1700, 0.24, 0.17, 0.7)
        noise(time(beat) + 0.012, 'highpass', 3800, 0.05, 0.1)
      }
      for (let i = 0; i < 8; i++) noise(time(i / 2), 'highpass', 6200, i % 2 ? 0.028 : 0.045, 0.05)
    }
    // Dust on the record
    for (let i = 0; i < 8; i++) noise(random() * 4 * BEAT, 'highpass', 2500, 0.01 + 0.022 * random(), 0.006)
    return ctx.startRendering()
  }

  // AAC with a header before every frame, playable everywhere.
  async function encode(channels) {
    const frames = []
    const encoder = new AudioEncoder({
      output(chunk) {
        const size = chunk.byteLength + 7,
          frame = new Uint8Array(size)
        // Low complexity, 44.1 kHz, stereo
        frame.set([0xff, 0xf1, 0x50, 0x80 | (size >> 11), (size >> 3) & 255, ((size & 7) << 5) | 31, 0xfc])
        chunk.copyTo(frame.subarray(7))
        frames.push(frame)
      },
      error(e) {
        throw e
      },
    })
    encoder.configure({ codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: 128000 })
    const total = channels[0].length,
      step = RATE
    for (let at = 0; at < total; at += step) {
      const n = Math.min(step, total - at),
        data = new Float32Array(n * 2)
      channels.forEach((c, i) => data.set(c.subarray(at, at + n), i * n))
      encoder.encode(
        new AudioData({
          format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2,
          timestamp: Math.round((at / RATE) * 1e6), data,
        }),
      )
    }
    await encoder.flush()
    return new Uint8Array(await new Blob(frames).arrayBuffer())
  }

  async function compose() {
    const size = Math.round(LENGTH * RATE),
      loop = [new Float32Array(size), new Float32Array(size)]
    // What rings on after the last bar is folded over the first, so the loop has no seam.
    const bars = await Promise.all(Array.from({ length: BARS }, (_, bar) => render(bar)))
    bars.forEach((buffer, bar) => {
      const start = Math.round(bar * 4 * BEAT * RATE)
      loop.forEach((out, c) =>
        buffer.getChannelData(c).forEach((v, i) => {
          out[(start + i) % size] += v
        }),
      )
    })
    const peak = Math.max(...loop.map((c) => c.reduce((a, v) => Math.max(a, Math.abs(v)), 0)))
    // Half a second extra: any stretch of one full length then repeats cleanly.
    const extra = Math.round(0.5 * RATE)
    const tape = loop.map((c) => {
      const out = new Float32Array(size + extra)
      out.set(c)
      out.set(c.subarray(0, extra), size)
      return out.map((v) => (v * 0.8) / peak)
    })
    const bytes = await encode(tape)
    let text = ''
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192))
    return btoa(text)
  }
  return compose()
}

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage()
  // The encoder is only available on a secure page.
  await page.route('https://studio.test/', (route) => route.fulfill({ contentType: 'text/html', body: '<p>' }))
  await page.goto('https://studio.test/')
  const file = Buffer.from(await page.evaluate(studio), 'base64')
  await writeFile('public/music.aac', file)
  console.log('public/music.aac', Math.round(file.length / 1024), 'KB')
} finally {
  await browser.close()
}
