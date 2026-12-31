// A small source–filter speech synthesizer. No recordings or speech service.
const Mumble=(()=>{
 const rate=24000,tau=2*Math.PI
 const random=(a,b)=>a+(b-a)*Math.random()
 const clamp=x=>Math.max(0,Math.min(1,x))
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
 // First three vocal-tract resonances, in Hz. 'x' is a relaxed central vowel.
 const vowels={
  a:[715,1220,2610],e:[500,1790,2520],i:[310,2120,2860],
  o:[490,900,2480],u:[330,810,2230],x:[460,1370,2440]
 }
 const transitions={
  m:[265,1010,2150],n:[290,1580,2350],l:[370,1250,2500],r:[365,1190,1600],
  w:[300,695,2100],y:[290,2120,2980],b:[280,930,2250],d:[320,1810,2720],
  g:[350,1540,2220],k:[380,1670,2230],t:[360,1790,2730],p:[315,950,2410]
 }
 // Consonant/vowel pairs, breaks between groups, and syllable pitch accents.
 const phrases=[
  ['munila felo', [0,3,1,-2,-4]],
  ['hori nemu', [1,4,-2,-4]],
  ['welu kamina', [0,-2,2,4,-3]],
  ['nobo rima', [0,-3,0,4]],
  ['limx sewano', [2,-1,1,3,-4]],
  ['yuka meli', [1,5,0,-3]],
  ['mxra donu', [-1,1,4,-2]],
  ['binu layxwo', [2,0,-2,1,-3]],
  ['fumx kire', [0,-3,0,3]],
  ['golx pinamu', [3,0,2,0,-4]]
 ]
 let context,own=false,current,last=-1,order=[]
 function render(ctx,female){
  if(!order.length)order=phrases.map((_,i)=>i)
  let pick=Math.floor(Math.random()*order.length)
  if(order[pick]===last)pick=(pick+1)%order.length
  last=order.splice(pick,1)[0]
  const [line,tones]=phrases[last]
  const base=(female?191:122)*random(.934,1.067),scale=(female?1.115:1)*random(.978,1.022)
  const beat=random(.225,.259),notes=[]
  let duration=.018
  for(const group of line.split(' ')){
   for(let j=0;j<group.length;j+=2){
    const end=j+2===group.length,index=notes.length
    const length=beat*random(.85,1.13)+(end?.071:0)
    notes.push({start:duration,length,c:group[j],v:group[j+1],end,
     accent:tones[index]+random(-.7,.7),gain:random(.72,1.04)*(index===0?.825:1)})
    duration+=length
   }
   duration+=random(.039,.107)
  }
  const buffer=ctx.createBuffer(1,Math.ceil(duration*rate),rate),out=buffer.getChannelData(0)
  // Cascaded all-pole resonators. Update coefficients in 1 ms steps, keeping
  // filter memory and glottal phase continuous across syllable boundaries.
  const poles=[123,132,176,249].map(band=>{
   const r=Math.exp(-Math.PI*band/rate)
   return {r,a:0,b:r*r,gain:0,p:0,q:0}
  })
  let phase=0,jitter=1,shimmer=1,low=0,prev=0,peak=0,power=0
  for(let j=0;j<notes.length;j++){
   const {start,length,c,v,end,accent,gain}=notes[j]
   const prevNote=notes[j-1],next=notes[j+1],first=!prevNote||prevNote.end
   const nasal=c==='m'||c==='n',stop='ptkbdg'.includes(c),hiss='sfh'.includes(c)
   const vowel=vowels[v],onset=transitions[c]||vowel
   const lead=first?accent-1.75:(prevNote.accent+accent)*.5
   const tail=end?accent+(accent>2?1.45:-3.7):(next.accent+accent)*.5
   const count=Math.round(length*rate),offset=Math.round(start*rate)
   for(let n=0;n<count;n++){
    const t=n/rate,u=n/count
    const open=smooth((t-(stop?.048:hiss?.042:.009))/(nasal?.084:.059))
    const release=smooth((u-.48)/.52)
    if(n%24===0){
     for(let k=0;k<poles.length;k++){
      const pole=poles[k]
      let f=k===3?3460:onset[k]+open*(vowel[k]-onset[k])
      if(k<3){
       const toward=end?vowels.x:transitions[next.c]||vowels[next.v]
       f+=release*(toward[k]-f)*(end?.26:.55)
      }
      pole.a=2*pole.r*Math.cos(tau*f*scale/rate)
      pole.gain=1-pole.a+pole.b
     }
    }
    const tone=lead+(accent-lead)*smooth(u/.4)+(tail-accent)*release+.39*Math.sin(31*(t+start))+.19*Math.sin(46*t)
    phase+=base*jitter*Math.pow(2,tone/12)/rate
    if(phase>=1){phase--;jitter=random(.987,1.013);shimmer=random(.954,1.046)}
    // A gradual opening followed by rapid glottal closure. Quiet aspiration
    // and filtered noise form the breath, fricatives and stop releases.
    const flow=phase<.44?Math.sin(Math.PI*phase/.44):phase<.539?-4.444*Math.sin(Math.PI*(phase-.44)/.099):0
    const noise=Math.random()*2-1
    low+=.39*(noise-low)
    const voice=stop||hiss?open:(nasal?.58:.7)+open*(nasal?.42:.3)
    let sample=(flow*shimmer+(.34+phase*.14+release*.28)*noise)*voice
    if(c==='h')sample+=1.25*noise*(1-open)
    for(const p of poles){
     const x=sample*p.gain+p.a*p.p-p.b*p.q
     p.q=p.p;p.p=x;sample=x
    }
    const burst=stop&&t>.033?Math.exp(-145*(t-.033)):0
    const breath=(c==='s'?.42:c==='f'?.29:.026)*(1-open)+.02+release*.04
    const x=sample
    sample=x-prev*.76
    prev=x
    const fade=(first?smooth(t/.041):.23+.77*smooth(t/.026))*(end?1-smooth((u-.52)/.48):1-.77*smooth((u-.81)/.19))
    const value=(sample+(noise-low)*(burst*.79+breath))*fade*gain
    out[offset+n]=value
    peak=Math.max(peak,Math.abs(value));power+=value*value
   }
  }
  const volume=Math.min(.25/peak,.041/Math.sqrt(power/out.length))
  for(let i=0;i<out.length;i++)out[i]=.183*Math.tanh(out[i]*volume/.183)
  return buffer
 }
 function stop(){
  if(!current)return
  const voice=current;current=null
  voice.onended=null;voice.stop();voice.disconnect()
 }
 function use(ctx){
  if(context===ctx)return
  stop()
  if(own&&context?.state!=='closed')context.close().catch(()=>{})
  context=ctx;own=false
 }
 function speak(gender){
  stop()
  if(CampBGM.blocked())return 0
  if(!context||context.state==='closed'){
   if(typeof AudioContext==='undefined')return 0
   context=new AudioContext();own=true
  }
  if(!own&&context.state!=='running')return 0
  const voice=context.createBufferSource()
  voice.buffer=render(context,gender==='female')
  voice.connect(CampBGM.output(context))
  voice.onended=()=>{voice.disconnect();if(current===voice)current=null}
  current=voice
  voice.start()
  if(own&&context.state==='suspended')context.resume().catch(()=>{if(current===voice)stop()})
  return voice.buffer.duration
 }
 return {speak,stop,use}
})()
