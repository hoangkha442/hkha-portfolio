// Background music from the speaker on the desk. The file is loaded on the first play.
export function makeMusic({ file, bpm, loop }) {
  let ctx, level, track, startedAt, resting
  const state = { playing: false, beat: 0 }
  function load() {
    track ??= fetch(file)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('Music: ' + r.status))))
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => {
        const source = ctx.createBufferSource()
        source.buffer = buffer
        source.loop = true
        if (loop) [source.loopStart, source.loopEnd] = loop
        source.connect(level)
        source.start()
        startedAt = ctx.currentTime
      })
    // Try again on the next click
    track.catch(() => (track = undefined))
    return track
  }
  async function toggle(play = !state.playing) {
    state.playing = play
    clearTimeout(resting)
    if (!ctx) {
      ctx = new AudioContext()
      level = ctx.createGain()
      level.gain.value = 0
      level.connect(ctx.destination)
    }
    if (play) {
      try {
        await ctx.resume() // has to follow the click directly
        await load()
      } catch (error) {
        state.playing = false
        throw error
      }
    }
    // Another click may have come while loading
    const { playing } = state
    level.gain.cancelScheduledValues(ctx.currentTime)
    level.gain.setTargetAtTime(playing ? 0.5 : 0, ctx.currentTime, playing ? 0.6 : 0.18)
    if (!playing) resting = setTimeout(() => ctx.suspend(), 1200)
  }
  document.addEventListener('visibilitychange', () => {
    if (state.playing) document.hidden ? ctx.suspend() : ctx.resume()
  })
  return {
    toggle,
    get state() {
      if (startedAt !== undefined) state.beat = Math.max(0, ((ctx.currentTime - startedAt) * bpm) / 60)
      return state
    },
  }
}
