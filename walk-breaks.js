'use strict'
// Keep the original route and every animation cue in their own time domain.
// A pause stretches the viewing clock only. Seeking to a saved time therefore
// needs no counters, extra rewards or replay of the earlier breaks.
const WalkBreaks=(()=>{
 const {min,max,round,abs,sin,PI}=Math
 const seconds=4
 const clamp=x=>min(1,max(0,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x))
 const span=l=>l.to-l.from
 function distribute(legs,count,size,place){
  const slots=legs.map(leg=>({leg,n:0}))
  if(!slots.length)return
  for(let i=0;i<count;i++){
   const best=slots.reduce((a,b)=>size(b.leg)/(b.n+1)>size(a.leg)/(a.n+1)?b:a)
   best.n++
  }
  for(const {leg,n} of slots)for(let i=1;i<=n;i++)place(leg,i/(n+1))
 }
 // Rest with the tools supported, between strikes, planks or casts. All
 // fractions refer to the existing FieldActivity and Logging animations.
 function workPoint(leg,ratio){
  const p=leg.stop
  let beats
  if(p.kind==='wood')beats=[.299,.529,.664,.797,.881]
  if(p.kind==='build'||p.kind==='pipe'||p.kind==='stairs')return ratio===.75?.93:ratio<=.34?1/3:2/3
  if(p.kind==='bamboo')return .62
  if(p.kind==='process')beats=[.17,.3275,.485,.6425,.8]
  if(p.kind==='hunt')beats=[.08,.86]
  if(p.kind==='fish'){
   const n=p.casts?.length||1
   return n>1?min(n-1,max(1,round(ratio*n)))/n:.39
  }
  return beats?beats.reduce((a,b)=>abs(a-ratio)<=abs(b-ratio)?a:b):ratio
 }
 function plan(legs,{trailBreaks=0,workBreaks=0},speedAt,sample,dry){
  const walks=legs.filter(l=>l.mode==='walk'),works=legs.filter(l=>l.mode==='work')
  const meters=walks.reduce((n,l)=>n+l.meters,0),labor=works.reduce((n,l)=>n+span(l),0)
  const times=[]
  // Search outwards from the target distance for a dry, reasonably flat
  // place. Invert the real terrain-dependent gait, including encounter waits.
  function trail(leg,ratio){
   const goal=leg.meters*ratio
   for(let k=0;k<2*leg.meters+2;k++){
    const d=goal+(k%2?1:-1)*Math.ceil(k/2)
    if(d<.9||leg.meters-d<.9)continue
    const [x,z]=sample(leg,d)
    if(!dry(x,z))continue
    let a=leg.from,b=leg.to
    for(let j=0;j<24;j++){
     const mid=(a+b)/2
     if(speedAt(leg,mid)<d)a=mid
     else b=mid
    }
    if(leg.wait&&a>=leg.start-.7&&a<=leg.start+leg.wait+.7)continue
    if(times.some(t=>abs(a-t)<1))continue
    times.push(a)
    return
   }
  }
  distribute(walks,trailBreaks,l=>l.meters,trail)
  distribute(works,workBreaks,span,(leg,ratio)=>{
   const t=leg.from+span(leg)*workPoint(leg,ratio)
   times.push(times.some(q=>abs(q-t)<.3)?leg.from+span(leg)*ratio:t)
  })
  times.sort((a,b)=>a-b)
  function frame(clock){
   let main=clock,phase=null,motion=1
   for(const at of times){
    if(main>=at&&main<at+seconds){
     phase=(main-at)/seconds;motion=0;main=at
     break
    }
    if(main>=at+seconds)main-=seconds
    // Slow the final stride, then smoothly accelerate from planted feet.
    const gap=main-at
    if(abs(gap)<.35){
     const u=abs(gap)/.35
     main=at+gap*u*(2-u);motion=ease(u)
     break
    }
    if(gap<0)break
   }
   let covered=0,done=0,distance
   for(const l of walks){
    if(main>=l.to)covered+=l.meters
    else if(main>=l.from){distance=speedAt(l,main);covered+=distance}
   }
   for(const l of works)done+=min(span(l),max(0,main-l.from))
   return {main,phase,motion,distance,walkProgress:meters?clamp(covered/meters):0,workProgress:labor?clamp(done/labor):0}
  }
  return {extra:seconds*times.length,frame}
 }
 function breathe(pose,u,walking){
  const settle=ease(u/.17)*ease((1-u)/.2)
  const exhale=.5-.5*Math.cos(u*4*PI)
  pose.walk=0
  if(walking){
   // Keep the bucket in the right hand and use the left forearm to wipe
   // the brow. Follow the head through the breath instead of a fixed point.
   pose.lean=settle*(.08+.09*exhale)
   pose.bendDown=.075*settle*exhale
   pose.focus=settle*(.14*exhale-.09)
   pose.look=(pose.look||0)*(1-settle)+.23*settle*sin(2*PI*u)
   const wipe=ease((u-.1)/.28)*ease((.91-u)/.28)
   const hand=pose.leftHand=[.22,1.1,.29,wipe]
   pose.atMouth=mouth=>{
    hand[0]=mouth.x+.13-.175*ease((u-.37)/.28)
    hand[1]=mouth.y+.076
    hand[2]=mouth.z+.052+.2*sin(PI*wipe)+.022*Number(!!pose.hat)
   }
  }else{
   // Preserve hand targets, grip and planted feet on the workbench.
   pose.lean=(pose.lean||0)-(.092+.04*exhale)*settle
   pose.focus=(pose.focus||0)-.22*settle
   pose.look=(pose.look||0)+.26*settle
   if(pose.workAim){
    const [x,y,z]=pose.workAim
    pose.workAim=[x+.25*settle,y+.48*settle,z]
   }
  }
  pose.mouth=.14*settle*exhale
 }
 return {plan,breathe}
})()
if(typeof module!=='undefined')module.exports=WalkBreaks
