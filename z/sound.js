/* Procedural effects and five dedicated creature calls. Audio is unlocked only by the game's start gesture. */
(() => {
  'use strict'
  let lull = false
  let ctx, master, noise, heart, dawn, rescue
  let muted = false, paused = false, requested = false, unlocked = false, sleepTimer
  let nextMix = 0, crackleAt = 0, moanAt = 0, beatAt = 0
  let beatIndex = -1, beatLevel = 0, nearest = null, listener = null
  const calls = new Map()
  const omens = ['hound','howler','guard','charger','spitter']
  const warnings = new Set()
  const guns = ['pistol','rifle','shotgun']
  const shotTimes = new Float64Array(4).fill(-Infinity)
  const reports = new Set()
  const intervals = {surge:4, step:.105, shuffle:.2, snarl:.56, wallHit:.105, breach:.12, roar:2, distant:3}
  const voices = new Map()
  const last = Object.create(null)
  const rand = (a, b) => a + Math.random() * (b - a)
  const clamp = (v, fallback = 0) => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback
  const quiet = () => muted || paused || document.hidden
  const ready = () => ctx && ctx.state === 'running' && !quiet()

  // The play camera looks down the -Z axis. Use the same bearing as the
  // radar, independent of character yaw. Head shadow softens sounds behind us.
  function locate(event, player, pan) {
    const x = event?.x - player?.x, z = event?.z - player?.z
    const distance = Math.hypot(x, z)
    if (!Number.isFinite(distance) || distance < .05) return {pan, gain:1, clarity:1}
    const rear = Math.max(0, z/distance)
    return {
      pan: .9*x/Math.max(1, distance),
      gain: 1/(1 + (Math.max(0, distance-1.3)/5.6)**1.45),
      clarity: (1-.23*rear)/(1+.063*distance)
    }
  }

  function stereo(pan, destination=master) {
    if (!pan || !ctx.createStereoPanner) return destination
    const output = ctx.createStereoPanner()
    output.pan.value = Math.max(-1, Math.min(1, pan))
    output.connect(destination)
    return output
  }

  // Short mono samples, one per species, shared by the whole pack. Load
  // once after audio unlock. Gameplay never waits on the network or decoder.
  const bossClips=new Map(),bossSources=new Set(),bossNext=new Map()
  const bossLevel={howler:.145,charger:.23,guard:.22,spitter:.225,hound:.20}
  let voiceFree=0
  function loadBossClips(){
    if(!ctx.decodeAudioData||!window.fetch)return
    for(const kind of omens){
      if(bossClips.has(kind))continue
      const name='boss-'+kind+'.mp3'
      bossClips.set(kind,null)
      window.fetch(window.ZAssets?.[name]||'assets/'+name)
        .then(r=>{if(!r.ok)throw Error('voice');return r.arrayBuffer()})
        .then(bytes=>ctx.decodeAudioData(bytes))
        .then(buffer=>bossClips.set(kind,buffer))
        .catch(()=>bossClips.delete(kind))
    }
  }
  function stopBossCalls(){
    bossNext.clear()
    voiceFree=0
    for(const source of bossSources){
      const t=ctx.currentTime
      voices.get(source).gain.setTargetAtTime(0,t,.009)
      source.stop(t+.05)
    }
    bossSources.clear()
  }
  function bossCall(kind,e,player,arrival=false){
    const clip=bossClips.get(kind),now=ctx.currentTime
    if(!clip||!ready()||dawn||voices.size>=36||(!arrival&&(lull||voiceFree>now||now<(bossNext.get(kind)||0))))return
    const at=locate(e,listener||player,0)
    const source=ctx.createBufferSource(),gain=ctx.createGain(),out=stereo(at.pan)
    // Stagger paired arrivals. An attack by another hound in the same
    // pack must not add a second bark over the first.
    const t=arrival?Math.max(now,Math.min(now+1.65,voiceFree)):now
    source.buffer=clip
    source.playbackRate.value=rand(.97,1.025)
    gain.gain.value=bossLevel[kind]*(arrival?Math.max(.72,at.gain):at.gain)
    source.connect(gain).connect(out)
    voices.set(source,gain);bossSources.add(source)
    bossNext.set(kind,t+rand(7.4,10.6))
    voiceFree=t+clip.duration/source.playbackRate.value+.25
    moanAt=Math.max(moanAt,voiceFree+1.1)
    source.onended=()=>{
      bossSources.delete(source);voices.delete(source)
      source.disconnect();gain.disconnect()
      if(out!==master)out.disconnect()
    }
    source.start(t)
    return true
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
      stopShots()
      stopBossCalls()
      stopOmen()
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
      level.setTargetAtTime(lull ? .024 : .29, t, unlocked ? .16 : .52)
      unlocked = true
    }
  }

  function start() {
    stopBossCalls()
    stopShots()
    stopOmen()
    stopDawn()
    nearest = listener = null
    requested = true
    paused = false
    if (ctx) { sync(); if(!quiet())loadBossClips(); return }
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
      loadBossClips()
      document.addEventListener('visibilitychange', sync)
      document.addEventListener('pointerdown', () => {
        if (!quiet() && ctx.state !== 'running') sync()
      }, {passive: true})
      sync()
      // Move first-use synthesis out of combat when idle frames permit.
      // Never require a timer or keep polling on busy phones.
      const pending=guns.concat(omens)
      function warm(deadline){
        if(!ready()||deadline.timeRemaining()<32)return
        const kind=pending.shift()
        if(guns.includes(kind))gunshot(kind)
        else warning(kind)
        if(pending.length)window.requestIdleCallback(warm)
      }
      window.requestIdleCallback?.(warm)
    } catch {
      ctx?.close().catch(() => {})
      ctx = null
    }
  }

  // Cached vocal-fold excitation. Irregular subharmonics and two resonating
  // cavities give the short attack bark and long open-mouthed call a shared voice.
  function moan(bark) {
    if (calls.has(bark)) return calls.get(bark)
    const rate = 24000, clip = ctx.createBuffer(1, bark ? 13440 : 33600, rate)
    const data = clip.getChannelData(0), tau = 2*Math.PI
    let phase = 0, air = 0, throat = 0, lips = 0, prevThroat = 0, prevLips = 0
    let f1 = 0, f2 = 0
    for (let i = 0; i < data.length; i++) {
      const t = i/data.length, mouth = Math.sin(Math.PI * t**(bark ? .52 : .81))
      const pitch = (bark ? 101 : 64) + mouth*(bark ? 48 : 26) - 19*t + 5*Math.sin(t*38)
      phase += (pitch + rand(-7, 7))/rate
      air += .33*(rand(-1, 1)-air)
      const pulse = Math.exp(-18*(phase%1))*(Math.floor(phase)%2 ? .69 : 1)
      const source = pulse - .046 + air*(bark ? .23 : .135)
      if (!(i%32)) {
        f1 = 1.958*Math.cos(tau*(340+270*mouth)/rate)
        f2 = 1.914*Math.cos(tau*(1340-325*mouth)/rate)
      }
      const a = f1*throat - .958441*prevThroat + source*.019
      const b = f2*lips - .915849*prevLips + source*.039
      prevThroat = throat; throat = a; prevLips = lips; lips = b
      const body = .17*Math.sin(tau*phase) + .68*throat + .49*lips + .24*air
      data[i] = mouth * Math.tanh(1.5*body)
    }
    calls.set(bark,clip)
    return clip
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
    // A soft major sixth over an open fifth.
    for (const [t, hz] of [[.14,294],[.43,440],[.72,554],[1.1,740],[1.1,440],[1.1,587]]) {
      note(t, 1.92, hz, hz, .085, .105)
      note(t, 2.25, hz / 2, hz / 2, .06, .12)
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

  // A single stereo voice for the approaching pack. Irregular heel strikes
  // and gravel roll in from both flanks without allocating a node per step.
  function stampede() {
    if (calls.has('horde')) return calls.get('horde')
    const rate=24000, buffer=ctx.createBuffer(2,rate*2,rate)
    for(let side=0;side<2;side++){
      const samples=buffer.getChannelData(side)
      for(let n=0;n<18;n++){
        const start=Math.floor((.12+1.62*(n/18)**.78+rand(0,.08))*rate)
        const hz=rand(78,122), weight=rand(.14,.34)*(n<3?.65:1)
        let phase=0, air=0
        for(let j=0;j<.19*rate;j++){
          const t=j/rate
          phase+=2*Math.PI*hz*(.7+.9*Math.exp(-42*t))/rate
          air+=.28*(rand(-1,1)-air)
          const step=Math.sin(phase)+.38*Math.sin(2.15*phase)
          samples[start+j]+=weight*Math.min(1,t*220)*(step*Math.exp(-27*t)+air*Math.exp(-23*t))
        }
      }
    }
    calls.set('horde',buffer)
    return buffer
  }

  // Each warning occupies one voice, even for a whole pack. Render on
  // first use, retaining at most five mono clips (1.1 MB in total).
  function warning(kind) {
    if (calls.has(kind)) return calls.get(kind)
    const rate=16000, tau=2*Math.PI
    const clip=ctx.createBuffer(1,3.5*rate,rate), y=clip.getChannelData(0)
    const air=noise.getChannelData(0), sin=Math.sin
    function sound(begin, length, sample) {
      const start=Math.round(begin*rate), end=Math.min(y.length,start+Math.round(length*rate))
      let phase=0, rumble=0
      const pitch=hz=>(phase+=tau*hz/rate)
      for(let i=start;i<end;i++){
        rumble+=.16*(air[i]-rumble)
        const t=(i-start)/rate
        y[i]+=sample(t,t/length,pitch,air[i],rumble)
      }
    }
    switch(kind){
      case 'hound':
        // One high, distant call. Two lower throats answer from the same
        // bearing. Scoop up into the sustained vowel, then break and fall.
        for(const [start,len,hz,level] of [[.02,2.2,457,.61],[1.24,2.17,362,.75],[2.11,1.33,289,.63]]){
          sound(start,len,(t,u,pitch,breath,low)=>{
            const open=1-Math.exp(-10*u), fall=Math.max(0,u-.63)
            const f=hz*(.61+.43*open-1.63*fall*fall-.08*u
              +.018*sin(8*t)+.009*sin(32*t+1.1*sin(8*t))+.021*low)
            const p=pitch(f), mouth=Math.min(1,5*u,4*(1-u))
            const voice=sin(p)+.28*sin(2*p)+.10*sin(3*p)+.15*(1-mouth)*sin(.5*p)
            return level*mouth*(.78+.22*sin(Math.PI*u))*(voice+.12*low+.036*breath)
          })
        }
        break
      case 'howler':
        // The throat narrows as an irregular, breathy intake becomes voiced.
        for(const [start,len,hz] of [[.04,1.34,72],[1.57,1.82,86]]){
          sound(start,len,(t,u,pitch,air,low)=>{
            const p=pitch(hz*(1+.93*u+.08*sin(17*t)+.17*low))
            const rasp=sin(p)+.49*sin(.5*p)+.26*sin(3*p)
            const hiss=(.64*air+low)*(.68+.32*sin(p*2))
            return Math.min(1,3*u,9*(1-u))*(.64+.36*u)*(hiss+.52*u*rasp)
          })
        }
        break
      case 'charger':
        for(const start of [.15,.94,1.57,2.10,2.53,2.91,3.23]){
          sound(start,.38,(t,u,pitch,air,low)=>{
            const p=pitch(65+113*Math.exp(-29*t))
            const thud=sin(p)+.53*sin(2.22*p)+.29*sin(3.31*p)
            return Math.min(1,260*t)*(1.63*thud+1.5*low+.25*air)*Math.exp(-12*t)
          })
        }
        break
      case 'guard':
        // Irregular friction excites the same inharmonic steel resonances.
        for(const [start,len] of [[.02,.82],[1.16,.74],[2.03,1.34]]){
          sound(start,len,(t,u,pitch,air,low)=>{
            const p=pitch(393+24*low+4*sin(12*t))
            const ring=sin(p)+.56*sin(3.47*p)+.39*sin(5.1*p)
            const drag=(air+.29*ring)*(.49+.23*sin(37*t)+.3*low)
            return Math.min(1,360*t,6*(1-u))*(drag+.75*ring*Math.exp(-11*t))
          })
        }
        break
      case 'spitter':
        // Short interrupted aspirations through a closing throat. The air
        // excites the rasp directly, without pitched rising bubble tones.
        for(const [start,len,hz] of [[.05,.80,58],[1.25,.99,64],[2.44,1.06,72]]){
          let throat=0,grit=0
          sound(start,len,(t,u,pitch,air,low)=>{
            throat+=.048*(low-throat)
            grit+=.41*(air-grit)
            const p=pitch(hz*(.88+.19*sin(4.3*u)+.33*throat+.15*low))
            const catchBreath=.68+.32*sin(31*t+1.25*sin(13*t)+.45*low)
            const valve=.6+.4*sin(p+.55*sin(.47*p))
            const rasp=(grit-low)*(.28+.72*u)+.97*low+.85*throat
            const growl=.28*sin(p)+.20*sin(1.54*p+.7*low)+.14*sin(3*p+1.2*grit)
            return Math.min(1,8*u,6*(1-u))*catchBreath*(rasp*(.37+.83*valve)+growl*(1-.65*u))
          })
        }
        break
      default: return
    }
    // Air absorbs the upper harmonics at a distance. Let the direct sound
    // overtake its tree-line reflections as the source closes in.
    let body=0, echo=0
    for(let i=0;i<y.length;i++){
      const u=i/y.length
      body+=(.16+.73*u)*(y[i]-body)
      if(i>4200)echo+=.19*(y[i-2553]+.6*y[i-4191]-echo)
      y[i]=Math.min(1,i/300,(y.length-1-i)/1000)*Math.tanh((.034+.38*u*u)*body+.23*echo)
    }
    calls.set(kind,clip)
    return clip
  }

  function stopOmen() {
    for(const source of warnings){
      const t=ctx.currentTime, level=voices.get(source).gain
      level.cancelScheduledValues(t)
      level.setTargetAtTime(0,t,.008)
      source.stop(t+.045)
    }
    warnings.clear()
  }

  function playOmen(pan, {elite, remaining, partner}) {
    if(!Number.isFinite(remaining)||remaining<=0||warnings.size||!omens.includes(elite))return
    const primary=warning(elite)
    const secondary=partner&&voices.size<35&&Number.isFinite(partner.heading)&&omens.includes(partner.elite)
      ?warning(partner.elite):null
    const t=ctx.currentTime, close=t+Math.max(0,remaining-primary.duration)
    const pairPan=secondary?.86*Math.sin(partner.heading):0
    const mainLevel=secondary?.232:.29
    warningVoice(primary,pan,remaining,close,mainLevel)
    if(secondary)warningVoice(secondary,pairPan,remaining,close,.185)
    // At 8.5 seconds, an initially ambiguous low-passed reflection reaches
    // the listener. Leave a gap before the clear approach, reusing the PCM.
    const distant=remaining-5
    if(distant>.15&&voices.size<36){
      warningVoice(primary,pan,distant,t,mainLevel*.21,true)
      if(secondary&&voices.size<36)warningVoice(secondary,pairPan,distant,t,.039,true)
    }
    return true
  }

  function warningVoice(buffer,pan,remaining,t,level,distant=false) {
    // The opening lull ducks the entire ambient mix. Keep this cue on its
    // own fader, but observe the same mute, visibility and voice limits.
    const source=ctx.createBufferSource(), gain=ctx.createGain()
    const out=stereo(pan,ctx.destination)
    source.buffer=buffer
    let filter
    if(distant){
      filter=ctx.createBiquadFilter()
      filter.type='lowpass'
      filter.frequency.value=930
      filter.Q.value=-4
      source.playbackRate.value=.91
      source.connect(filter).connect(gain)
    }else source.connect(gain)
    gain.connect(out)
    gain.gain.value=0
    gain.gain.setTargetAtTime(level,t,.011)
    voices.set(source,gain)
    warnings.add(source)
    source.onended=()=>{
      warnings.delete(source)
      voices.delete(source)
      source.disconnect()
      filter?.disconnect()
      gain.disconnect()
      if(out!==ctx.destination)out.disconnect()
    }
    // Late joiners pick up the approaching sound at its current distance.
    source.start(t, Math.max(0,buffer.duration-remaining))
  }

  // Render a single stereo voice per discharge. The pressure front arrives
  // from the muzzle, then reflections scatter separately in each ear.
  function gunshot(weapon) {
    if(calls.has(weapon))return calls.get(weapon)
    const rifle=weapon==='rifle', pump=weapon==='shotgun'
    const rate=24000, tau=2*Math.PI, air=noise.getChannelData(0)
    const size=Math.round((pump?1.04:rifle?.62:.74)*rate)
    const clip=ctx.createBuffer(2,size,rate)
    const dry=new Float32Array(Math.round(rate*(pump?.29:rifle?.103:.152)))
    const weight=pump?1.53:rifle?.83:1
    const body=pump?79:rifle?157:119
    let phase=0, bass=0, mid=0, top=0
    for(let i=0;i<dry.length;i++){
      const t=i/rate, u=t/weight, n=air[i+(pump?16000:rifle?8000:0)]
      top+=.81*(n-top)
      mid+=(rifle?.48:pump?.22:.31)*(top-mid)
      bass+=.068*(mid-bass)
      // Pressure spike, gas turbulence and a short chest impact with
      // upper resonances that carry the hit on small speakers.
      const front=t*(rifle?4100:pump?1600:2800)
      const crack=1.8*(1-front)*Math.exp(-front)+
        (rifle?1.8:pump?.76:1.21)*(n-mid)*Math.exp(-t*(rifle?128:88))
      phase+=tau*body*(.72+1.84*Math.exp(-u*148)+.24*bass)/rate
      const thump=Math.sin(phase)+.47*Math.sin(phase*2.41)+.23*Math.sin(phase*4.78)
      const gas=2.05*(mid-bass)*Math.exp(-u*47)+2.24*bass*Math.exp(-u*30)
      dry[i]=Math.min(1,i/3,(dry.length-i)/180)*Math.tanh(crack+gas+
        (pump?.85:rifle?.38:.53)*thump*Math.exp(-u*(rifle?67:39)))
    }
    for(let side=0;side<2;side++){
      const out=clip.getChannelData(side)
      out.set(dry)
      const taps=side?[.017,.042,.078,.146,.231,.344]:[.012,.033,.065,.112,.188,.296]
      for(const delay of taps){
        const start=Math.round((delay*weight+rand(-.002,.002))*rate)
        const gain=.26*Math.exp(-delay*6.8), clarity=.8/(1+delay*18)
        let reflected=0
        for(let j=0;j<dry.length;j++){
          reflected+=clarity*(dry[j]-reflected)
          out[start+j]+=gain*reflected
        }
      }
      // Quick slide return, or two distinct strokes of a shotgun pump.
      const slide=pump?[[.298,.18],[.354,.31],[.511,.23],[.563,.32]]:
        rifle?[[.026,.15],[.067,.13]]:[[.039,.235],[.092,.167]]
      for(const [start,level] of slide){
        const offset=Math.round(start*rate), hz=pump?677:1150
        let rasp=0
        for(let j=0;j<rate*.064;j++){
          const t=j/rate, p=t*tau*hz
          rasp+=.46*(air[offset+j]-rasp)
          const steel=Math.sin(p)+.57*Math.sin(p*2.87)+.3*Math.sin(p*4.69)
          out[offset+j]+=level*Math.min(1,j/8)*Math.exp(-t*88)*(.51*steel+rasp+air[offset+j]*.39)
        }
      }
      let wash=0, low=0
      for(let i=0;i<size;i++){
        const t=i/rate
        wash+=.27*(air[i+side*size+37000]-wash)
        low+=.062*(wash-low)
        const tail=(.64*wash+.74*low)*Math.min(1,t*35)*Math.exp(-t*10/weight)
        out[i]=Math.min(1,(size-i-1)/490)*Math.tanh(1.24*(out[i]+tail))
      }
    }
    calls.set(weapon,clip)
    return clip
  }

  function stopShots() {
    shotTimes.fill(-Infinity)
    for(const source of reports){
      voices.get(source).gain.setTargetAtTime(0,ctx.currentTime,.006)
      source.stop(ctx.currentTime+.03)
    }
  }

  function playShot(e, player, pan) {
    const kind=e.weapon||player?.weapon
    const weapon=guns.includes(kind)?kind:'pistol'
    const slot=Number.isInteger(e.slot)&&e.slot>=0&&e.slot<4?e.slot:0
    const buffer=gunshot(weapon), now=ctx.currentTime
    // A co-op snapshot can deliver two or three rounds together. Restore
    // cadence per shooter, without inventing shots for interrupted bursts.
    const t=weapon==='rifle'?Math.max(now,shotTimes[slot]+.1):now
    if(t>now+.201||t-shotTimes[slot]<.045)return
    shotTimes[slot]=t
    const at=locate(e,listener||player,pan)
    const source=ctx.createBufferSource(), gain=ctx.createGain(), out=stereo(at.pan)
    source.buffer=buffer
    source.playbackRate.value=rand(.972,1.028)
    gain.gain.value=at.gain*rand(.89,.98)
    let filter
    if(at.clarity<.95){
      filter=ctx.createBiquadFilter()
      filter.type='lowpass'
      filter.frequency.value=10000*at.clarity**2
      filter.Q.value=-3
      source.connect(filter).connect(gain)
    }else source.connect(gain)
    gain.connect(out)
    voices.set(source,gain)
    reports.add(source)
    source.onended=()=>{
      reports.delete(source)
      voices.delete(source)
      source.disconnect()
      filter?.disconnect()
      gain.disconnect()
      if(out!==master)out.disconnect()
    }
    source.start(t)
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

  function play(name, pan = 0, e = {}, player = null) {
    if (!ready()) return
    if (name === 'win' || name === 'lose') {stopOmen();stopBossCalls()}
    if (name === 'win') return playDawn()
    if (e?.silent || voices.size >= 36 || (dawn && name !== 'click')) return
    if (name === 'omen') return playOmen(pan,e)
    if (name === 'shot') return playShot(e,player,pan)
    if(name.endsWith('Arrive'))return bossCall(name.slice(0,-6),e,player,true)
    if(name==='snarl'&&omens.includes(e.elite)&&bossClips.get(e.elite))return bossCall(e.elite,e,player)
    // Reserve room for warning beats, attacks and breaking defenses in crowds.
    if (voices.size > 22 && ['shuffle','distant','spark'].includes(name)) return
    const now = ctx.currentTime
    if (name !== 'pulse' && now - (last[name] ?? -10) < (intervals[name] ?? .046)) return
    last[name] = now
    if (name === 'roar' && !Number.isFinite(e.x) && nearest && !nearest.dead) {
      if(nearest.elite)return
      e = nearest
      player = listener
    }
    // Team warnings can be emitted while the host is simulating another player.
    const at = locate(e, /^(howler|charger|spitter|guard|hound)/.test(name) ? listener||player : player, pan)
    let out = stereo(at.pan)
    function tone(from, to, volume, length, delay = 0, attack = .005) {
      if (voices.size >= 36) return
      const source = ctx.createOscillator()
      source.frequency.setValueAtTime(from, now + delay)
      source.frequency.exponentialRampToValueAtTime(to, now + delay + length * .65)
      layer(out, source, volume*at.gain, delay, attack, length)
    }
    function rustle(from, to, volume, length, delay = 0, attack = .004, bus = out) {
      if (voices.size >= 36) return
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
      source.buffer = noise
      filter.type = 'bandpass'
      filter.Q.value = .82
      filter.frequency.setValueAtTime(from*at.clarity, now + delay)
      filter.frequency.exponentialRampToValueAtTime(to*at.clarity, now + delay + length * .48)
      layer(bus, source, volume*at.gain, delay, attack, length, filter)
    }
    const pitch = rand(.91, 1.1)
    switch (name) {
      case 'step': {
        const stride = (player?.sprinting ? .22 : .16) * rand(.91,1.04)
        out = stereo((e.foot||0)*.07)
        // Heel strike, sole compression, then the loose litter at toe-off.
        rustle(385*pitch, 126, .46*stride, .15)
        tone(108*pitch, 62, .08*stride, .13, .005, .007)
        rustle(rand(950,2050), 510, .16*stride, .13, rand(.025,.043), .014)
        break
      }
      case 'shuffle': {
        const heavy = e.kind === 'brute', running = e.kind === 'runner'
        rustle((heavy?280:480)*pitch, 118, heavy?.12:.06, running?.15:.26)
        rustle(running?1710:1060, 290, .036, running?.16:.32, .034, running?.008:.05)
        break
      }
      case 'roll':
        rustle(1550, 300, .52, .6, 0, .08)
        tone(108, 55, .23, .26, .17)
        break
      case 'swing': rustle(390, 2500 * pitch, .24, .34, 0, .09); break
      case 'hit':
        tone(184 * pitch, 46, .45, .28)
        rustle(1950, 220, .85, .26)
        break
      case 'bite':
        // Fabric tearing, a short snap and a low chest impact.
        rustle(1850, 480, .49, .24)
        rustle(4100, 680, .49, .086, .034)
        rustle(2700, 420, .34, .12, .114)
        tone(122, 39, .59, .61, .032)
        rustle(560, 85, .72, .48, .05)
        break
      case 'hurt':
        tone(130, 50, .46, .48)
        tone(165, 92, .19, .42, .04)
        rustle(530, 110, 1, .43)
        break
      case 'grenade':
        // Short low boom, a mid-range crack for phone speakers, then
        // staggered, quieter reflections from the trees.
        tone(148*pitch, 35, .5, .62, 0, .006)
        rustle(2450, 315, .85, .2, 0, .003)
        rustle(620*pitch, 88, 1.06, .74, .014, .011)
        rustle(720, 135, .36, .63, .102, .023, stereo(-.6))
        rustle(475, 91, .29, .78, .2, .032, stereo(.56))
        break
      case 'flashbang':
        rustle(4300, 480, .74, .34, 0, .003)
        tone(182, 48, .44, .36, .008)
        rustle(1150, 240, .29, .76, .076)
        tone(1810, 1630, .038, .87, .045, .015)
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
      case 'hammer':
        for (const delay of [0, .167]) {
          const hz = (delay ? 307 : 283) * pitch
          tone(hz, hz * .9, delay ? .18 : .135, .173, delay, .002)
          tone(hz * 2.46, hz * 2.41, .073, .101, delay, .002)
          rustle(1770, 579, .29, .117, delay, .002)
        }
        break
      case 'fireHit':
        tone(137,56,.22,.19)
        rustle(1470,240,.51,.35)
        for(const delay of [.016,.06,.115,.18,.24])rustle(4700,1550,.22,.066,delay)
        rustle(2950,760,.27,.58,.04,.07)
        break
      case 'wallHit':
      case 'breach': {
        const broken = name === 'breach', hz = (e.kind==='fence'?284:193)*pitch
        if (e.kind==='rock') {
          tone(108*pitch, 53, .29, .22)
          tone(694*pitch, 481, .091, .08)
          rustle(3440, 718, .47, .16)
          if (broken) for (const delay of [.06,.13,.24,.37,.53]) {
            rustle(rand(650,1940), 222, .53*(1-delay), .29, delay)
            tone(rand(105,254), 65, .18*(1-delay), .11, delay)
          }
          break
        }
        if (e.kind==='tent') {
          tone(147*pitch, 62, .25, .25)
          rustle(860, 218, .57, .3)
          if (broken) {
            rustle(3310, 1220, .34, .4, .06)
            rustle(1270, 310, .48, .6, .19, .078)
            tone(693*pitch, 428, .11, .15, .37)
          }
          break
        }
        // A broad impact excites the plank, followed by a splintering crack.
        tone(hz, hz*.49, .25, .28)
        tone(hz*2.43, hz*2.37, .072, .13, .008)
        rustle(1020*pitch, 211, broken?.74:.53, .32)
        rustle(rand(2240,3590), 615, .34, .143, rand(.018,.051))
        if (broken) {
          rustle(2350, 274, .54, .58, .095, .047)
          tone(131, 48, .31, .49, .31, .008)
          for (const delay of [.245,.387,.524]) {
            rustle(rand(563,1480), 184, .46*(1-delay), .38, delay)
          }
        }
        break
      }
      case 'light':
        rustle(3700, 940, .38, .19)
        rustle(510, 190, .96, .97, .065, .105)
        break
      case 'heal':
        if(e.gain){
          rustle(3450,1180,.29,.13)
          rustle(1440,2750,.26,.23,.11,.028)
          rustle(1920,650,.24,.25,.32,.039)
          break
        }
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
      case 'surge': {
        // A low impact followed by staggered calls, leaving the centre
        // for weapon transients, heartbeat and close-range bite warnings.
        tone(128,41,.22,.86,0,.022)
        rustle(610,92,.32,.72,0,.032)
        const ground=ctx.createBufferSource()
        ground.buffer=stampede()
        layer(master,ground,.34,0,.81,8)
        const flank=Math.random()<.5?-1:1
        for(const [side,delay,speed,gain] of [[-.72,0,.76,.48],[.79,.21,1.19,.43],[.18,.34,.91,.34]]){
          const call=ctx.createBufferSource()
          call.buffer=moan(false)
          call.playbackRate.value=speed*pitch
          layer(stereo(side*flank),call,gain*.26,delay,.17,4.5)
        }
        moanAt=now+1.8
        break
      }
      case 'chargerCast':
        for (const delay of [0, .18]) {
          tone(148, 46, .21, .34, delay, .012)
          rustle(870, 230, .64, .32, delay)
        }
        break
      case 'chargerRush':
        rustle(270, 1480, .73, .74, 0, .16)
        tone(66, 109, .14, .6, 0, .13)
        break
      case 'spitterCast':
        rustle(430, 218, .38, .26, 0, .047)
        rustle(950, 3200, .32, .36, .14, .019)
        rustle(2460, 800, .19, .51, .18, .027)
        break
      case 'spitterBurst':
        rustle(1500, 810, .54, .29)
        rustle(3750, 1930, .25, 1.26, .02, .13)
        break
      case 'guardBlock':
        tone(392, 318, .12, .19)
        tone(1355, 1190, .067, .31)
        rustle(1890, 410, .43, .17)
        break
      case 'howlerCharge':
        rustle(290,1620,.23,.72,0,.28)
        tone(51,116,.095,.65,0,.19)
        break
      case 'howlerCall':
        bossCall('howler',e,player)
        rustle(1700,560,.16,.92,0,.13)
        break
      case 'snarl':
      case 'roar':
      case 'distant': {
        const bark = name === 'snarl', distant = name === 'distant'
        const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
        source.buffer = moan(bark)
        const speed = pitch*(e.kind==='brute' ? .73 : e.kind==='runner' ? 1.29 : 1)
        source.playbackRate.value = speed
        filter.type = 'lowpass'
        filter.frequency.value = (distant?3600:5470)*at.clarity
        const length = source.buffer.duration/speed
        // The clip contains its own breath envelope. Keep the centre audible.
        layer(out, source, (bark?.235:distant?.095:.17)*at.gain, 0, length*.18, length*2.9, filter)
        if (bark) rustle(1450*pitch, 460, .10, .35, .015, .039)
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
      case 'spark':
        rustle(rand(1600, 3600), 480, rand(.035, .082), rand(.035, .094))
        if (Math.random() < .27) rustle(910, 324, .046, .15, .029)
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

  function update({danger, fire, hp, pulse, player, enemies, calm=false} = {}) {
    if (calm !== lull) {
      lull = calm
      if (ctx && !quiet()) {
        // Duck the tail of the previous fight, leaving the fire barely audible.
        // Rise with the first roar without overriding mute or app suspension.
        master.gain.setTargetAtTime(lull ? .024 : .29, ctx.currentTime, lull ? .055 : .08)
        if(lull)stopBossCalls()
        nextMix = 0
      }
    }
    if (!ready() || dawn) return
    const t = ctx.currentTime, threat = calm ? 0 : clamp(danger), heat = clamp(fire)
    heartbeat(t, threat, pulse, hp)
    if (t < nextMix) return
    nextMix = t + .084
    // Keep calls tied to live threats, including after a restart or a kill.
    listener = player
    nearest = null
    let range = Infinity,caller=null,within=11
    if (calm) return
    if (player && enemies) for (const enemy of enemies) {
      if (enemy.dead || enemy.hp<=0) continue
      const distance = Math.hypot(enemy.x-player.x,enemy.z-player.z)
      if (distance < range) { range = distance; nearest = enemy }
      if(enemy.elite&&distance<within&&t>=(bossNext.get(enemy.elite)||0)&&bossClips.get(enemy.elite)){
        caller=enemy;within=distance
      }
    }
    if(caller&&t>=voiceFree)bossCall(caller.elite,caller,player)
    // No continuous noise bed. Only sparse, very soft pops near a lit fire.
    if (heat > .1 && t >= crackleAt) {
      play('spark', rand(-.32, .32))
      crackleAt = t + rand(.9, 2.25) / heat
    }
    if (threat > .18 && t >= moanAt && nearest && !nearest.elite && t-(last.snarl ?? -10)>.59) {
      play(threat > .73 ? 'roar' : 'distant', 0, nearest, player)
      moanAt = t + rand(5.2, 8.3) / Math.max(.45, threat)
    }
  }

  window.ZSound = {
    start, play, update, stopOmen,
    mute(value) { if (muted !== !!value) { muted = !!value; sync() } },
    suspend() { if (!paused) { paused = true; sync() } },
    resume() { paused = false; sync() }
  }
})()
