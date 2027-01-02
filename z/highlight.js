// Short, client-side action replay. Keep just the recent lead-in and the
// best clip. No video capture, live game references or extra network traffic.
const ZHighlight=(()=>{
 'use strict'
 const lead=3.05,tail=1.35,interval=1/15,windowSeconds=2.25,injection=3
 const history=lead+injection
 const effects=new Set(['hit','shot','swing','counter','grenade','flashbang','spitterBurst','fireHit','breach','howlerKill','eliteKill'])
 function camper(p,identity){
  const {x,y,z,a,hp,speed,swing,gun,hurt,roll,stumble,weapon,lantern,oil,bandaged,work,down,rescue,reviving,riseLeft}=p
  const job=p.holding
  const holding=job&&{key:job.key,x:job.x,z:job.z,a:job.a,progress:job.progress,reinforcing:job.reinforcing}
  return {identity,slot:p.slot??0,x,y,z,a,hp,speed,swing,gun,hurt,roll,stumble,weapon,lantern,oil,bandaged,work,down,rescue,reviving,riseLeft,
   vault:p.vault?{lift:p.vault.lift}:null,holding}
 }
 function infected(e){
  const {id,kind,elite,x,y,z,a,reach,wind,hp,max,speed,tracking,blind,howl,cast,dash,swing,windup,stun,dead,hurt,aimX,aimZ}=e
  return {id,kind,elite,x,y,z,a,reach,wind,hp,max,speed,tracking,blind,howl,cast,dash,swing,windup,stun,dead,hurt,aimX,aimZ,fireTarget:!!e.fireTarget}
 }
 function recorder(){
  let soloName,running=false,clock=0,frames=[],pending=[],best=null,scenery=new WeakMap(),identities=new WeakMap(),serial=0
  const streaks=new Map()
  function person(p){
   if(!identities.has(p))identities.set(p,++serial)
   return camper(p,identities.get(p))
  }
  // Almost all the trees, barriers and pickups are identical across frames.
  // Share immutable copies, never mutable collision bodies from the simulation.
  function fixed(o){
   const old=scenery.get(o)
   if(old&&old.hp===o.hp&&old.flash===o.flash&&old.broken===o.broken&&old.reinforcements===o.reinforcements&&old.kind===o.kind)return old
   const {id,objectId,barrierId,kind,x,y,z,a,r,height,hp,max,flash,broken,progress,reinforcements}=o
   const state={id,objectId,barrierId,kind,x,y,z,a,r,height,hp,max,flash,broken,progress,reinforcements}
   scenery.set(o,state)
   return state
  }
  function reset(){
   running=false;clock=0;frames=[];pending=[];best=null;streaks.clear();scenery=new WeakMap();identities=new WeakMap();serial=0
  }
  function begin(g,advance=false,name='P1'){
   soloName=name||'P1'
   const previous=advance?best:null
   reset()
   if(previous)best={...previous,closed:true}
   running=true
   sample(g,0)
  }
  function event(e){
   if(!running||!effects.has(e.type)||pending.length>=128)return
   pending.push({...e})
  }
  function sample(g,dt,localSlot=0){
   if(!running||g.practice)return
   clock+=dt
   const last=frames.at(-1)
   if(last&&clock-last.at<interval-1e-6&&!g.result)return
   const f={at:clock,t:g.t,night:g.night,fire:g.fire,fireplace:{...g.fireplace},tent:fixed(g.tent),
    team:!!g.squad,people:(g.squad||[g.p]).map(person),enemies:g.enemies.map(infected),
    barriers:g.barriers.map(fixed),breakables:g.breakables.filter(o=>o.hp!==o.max||o.flash||o.kind==='furniture').map(fixed),
    items:g.items.map(fixed),traps:g.traps.map(fixed),events:pending}
   pending=[]
   frames.push(f)
   while(frames.length>1&&frames[0].at<clock-history)frames.shift()
   if(best&&!best.closed){
    if(f.people.some(m=>m.identity===best.identity))best.frames.push(f)
    else best.closed=true
    if(clock-best.peak>=tail)best.closed=true
   }
   // Group the whole simulation step before comparing highlights. A boss
   // emits both a fatal hit and a separate defeat event. Only the first is
   // a kill. Bonuses belong to the finisher, never to the whole team.
   for(const p of f.people){
    const {slot,identity}=p
    const actor=g.squad?.find(m=>m.slot===slot)??g.p
    // CPU teammates still appear in the footage and can be rescued.
    // Only a human actor can build a streak or earn a highlight.
    if(!p.hp||actor.cpu){streaks.delete(slot);continue}
    if(streaks.get(slot)?.identity!==identity)streaks.set(slot,{identity,plays:[]})
    const plays=streaks.get(slot).plays
    while(plays.length&&plays[0].at<clock-history)plays.shift()
    const patientSlot=last?.people.find(m=>m.identity===identity)?.reviving
    const patient=patientSlot!=null&&f.people.find(q=>q.slot===patientSlot&&q.hp>1&&q.riseLeft)
    const rescue=patient&&last.people.some(m=>m.identity===patient.identity&&m.down)
    let hits=0,bosses=0,blast=0,dodge=false,target=null,boss=null
    for(const e of f.events){
     if((e.slot??0)!==slot)continue
     if(e.type==='hit'&&e.fatal){hits++;target=e}
     if(e.type==='eliteKill'||e.type==='howlerKill'){bosses++;boss=e}
     if(e.type==='grenade'&&e.kills)blast=e.kills
     if(e.type==='counter')dodge=true
    }
    hits=Math.max(hits,blast,bosses)
    if(!hits&&!rescue&&!dodge)continue
    if(hits||bosses||rescue)plays.push({at:clock,hits,bosses,rescue:!!rescue})
    // A completed three-second injection bridges a chain. Interrupted
    // attempts and automatic 1 HP wave recoveries never extend the window.
    let count=0,elites=0,saves=0,from=clock-lead
    for(let i=plays.length-1;i>=0;i--){
     const play=plays[i]
     if(clock-play.at>windowSeconds+(saves?injection:0))break
     count+=play.hits;elites+=play.bosses
     if(play.rescue)saves++
     from=Math.min(from,play.at-(play.rescue?lead:.5))
    }
    const kind=rescue?'rescue':boss?'boss':blast?'grenade':!hits?'counter':count>1?'combo':'kill'
    const bossPoints=300*elites,savePoints=400*saves
    const points=100*count+bossPoints+savePoints+(kind==='counter'&&!count?120:0)
    // Resolve equal scores locally without changing the displayed points.
    const tie=(slot===localSlot?5:0)+(p.hp<=30?2:0)+Math.min(clock,lead)*.1
    if(best&&(best.points>points||best.points===points&&best.tie>=tie))continue
    const name=f.team?actor.nickname||'P'+(slot+1):soloName
    const aim=rescue?patient:boss||(blast?null:target)
    const focus=aim?{x:aim.x,y:aim.y??0,z:aim.z}:null
    const distance=focus?Math.hypot(focus.x-p.x,focus.z-p.z):0
    const heading=distance>.25?Math.atan2(focus.x-p.x,focus.z-p.z):p.a
    let start=frames.length-1
    while(start>0&&frames[start-1].at>=from&&frames[start-1].people.some(m=>m.identity===identity&&m.hp>0))start--
    best={frames:frames.slice(start),identity,peak:clock,points,tie,slot,kind,name,count,bossPoints,savePoints,focus,distance,heading,
     wave:g.waves?.number,day:g.day}
   }
   if(g.result)running=false
  }
  function finish(){
   const clip=best
   reset()
   return clip?.frames.length>=2?clip:null
  }
  return {begin,sample,event,finish,reset}
 }
 // Keep the renderer's object identities stable, but draw only from
 // independent poses. Timers for one-shot animations start at the captured
 // frame, so a gun never kicks or a victim falls before the attack.
 function player(clip){
  const {frames,peak,slot,kind,heading,distance,focus}=clip
  const first=frames[0].at,end=Math.max(frames.at(-1).at,peak+.42)
  const replay={kind,heading,distance,focus,impact:0,progress:0}
  const world={replay,sight:()=>1,result:'',blackout:false}
  const campers=new Map(),zombies=new Map()
  let at=first,index=-1
  function pose(a,b,ratio,cache,id){
   let o=cache.get(id)
   if(!o){o={};cache.set(id,o)}
   const holding=o.holding
   Object.assign(o,a)
   if(a.holding)o.holding=Object.assign(holding||{},a.holding)
   if(!b)return o
   for(const k of ['x','y','z','speed','rescue','riseLeft','roll','swing','dead','stumble','windup','hurt']){
    if(a[k]==null||b[k]==null||a[k]===b[k])continue
    if(!a[k]&&['riseLeft','roll','swing','dead','stumble','windup','hurt'].includes(k))continue
    o[k]=a[k]+(b[k]-a[k])*ratio
   }
   const turn=b.a-a.a
   o.a=a.a+Math.atan2(Math.sin(turn),Math.cos(turn))*ratio
   return o
  }
  function step(dt,fx){
   // Ease into one-third speed across the hit, then back to real time.
   // Use the same clock for the pose, the camera, tracers and particles.
   const u=Math.min(1,Math.max(0,(Math.abs(at-peak)-.14)/.62))
   const speed=1/3+2/3*u*u*(3-2*u)
   const delta=Math.min(dt*speed,Math.max(0,end-at))
   at+=delta
   while(index+1<frames.length&&frames[index+1].at<=at){
    index++
    for(const e of frames[index].events)fx(e)
   }
   const a=frames[index],b=frames[index+1]
   const k=b?(at-a.at)/(b.at-a.at):0
   const people=a.people.map(p=>pose(p,b?.people.find(q=>q.slot===p.slot),k,campers,p.slot))
   const p=campers.get(slot)
   const next=new Map(b?.enemies.map(e=>[e.id,e]))
   const enemies=a.enemies.map(e=>pose(e,next.get(e.id),k,zombies,e.id))
   replay.progress=(at-first)/(end-first)
   replay.impact=Math.max(0,1-Math.abs(at-peak)/.88)
   Object.assign(world,{p,squad:a.team?people:null,enemies,holding:p.holding,crafting:['trap','barricade'].includes(p.holding?.key)?p.holding:null,
    t:b?a.t+(b.t-a.t)*k:a.t,fire:a.fire,night:a.night,fireplace:a.fireplace,tent:a.tent,breakables:a.breakables,barriers:a.barriers,items:a.items,traps:a.traps})
   return delta
  }
  return {world,step}
 }
 return {recorder,player}
})()
if(typeof module==='object'&&module.exports)module.exports=ZHighlight
