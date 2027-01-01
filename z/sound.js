/* Original procedural soundscape. Audio is unlocked only by the game's start gesture. */
(() => {
  'use strict'
  let ctx, master, noise, wind, embers, growl, heart, dawn, rescue
  let muted = false, paused = false, requested = false, unlocked = false, sleepTimer
  let nextMix = 0, birdAt = 1, crackleAt = 0, moanAt = 0, beatAt = 0
  let beatIndex = -1, beatLevel = 0
  const voices = new Map()
  const last = Object.create(null)
  const rand = (a, b) => a + Math.random() * (b - a)
  const clamp = (v, fallback = 0) => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback
  const quiet = () => muted || paused || document.hidden
  const ready = () => ctx && ctx.state === 'running' && !quiet()

  // Share one noise buffer across the two filtered beds and short transients.
  function bed(frequency, rate) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
    source.buffer = noise
    source.loop = true
    source.playbackRate.value = rate
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = .65
    gain.gain.value = 0
    source.connect(filter).connect(gain).connect(master)
    source.start()
    return gain.gain
  }

  function sync() {
    if (!ctx) {
      // The player may start with sound disabled, then enable it during the run.
      if (requested && !quiet()) start()
      return
    }
    clearTimeout(sleepTimer)
    const t = ctx.currentTime, level = master.gain
    level.cancelScheduledValues(t)
    level.setValueAtTime(level.value, t)
    if (quiet()) {
      stopDawn()
      level.setTargetAtTime(0, t, .018)
      sleepTimer = setTimeout(() => {
        if (!quiet()) return
        for (const voice of voices.keys()) voice.stop()
        ctx.suspend().catch(() => {})
      }, 110)
    } else {
      // Resume inside the gesture, including after iOS interrupts a running session.
      if (ctx.state !== 'running') ctx.resume().catch(() => {})
      level.setTargetAtTime(.29, t, unlocked ? .16 : .52)
      unlocked = true
    }
  }

  function start() {
    stopDawn()
    requested = true
    paused = false
    if (ctx) { sync(); return }
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio || quiet()) return
    try {
      ctx = new Audio()
      master = ctx.createGain()
      master.gain.value = 0
      master.connect(ctx.destination)
      heart = ctx.createGain()
      heart.gain.value = 0
      heart.connect(master)
      noise = ctx.createBuffer(1, 120000, 24000)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = rand(-1, 1)
      wind = bed(310, .76)
      embers = bed(1070, 1.17)
      document.addEventListener('visibilitychange', sync)
      document.addEventListener('pointerdown', () => {
        if (!quiet() && ctx.state !== 'running') sync()
      }, {passive: true})
      sync()
    } catch {
      ctx?.close().catch(() => {})
      ctx = null
    }
  }

  // Simple voiced breath with two moving formants and an irregular, low glottal pulse.
  function moan() {
    if (growl) return growl
    growl = ctx.createBuffer(1, 28800, 24000)
    const data = growl.getChannelData(0)
    let phase = 0, air = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / data.length, mouth = Math.sin(Math.PI * t)
      phase += (62 + 24 * mouth - t * 18 + 4 * Math.sin(41 * t) + rand(-4, 4)) / 24000
      const pulse = (phase % 1) * 2 * Math.PI
      air += .24 * (rand(-1, 1) - air)
      const vowel = Math.sin(pulse * (4 + 3 * mouth)) + .38 * Math.sin(pulse * 14)
      data[i] = mouth * (.34 * Math.sin(pulse) + .45 * Math.exp(-pulse * .6) * vowel + .42 * air)
    }
    return growl
  }

  // One cached clip for the entire flyby. No delayed calls or per-frame
  // updates remain scheduled when the player skips the ending.
  function morning() {
    if (rescue) return rescue
    const rate = 16000, tau = 2 * Math.PI
    rescue = ctx.createBuffer(1, 9 * rate, rate)
    const y = rescue.getChannelData(0)
    function note(delay, length, from, to, level, attack) {
      let phase = 0
      const offset = Math.round(delay * rate)
      for (let i = 0; i < length * rate; i++) {
        const t = i / rate, u = t / length
        phase += tau * (from + u * (to - from)) / rate
        const envelope = Math.min(t / attack, 1) * (1 - u) ** 2
        y[offset + i] += level * envelope * Math.sin(phase)
      }
    }
    // A soft major sixth over an open fifth, followed by answering birds.
    for (const [t, hz] of [[.14,294],[.43,440],[.72,554],[1.1,740],[1.1,440],[1.1,587]]) {
      note(t, 1.92, hz, hz, .085, .105)
      note(t, 2.25, hz / 2, hz / 2, .06, .12)
    }
    for (const [t, k] of [[.38,1],[1.73,.82],[2.55,1.1],[7.78,.93],[8.31,1.04]]) {
      note(t, .193, 1690*k, 2760*k, .039, .047)
      note(t+.157, .248, 2300*k, 1590*k, .031, .032)
    }
    // Two blade passes per revolution, engine whine, and a low wash of air.
    // The engine and rotor pitch fall together as the aircraft passes.
    let phase = 0, air = 0, rumble = 0
    for (let i = rate; i < y.length; i++) {
      const t = (i - rate) / (8 * rate)
      const pass = Math.sin(Math.PI * t) ** 2
      phase += tau * (8.7 - 1.1 / (1 + Math.exp((.55-t)*24))) / rate
      const blade = (.5 + .5 * Math.cos(2 * phase)) ** 4
      air += .38 * (rand(-1, 1) - air)
      rumble += .095 * (air - rumble)
      const motor = .046 * Math.sin(phase*13) + .019 * Math.sin(phase*39)
      const wash = rumble * (.23 + .76 * blade) + air * blade * .14
      y[i] += pass * (motor + wash + .084 * blade * Math.sin(phase*9))
    }
    return rescue
  }

  function stopDawn() {
    if (!dawn) return
    const t = ctx.currentTime
    dawn.fade.gain.setTargetAtTime(0, t, .009)
    dawn.source.stop(t + .05)
    dawn = null
  }

  function playDawn() {
    if (dawn) return
    const t = ctx.currentTime
    heartbeat(t, 0, 0, 1)
    for (const [voice, gain] of voices) {
      const level = gain.gain.value
      gain.gain.cancelScheduledValues(t)
      gain.gain.setValueAtTime(level, t)
      gain.gain.setTargetAtTime(0, t, .048)
      voice.stop(t + .24)
    }
    const source = ctx.createBufferSource(), fade = ctx.createGain()
    source.buffer = morning()
    source.connect(fade).connect(master)
    dawn = {source, fade}
    source.onended = () => {
      if (dawn?.source === source) dawn = null
      source.disconnect()
      fade.disconnect()
    }
    source.start()
  }

  // One short envelope per layer. The hard cap also bounds rapid touch input.
  function layer(output, source, volume, delay, attack, length, filter) {
    if (voices.size >= 36) return
    const gain = ctx.createGain(), t = ctx.currentTime + delay
    gain.gain.value = 0
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(volume, t + attack)
    gain.gain.exponentialRampToValueAtTime(.0001, t + length)
    if (filter) source.connect(filter).connect(gain)
    else source.connect(gain)
    gain.connect(output)
    voices.set(source, gain)
    source.onended = () => {
      voices.delete(source)
      source.disconnect()
      filter?.disconnect()
      gain.disconnect()
    }
    if (source.buffer === noise) source.start(t, rand(0, 3))
    else source.start(t)
    source.stop(t + length)
  }

  function play(name, pan = 0) {
    if (!ready()) return
    if (name === 'win') return playDawn()
    if (voices.size >= 36 || (dawn && name !== 'click')) return
    const now = ctx.currentTime
    if (name !== 'pulse' && now - (last[name] ?? -10) < (name === 'step' ? .105 : .046)) return
    last[name] = now
    let out = master
    if (pan && ctx.createStereoPanner) {
      out = ctx.createStereoPanner()
      out.pan.value = Math.max(-1, Math.min(1, pan))
      out.connect(master)
    }
    function tone(from, to, volume, length, delay = 0, attack = .005) {
      const source = ctx.createOscillator()
      source.frequency.setValueAtTime(from, now + delay)
      source.frequency.exponentialRampToValueAtTime(to, now + delay + length * .65)
      layer(out, source, volume, delay, attack, length)
    }
    function rustle(from, to, volume, length, delay = 0, attack = .004) {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
      source.buffer = noise
      filter.type = 'bandpass'
      filter.Q.value = .82
      filter.frequency.setValueAtTime(from, now + delay)
      filter.frequency.exponentialRampToValueAtTime(to, now + delay + length * .48)
      layer(out, source, volume, delay, attack, length, filter)
    }
    const pitch = rand(.91, 1.1)
    switch (name) {
      case 'step':
        rustle(410 * pitch, 135, .66, .21)
        rustle(rand(900, 2400), 570, .22, .17, .046, .016)
        break
      case 'roll':
        rustle(1550, 300, .52, .6, 0, .08)
        tone(108, 55, .23, .26, .17)
        break
      case 'swing': rustle(390, 2500 * pitch, .72, .34, 0, .09); break
      case 'hit':
        tone(184 * pitch, 46, .45, .28)
        rustle(1950, 220, .85, .26)
        break
      case 'hurt':
        tone(130, 50, .46, .48)
        tone(165, 92, .19, .42, .04)
        rustle(530, 110, 1, .43)
        break
      case 'shot':
        rustle(3400, 170, 1.2, .43)
        tone(217, 45, .54, .39)
        rustle(670, 240, .6, .83, .145, .03)
        rustle(495, 120, .32, .88, .32, .06)
        break
      case 'empty':
        rustle(4200, 1000, .4, .075)
        tone(1140, 790, .115, .11, .044)
        break
      case 'pickup':
        tone(660, 669, .17, .25)
        tone(989, 991, .13, .36, .085)
        break
      case 'build':
        for (const delay of [0, .18, .44]) {
          tone(245 * pitch, 178, .24, .19, delay)
          rustle(1360, 320, .64, .22, delay)
        }
        break
      case 'tie':
        // Fibres drag, slip and then tighten under tension.
        rustle(620, 1540 * pitch, .27, .21, 0, .048)
        rustle(1130, 2420 * pitch, .23, .18, .104, .048)
        rustle(1870, 640, .29, .105, .206)
        tone(360 * pitch, 501 * pitch, .049, .107, .194, .014)
        break
      case 'hammer':
        for (const delay of [0, .167]) {
          const hz = (delay ? 307 : 283) * pitch
          tone(hz, hz * .9, delay ? .18 : .135, .173, delay, .002)
          tone(hz * 2.46, hz * 2.41, .073, .101, delay, .002)
          rustle(1770, 579, .29, .117, delay, .002)
        }
        break
      case 'snap':
        // A short catch release, then a wider swish as the net unfurls.
        rustle(3980, 1270, .65, .104)
        tone(510 * pitch, 155, .19, .18)
        rustle(410, 2130, .54, .42, .025, .083)
        rustle(1490, 430, .32, .24, .155, .021)
        break
      case 'crash':
        // Keep the wood resonance above the bass hit for phone speakers.
        rustle(1320, 292, .88, .364)
        tone(148 * pitch, 48, .55, .56)
        tone(244 * pitch, 187, .24, .31)
        rustle(537, 154, .81, .69, .018, .043)
        tone(116 * pitch, 54, .18, .377, .181)
        rustle(2140, 445, .32, .38, .216)
        break
      case 'light':
        rustle(3700, 940, .38, .19)
        rustle(510, 190, .96, .97, .065, .105)
        break
      case 'heal':
        rustle(1250, 2120, .22, .48, 0, .09)
        tone(393, 440, .12, .65, .12, .08)
        tone(588, 660, .14, .82, .22, .1)
        break
      case 'lose':
        [247, 233, 185, 123, 92].forEach((hz, i) => {
          tone(hz, hz, .24, 1.45, i * .205, .028)
          tone(hz / 2, hz / 2, .12, 1.72, i * .205, .04)
        })
        break
      case 'click': tone(740, 458, .09, .088); break
      case 'roar':
      case 'distant': {
        const source = ctx.createBufferSource()
        source.buffer = moan()
        source.playbackRate.value = rand(.81, 1.24)
        layer(out, source, name === 'roar' ? 1.1 : .47, 0, .39, 2.45)
        break
      }
      case 'pulse': {
        // A tighter double thump and audible upper resonance at close range.
        out = heart
        const gap = .168 - .055 * beatLevel
        tone(108, 55, .38, .272, 0, .01)
        tone(209, 103, .087 + .105 * beatLevel, .181, 0, .007)
        tone(87, 51, .26, .222, gap, .009)
        tone(175, 109, .07 + .045 * beatLevel, .156, gap, .006)
        break
      }
      case 'spark': rustle(rand(1600, 3600), 480, rand(.09, .26), rand(.035, .115)); break
      case 'bird':
        tone(1810 * pitch, 2350 * pitch, .034, .29, 0, .074)
        tone(2240 * pitch, 1530 * pitch, .027, .37, .19, .052)
        break
      case 'cricket':
        for (let i = 0; i < 4; i++) tone(3560 * pitch, 3650 * pitch, .013, .063, i * .073, .014)
        break
    }
  }

  // Read the same beat counter as the radar on every frame. Missed frames
  // must not queue several beats together. Only the ambient mix is throttled.
  function heartbeat(t, threat, pulse, hp) {
    const synced = Number.isFinite(pulse)
    const stress = synced ? threat : Math.max(threat, 1 - clamp(hp, 1))
    if (stress <= (synced ? 0 : .65)) {
      if (beatLevel) heart.gain.setTargetAtTime(0, t, .046)
      beatLevel = beatAt = 0
      beatIndex = -1
      return
    }
    const index = synced ? Math.floor(pulse) : beatIndex + 1
    if (synced ? index === beatIndex : t < beatAt) return
    beatIndex = index
    beatAt = t + 1.38 - stress * .78
    beatLevel = .17 + .83 * stress ** 1.25
    heart.gain.setTargetAtTime(beatLevel, t, .005)
    play('pulse')
  }

  function update({danger, fire, night, hp, pulse} = {}) {
    if (!ready() || dawn) return
    const t = ctx.currentTime, threat = clamp(danger), heat = clamp(fire)
    heartbeat(t, threat, pulse, hp)
    if (t < nextMix) return
    nextMix = t + .084
    wind.setTargetAtTime(.145 + .04 * Math.sin(t * .72) + .024 * Math.sin(t * 1.35), t, .28)
    embers.setTargetAtTime(.16 * heat, t, .18)
    if (heat > .1 && t >= crackleAt) {
      play('spark', rand(-.32, .32))
      crackleAt = t + rand(.105, .69) / heat
    }
    if (t >= birdAt) {
      if (threat < .45) play(Math.random() < clamp(night) ? 'cricket' : 'bird', rand(-.86, .86))
      birdAt = t + rand(3, 9)
    }
    if (threat > .18 && t >= moanAt) {
      play(threat > .73 ? 'roar' : 'distant', rand(-.49, .49))
      moanAt = t + rand(2.1, 4.3) / Math.max(.45, threat)
    }
  }

  window.ZSound = {
    start, play, update,
    mute(value) { if (muted !== !!value) { muted = !!value; sync() } },
    suspend() { if (!paused) { paused = true; sync() } },
    resume() { paused = false; sync() }
  }
})()
