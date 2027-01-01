// Game Foley. One mono recording bank decoded on the first unmute. All
// offsets are 24 kHz sample frames, independent of the output device rate.
const CampAudio=(()=>{
 const bank={
  boot0:[0,9048],
  boot1:[10248,10272],
  boot2:[21720,9240],
  boot3:[32160,8880],
  boot4:[42240,8640],
  boot5:[52080,8064],
  boot6:[61344,8136],
  cut0:[70680,10080],
  cut1:[81960,9456],
  cut2:[92616,11784],
  split:[105600,22152],
  fall:[128952,19416],
  sizzle:[149568,60120],
  simmer:[210888,44880],
  water:[256968,18240],
  scrape:[276408,10248],
  crumble:[287856,10320],
  brittle:[299376,9768],
  swish:[310344,9360],
  sip:[320904,22800],
  gulp:[344904,17400],
  crunch:[363504,12216],
  chew:[376920,7440],
  chew2:[385560,6960],
  soft:[393720,7152],
  soft2:[402072,5952],
  clink:[409224,7536],
  tap:[417960,10632],
  dish:[429792,11376]
 }
 let ctx,buffer,bus,ready,chime
 const loops=new Map(),voices=new Set(),previous={}
 const enabled=()=>ctx&&buffer&&ctx.state==='running'&&!muted&&!document.hidden&&
  !Tempo.paused&&!Journey.current?.paused
 const random=(a,b)=>a+Math.random()*(b-a)
 function init(context){
  if(ctx)return ready
  ctx=context
  bus=ctx.createGain()
  bus.gain.value=.74
  bus.connect(typeof CampBGM==='undefined'?ctx.destination:CampBGM.output(ctx))
  const load=path=>fetch(path).then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data)).catch(()=>null)
  load('assets/field-chime.wav').then(b=>{chime=b})
  ready=load('assets/camp.wav').then(b=>{buffer=b;return !!b})
  return ready
 }
 function quiet(){
  for(const node of voices)node.stop()
  voices.clear()
  for(const {node} of loops.values())node.stop()
  loops.clear()
 }
 // First permanent album entry. Like the UI tap it can play while the
 // simulation is paused, never queued for a future unmute or app resume.
 function discovery(){
  if(!chime||ctx.state!=='running'||muted||document.hidden)return
  play(chime,0,chime.duration,.105,1,0,0,11000)
 }
 // A sharp paper crack and a short falling pitch, through the same mute/fade bus as footsteps.
 let pop
 function celebrate(tier){
  if(!ctx||ctx.state!=='running'||muted||document.hidden)return
  if(!pop){
   const sr=ctx.sampleRate
   pop=ctx.createBuffer(1,Math.ceil(sr*.18),sr)
   const wave=pop.getChannelData(0)
   let last=0
   for(let i=0;i<wave.length;i++){
    const t=i/sr,noise=Math.random()-.5
    const pitch=2*Math.PI*(375*t+8*(1-Math.exp(-110*t)))
    wave[i]=Math.min(1,t*3200)*(.65*Math.sin(pitch)*Math.exp(-32*t)+.6*(noise-.45*last)*Math.exp(-80*t))
    last=noise
   }
  }
  play(pop,0,pop.duration,.21+.018*tier,1,0,0,7600)
  if(tier>=2)play(pop,0,pop.duration,.095,1.42,.32,.072,8500)
  if(tier>=4)play(pop,0,pop.duration,.08,1.85,-.32,.14,9200)
 }
 function layer(id,volume,rate=1,pan=0,delay=0,filter=11000){
  if(!enabled()||!bank[id]||volume<=0)return
  const [from,length]=bank[id]
  play(buffer,from/24000,length/24000,volume,rate,pan,delay,filter)
 }
 function play(sample,offset,duration,volume,rate,pan,delay,filter){
  if(voices.size>22)return
  const when=ctx.currentTime+delay
  const node=ctx.createBufferSource(),gain=ctx.createGain()
  node.buffer=sample;node.playbackRate.value=rate;gain.gain.value=volume
  node.connect(gain)
  let out=gain
  if(filter<11000){
   const tone=ctx.createBiquadFilter()
   tone.frequency.value=filter;tone.Q.value=.35;out.connect(tone);out=tone
  }
  if(pan&&ctx.createStereoPanner){
   const stereo=ctx.createStereoPanner();stereo.pan.value=pan
   out.connect(stereo);out=stereo
  }
  out.connect(bus);voices.add(node)
  node.onended=()=>{voices.delete(node);node.disconnect();out.disconnect()}
  node.start(when,offset,duration)
 }
 function choose(key,options){
  const remaining=options.filter(x=>x!==previous[key])
  return previous[key]=remaining[Math.floor(Math.random()*remaining.length)]
 }
 function foot(side,x,z,weight){
  if(!enabled()||!s?.site)return
  const {site}=s
  const deck=s.layout?.some(p=>p.type==='deck'&&Math.abs(x-p.x)<Layout.dimensions(p)[0]/2&&Math.abs(z-p.z)<Layout.dimensions(p)[1]/2)
  const shore=Field.shore(s.map,x+site.x,z+site.z)
  const gravel=shore<8||Roads.contains?.(s,x,z)
  const snow=s.map===2
  const volume=weight*random(.135,.177),pan=.16*side
  const shoe=choose('foot',gravel?['boot4','boot5','boot6']:['boot0','boot1','boot2','boot3'])
  layer(shoe,volume*(deck?.45:1),random(.74,.96)*(snow?.83:1),pan,0,deck?1150:snow?2500:gravel?8900:4600)
  if(deck)layer('cut2',volume*.84,random(.61,.72),pan,0,1450)
  else if(shore<2.6||Game.weather(s).rain)layer('water',volume*.22,random(1.4,1.7),pan,.018)
  else if(!gravel)layer('crumble',volume*.19,random(.78,.99),pan,.025)
 }
 // Short decaying transients add variation to close-up cooking without a
 // continuously running synthesizer. Track them like the recorded sounds.
 function crack(level,pitch){
  if(voices.size>=22||!ctx.createOscillator)return
  const node=ctx.createOscillator(),amp=ctx.createGain(),now=ctx.currentTime
  node.frequency.setValueAtTime(pitch,now)
  node.frequency.exponentialRampToValueAtTime(pitch*.22,now+.026)
  amp.gain.setValueAtTime(0,now)
  amp.gain.linearRampToValueAtTime(.047*level,now+.001)
  amp.gain.exponentialRampToValueAtTime(.00001,now+.044)
  node.connect(amp);amp.connect(bus);voices.add(node)
  node.onended=()=>{voices.delete(node);node.disconnect();amp.disconnect()}
  node.start();node.stop(now+.05)
 }
 function cue(name,gain=1){
  if(!enabled())return
  const tone=random(.91,1.065),v=gain*random(.84,1)
  switch(name){
   case 'axe':
    layer(choose('axe',['cut0','cut1','cut2']),v*.44,tone*1.08,.07)
    layer('fall',v*.27,tone*1.4,.08,.016,1380)
    break
   case 'roast':
    crack(v,random(1200,2150))
    layer('brittle',v*.032,tone*1.8,.06,.004,4500);break
   case 'grind':
    layer('crumble',v*.09,tone*.81,-.05,0,4900)
    layer('scrape',v*.048,tone*1.16,.04,.046,3400);break
   case 'smokeLid':
    layer('dish',v*.083,tone*.74,.055,0,3300)
    layer('sizzle',v*.064,tone*.92,.09,.035,4200);break
   case 'pour':
    layer('water',v*.106,tone*.91,-.04)
    layer('water',v*.065,tone*1.18,.06,.32,6300);break
   case 'split': layer('split',v*.33,tone*.89);break
   case 'fall':
    layer('fall',v*.52,tone*.84)
    layer('split',v*.16,tone*1.15,.18,.126)
    layer('boot0',v*.18,.6,-.18,.052);break
   case 'saw': layer('swish',v*.145,tone*.58);break
   case 'chop': layer(choose('chop',['cut1','cut2']),v*.19,tone*1.23,.06);break
   case 'stir': layer('scrape',v*.083,tone*.77,.09,0,5200);layer('water',v*.045,tone*1.52);break
   case 'clink': layer(choose('metal',['tap','clink','dish']),v*.11,tone,.05);break
   case 'sip': layer('sip',v*.095,tone,.01);layer('chew2',v*.044,.79,0,.46);break
   case 'bite': layer(choose('bite',['chew','chew2']),v*.095,tone);layer('brittle',v*.035,tone*.92,0,.083);break
   case 'crunch': layer('crunch',v*.118,tone);layer('crumble',v*.069,tone*.87,0,.078);break
   case 'chew': layer(choose('jaw',['chew','chew2','crumble']),v*.042,tone*.92,0,0,3900);break
   case 'water': layer('water',v*.145,tone);break
   case 'rustle': layer(choose('leaf',['swish','crumble','boot1']),v*.071,tone*.72,-.05,0,4700);break
   case 'find':
    // A small knock as the object comes loose, then a brighter ring.
    layer('tap',v*.098,tone*.93,-.09)
    layer('clink',v*.073,tone*1.18,.04,.103)
    break
   case 'stone': layer('cut1',v*.21,tone*1.31);layer('split',v*.106,tone*1.55,0,.039);break
  }
 }
 // Sustain a single cooking loop while the pan or pot is active. Let the
 // tail decay if the actor walks away, the camera pauses or the job ends.
 function bed(name,gain=1){
  if(!enabled()||!['simmer','sizzle'].includes(name))return
  const time=ctx.currentTime
  let item=loops.get(name)
  if(!item){
   const node=ctx.createBufferSource(),level=ctx.createGain()
   const [from,n]=bank[name]
   node.buffer=buffer;node.loop=true;node.loopStart=from/24000;node.loopEnd=(from+n)/24000
   node.playbackRate.value=random(.96,1.025)
   node.connect(level);level.connect(bus);level.gain.value=0
   item={node,level};loops.set(name,item)
   node.onended=()=>{if(loops.get(name)===item)loops.delete(name);node.disconnect();level.disconnect()}
   node.start(time,node.loopStart)
  }
  const param=item.level.gain
  param.cancelScheduledValues(time)
  param.setTargetAtTime(gain*(name==='simmer'?.091:.129),time,.047)
  param.setTargetAtTime(0,time+.14,.076)
  item.node.stop(time+.59)
 }
 return {init,foot,cue,bed,quiet,discovery,celebrate,get ready(){return ready}}
})()
