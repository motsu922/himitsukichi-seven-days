// The simulation runs at 60 Hz and has no DOM, audio, or save dependencies.
const ZGame=(()=>{
 const TAU=Math.PI*2,DAY=180,EDGE=31.5
 const WAVE_SECONDS=30,WAVE_BREAK=10,WAVE_CYCLE=WAVE_SECONDS+WAVE_BREAK,WAVE_CALM=3.5,SURGE_AT=20,FERAL_SECONDS=15
 const PREP_SECONDS=10,OMEN_SECONDS=8.5,TURN_SECONDS=12,REVIVE_SECONDS=3,RISE_SECONDS=1.25
 const BIG_RUSH_AT=116
 const enemiesPerPlayer=15,maxSquadEnemies=4*(enemiesPerPlayer+1) // Reserve one turned survivor per slot.
 const HOWL_SECONDS=3,CHARGE_SECONDS=1.6,CHARGE_RADIUS=.9,SPIT_SECONDS=2.3,SPIT_RADIUS=2.35
 const eliteTypes={
  howler:{hp:320,pace:2.06},charger:{hp:340,pace:2.18},
  spitter:{hp:280,pace:1.89},guard:{hp:290,pace:1.72},hound:{hp:148,pace:4.1}
 }
 const STAIN_SECONDS=8,LAND_AFTER=.28
 const hearing={walk:6,sprint:14,gun:28,grenade:28}
 const durability={tent:60,furniture:40,tree:60,rock:100,log:40}
 const smash={walker:20,runner:12,brute:40}
 const FLASH_RADIUS=9,FLASH_SECONDS=4,GRENADE_RADIUS=7
 // Fuel is always measured in actual seconds of light, including the HUD.
 const oil={start:20,can:18,cache:12,capacity:72}
 const fireCapacity=100,fireRadius=3.9,FIRE_HIT=fireCapacity*.2,FIRE_WIND=1.1
 const {sin,cos,hypot,max,min,atan2}=Math
 const clamp=(n,a,b)=>min(b,max(a,n))
 const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
 const angle=(a,b)=>atan2(b.x-a.x,b.z-a.z)
 const standardFire={x:-1.8,z:2.1,r:.56},standardTent={x:0,z:0,r:1.57}
 const flat={height:()=>0,rootAt:()=>false}
 const speedFactor=p=>.54+.25*clamp(p.hp/100,0,1)+.21*clamp(p.stamina/100,0,1)
 // Efficiency is work per stamina point. At full satiety 1.5x endurance
 // costs 2/3 per action. Use the unrounded meter, including between meals.
 const exertion={sprint:14,dodge:21,axe:10}
 const efficiency=p=>.5+clamp(p.food,0,100)/100
 const staminaCost=(p,move)=>exertion[move]/efficiency(p)
 const label={log:'薪',food:'食材',kit:'救急包帯',ammo:'弾薬',cache:'補給箱',oil:'燃料缶'}
 // Seconds under pressure. The charge itself is the full action.
 const holdSeconds={heal:1.2,cook:2,trap:3.2,barricade:1.15}
 const BARRICADE_HP=100,REINFORCE_HP=60,REINFORCE_SECONDS=2,halfWidth=1.4,halfDepth=.19
 // The camp walls are axis aligned. A field barricade can be placed at
 // any angle. Store its bounding box for broad-phase checks only.
 function panel(b){
  const c=cos(b.a),s=sin(b.a)
  return Object.assign(b,{c,s,hx:Math.abs(c)*halfWidth+Math.abs(s)*halfDepth,
   hz:Math.abs(s)*halfWidth+Math.abs(c)*halfDepth,max:BARRICADE_HP+REINFORCE_HP*(b.reinforcements||0),height:1.25,flash:b.flash||0})
 }
 function touchesPanel(b,o,r){
  const x=o.x-b.x,z=o.z-b.z
  return Math.abs(x*b.c-z*b.s)<halfWidth+r&&Math.abs(x*b.s+z*b.c)<halfDepth+r
 }
 const types={
  // Above a normal axe swing (38), within one shotgun pellet (48).
  walker:{hp:48,pace:1.36,damage:16,wind:.68,reach:1.47,r:.37},
  runner:{hp:42,pace:3.42,damage:12,wind:.43,reach:1.45,r:.32},
  brute:{hp:154,pace:1.85,damage:29,wind:.87,reach:1.92,r:.52}
 }
 const gifts=Object.freeze({wood:'log',meal:'food',kit:'kit',ammo:'pistolAmmo',shells:'shotgunAmmo',rounds:'rifleAmmo'})
 // Gun stock counts trigger pulls. Four rifle charges fire twelve rounds.
 const supplyAmmo=Object.freeze({ammo:12,shells:3,rounds:2})
 const supplyPacks=Object.freeze({shotgun:6,rifle:4,grenade:1,flashbang:2,wood:3,ammo:supplyAmmo.ammo})
 function supplyWave(g){
  const w=g.waves
  if(!w||g.result)return 0
  if(g.prepLeft>0)return 1
  if(w.breakLeft>0)return w.number+1
  return w.calm>0?w.number:0
 }
 const guns={
  pistol:{ammo:'ammo',reach:14,damage:87,cool:.35,assist:.113,rounds:4},
  // Keep the central three pellets tight and widen the outer pairs to ±15°.
  shotgun:{ammo:'shells',reach:8,damage:48,cool:.91,assist:.078,rounds:2,
   pellets:[-Math.PI/12,-.165,-.07,0,.07,.165,Math.PI/12]},
  rifle:{ammo:'rounds',reach:25,damage:66,cool:.73,assist:.060,rounds:3,burst:3,interval:.1}
 }
 // Distance along a finite, normalized ray to the first face of a section.
 function entry(o,dx,dz,b,pad=0){
  let x=b.x-o.x,z=b.z-o.z,w=b.hx+pad,h=b.hz+pad
  if(b.kind==='barricade'){
   const {c,s}=b
   ;[x,z]=[x*c-z*s,x*s+z*c]
   ;[dx,dz]=[dx*c-dz*s,dx*s+dz*c]
   w=halfWidth+pad;h=halfDepth+pad
  }
  let lo=0,hi=Infinity
  if(Math.abs(dx)<1e-8){if(Math.abs(x)>w)return Infinity}
  else{lo=max(lo,x/dx-w/Math.abs(dx));hi=min(hi,x/dx+w/Math.abs(dx))}
  if(Math.abs(dz)<1e-8){if(Math.abs(z)>h)return Infinity}
  else{lo=max(lo,z/dz-h/Math.abs(dz));hi=min(hi,z/dz+h/Math.abs(dz))}
  return lo<=hi?lo:Infinity
 }
 function score(g){
  const seconds=g.seconds+min(DAY,Math.floor(g.t)),kills=g.totalKills+g.kills
  const cleared=g.day-1+(g.result==='win'?1:0)
  return {seconds,kills,cleared,score:seconds*10+kills*100+cleared*2500}
 }
 // Each prompt listens for the result of a real action, including the full
 // work timer. A press that failed, or an interrupted hold, never advances it.
 const lessons=[
  ['Move',null,g=>g.near?.kind==='log'],
  ['Loot','use',g=>g.looted>0],
  ['Fire','use',g=>g.logs>0],
  ['Energy','cook',g=>g.meals>0],
  ['Trap','trap',g=>g.made>0],
  ['Dark','lantern',g=>g.p.lantern],
  ['Attack','attack',g=>g.p.swing>0],
  ['Fight','dodge',g=>g.p.roll>0],
  ['Bomb','grenade',g=>!g.p.grenade],
  ['Done',null,()=>false]
 ]
 function guide(g){
  const {p,tick,action}=g
  let index=0
  function step(){
   const [topic,key]=lessons[index]
   g.lesson={topic,key,index,total:lessons.length-1,passed:0}
   if(topic==='Attack'){
    p.a=Math.PI/2
    g.spawn('walker',p.x+.96,p.z).cool=Infinity
   }else if(topic==='Fight'){
    // The wounded walker now telegraphs a bite for the dodge lesson.
    const target=g.enemies.find(e=>!e.dead)||g.spawn('walker',p.x+.9,p.z+.93)
    target.cool=0;target.wind=1.7
   }else if(topic==='Bomb'){
    for(const dz of [-1.7,1.7])g.spawn('walker',p.x-.4,p.z+dz)
    for(const e of g.enemies){e.cool=Infinity;e.windup=0}
   }
  }
  step()
  g.action=key=>{
   if(g.lesson.key===key&&!g.lesson.passed)action(key)
  }
  g.tick=(dt,input={})=>{
   const {topic}=g.lesson
   // The first lesson is a short walk up to the marked pile. Stay within
   // reach of the fire for the next actions, even with the stick held.
   const z=topic==='Move'&&!g.lesson.passed?min(0,input.z||0):0
   tick(dt,{z})
   if(p.lantern||topic==='Dark')g.night=min(.94,g.night+dt*1.25)
   if(g.lesson.passed){
    g.lesson.passed-=dt
    if(g.lesson.passed<=0){index++;step()}
   }else if(lessons[index][2](g))g.lesson.passed=topic==='Bomb'?.9:.56
  }
  return g
 }
 function start(trees=[],seed=502,event=()=>{},plan=null,terrain=flat,prior=null,practice=false){
  if(practice){plan=null;prior=null}
  const terrainSeed=seed
  if(prior&&(prior.result!=='win'||prior.day>=50))prior=null
  const day=prior?prior.day+1:1,level=day-1,ramp=level/49
  // More time to prepare on the early nights. The last night keeps its
  // full spawn rate, pursuit speed and bite timing.
  const grace=1-ramp
  const waveGap=8.6*(1+.2*grace)/(1+3.85*ramp+3*ramp*ramp)
  const rushAt=53+9*grace
  const runnersFrom=47-2*level+15*grace
  const fire=plan?.fire||standardFire
  const height=o=>terrain.height(o.x,o.z)
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  let id=0,next=5+4*grace,wave=0,stainId=0,eliteWave=0
  // Carry the solo draw across dawn. A new set cannot open with yesterday's boss.
  const lastSet=prior?.soloBosses||[]
  const freshSet=lastSet.length>=Object.keys(eliteTypes).length
  const soloBosses=freshSet?[]:lastSet.slice()
  const elitePool=Object.keys(eliteTypes).filter(type=>!soloBosses.includes(type))
  // Keep the warning and the attacker tied to the same draw. Vary their
  // timing without advancing the RNG used for loot, combat or AI.
  let encounter=null,omenSeed=(terrainSeed^0xa71dfa5d)>>>0
  function jitter(){return (omenSeed=(Math.imul(omenSeed,1664525)+1013904223)>>>0)/4294967296}
  function planBoss(stage){
   if(encounter?.stage===stage)return encounter
   // A surviving pack occupies one group. Never create duplicate casters
   // or another pack while their original group is still in the field.
   const active=new Set()
   for(const e of g.enemies)if(e.elite&&!e.dead)active.add(e.elite)
   const count=min(stage>=5?2:1,(g.waves?3:1)-active.size)
   if(count<1){eliteWave=stage;return null}
   function draw(heading){
    let available=elitePool.filter(type=>!active.has(type))
    if(!available.length){
     elitePool.splice(0,elitePool.length,...Object.keys(eliteTypes))
     available=elitePool.filter(type=>!active.has(type))
    }
    if(!g.waves&&freshSet&&available.length>1)available=available.filter(type=>type!==lastSet[lastSet.length-1])
    const elite=available[Math.floor(rng()*available.length)]
    if(!g.waves)soloBosses.push(elite)
    elitePool.splice(elitePool.indexOf(elite),1)
    active.add(elite)
    // Point the warning at a real lane. The host keeps that lane for
    // the whole tell, including both groups in a double encounter.
    const gate=gateFacing(heading)
    return {elite,gate,heading:gate?(angle(p,lane(gate,2))+TAU)%TAU:heading}
   }
   let first=draw(TAU*jitter())
   let partner=count===2?draw((first.heading+2.7+.88*jitter())%TAU):null
   if(partner?.elite==='hound')[first,partner]=[partner,first]
   const last=.42+jitter()*.46,trace=6.32+jitter()*1.65
   const flashes=jitter()<.36?[trace,last]:[trace,2.36+jitter()*1.83,last]
   encounter={stage,...first,partner,flashes,left:0}
   return encounter
  }
  // Surviving bosses keep their damage fraction and original party size.
  // The cap on speed keeps telegraphed attacks and dodges readable.
  function scaleBoss(e){
   const level=max(0,(g.waves?.number||0)-3)
   const prev=e.max
   e.max=Math.round(e.baseHP*(1+.16*level))
   e.hp=clamp(Math.round(e.hp*e.max/prev),1,e.max)
   e.pace=eliteTypes[e.elite].pace*(1+.50*level/(level+7))
  }
  const trail=[]
  let p={x:.3,z:3.1,kills:0,r:.36,a:Math.PI,hp:100,stamina:100,food:78,wood:1,meal:0,kit:1,ammo:7,
   speed:0,gun:false,swing:0,cool:0,roll:0,hurt:0,inv:0,work:0,rest:0,dripIn:0,bandaged:false,
   settled:0,focusId:null,onTarget:false,
   get bleeding(){return this.hp>0&&this.hp<100&&!this.bandaged}}
  if(plan)Object.assign(p,{x:plan.spawn.x,z:plan.spawn.z,a:angle(plan.spawn,fire)})
  Object.assign(p,{y:height(p),vaccine:0,flashbang:0,stumble:0,vy:0,dropFrom:null})
  p.grenade=1
  Object.assign(p,{weapon:'axe',arsenal:['axe','pistol'],shells:0,rounds:0,lantern:false,oil:oil.start})
  const barriers=(plan?.barriers||[]).map((b,j)=>{
   const side=Math.abs(sin(b.a))>.5,cap=b.kind==='fence'?60:120
   const hp=prior?.barriers[j]?.hp??cap
   return {...b,hx:(side?b.d:b.w)/2,hz:(side?b.w:b.d)/2,max:cap,hp,broken:hp?0:4,flash:0}
  })
  // The scene and the imported layout are reused on retry. Keep all damage
  // here, with one health pool per object, even for a wall of collision discs.
  const previous=new Map(prior?.breakables?.map(b=>[b.objectId,b]))
  const solids=[],byObject=new Map(),breakables=[]
  function addCover(o,objectId,kind){
   let b=byObject.get(objectId)
   if(!b){
    const cap=o.durability??durability[kind]??40
    const hp=previous.get(objectId)?.hp??cap
    b={objectId,kind,x:o.objectX??o.x,z:o.objectZ??o.z,height:o.height??1.2,
     max:cap,hp,broken:hp?0:4,flash:0}
    byObject.set(objectId,b)
    breakables.push(b)
   }
   if(b.hp)solids.push({...o,objectId,cover:b})
   return b
  }
  const site=plan?.tent||standardTent
  const tent=addCover({...site,height:1.86},'tent','tent')
  tent.r=site.r;tent.a=site.a
  solids.push(fire)
  trees.forEach((o,i)=>addCover(o,o.objectId??'tree:'+i,o.kind??'tree'))
  plan?.obstacles?.forEach((o,i)=>{
   if(!o.barrierId)addCover(o,o.objectId??'prop:'+i,o.kind??'furniture')
   else if(barriers[o.barrierId-1]?.hp)solids.push(o)
  })
  const g={p,day,practice,soloBosses,omen:null,prepLeft:0,seconds:level*DAY,totalKills:prior?prior.totalKills+prior.kills:0,t:0,fireplace:fire,tent,fire:54,night:0,pressure:0,kills:0,looted:0,meals:0,logs:0,made:0,
   get holding(){return p.holding??null},set holding(job){p.holding=job},
   get blackout(){return !practice&&this.fire<=0},
   get blackoutRadius(){return p.lantern&&p.hp>0?1.6:1},
   get byFire(){return this.fire>0&&dist(p,fire)<fireRadius&&!wallOn(p,fire)},
   get crafting(){return !this.holding?.reinforcing&&(this.holding?.key==='trap'||this.holding?.key==='barricade')?this.holding:null},
   result:'',reason:'',enemies:[],items:[],traps:[],barriers:barriers.slice(),breakables,solids,near:null,danger:0,pulse:0,bpm:0,nearest:Infinity}
  // A fresh playable run opts into staging after setup. A live drop-in,
  // the tutorial sandbox, and later solo days retain their existing clock.
  let staged=false
  function prepare(){
   if(staged||practice||day!==1||g.t||g.result)return
   staged=true;g.prepLeft=PREP_SECONDS
  }
  // Joining on later nights must not clone the host's carried gear.
  const starter=Object.getOwnPropertyDescriptors(p)
  if(prior){
   p.flashbang=prior.p.flashbang??0
   p.grenade=prior.p.grenade||1
   for(const k of ['wood','meal','kit','vaccine','ammo','shells','rounds','weapon','gun','oil'])p[k]=prior.p[k]
   p.arsenal=prior.p.arsenal.slice()
   p.hp=min(100,prior.p.hp+30);p.food=min(100,prior.p.food+50)
   p.bandaged=prior.p.bandaged&&p.hp<100
   g.traps=prior.traps.map(o=>({...o,id:++id,cd:0}))
   g.fire=max(54,prior.fire)
  }
  // Do not change the imported layout or its indices on placement.
  function syncBarricades(){
   barriers.length=g.barriers.length
   for(const b of g.traps)if(b.kind==='barricade'&&b.hp>0){
    b.y=height(b);barriers.push(panel(b))
   }
  }
  syncBarricades()
  // The same seat can be occupied by someone else later in the night.
  // Track the actual builder locally without putting players on the wire with traps.
  const trapOwners=new WeakMap()
  const inheritedTraps=g.traps.length
  let missedDodge=-Infinity
  const send=(type,data={})=>event(g.squad?{type,slot:p.slot,...data}:{type,...data})
  const note=(text,warn=false)=>send('note',{text,warn})
  g.sight=o=>{
   if(g.blackout)return clamp((g.blackoutRadius-dist(p,o))/.65,0,1)
   let beam=(p.lantern&&!g.squad?12:3.5)-dist(p,o)
   if(g.squad)for(const m of g.squad)if(m.hp&&m.lantern)beam=max(beam,6-dist(m,o))
   const lit=g.fire?5.6-dist(fire,o):-1
   return clamp(max(1-g.night,beam/1.5,lit/1.7),0,1)
  }
  function wallOn(o,target,range=Infinity,pad=0){
   if(!barriers.length)return null
   const dx=target.x-o.x,dz=target.z-o.z,d=hypot(dx,dz)
   if(d<.0001)return null
   let hit=null,near=min(d,range)
   for(const b of barriers){
    if(!b.hp||Math.abs(b.x-o.x)>near+b.hx+pad||Math.abs(b.z-o.z)>near+b.hz+pad)continue
    const u=entry(o,dx/d,dz/d,b,pad)
    if(u<=near){hit=b;near=u}
   }
   return hit
  }
  // A zombie's shoulders have to fit through an opening. Check the short
  // approach to the target, including narrow gaps a centre ray would miss.
  // Return the nearest face, irrespective of the order the camp was loaded.
  function blockingCover(e,target,reach){
   const dx=target.x-e.x,dz=target.z-e.z,d=hypot(dx,dz)
   if(d<.0001)return null
   const ux=dx/d,uz=dz/d,pad=e.r-.015
   let nearest=min(d,reach),hit=null
   for(const b of barriers){
    if(!b.hp||Math.abs(b.x-e.x)>b.hx+pad+nearest||Math.abs(b.z-e.z)>b.hz+pad+nearest)continue
    const u=entry(e,ux,uz,b,pad)
    if(u<=nearest){nearest=u;hit=b}
   }
   for(const o of g.solids){
    if(!o.cover)continue
    const x=o.x-e.x,z=o.z-e.z,r=o.r+pad
    if(Math.abs(x)>r+nearest||Math.abs(z)>r+nearest)continue
    const along=x*ux+z*uz,side=x*uz-z*ux
    if(along<=0||side*side>=r*r)continue
    const u=max(0,along-Math.sqrt(r*r-side*side))
    if(u<nearest){nearest=u;hit=o.cover}
   }
   return hit
  }
  function damageCover(e,b){
   const braced=g.waves?.number>=3&&b.kind==='barricade'
   const n=Math.round(smash[e.kind]*(1+1.3*ramp)*(braced?.76:1))
   if(braced){
    defenseNoise(b)
    // The first infected hitting a panel checks those bunched up behind
    // it. One collision cannot stun-lock a boss or cancel a special.
    e.stun=max(e.stun,e.elite?.58:1.05)
    for(const other of g.enemies)if(other!==e&&!other.dead&&!other.elite&&
     !other.windup&&dist(e,other)<2.25)other.stun=max(other.stun,.8)
   }
   b.hp=max(0,b.hp-n);b.flash=.24
   // Anchor impact sounds and debris at the attacking side of large pieces.
   const x=e.x+sin(e.a)*(e.r+.23),z=e.z+cos(e.a)*(e.r+.23)
   if(!b.hp){
    b.broken=.001
    if(b.kind==='barricade'){
     note('バリケードが壊れた',true)
     g.traps=g.traps.filter(o=>o!==b)
     syncBarricades()
    }else if(b.barrierId){
     g.solids=g.solids.filter(o=>o.barrierId!==b.barrierId)
     note(b.kind==='wall'?'壁を突破された！':'柵を突破された！',true)
    }else{
     g.solids=g.solids.filter(o=>o.cover!==b)
     if(b===tent)note('テントが破られた！',true)
    }
   }
   send(b.hp?'wallHit':'breach',{x,z,y:e.y,kind:b.kind,objectId:b.objectId,barrierId:b.barrierId})
  }
  function clear(x,z,r){
   return Math.abs(x)<EDGE&&Math.abs(z)<EDGE&&g.solids.every(o=>o.barrierId||(x-o.x)**2+(z-o.z)**2>(r+o.r)**2)
    &&barriers.every(b=>!b.hp||Math.abs(x-b.x)>b.hx+r||Math.abs(z-b.z)>b.hz+r||
     b.kind==='barricade'&&!touchesPanel(b,{x,z},r))
  }
  // Keep an existing trail of obstacles clear when restocking after dawn.
  let keepRoots=!!prior
  const nearRoot=(x,z,r)=>keepRoots&&terrain.nearRoot?.(x,z,r)
  const freeDrop=(x,z,r)=>clear(x,z,r)&&!nearRoot(x,z,r)&&!terrain.nearCliff?.(x,z,r)
  // Score the actual landing point after obstacle clearance, relative to the
  // imported hearth. A trip of 13 m adds one unit of weight, 26 m adds four.
  const crateWeight=box=>1+(dist(box,fire)/13)**2
  function add(kind,x,z){
   if(!freeDrop(x,z,.53)){
    for(let n=1;n<=150;n++){
     const u=x+Math.sqrt(n)*.58*cos(n*2.4),v=z+Math.sqrt(n)*.58*sin(n*2.4)
     if(freeDrop(u,v,.53)){x=u;z=v;break}
    }
    if(!freeDrop(x,z,.4))return
   }
   // Evict only the oldest combat loot. Preserve unclaimed field supplies
   // and leave room for replenishment even after long, high-kill runs.
   if(g.waves&&g.items.length>=160){
    const oldest=g.items.findIndex(o=>o.dropped)
    if(oldest>=0)g.items.splice(oldest,1)
   }
   const item={id:++id,kind,x,z,y:terrain.height(x,z)}
   if(kind==='cache')item.vaccine=rng()<min(.12,.01*crateWeight(item))
   g.items.push(item)
   return item
  }
  for(const [k,x,z] of [['log',3.3,3.8],['food',-4.8,.2],['log',-.8,-4.4],['ammo',4.7,-2]])add(k,x,z)
  for(const [x,z] of [[19,0],[0,19],[-19,0],[0,-19],[26,26],[-26,-26],[26,-26],[-26,26]])add('cache',x,z)
  const crates=g.items.filter(i=>i.kind==='cache')
  // Keep an escape option near spawn. Draw the two pairs of weapons
  // without replacement, independently of hazard and enemy generation.
  if(crates.length)crates.reduce((a,b)=>dist(p,a)<=dist(p,b)?a:b).flashbang=true
  let lootSeed=seed>>>0
  function drawCrate(pool){
   lootSeed=(Math.imul(lootSeed,1664525)+1013904223)>>>0
   let roll=lootSeed/4294967296*pool.reduce((total,box)=>total+crateWeight(box),0)
   let index=0
   while(index<pool.length-1&&(roll-=crateWeight(pool[index]))>=0)index++
   return pool.splice(index,1)[0]
  }
  for(const weapon of ['shotgun','rifle','shotgun','rifle']){
   if(!crates.length)break
   drawCrate(crates).weapon=weapon
  }
  const extras=crates.filter(i=>!i.flashbang&&!i.vaccine)
  if(extras.length)drawCrate(extras).flashbang=true
  for(let n=0;n<53;n++){
   const x=rng()*57-28.5,z=rng()*57-28.5
   if(hypot(x,z)<6||!clear(x,z,1.2)||g.items.some(i=>dist(i,{x,z})<3))continue
   add(['log','food','ammo','log','food','kit'][n%6],x,z)
  }
  for(let i=0;i<7;i++){
   const a=.72+i*2.4,r=i===0?6.7:12+i*1.6
   add('oil',r*sin(a),r*cos(a))
  }
  if(practice){
   // Use the guaranteed clearing, without regenerating the live field's hazards.
   Object.assign(p,{x:-.5,z:5.45,food:20,meal:1})
   p.y=height(p);g.items.length=0
   add('log',-.5,2.3)
  }else terrain.populate?.(day,terrainSeed,g.solids,[{...p,r:5},{...fire,r:6},...barriers,...g.items,...g.traps,
   ...(prior?.gates||[]).map(gate=>({...gate,r:1.85}))])
  keepRoots=true
  g.gates=practice?[]:prior?.gates?.length?prior.gates.map(gate=>({...gate})):chooseGates()
  // Only original field supplies return. Leave unclaimed items (and their IDs)
  // alone so late joiners and existing guests see the same map.
  const supplySites=g.items.slice()
  function restock(){
   const remaining=new Set(g.items)
   for(const [index,old] of supplySites.entries()){
    if(remaining.has(old)||g.items.length>=255)continue
    // After two opening waves, spent camp supplies return at the tree
    // line. Never move items a camper hasn't collected.
    let {x,z}=old
    if(g.waves.cleared>=2&&dist(fire,old)<8){
     const a=angle(fire,old),r=11+index%4
     x=fire.x+sin(a)*r;z=fire.z+cos(a)*r
    }
    const item=add(old.kind,x,z)
    if(!item)continue
    if(old.weapon)item.weapon=old.weapon
    if(old.flashbang)item.flashbang=true
    supplySites[index]=item
   }
  }
  function move(a,x,z){
   const qx=a.x+x,qz=a.z+z
   a.x=qx;a.z=qz
   for(const o of g.solids){
    // The low fire ring slows the infected but cannot pin them in place.
    if(o.barrierId||(o===fire&&a!==p))continue
    const dx=a.x-o.x,dz=a.z-o.z,r=a.r+o.r
    if(dx*dx+dz*dz>=r*r)continue
    const d=hypot(dx,dz)||.001
    a.x=o.x+dx*r/d;a.z=o.z+dz*r/d
    // Slide round a trunk even if the pursuit vector is head-on.
    if(a!==p&&x*dx+z*dz<0){
     const s=(z*dx-x*dz>0?1:-1)*hypot(x,z)*.88/d
     a.x-=dz*s;a.z+=dx*s
    }
   }
   a.x=clamp(a.x,-EDGE,EDGE);a.z=clamp(a.z,-EDGE,EDGE)
   // The near face is a drop, not a ramp. Climb from the back or sides.
   if(height(a)>height({x:qx-x,z:qz-z})+.45){
    a.z=qz-z
    if(a!==p)a.x+=Math.sign(a.x-(terrain.cliffs?.find(c=>Math.abs(c.x-a.x)<4)?.x||0)||1)*hypot(x,z)
   }
   // Sweep both axes, also for knockback and crowd separation.
   const ox=qx-x,oz=qz-z
   for(let i=g.barriers.length;i<barriers.length;i++){
    const b=barriers[i],{c,s}=b,w=halfWidth+a.r,h=halfDepth+a.r
    const u=(ox-b.x)*c-(oz-b.z)*s,v=(ox-b.x)*s+(oz-b.z)*c
    let q=(a.x-b.x)*c-(a.z-b.z)*s,r=(a.x-b.x)*s+(a.z-b.z)*c
    if(Math.abs(v)<h-1e-7&&Math.abs(u)>=w-1e-7&&q*Math.sign(u)<w)q=Math.sign(u)*w
    if(Math.abs(q)<w-1e-7&&Math.abs(v)>=h-1e-7&&r*Math.sign(v)<h)r=Math.sign(v)*h
    a.x=b.x+q*c+r*s;a.z=b.z-q*s+r*c
   }
   for(const b of g.barriers)if(b.hp&&Math.abs(oz-b.z)<b.hz+a.r){
    const edge=b.hx+a.r
    if(ox<=b.x-edge+1e-7)a.x=min(a.x,b.x-edge)
    if(ox>=b.x+edge-1e-7)a.x=max(a.x,b.x+edge)
   }
   for(const b of g.barriers)if(b.hp&&Math.abs(a.x-b.x)<b.hx+a.r-1e-7){
    const edge=b.hz+a.r
    if(oz<=b.z-edge+1e-7)a.z=min(a.z,b.z-edge)
    if(oz>=b.z+edge-1e-7)a.z=max(a.z,b.z+edge)
   }
   if(a!==p)a.y=height(a)
  }
  // Give teams the first few boss waves to adjust to the larger crowds.
  // Fade the extra reaction time back out completely by WAVE 7.
  function earlyBossGrace(){
   const n=g.waves?.number
   return n>=3?clamp((7-n)/4,0,1):0
  }
  function spawn(kind,x,z,center=p){
   const elite=Object.hasOwn(eliteTypes,kind)?kind:null
   if(elite){
    if(practice)return
    kind=elite==='hound'?'runner':'brute'
   }
   const st=types[kind]
   const e={...st,id:++id,kind,x,z,max:st.hp,a:angle({x,z},center),speed:0,windup:0,swing:0,hurt:0,stun:0,blind:0,cool:0,dead:0}
   if(kind==='brute'&&!elite)e.max=e.hp=Math.round(e.hp*(1+.8*ramp+1.4*ramp*ramp))
   e.tracking=false;e.mark=null;e.passed=0;e.scanAfter=0;e.search=null;e.heard=null
   // The red circle measures the full bite warning. Barricade attacks
   // still use their original timing, independent of the player's dodge.
   e.wallWind=e.wind*(1-ramp*.46)
   e.wind=e.wallWind+(kind==='runner'?.14:.08)*grace
   if(!elite&&g.waves?.number>=3){
    e.wind*=.70+.10*earlyBossGrace()
    e.pace*=kind==='walker'?1.65:1.22
   }
   e.pace*=1+.94*ramp
   if(kind==='runner')e.pace*=1-.08*grace
   if(elite){
    const intro=day===1&&!g.squad
    const hp=Math.round(eliteTypes[elite].hp*(elite==='hound'?1:teamSize())*(intro?.65:1))
    Object.assign(e,{elite,hp,max:hp,baseHP:hp,r:.6,cast:0,dash:0,delay:0})
    scaleBoss(e)
    if(intro)e.pace*=.85
    if(elite==='guard')for(const member of g.squad||[p])if(member.hp)member.flashbang++
    if(elite==='hound')Object.assign(e,{damage:18,r:.4,reach:1.65,wind:.57})
    if(elite==='howler')Object.assign(e,{howler:true,howl:0,howlDelay:0})
   }
   e.y=height(e);g.enemies.push(e)
   if(elite&&(elite!=='hound'||!g.enemies.some(o=>o!==e&&o.elite==='hound'&&!o.dead)))eliteEvent(elite+'Arrive',e)
   return e
  }
  // Spectators no longer count towards future groups, caps or boss health.
  function teamSize(){return g.squad?max(1,g.squad.reduce((n,m)=>n+!m.eliminated,0)):1}
  function enemyLimit(){return enemiesPerPlayer*teamSize()}
  // A gate is the 2.8 m build line. Every arrival starts outside that
  // line in a short column, then funnels through its centre. Positive depth
  // points away from camp. Keep this RNG independent of combat and loot.
  function lane(gate,depth,side=0){
   const s=sin(gate.a),c=cos(gate.a)
   return {x:gate.x-s*depth+c*side,z:gate.z-c*depth-s*side}
  }
  function chooseGates(){
   let state=Math.imul(terrainSeed^0x1beca73d,0x9e3779b1)>>>0
   const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
   const count=random()<.5?2:3,rotation=TAU*random(),chosen=[]
   function suitable(o,depth,r){
    const {x,z}=lane(o,depth)
    return freeDrop(x,z,r)&&Math.abs(terrain.height(x,z)-o.y)<.16
   }
   for(let slot=0;slot<count;slot++){
    const heading=rotation+(slot+random()*.26)/count*TAU
    for(let i=0;i<160;i++){
     const a=heading+(i%2?-1:1)*Math.ceil(i/2)*.127
     const radius=i<48?8.6+random()*2.2:7.6+random()*7
     const o={x:fire.x+sin(a)*radius,z:fire.z+cos(a)*radius}
     o.y=height(o);o.a=angle(o,fire)
     if(chosen.some(other=>dist(o,other)<(i<96?10:6)))continue
     if(!freeDrop(o.x,o.z,1.65)||!suitable(o,-1.15,.63)||!suitable(o,1,.7)||!suitable(o,2,.85))continue
     if(i<96&&(!suitable(o,3.3,1.2)||!suitable(o,4.6,1.1)))continue
     if(!panelFits(panel({...o,kind:'barricade'})))continue
     chosen.push(o);break
    }
   }
   return chosen
  }
  function gateFacing(heading){
   let best,score=-Infinity
   for(const gate of g.gates){
    const value=cos(angle(p,lane(gate,2))-heading)
    if(value>score){score=value;best=gate}
   }
   return best
  }
  let nextGate=0
  function invade(kind,center=p,preferred=null,extra=0){
   if(g.waves?.quiet||g.waves?.overtime||!g.gates.length)return
   const elite=Object.hasOwn(eliteTypes,kind)
   if(g.enemies.length>=enemyLimit()&&kind!=='brute'&&!elite)return
   const start=preferred?g.gates.indexOf(preferred):nextGate
   const survivors=g.squad||[p]
   // First fill the mouths, then queue farther back in the same lanes
   // for a large surge or when a survivor is standing at an entrance.
   // The warned boss (and the rest of its pack) get first use of their
   // whole lane, including deeper rows when survivors guard the opening.
   const count=g.gates.length
   for(let pos=0;pos<10*count;pos++){
    const row=preferred?pos%10:Math.floor(pos/count)
    const index=(start+(preferred?Math.floor(pos/10):pos))%count,gate=g.gates[index]
    for(const side of [0,-1.02,1.02]){
     const point=lane(gate,2+extra+1.18*row,side),{x,z}=point
     if(survivors.some(m=>m.hp&&dist(m,point)<8))continue
     if(g.enemies.some(e=>!e.dead&&(e.x-x)**2+(e.z-z)**2<(e.r+(elite?.65:.45))**2))continue
     if(!clear(x,z,.72)||terrain.nearCliff?.(x,z,.5))continue
     if(g.enemies.length>=enemyLimit()){
      const candidates=g.enemies.filter(e=>e.feralLeft==null&&!e.elite&&(!g.squad||e.kind!=='brute'||elite))
      if(!candidates.length)return
      const far=candidates.reduce((u,v)=>dist(u,center)>dist(v,center)?u:v)
      g.enemies.splice(g.enemies.indexOf(far),1)
     }
     const enemy=spawn(kind,x,z,center)
     if(enemy){
      enemy.entry=gate;enemy.entryTarget=lane(gate,-.65)
      nextGate=(index+1)%g.gates.length
     }
     return enemy
    }
   }
  }
  // A quiet stop away from camp is useful. Linger in the same clearing,
  // though, and the infected start sweeping it instead of all drifting home.
  // Measure displacement, so pushing into the boundary won't reset the clock.
  function patrol(dt){
   if(g.waves?.quiet||g.waves?.overtime)return
   if(dist(p,fire)<14){p.hide=null;return}
   if(!p.hide||dist(p,p.hide)>7)p.hide={x:p.x,z:p.z,age:0,next:12,visits:0}
   const spot=p.hide
   spot.age+=dt
   if(spot.age>=10&&!spot.warned){
    spot.warned=true
    note('付近を捜索中 · 場所を変えよう',true)
    send('roar')
   }
   if(spot.age<spot.next)return
   // Divert an idle walker first, even at the population cap. Never
   // teleport one in front of the camera or create extra kills after dawn.
   let scout=null,range=Infinity
   for(const e of g.enemies){
    if(e.dead||e.elite||e.stun||e.windup||e.mark||e.heard||e.search||e.sweep)continue
    const d=dist(e,p)
    if(d<7||d>=range)continue
    scout=e;range=d
   }
   if(range>17&&g.enemies.length<enemyLimit()&&(g.squad||g.t<DAY)){
    const fast=spot.visits>0&&g.t>runnersFrom&&spot.visits%2
    const nearest=g.gates.reduce((best,o)=>!best||dist(o,p)<dist(best,p)?o:best,null)
    scout=invade(fast?'runner':'walker',p,nearest)||scout
   }
   if(!scout){spot.next=spot.age+1;return}
   // One fixed destination, not live tracking. Moving away quietly works.
   scout.sweep={x:p.x,z:p.z,until:g.t+10+dist(scout,p)/scout.pace}
   spot.visits++
   spot.next=spot.age+max(5,12-4*g.pressure-min(3,spot.visits-1))
  }
  function nearby(){
   let best=null,m=1.96
   for(const i of g.items){const d=dist(i,p);if(Math.abs(p.y-i.y)<1.45&&d<m&&!wallOn(p,i)){m=d;best=i}}
   return best|| (dist(p,fire)<2.9&&!wallOn(p,fire)?fire:null)
  }
  // Pick one useful next step at the lethal hit, before work is cancelled
  // or the rest of the horde moves. Keep these observations local to this night.
  function lossTip(cause){
   if(cause==='fall')return {key:'tipFall'}
   if(cause==='trip')return {key:'tipTrip'}
   if(g.holding)return {key:'tipWork'}
   if(p.grenade||p.flashbang){
    let nearby=0,exposed=0
    for(const e of g.enemies){
     if(e.dead||e.hp<=0)continue
     const d=dist(p,e)
     if(d>4.5)continue
     nearby++
     if(limit(angle(p,e),d)>=d)exposed++
    }
    if(p.grenade&&exposed>=3)return {key:'tipGrenade',value:exposed}
    if(p.flashbang&&nearby>=3)return {key:'tipFlash',value:nearby}
   }
   const missed=g.t-missedDodge<2
   const tired=p.stamina<staminaCost(p,'dodge')
   if(p.food<=20||p.food<=35&&(!g.meals||missed||tired))return {key:'tipMeal',value:Math.ceil(p.food)}
   if(missed)return {key:'tipDodge'}
   if(tired)return {key:'tipRest'}
   if(g.t>=12&&p.wood&&!g.made&&!inheritedTraps&&!g.traps.length)return {key:'tipTrap'}
   return {key:'tipBite'}
  }
  function hurt(v,cause,attacker=null){
   if(practice||!p.hp)return
   if(cause==='bite'){
    if(p.inv>0)return
    if(p.vaccine){
     p.vaccine--;v=min(35,p.hp-1)
     note('ワクチンを使用 · 残りHP '+Math.ceil(p.hp-v),true)
    }else v=p.hp
   }else if(cause==='friendly'){
    // Round once per target after combining the pellets of one shot.
    v=min(p.hp,Math.round(v*.3))
   }else if(cause==='charge'||cause==='acid'||cause==='hound'){
    if(p.inv>0)return
   }else{
    p.stumble=.65;p.swing=p.roll=p.inv=0;p.speed=0
    note((cause==='fall'?'崖から転落':'木の根で転倒')+' · HP −'+v,true)
   }
   p.hp=max(0,p.hp-v);p.hurt=.48;p.work=0
   p.bandaged=false;p.dripIn=0
   if(!p.hp){
    g.reason=cause
    g.tip=lossTip(cause)
    // The first lethal hit owns the last shot even in a crowd.
    if(g.squad){
     p.down=1;p.turn=cause==='hound'?0:TURN_SECONDS;p.rescue=0;p.reviving=null;p.aidUntil=0
     p.speed=p.roll=p.swing=0;p.lantern=false;p.burst=null
     p.biterId=attacker?.id??null;p.riseLeft=0
    }
    else if(attacker)g.biter=attacker
   }
   cancelHold()
   send('hurt',{x:p.x,z:p.z,damage:v})
  }
  function footing(dt){
   const y=height(p)
   if(p.dropFrom==null&&p.y-y>.54){p.dropFrom=p.y;p.vy=0;p.inv=p.roll=p.swing=0}
   if(p.dropFrom!=null){
    p.vy-=19.6*dt;p.y+=p.vy*dt
    if(p.y<=y){
     const drop=p.dropFrom-y
     p.y=y;p.vy=0;p.dropFrom=null
     if(drop>(terrain.fallLimit??1.1))hurt(Math.round(drop*10),'fall')
    }
   }else{
    p.y=y
    const onRoot=terrain.rootAt(p.x,p.z)
    if(onRoot&&!p.onRoot&&p.sprinting&&!p.roll)hurt(14,'trip')
    p.onRoot=onRoot
   }
  }
  function eliteEvent(type,e){
   send(type,{x:e.x,y:e.y,z:e.z})
  }
  function silence(e){
   e.howl=0;e.howlDelay=12
   e.stun=max(e.stun,2.4)
   eliteEvent('howlerStop',e)
  }
  function dropLoot(kind,x,z){
   const item=add(kind,x,z)
   if(item&&g.waves)item.dropped=true
   return item
  }
  function weaponDrop(e,field){
   const n=g.waves.cleared
   // A gun contains its own ammunition only. Remote field boxes remain
   // the reliable source of mixed supplies and emergency equipment.
   const odds=(e.elite?.055+.075*n/(n+10):.002+.009*n/(n+10))*(1+field)
   const roll=rng()
   if(roll>=2*odds)return false
   const crate=dropLoot('cache',e.x,e.z)
   if(crate){
    crate.weapon=roll<odds?'shotgun':'rifle'
    crate.vaccine=false
   }
   return !!crate
  }
  function strike(e,n,a,force,ranged=false,owner=p){
   if(e.dead)return
   if(e.elite==='guard'&&!e.blind){
    n=max(1,Math.round(n*.05));force*=.08
    if(!(e.blockUntil>g.t)){
     e.blockUntil=g.t+2.6;eliteEvent('guardBlock',e)
    }
   }
   e.hp-=n;e.hurt=.27
   // An ordinary hit cannot stall the warning clock. A second attacker
   // can break the call even when both are using low-damage weapons.
   if(e.howl>0&&e.hp>0){
    e.howlDamage+=n
    e.firstAttacker??=owner.slot
    if(e.firstAttacker!==owner.slot||e.howlDamage>=90)silence(e)
   }else e.stun=max(e.stun,e.kind==='brute'?.08:.32)
   if(e.kind!=='brute'||e.fireTarget){e.windup=0;e.fireTarget=false}
   send('hit',{x:e.x,y:e.y,z:e.z,a,kind:e.kind,fatal:e.hp<=0,ranged})
   // The attack stays aligned with its ground warning even under fire.
   if(!e.cast&&!e.dash)move(e,sin(a)*force,cos(a)*force)
   else e.stun=0
   if(e.hp<=0){
    e.dead=.001;e.speed=e.windup=0;g.kills++;owner.kills++
    const field=clamp((dist(e,fire)-6)/12,0,1)
    if(e.elite){
     e.howl=e.cast=e.dash=0
     if(e.elite==='hound'&&g.enemies.some(i=>i.elite==='hound'&&!i.dead))return
     if(!g.waves||!weaponDrop(e,field))dropLoot(rng()<.72?'ammo':'kit',e.x,e.z)
     eliteEvent(e.howler?'howlerKill':'eliteKill',e)
    }else if((!g.waves||!weaponDrop(e,field))&&rng()<.03+.05*field){
     dropLoot(rng()<.7?'ammo':'kit',e.x,e.z)
    }
   }
  }
  // Return the nearest solid on the ray. Wood, stone and tent block bullets.
  function limit(a,len){
   for(const b of barriers)if(b.hp)len=min(len,entry(p,sin(a),cos(a),b))
   for(const o of g.solids){
    if(o===fire||o.barrierId)continue
    const dx=o.x-p.x,dz=o.z-p.z,u=dx*sin(a)+dz*cos(a),v=Math.abs(dx*cos(a)-dz*sin(a))
    if(u>0&&v<o.r)len=min(len,u-Math.sqrt(o.r*o.r-v*v))
   }
   return max(0,len)
  }
  function leaveBlood(){
   // Only real survivor drops enter the simulation. Graphics quality,
   // random splatter and the infected's own blood have no effect on AI.
   const mark={seq:++stainId,x:p.x,y:p.y,z:p.z,born:g.t,expires:g.t+STAIN_SECONDS,wound:1-p.hp/100}
   trail.push(mark)
   send('drip',{...mark,a:atan2(p.x-p.oldX,p.z-p.oldZ)})
  }
  function pickUpScent(e){
   if(e.scanAfter>g.t)return null
   e.scanAfter=g.t+.16
   let best=null,nearest=Infinity
   for(let i=trail.length-1;i>=0;i--){
    const mark=trail[i]
    if(mark.seq<=e.passed)break
    if(mark.born+LAND_AFTER>g.t||Math.abs(mark.y-e.y)>1.6)continue
    const d2=(e.x-mark.x)**2+(e.z-mark.z)**2
    // A fresh wound draws a whole group, even beyond sprint hearing for
    // severe injuries. Old drops fade so bandaging still breaks pursuit.
    const fade=max(0,g.t-mark.born-1)/(STAIN_SECONDS-1)
    const reach=(11+mark.wound*7)*(1-.62*fade)
    if(d2<=reach*reach&&d2<nearest){best=mark;nearest=d2}
   }
   return best
  }
  // Sound is an instantaneous world event. Each listener remembers a fixed
  // location, never a live reference to the survivor or an audio device.
  function makeNoise(kind){
   const reach=hearing[kind]
   for(const e of g.enemies){
    if(e.dead)continue
    const d=dist(e,p)
    if(d<=reach){
     e.sweep=null
     e.heard={kind,x:p.x,z:p.z,at:g.t,until:g.t+3+1.35*d/e.pace}
    }
   }
  }
  function investigate(e,close){
   const sound=e.heard
   if(sound){
    if(sound.until>g.t){
     e.search=null
     if(dist(e,sound)>.45)return sound
     e.search={x:sound.x,z:sound.z,until:g.t+1.8}
    }
    e.heard=null
   }
   if(e.search&&e.search.until>g.t)return e.search
   e.search=null
   // At arm's length, tear through intervening cover instead of abandoning
   // a survivor on the other side. Distant survivors still have to be heard.
   if(close&&blockingCover(e,p,.54))return p
   if(e.sweep){
    if(e.sweep.until>g.t&&dist(e,e.sweep)>.45)return e.sweep
    e.sweep=null
    e.search={x:e.x,z:e.z,until:g.t+1.8}
    return e.search
   }
   // Quiet survivors can slip away. Unalerted infected still threaten
   // nearby defenses and converge on the camp, even when its fire is out.
   let target=fire,nearest=3
   for(const b of barriers){
    if(!b.hp)continue
    const range=dist(e,b)
    if(range<nearest){nearest=range;target=b}
   }
   return target
  }
  // A shattered stake or a blow against a panel draws nearby pursuers
  // to that impact point. Short-lived sound, no global placement bonus.
  function defenseNoise(o){
   for(const e of g.enemies){
    if(e.dead||e.elite||e.feralLeft!=null||dist(o,e)>7)continue
    e.distraction={x:o.x,z:o.z,until:g.t+2.55}
   }
  }
  function pursue(e,d){
   // Pull every new arrival through the marked cross-section first.
   // The normal cover hit-test still decides whether a fence holds.
   if(e.entry){
    const gate=e.entry
    if((e.x-gate.x)*sin(gate.a)+(e.z-gate.z)*cos(gate.a)<.18)return e.entryTarget
    e.entry=e.entryTarget=null
   }
   if(e.distraction){
    if(e.distraction.until>g.t&&dist(e,e.distraction)>.35)return e.distraction
    e.distraction=null
   }
   if(e.feralLeft!=null||e.elite||g.waves?.overtime)return p
   const wasTracking=e.tracking
   e.tracking=false
   // Close visual contact beats scent. Never divert an attacker mid-bite.
   const close=d<(p.lantern?7:4.5)
   if(close&&Math.abs(p.y-e.y)<1.45&&limit(angle(p,e),d)+.05>=d){
    e.mark=e.search=e.sweep=null;e.passed=stainId
    return p
   }
   let mark=e.mark,inspected=false
   if(mark&&mark.expires<=g.t){e.passed=mark.seq;mark=null}
   if(!mark&&trail.length)mark=pickUpScent(e)
   // Once on the trail, turn at each drop, even when the path doubles
   // back. A roll may leave a small gap. Never jump to a remote new wound.
   while(mark&&dist(e,mark)<.5){
    inspected=true
    e.passed=mark.seq
    const nextMark=trail[mark.seq-trail[0].seq+1]
    if(nextMark&&nextMark.born+LAND_AFTER<=g.t&&dist(nextMark,mark)<5&&Math.abs(nextMark.y-mark.y)<1.6){
     mark=nextMark
    }else{mark=null;e.scanAfter=g.t+.1}
   }
   e.mark=mark
   if(mark){
    if(e.heard&&e.heard.at<=mark.born)e.heard=null
    e.tracking=true;e.search=e.sweep=null
    return mark
   }
   if(wasTracking||inspected){
    // Search near the last trace, then head for camp. A distant survivor
    // who stopped bleeding does not leak their live position to this hunter.
    e.search={x:e.x+sin(e.a)*1.4,z:e.z+cos(e.a)*1.4,until:g.t+2.4}
   }
   return investigate(e,d<4.5&&Math.abs(p.y-e.y)<1.45)
  }
  function panelFits(b){
   // Check the whole fence, including both ends, before and after the hold.
   for(const offset of [-1.4,-.93,-.47,0,.47,.93,1.4]){
    const x=b.x+b.c*offset,z=b.z-b.s*offset
    if(!clear(x,z,.21)||nearRoot(x,z,.21)||terrain.nearCliff?.(x,z,.22)||Math.abs(terrain.height(x,z)-b.y)>.15)return false
   }
   return !(g.squad||[p]).some(m=>!m.eliminated&&touchesPanel(b,m,m.r+.035))&&
    !g.enemies.some(e=>!e.dead&&touchesPanel(b,e,e.r+.035))&&
    !g.traps.some(o=>o.kind==='stake'&&touchesPanel(b,o,.59))
  }
  // A preview never consumes an id or starts a hold. CPU planners use
  // exactly the same site and costs as a player, including line of sight.
  function reserved(site,r){
   return p.cpu&&g.squad.some(m=>{
    const b=m.holding
    if(m===p||!b||b.reinforcing||!b.kind)return false
    return b.kind==='barricade'?touchesPanel(b,site,r):dist(site,b)<r+.9
   })
  }
  function gateFence(gate){
   return g.traps.find(t=>t.kind==='barricade'&&t.hp&&dist(t,gate)<.8&&Math.abs(cos(t.a-gate.a))>.82)
  }
  function gateBlocked(gate){return !!gateFence(gate)}
  function barricadeSite(dir){
   // Snap only from nearby and facing the opening. Keep the normal
   // material, clearance, construction time and reinforcement rules.
   for(const gate of g.gates){
    const facing=cos(dir-gate.a)
    if(dist(p,gate)>1.7||Math.abs(facing)<.6||cos(angle(p,gate)-dir)<.57)continue
    const a=facing>0?gate.a:gate.a+Math.PI
    const b=panel({...gate,kind:'barricade',a,hp:BARRICADE_HP,reinforcements:0})
    if(Math.abs(b.y-p.y)<.3&&!reserved(b,1.46)&&panelFits(b))return b
   }
   for(const offset of [0,.18,-.18,.38,-.38]){
    const a=dir+offset,x=p.x+1.06*sin(a),z=p.z+1.06*cos(a)
    const b=panel({kind:'barricade',x,z,a,y:terrain.height(x,z),hp:BARRICADE_HP,reinforcements:0})
    if(Math.abs(b.y-p.y)<.3&&!reserved(b,1.46)&&panelFits(b))return b
   }
  }
  function stakeSite(dir){
   for(const offset of [0,.6,-.6,1.2,-1.2,1.8,-1.8,2.4,-2.4,Math.PI]){
    const a=dir+offset,x=p.x+.92*sin(a),z=p.z+.92*cos(a)
    if(!clear(x,z,.68)||nearRoot(x,z,.68)||g.traps.some(o=>dist(o,{x,z})<1.79)||terrain.height(x,z)>.01||p.y>.01)continue
    if(reserved({x,z},.9))continue
    return {x,z,a,kind:'stake',cd:0,hp:g.waves?5:3}
   }
  }
  function facingPanel(dir=p.a){
   const dx=sin(dir),dz=cos(dir)
   const b=wallOn(p,{x:p.x+dx*1.55,z:p.z+dz*1.55})
   if(b?.kind==='barricade'&&entry(p,dx,dz,b)<=limit(dir,1.55)+.01)return b
  }
  function buildSite(key,dir=p.a){
   if(key==='barricade')return facingPanel(dir)||barricadeSite(dir)
   if(key==='trap')return stakeSite(dir)
  }
  function reinforce(job,b){
   // The held input keeps its identity. The built panel has separate state
   // so resetting the work timer never moves or rebuilds the model.
   Object.assign(job,{id:b.id,x:b.x,z:b.z,y:b.y,a:b.a,kind:'barricade',
    duration:REINFORCE_SECONDS,elapsed:0,progress:0,reinforcing:true})
   g.holding=job
  }
  function beginHold(key){
   const job={key,duration:holdSeconds[key],elapsed:0,progress:0}
   if(key==='heal'){
    if(!p.kit||p.hp>=100){note(!p.kit?'包帯を持っていない':'体力は満タン');return}
   }else if(key==='cook'){
    if(dist(p,fire)>2.9||!g.fire||wallOn(p,fire)){note('火のそばで調理しよう');return}
    if(!p.meal){note('森で食材を集めよう');return}
    p.a=angle(p,fire)
   }else{
    if(!p.wood){note('材料不足 · 薪を拾おう',true);return}
    const site=buildSite(key)
    if(!site){note('少し離れた平地で設置しよう',true);return}
    if(site.id!=null)reinforce(job,site)
    else{
     Object.assign(job,site,{id:++id})
     p.a=site.a
    }
    send('hammer')
   }
   p.speed=0;p.inv=0
   g.holding=job
  }
  function cancelHold(){g.holding=null}
  function advanceHold(dt){
   const job=g.holding
   if(p.cpu&&(job.key==='barricade'||job.key==='trap')&&job.dutyJob&&
    (job.key!==p.duty||!g.prepLeft&&!g.waves?.breakLeft)){cancelHold();return}
   const target=job.reinforcing&&facingPanel()
   if((job.key==='cook'&&!g.fire)||(job.reinforcing&&(!p.wood||target?.id!==job.id))){cancelHold();return}
   const beat=Math.floor(job.elapsed/.56)
   job.elapsed+=dt
   job.progress=min(1,job.elapsed/job.duration)
   if(job.elapsed+1e-7<job.duration){
    if((g.crafting||target)&&Math.floor(job.elapsed/.56)>beat)send('hammer')
    return
   }
   // Commit one unit only after its full timer. Never pay for interrupted work.
   job.progress=1;g.holding=null
   if(target){
    p.wood--
    target.reinforcements++
    target.hp+=REINFORCE_HP;target.max+=REINFORCE_HP
    send('build');note('バリケードを補強した')
    if(p.wood)reinforce(job,target)
   }else if(job.key==='trap'||job.key==='barricade'){
    const fence=job.key==='barricade'
    if(!p.wood||fence&&!panelFits(job)||!fence&&(!clear(job.x,job.z,.68)||g.traps.some(t=>dist(job,t)<1.79))){
     note('少し離れた平地で設置しよう',true);return
    }
    if(g.traps.length>=128)g.traps.shift()
    const placed=fence?{...job}:job
    p.wood--;g.traps.push(placed)
    if(!fence){trapOwners.set(job,p);g.made++}
    else if(p.wood)reinforce(job,placed)
    syncBarricades()
    send('build');note(fence?'バリケードを設置した':'杭の罠 を設置した')
   }else if(job.key==='cook'){
    p.meal--;p.food=min(100,p.food+65);p.hp=min(100,p.hp+22);g.meals++
    send('heal');note('焚き火料理 · 満腹度 ＋65   体力 ＋22')
   }else{
    const stopped=p.bleeding,gain=min(46,100-p.hp)
    p.kit--;p.hp+=gain;p.bandaged=true;p.dripIn=0
    send('heal',{stopped,gain})
   }
  }
  function trigger(dt){
   for(const trap of g.traps){
    if(trap.kind==='barricade')continue
    trap.cd=max(0,trap.cd-dt)
    if(trap.cd)continue
    const radius=g.waves?.number>=3?1.7:1.12
    const target=g.enemies.find(e=>!e.dead&&e.y<.65&&dist(e,trap)<radius&&!wallOn(trap,e))
    if(!target)continue
    trap.hp--;trap.cd=g.waves?.number>=3?.45:.64
    const owner=trapOwners.get(trap)||g.squad?.[0]||p
    strike(target,g.waves?.number>=3?120:70,angle(trap,target),1.1,false,owner)
    // A row of stakes can catch a tight rush. Stop at cover and keep
    // the shield and flashbang rules for the armoured guard.
    if(g.waves?.number>=3){
     defenseNoise(trap)
     let caught=0
     for(const e of g.enemies){
      if(e===target||e.dead||e.y>=.65||dist(e,trap)>2.55||wallOn(trap,e))continue
      strike(e,95,angle(trap,e),.86,false,owner)
      if(!e.dead&&!e.elite){e.stun=max(e.stun,1.3);e.windup=0;e.fireTarget=false}
      if(++caught===3)break
     }
    }
   }
   g.traps=g.traps.filter(v=>v.hp>0)
  }
  function vault(a){
   if(!barriers.length)return
   const dx=sin(a),dz=cos(a)
   const b=wallOn(p,{x:p.x+dx*1.25,z:p.z+dz*1.25})
   if(!b)return
   const panelWall=b.kind==='barricade',acrossX=b.hx<b.hz
   const nx=panelWall?b.s:acrossX?1:0,nz=panelWall?b.c:acrossX?0:1
   const towards=nx*dx+nz*dz
   if(Math.abs(towards)<.48)return
   const half=panelWall?halfDepth:acrossX?b.hx:b.hz
   const travel=(b.x-p.x)*nx+(b.z-p.z)*nz+Math.sign(towards)*(half+p.r+.19)
   const x=p.x+travel*nx,z=p.z+travel*nz
   const length=hypot(x-p.x,z-p.z)
   if(length>3.15||Math.abs(terrain.height(x,z)-p.y)>.42||!clear(x,z,p.r))return
   for(const other of barriers)if(other!==b&&other.hp&&entry(p,(x-p.x)/length,(z-p.z)/length,other,p.r-.01)<length)return
   for(const o of g.solids){
    if(o.barrierId)continue
    const nearestX=clamp(o.x,min(p.x,x),max(p.x,x)),nearestZ=clamp(o.z,min(p.z,z),max(p.z,z))
    if(hypot(o.x-nearestX,o.z-nearestZ)<o.r+p.r-.01)return
   }
   p.vault={x,z,fromX:p.x,fromZ:p.z,lift:min(b.height+.15,2.1)}
  }

  function resetFocus(){
   p.settled=0;p.focusId=null;p.onTarget=false
  }
  // Rotate the actual muzzle in simulation time. Neither the animation nor
  // the reticle can fire a shot or make a bullet turn through cover.
  function steadyAim(dt,input,moving){
   const gun=guns[p.weapon]
   if(!gun||p.burst||!p[gun.ammo]||moving||p.speed>.04||p.roll||p.vault||p.dropFrom!=null||
    p.stumble||p.hurt||p.work||g.holding||g.result||Number.isFinite(input.look)||Number.isFinite(input.aim)){
    resetFocus();return
   }
   p.settled+=dt
   if(p.settled<.2-1e-7)return
   let chosen=null,bearing=0,distance=Infinity
   for(const e of g.enemies){
    if(e.dead||!e.hp)continue
    const d=dist(e,p)
    // The current lock only breaks exact ties. A closer target wins even
    // if turning to face it takes longer than finishing the current turn.
    if(d>distance||d===distance&&e.id!==p.focusId)continue
    if(d>gun.reach||g.sight(e)<.2||(input.onScreen&&!input.onScreen(e)))continue
    const a=angle(p,e)
    if(limit(a,d)<d||allyOnRay(a,d))continue
    chosen=e;bearing=a;distance=d
   }
   p.focusId=chosen?.id??null;p.onTarget=false
   if(!chosen)return
   const delta=atan2(sin(bearing-p.a),cos(bearing-p.a))
   const step=dt*1.25 // about 72 degrees per second, easing in near centre
   if(!p.swing)p.a+=Math.abs(delta)<.001?delta:clamp(delta*(1-Math.exp(-dt*9)),-step,step)
   const error=bearing-p.a
   p.onTarget=cos(error)>0&&Math.abs(sin(error))*distance<chosen.r*.86&&limit(p.a,distance)>=distance
  }
  function equip(name){
   if(!p.arsenal.includes(name))return
   resetFocus()
   p.gun=name!=='axe';p.weapon=name;send('click')
  }
  function shoot(a,power){
   const gun=guns[p.weapon]
   p[gun.ammo]--
   // The inventory counts trigger pulls. Commit the whole burst even when
   // this is the last charge, and lock in the first shot's assisted bearing.
   if(gun.burst){
    p.burst={weapon:p.weapon,a,power,remaining:gun.burst-1,next:g.t-g.prepLeft+gun.interval}
   }
   fireShot(a,power)
  }
  function continueBurst(){
   if(!p.burst)return
   if(!p.hp||p.weapon!==p.burst.weapon||p.roll||p.vault||p.stumble||p.dropFrom!=null){
    p.burst=null
    return
   }
   // Only simulation time advances the burst. Test the current muzzle
   // position, surviving enemies and cover again for each individual shot.
   while(p.burst&&g.t-g.prepLeft+1e-7>=p.burst.next){
    const shot=p.burst
    if(--shot.remaining===0)p.burst=null
    else shot.next+=guns[shot.weapon].interval
    fireShot(shot.a,shot.power)
   }
  }
  function allyOnRay(dir,len){
   let ally=null
   if(g.squad)for(const m of g.squad){
    if(m===p||!m.hp||Math.abs(m.y-p.y)>1.2)continue
    const d=dist(m,p),b=angle(p,m)-dir
    if(d>.01&&d<len&&cos(b)>0&&Math.abs(sin(b))*d<m.r){len=d;ally=m}
   }
   return ally
  }
  function risk(dir){
   const gun=guns[p.weapon]
   if(!g.squad||!gun)return false
   let len=limit(dir,gun.reach)
   for(const e of g.enemies){
    const d=dist(e,p),b=angle(p,e)-dir
    if(!e.dead&&d<len&&cos(b)>0&&Math.abs(sin(b))*d<e.r)len=d
   }
   return !!allyOnRay(dir,len)
  }
  function fireShot(a,power){
   const gun=guns[p.weapon]
   const hits=new Map()
   for(const offset of gun.pellets??[0]){
    const dir=a+offset
    let len=limit(dir,gun.reach),target=null
    for(const e of g.enemies){
     if(e.dead)continue
     const d=dist(p,e),b=angle(p,e)-dir
     if(d<len&&cos(b)>0&&Math.abs(sin(b))*d<e.r&&!wallOn(p,e)){len=d;target=e}
    }
    const ally=allyOnRay(dir,len)
    if(ally){target=ally;len=dist(p,ally)}
    send('shot',{x:p.x,z:p.z,a:dir,len,weapon:p.weapon,silent:offset!==0})
    if(target)hits.set(target,(hits.get(target)||0)+gun.damage)
   }
   for(const [target,damage] of hits){
    if(target.slot==null){strike(target,damage*power,a,gun.pellets?.96:.42,true);continue}
    const shooter=p,before=target.hp
    select(target);hurt(damage*power,'friendly');select(shooter)
    send('friendly',{victim:target.slot,damage:before-target.hp,fatal:!target.hp})
   }
   if(!g.prepLeft&&!g.noise&&!g.waves?.quiet&&!g.waves?.overtime&&(g.squad||g.t<DAY)){invade('walker');g.noise=7+3*grace;note('銃声に反応している',true)}
   makeNoise('gun')
  }
  function claimSupply(choice){
   const wave=supplyWave(g)
   if(!wave||!g.squad.includes(p)||!(p.hp>0)||p.down||p.feral||p.eliminated)return false
   if(!choice||choice.wave!==wave||p.supplyWave>=wave)return false
   const kind=choice.kind
   if(typeof kind!=='string'||!Object.hasOwn(supplyPacks,kind))return false
   if(kind==='ammo'){
    for(const [key,n] of Object.entries(supplyAmmo))p[key]+=n
   }else{
    const gun=guns[kind]
    if(gun&&!p.arsenal.includes(kind))p.arsenal.push(kind)
    p[gun?gun.ammo:kind]+=supplyPacks[kind]
   }
   p.supplyWave=wave
   p.supplyPicks=[kind]
   return true
  }
  function action(key,aim=null,motion=null){
   // A supply choice adds inventory only, even while holding a build or reviving.
   if(key==='supply')return claimSupply(aim)
   if(!p.hp||g.result||p.roll>0||p.stumble||p.dropFrom!=null||g.holding)return
   if(p.riseLeft)p.riseLeft=0
   if(key==='lantern'){
    p.lantern=p.oil>0&&!p.lantern;send(p.lantern?'light':'click');return
   }
   const i=nearby()
   if(key==='swap'){
    if(p.swing>0)return
    equip(aim??p.arsenal[(p.arsenal.indexOf(p.weapon)+1)%p.arsenal.length]);return
   }
   if(key==='dodge'){
    const cost=staminaCost(p,'dodge')
    if(p.rollCd>0)return
    if(p.stamina<cost){missedDodge=g.t;return}
    missedDodge=-Infinity
    p.burst=null
    p.dir=aim??p.a;p.a=p.dir;p.roll=.38;p.rollCd=.72;p.inv=max(.43,p.inv)
    p.rest=.68;p.stamina-=cost;p.swing=p.work=0;send('roll')
    vault(p.dir)
    const perfect=g.enemies.some(e=>!e.dead&&!e.wallTarget&&!e.fireTarget&&e.windup>0&&e.windup<=.19&&
      dist(e,p)<e.reach+.23&&cos(angle(e,p)-e.a)>.26&&limit(angle(p,e),dist(e,p))+.1>=dist(e,p))
    if(perfect){
     p.stamina+=cost*.75;p.counter=2.55
     send('counter',{x:p.x,z:p.z});note('ジャスト回避！  次の一撃は威力2倍')
    }
    return
   }
   if(p.work>0)return
   if(key==='flashbang'||key==='grenade'){
    const blast=key==='grenade'
    if(!p[key]){send(blast?'noGrenade':'noFlashbang');return}
    // Emergency use still works during weapon recovery. Do not let the
    // interrupted bite or barrier strike resume once the stun wears off.
    if(p.flashCd>0)return
    p[key]--;p.flashCd=.5
    const radius=blast?GRENADE_RADIUS:FLASH_RADIUS,before=g.kills
    let count=0
    for(const e of g.enemies){
     const d=dist(p,e)
     if(e.dead||e.hp<=0||d>radius)continue
     if(blast){
      // Reuse the bullet sightline and clip knockback at the next obstacle.
      const a=angle(p,e),clearance=limit(a,d+e.r+1.2)-d
      if(clearance<0)continue
      strike(e,180,a,max(0,clearance-e.r),true)
      if(!e.dead&&!e.cast&&!e.dash)e.stun=max(e.stun,1.25)
     }else{
      if(e.howl>0)silence(e)
      if(e.cast||e.dash){e.cast=e.dash=0;e.delay=9}
      e.blind=FLASH_SECONDS;e.stun=max(e.stun,e.blind)
     }
     e.speed=e.windup=e.swing=0;e.wallTarget=e.wallAim=null;e.fireTarget=false
     count++
    }
    if(blast){
     makeNoise('grenade')
     send('grenade',{x:p.x,z:p.z,count,kills:g.kills-before})
    }else send('flashbang',{x:p.x,z:p.z,count})
    return
   }
   if(p.cool>0)return
   if(key==='attack'){
    const gun=guns[p.weapon]
    if(gun&&!p[gun.ammo]){send('empty');note('弾切れ · 斧に切り替え');equip('axe');p.cool=.24;return}
    const cost=p.gun?0:staminaCost(p,'axe')
    if(p.stamina<cost)return
    // Button presses and held triggers both precede movement this tick.
    // Resolve the new input now so the previous lock cannot steer a turn.
    const steering=motion&&hypot(motion.x,motion.z)>.07
    const facing=aim??(steering?atan2(motion.x,motion.z):p.a)
    if(aim!=null||steering)resetFocus()
    const lock=p.focusId
    let a=facing,best=Infinity
    if(gun)for(const e of g.enemies){
     // Auto-assist must not redirect a locked shot toward another walker.
     // A manual click still aims independently of the automatic reticle.
     if(e.dead||!e.hp||lock!=null&&lock!==e.id)continue
     const d=dist(e,p),b=angle(p,e),da=cos(facing-b)
     if(d>gun.reach||(g.blackout||aim==null)&&g.sight(e)<.2||limit(b,d)<d||allyOnRay(b,d))continue
     const offset=Math.abs(sin(facing-b))*d
     if(da>0&&offset<e.r){a=facing;break}
     const margin=aim==null?1.1:min(.42,d*.024)
     if(da<cos(gun.assist)||offset>e.r+margin)continue
     const cost=aim==null?d:d+(1-da)*3
     if(cost<best){best=cost;a=b}
    }
    p.a=a;p.swing=p.gun?.22:.42;p.cool=gun?gun.cool:.49
    const power=p.counter>0?2:1
    p.counter=0
    if(p.gun){
     shoot(a,power)
    }else{
     const reach=2.16
     // Nudge button swings toward the most centred visible threat only.
     // The correction peaks below 6 degrees and fades to zero at either
     // edge of the 22.5-degree half-cone. A direct click/tap stays exact.
     if(aim==null){
      const cone=Math.PI/8
      let offset=cone
      for(const e of g.enemies){
       if(e.dead||!e.hp)continue
       const d=dist(p,e)
       if(d>reach+e.r||d<.001||g.sight(e)<.2)continue
       const b=angle(p,e),delta=atan2(sin(b-facing),cos(b-facing))
       if(Math.abs(delta)>=offset||limit(b,d)<d)continue
       offset=Math.abs(delta)
       a=facing+delta*.65*(1-(delta/cone)**2)
      }
      p.a=a
     }
     p.stamina-=cost;p.rest=.58
     send('swing',{x:p.x,z:p.z,a,power})
     for(const e of g.enemies){
      const d=dist(p,e),b=angle(p,e)
      if(!e.dead&&d<=reach+e.r&&cos(a-b)>.26&&limit(b,d)+.15>=d)strike(e,38*power,b,.49)
     }
    }
    return
   }
   if(key==='use'){
    if(!i){note('物資か焚き火に近づこう');return}
    p.a=angle(p,i)
    if(i===fire){
     if(!p.wood){note('薪が必要 · 森で拾う',true);return}
     if(g.fire>74){note('火は十分に強い');return}
     const added=min(fireCapacity-g.fire,48)
     p.wood--;g.logs++;g.fire+=added;p.work=.4
     send('light');note('薪をくべた  ＋'+Math.round(added)+'秒')
    }else{
     if(i.kind==='oil'&&p.oil>=oil.capacity){send('oil',{added:0});return}
     g.items.splice(g.items.indexOf(i),1);g.looted++;p.work=.23;send('pickup')
     if(i.kind==='oil'){
      const added=min(oil.capacity-p.oil,oil.can)
      p.oil+=added;send('oil',{added})
     }else if(i.kind==='cache'){
      if(!i.dropped){
       p.oil=min(oil.capacity,p.oil+oil.cache)
       p.wood++;p.meal++;p.ammo+=4;p.kit++
      }
      if(i.weapon){
       if(!p.arsenal.includes(i.weapon))p.arsenal.push(i.weapon)
       p[guns[i.weapon].ammo]+=i.weapon==='shotgun'?5:6
      }
      if(i.vaccine){p.vaccine++;note('ワクチンを発見！ 噛まれると自動使用')}
      else if(!i.weapon&&!i.flashbang)note('補給箱 · 薪 / 食材 / 弾薬 / 包帯')
      if(i.flashbang){p.flashbang++;send('flashLoot',{added:1,vaccine:!!i.vaccine})}
     }
     else{
      const gun=i.kind==='ammo'&&guns[p.weapon]
      const key=gun?gun.ammo:{food:'meal',log:'wood'}[i.kind]||i.kind
      const n=gun?gun.rounds:i.kind==='ammo'?4:1;p[key]+=n;note(label[i.kind]+'  ＋'+n)
     }
    }
   }else if(Object.hasOwn(holdSeconds,key)){
    if(p.cpu&&Number.isFinite(aim)&&(key==='trap'||key==='barricade'))p.a=aim
    beginHold(key)
   }
   g.near=nearby()
  }
  // The guide runs character physics, work timers and combat without
  // advancing the survival clock, depleting resources or starting waves.
  function advanceSurvivor(dt){
   if(p.lantern&&(p.oil=max(0,p.oil-dt))===0){p.lantern=false;send('empty')}
   patrol(dt)
   p.food=max(0,p.food-dt*(.58+(p.speed>4?.19:0)))
  }
  // One extra rank of walkers per two scheduled groups. Count groups,
  // not seats, so a roster change always scales the next attack evenly.
  let unpaired=0
  // Scale scheduled waves, not individual noise or scouting events.
  // A downed member counts, but only survivors can be spawn centres.
  function assault(alive,kind,groups=1,surge=false){
   if(alive&&!alive.length)return
   const size=teamSize(),count=size*groups
   const setback=surge?clamp((6-g.waves.number)/4,0,1):0
   const stage=kind?0:g.waves?(g.waves.number>=3?g.waves.number:0):Number(g.t>=(day===1?BIG_RUSH_AT:90))
   const boss=stage>eliteWave?planBoss(stage):null
   let replaced=0
   if(boss){
    eliteWave=stage
    for(const group of [boss,boss.partner]){
     if(!group)continue
     // Try each standing teammate if a cliff, tree or another camper
     // blocks the first position. Both warnings resolve on the same tick.
     for(let i=0;i<(alive?.length||1);i++){
      const center=alive?alive[(wave+replaced+i)%alive.length]:p
      const entrant=invade(group.elite,center,group.gate)
      if(!entrant)continue
      // Let both names register before a ranged attacker takes the HUD
      // for its first cast. The pair can still move and bite immediately.
      if(boss.partner)entrant.delay=1.15
      if(group.elite==='hound'){
       // One pack, one arrival cue and a single drop for the last kill.
       const packSize=!g.squad&&day===1?2:size+2
       for(let j=1;j<packSize;j++)invade('hound',alive?alive[(wave+j)%alive.length]:p,entrant.entry)
       replaced=count
      }else replaced++
      break
     }
    }
    // A blocked approach should delay the first encounter, not cancel it.
    // Reuse the warned species on the next regular spawn.
    if(!replaced&&!g.squad&&day===1)eliteWave=0
   }
   let extra=0
   if(!kind&&!boss){
    extra=Math.floor((unpaired+groups)/2)*size
    unpaired=(unpaired+groups)%2
   }
   for(let i=replaced;i<count+extra;i++){
    const center=alive?alive[(wave+i)%alive.length]:p
    // Keep the original rolls for brutes and runners. Additional walkers
    // use the same defended lanes, clearances and population cap.
    let type=i>=count?'walker':kind
    if(!type){
     const roll=rng()
     if(g.waves){
      const brute=g.waves.number<3?0:.045+.065*g.pressure
      const runner=g.waves.number<2?0:g.waves.number===2?.12:.30+.15*g.pressure-.08*earlyBossGrace()
      type=roll<brute?'brute':roll<brute+runner?'runner':'walker'
     }else type=g.t>125-level*3&&roll<.055+ramp*.37?'brute':g.t>runnersFrom&&roll<.12+.30*g.pressure+ramp*.78?'runner':'walker'
    }
    const enemy=invade(type,center,null,setback)
    if(enemy&&(surge||g.waves?.number>=3))converge(enemy,center)
   }
  }
  function converge(enemy,center){
   // Commit to a point, not a moving target. A quiet sidestep can still
   // shake off pursuers, and a shot can draw them towards a teammate.
   enemy.sweep={x:center.x,z:center.z,until:g.t+g.waves.remaining}
  }
  let attackIndex=0
  // The world clock, inventory and living enemies survive a solo drop-in.
  // Team scoring and the calm before the first rush begin at the handover.
  function initWaves(){
   encounter=g.omen=null
   next=WAVE_CALM;unpaired=attackIndex=wave=eliteWave=g.pressure=0
   elitePool.splice(0,elitePool.length,...Object.keys(eliteTypes))
   g.waves={origin:g.t,baseKills:g.kills,number:1,cleared:0,
    remaining:WAVE_SECONDS,calm:WAVE_CALM,breakLeft:0,
    get quiet(){return this.breakLeft>0||this.calm>0},
    get overtime(){return this.remaining===0&&!this.breakLeft},
    get kills(){return g.kills-this.baseKills},
    get score(){return this.cleared*500+this.kills*100}}
  }
  function fieldContested(){
   if(g.enemies.some(e=>!e.dead))return true
   let waiting=false
   for(const m of g.squad){
    if(!m.down||m.eliminated||m.feral)continue
    // Hound victims never turn. Give them one rescue window after the
    // last kill without deadlocking future waves if nobody has a vaccine.
    if(!m.turn&&!m.aidUntil)m.aidUntil=g.t+TURN_SECONDS
    if(m.turn>0||m.rescue>0||m.aidUntil>g.t+1e-7||g.squad.some(q=>q.reviving===m.slot))waiting=true
   }
   return waiting
  }
  function advanceWaves(t,alive){
   const w=g.waves,n=Math.floor((t+1e-7)/WAVE_CYCLE)
   let offset=max(0,t-n*WAVE_CYCLE)
   const resting=offset+1e-7>=WAVE_SECONDS
   if(resting&&!w.breakLeft&&w.number===n+1){
    // Slide only the wave clock. Movement, AI, fuel, shots and mutation
    // still run on world time. Every peer receives the shifted origin.
    const contested=fieldContested()
    if(contested||w.overtime){
     w.origin=max(0,g.t-n*WAVE_CYCLE-WAVE_SECONDS)
     w.remaining=w.calm=0
     if(contested)return
     offset=WAVE_SECONDS
    }
   }
   const cleared=n+Number(resting)
   if(cleared>w.cleared){
    w.cleared=cleared
    restock()
   }
   if(w.number!==n+1){
    w.number=n+1
    for(const e of g.enemies)if(e.elite&&!e.dead)scaleBoss(e)
    next=WAVE_CALM;unpaired=attackIndex=0
   }
   if(offset<1e-7)g.t=w.origin+n*WAVE_CYCLE
   else if(Math.abs(offset-WAVE_SECONDS)<1e-7)g.t=w.origin+n*WAVE_CYCLE+WAVE_SECONDS
   w.breakLeft=resting?Math.ceil(WAVE_CYCLE-offset-1e-7):0
   w.remaining=resting?0:Math.ceil(WAVE_SECONDS-offset-1e-7)
   w.calm=offset+1e-7<WAVE_CALM?WAVE_CALM-offset:0
   // Speed and attack recovery tighten each round. Bound spawn work
   // even at extremely high wave numbers, retaining the normal crowd cap.
   g.pressure=n<2?1.65*n/(n+10):.68+.97*(n-2)/(n+7)
   if(w.quiet||offset+1e-7<next)return
   // WAVE 1: 1/2/3/1/2 per survivor at 3.5, 13, 20, 21.5 and 24s.
   const extra=n<2?n:9+Math.floor(16*(n-2)/(n+8))
   const scouts=n<2?2:5+Math.floor((extra-9)/5),lastScout=n<2?13:16
   const front=2+Math.floor(extra/5),follow=6+extra-scouts-front
   const late=offset+1e-7>=SURGE_AT
   if(late&&attackIndex<scouts)attackIndex=scouts
   if(!attackIndex)send('roar')
   if(attackIndex===scouts){
    send('surge')
    // The cue matters even at the population cap. Pull idle infected
    // towards the fight without replacing or teleporting the crowd.
    let i=0
    for(const e of g.enemies){
     if(e.dead||e.elite||e.feralLeft!=null||e.heard||e.mark||e.sweep)continue
     if(alive.length)converge(e,alive[i++%alive.length])
    }
   }
   assault(alive,null,attackIndex===scouts?front:1,late)
   wave++;attackIndex++
   if(attackIndex<scouts)next=WAVE_CALM+(lastScout-WAVE_CALM)*attackIndex/(scouts-1)
   else if(attackIndex===scouts)next=SURGE_AT
   else if(attackIndex<=scouts+follow){
    const f=(attackIndex-scouts)/follow
    next=SURGE_AT+(4+2*extra/17+.9*earlyBossGrace())*f*(.5+.5*f)
   }else next=Infinity
  }
  // Predict the next eligible attack using the same 60 Hz schedule as
  // solo play. Do not spawn an enemy or reveal markers ahead of time.
  function updateOmen(){
   const t=g.t,w=g.waves
   let stage=1,left
   g.omen=null
   if(w){
    stage=w.number+Number(w.breakLeft>0)
    if(stage<3||stage<=eliteWave||!w.quiet)return
    // Carry an unrounded countdown across the intermission and title.
    left=w.breakLeft?w.origin+w.number*WAVE_CYCLE+WAVE_CALM-t:w.calm
   }else if(day===1){
    if(eliteWave)return
    left=BIG_RUSH_AT-t
   }else{
    if(t<90-OMEN_SECONDS||eliteWave||t>=90&&next<90)return
    let due=next
    while(due<90){
     const pressure=clamp(due/(DAY-12),0,1)
     due+=Math.ceil(60*waveGap/(1+2.32*pressure))/60
    }
    left=due-t
   }
   if(left<=0||left>OMEN_SECONDS+1e-7)return
   g.omen=planBoss(stage)
   if(g.omen)g.omen.left=min(OMEN_SECONDS,left)
  }
  function advanceNight(dt,alive){
   g.t+=dt
   const t=g.t
   while(trail.length&&trail[0].expires<=t)trail.shift()
   g.night=clamp(g.squad?(t-4)/31:min((t-4)/31,(DAY-t)/27),0,1)
   if(g.fire>0&&(g.fire=max(0,g.fire-dt))===0)note('火が消えた · 薪をくべよう',true)
   g.noise=max(0,(g.noise||0)-dt)
   if(g.waves)advanceWaves(t-g.waves.origin,alive)
   else{
    g.pressure=clamp(t/(DAY-12),0,1)
    if(t>=next&&t<DAY){
     assault(alive,null)
     next=t+waveGap/(1+2.32*g.pressure)
     if(!wave)send('roar')
     wave++
    }
    if(t>=rushAt&&!g.rush){g.rush=1;note('走る感染者が接近中',true);send('roar');assault(alive,'runner')}
    if(t>=BIG_RUSH_AT&&!g.big){
     g.big=1
     // Replace the first night's brute with one telegraphed encounter.
     if(day===1)assault(alive,null)
     else{note('大型感染者が現れた',true);send('roar');assault(alive,'brute')}
    }
    if(t>=151&&!g.last){g.last=1;note('夜明けまであと少し',true);send('roar');assault(alive,'runner');assault(alive,'walker')}
    if(t>=DAY&&!g.dawn){g.dawn=1;note('夜明けだ · 火のそばに戻ろう')}
   }
   if(!g.fire&&!g.crafting&&!p.wood&&!g.items.some(i=>i.kind==='log'||i.kind==='cache')){
    add('log',-.8,-4.4);note('テントの裏に落ち枝を見つけた')
   }
  }
  // One host clock and one world. Only the selected survivor changes while
  // processing that member's motion, equipment or an attack aimed at them.
  function select(member){
   g.p=p=member
  }
  function squad(slots,drop=false){
   if((g.t&&!drop)||g.squad||practice||g.result||slots.length<2||slots.length>4||slots[0]!==0||
    new Set(slots).size!==slots.length||!slots.every(i=>Number.isInteger(i)&&i>=0&&i<4))throw Error('Invalid squad start')
   // A search for a vaccine is always worth attempting on a fresh team map.
   const boxes=g.items.filter(i=>i.kind==='cache')
   if(boxes.length&&!boxes.some(i=>i.vaccine))drawCrate(boxes).vaccine=true
   g.squad=[]
   if(drop){
    // Only the first solo-to-squad conversion grants a dose on top of scavenged stock.
    p.vaccine++
    Object.assign(p,{slot:0,kills:0,supplyWave:0,supplyPicks:[],down:0,turn:0,feral:0,eliminated:0,biterId:null,rescue:0,reviving:null,riseLeft:0})
    g.squad.push(p)
   }
   for(const slot of slots)if(!drop||slot!==0)addMember(slot,drop)
   select(g.squad[0])
   initWaves()
  }
  function addMember(slot,late=true){
   if(!g.squad||!Number.isInteger(slot)||slot<0||slot>3||g.squad.some(q=>q.slot===slot))throw Error('Invalid slot')
   if(late)detachFeral(slot)
   const member=Object.create(Object.prototype,starter)
   const positions=[[.3,3.1],[-.9,4.1],[-2.4,4.1],[-3.55,3.1]]
   const [x,z]=positions[slot]
   Object.assign(member,{x,z,slot,vaccine:1,supplyWave:0,supplyPicks:[],arsenal:['axe','pistol'],holding:null,down:0,turn:0,feral:0,eliminated:0,biterId:null,rescue:0,reviving:null,riseLeft:0})
   member.y=height(member)
   if(late)member.inv=3
   g.squad.push(member)
   return member
  }
  function canHelp(friend,range){
   if(!friend||!p.hp||p.work||p.stumble||p.roll||p.swing||p.dropFrom!=null||g.holding)return false
   const d=dist(p,friend)
   return p!==friend&&d<=range&&Math.abs(p.y-friend.y)<=1&&limit(angle(p,friend),d)>=d-.05
  }
  function give(slot,key){
   if(!g.squad||g.result||p.reviving!=null||typeof key!=='string'||!Object.hasOwn(gifts,key)||!(p[key]>=1))return false
   const friend=g.squad.find(q=>q.slot===slot)
   if(!friend?.hp||!canHelp(friend,2.5))return false
   p[key]--;friend[key]++;send('pickup',{recipient:slot,supply:key})
   return true
  }
  function revive(slot){
   if(!g.squad||!p.vaccine||p.reviving!=null||g.squad.some(q=>q.reviving===slot))return false
   const friend=g.squad.find(q=>q.slot===slot)
   if(!friend?.down||friend.eliminated||friend.feral||!canHelp(friend,2))return false
   p.riseLeft=0
   p.reviving=slot
   p.a=angle(p,friend)
   return true
  }
  // A vaccine still protects its carrier until the three seconds finish.
  // Movement, combat, a bite or a disconnect can interrupt the treatment.
  function rescue(dt){
   for(const m of g.squad){
    if(!m.down||m.eliminated||m.feral)continue
    const helper=g.squad.find(q=>q.reviving===m.slot)
    if(!helper){m.rescue=0;continue}
    select(helper)
    if(!p.vaccine||p.speed>.05||p.hurt||!canHelp(m,2)){
     m.rescue=0;p.reviving=null;continue
    }
    p.a=angle(p,m)
    m.rescue+=dt/REVIVE_SECONDS
    if(m.rescue>=1-1e-7){
     p.vaccine--;p.reviving=null
     Object.assign(m,{hp:35,inv:3,down:0,turn:0,biterId:null,rescue:0,bandaged:true,stumble:0,hurt:0,riseLeft:RISE_SECONDS,speed:0,vault:null})
     select(m);send('heal',{gain:35})
    }
   }
  }
  // The infected remains a threat even when the original player leaves.
  // Detach its seat marker to avoid linking it to a late joiner.
  function detachFeral(slot){
   for(const e of g.enemies)if(e.feralSlot===slot)e.feralSlot=null
  }
  function infection(dt){
   // Only combat seconds count. Expiration bypasses strike(), so the
   // squad receives neither a kill nor a drop for waiting it out.
   for(const e of g.enemies)if(e.feralLeft!=null){
    if(!g.waves.quiet)e.feralLeft-=dt
    if(e.feralSlot!=null&&!g.squad.some(m=>m.slot===e.feralSlot&&m.feral))e.feralSlot=null
   }
   // rescue() ran this tick. Only active treatment pauses this patient’s clock.
   for(const m of g.squad){
    if(!m.down)continue
    if(m.feral){
     const e=g.enemies.find(e=>e.feralSlot===m.slot)
     if(e)Object.assign(m,{x:e.x,y:e.y,z:e.z,a:e.a})
     if(!e||e.dead||e.feralLeft<=1e-7){m.feral=0;send('contained',{victim:m.slot})}
    }else if(!m.eliminated&&!m.rescue&&!g.waves.quiet&&m.turn>0&&(m.turn=max(0,m.turn-dt))<=1e-7){
     m.eliminated=m.feral=1;m.turn=m.rescue=0
     for(const q of g.squad)if(q.reviving===m.slot)q.reviving=null
     // Rapidly reused seats can leave several unowned mutants in the world.
     // Keep the transport bound and avoid removing bosses or occupied seats.
     if(g.enemies.length>=maxSquadEnemies){
      let index=g.enemies.findIndex(e=>!e.elite&&e.feralLeft==null)
      if(index<0)index=g.enemies.findIndex(e=>!e.elite&&e.feralSlot==null)
      if(index>=0)g.enemies.splice(index,1)
     }
     const e=spawn('brute',m.x,m.z)
     Object.assign(e,{feralSlot:m.slot,feralLeft:FERAL_SECONDS,hp:240,max:240,pace:3.25,wind:.6,wallWind:.52,stun:.7})
     send('turned',{victim:m.slot});send('roar')
    }
   }
  }
  function tick(dt,input={},inputs){
   if(g.result)return
   const local=p
   const alive=g.squad?.filter(m=>m.hp>0)
   if(alive?.length)select(alive[wave%alive.length])
   for(const b of barriers){
    b.flash=max(0,b.flash-dt)
    if(b.broken)b.broken+=dt
   }
   for(const b of breakables){
    if(b.flash)b.flash=max(0,b.flash-dt)
    if(b.broken&&b.broken<4)b.broken+=dt
   }
   if(!g.prepLeft&&!practice){advanceNight(dt,alive);updateOmen()}
   const t=g.t
   if(alive){
    for(const m of alive)if(m.hp){select(m);stepPlayer(dt,inputs?.[m.slot]||{})}
   }else stepPlayer(dt,input)
   trigger(dt)
   if(g.prepLeft)g.prepLeft=g.prepLeft<=dt+1e-7?0:g.prepLeft-dt
   else advanceEnemies(dt,alive)
   if(alive){
    rescue(dt)
    infection(dt)
    let survivors=0
    for(const m of g.squad){
     if(!m.hp)continue
     survivors++;select(m)
     if(g.holding)advanceHold(dt)
     const keys=inputs?.[m.slot]||{}
     if(m.reviving==null&&!m.riseLeft)steadyAim(dt,keys,hypot(keys.x||0,keys.z||0)>.07)
    }
    if(!survivors)g.result='lose'
    select(local.hp?local:g.squad.find(m=>m.hp)||local)
    g.near=nearby()
    // Every surviving member of a wave counts, even beyond draw distance.
    g.enemies=g.enemies.filter(e=>e.feralLeft==null?e.dead<1.38:!e.dead&&e.feralLeft>1e-7)
    radar(dt)
    return
   }
   if(g.holding&&p.hp)advanceHold(dt)
   g.enemies=g.enemies.filter(e=>e.dead<1.38&&(e.elite||e.entry||e.sweep||dist(e,p)<34))
   radar(dt)
   if(!p.hp||t>=DAY&&g.byFire&&!p.vault){
    cancelHold();g.result=p.hp?'win':'lose';send(g.result)
   }
   steadyAim(dt,input,hypot(input.x||0,input.z||0)>.07)
  }
  function stepPlayer(dt,input){
   p.oldX=p.x;p.oldZ=p.z;p.oldY=p.y
   if(!practice&&!g.prepLeft)advanceSurvivor(dt)
   for(const k of ['inv','hurt','rest','swing','cool','roll','rollCd','work','counter','flashCd'])p[k]=max(0,(p[k]||0)-dt)
   p.stumble=max(0,p.stumble-dt)
   // Keep the normal recovery delay after sprinting, dodging or swinging.
   if(!p.rest)p.stamina=min(100,p.stamina+dt*18*efficiency(p)*(g.byFire?2:1))
   if(p.stamina<1)p.windDown=true
   if(p.stamina>=22)p.windDown=false
   let {x=0,z=0}=input
   const d=hypot(x,z),moving=d>.07
   // Standing up is visual recovery inside the existing protection window.
   // The revived human regains control as soon as the 3s injection completes.
   if(p.riseLeft)p.riseLeft=moving||input.attack?0:max(0,p.riseLeft-dt)
   continueBurst()
   if(input.attack&&!p.vault)action('attack',input.aim??input.look,{x,z})
   let pace=p.work||g.holding||p.stumble?0:p.swing?1.8:3.85
   p.sprinting=false
   if(p.roll){x=sin(p.dir);z=cos(p.dir);pace=8.5}
   else if(moving){
    if(!p.swing&&pace>0)p.a=atan2(x,z)
    if(input.sprint&&pace>3&&!p.windDown&&p.stamina>=1){
     p.sprinting=true;pace=6.35;p.stamina=max(0,p.stamina-dt*staminaCost(p,'sprint'));p.rest=.55
    }
    x/=max(d,1);z/=max(d,1)
   }else x=z=0
   // Mouse aim is independent of movement. Dodge, swing and jobs own the pose.
   if(Number.isFinite(input.look)&&!p.riseLeft&&!p.roll&&!p.vault&&!p.swing&&pace>0)p.a=input.look
   pace*=speedFactor(p)
   if(p.vault){
    const v=p.vault,f=1-p.roll/.38
    p.x=v.fromX+(v.x-v.fromX)*f;p.z=v.fromZ+(v.z-v.fromZ)*f;p.speed=0
    if(!p.roll)p.vault=null
   }else{
    move(p,x*pace*dt,z*pace*dt)
    // Footfalls, gait and blood trails follow distance actually covered.
    p.speed=min(hypot(x,z)*pace,hypot(p.x-p.oldX,p.z-p.oldZ)/dt)
   }
   footing(dt)
   if(p.hp>=100){p.dripIn=0;p.bandaged=false}
   if(!p.roll&&p.dropFrom==null&&p.speed>.04){
    const travel=p.speed*dt
    // Match the rig's stride rate in simulation time. No contacts while
    // blocked, airborne or working; rendering and sound settings are optional.
    p.stepPhase=(p.stepPhase??.5)+dt*min(1,p.speed/1.1)*(5.45+1.04*p.speed)/Math.PI
    if(p.stepPhase>=1){
     p.stepPhase--
     makeNoise(p.sprinting?'sprint':'walk')
    }
    if(p.bleeding&&(p.dripIn-=travel)<=0){
     leaveBlood()
     p.dripIn+=.56+p.hp*.011
    }
   }
   g.near=nearby()
  }
  function impact(e,alive,target,radius,damage,cause){
   const local=p
   for(const m of alive||[local]){
    if(!m.hp||m.inv>0||dist(m,target)>radius||Math.abs(m.y-target.y)>1.45)continue
    if(cause==='charge'&&(e.hitMask&(1<<(m.slot||0))))continue
    select(m)
    const range=dist(m,target)
    if(limit(angle(m,target),range)+.03<range)continue
    if(cause==='charge')e.hitMask|=1<<(m.slot||0)
    hurt(damage,cause)
   }
   select(local)
  }
  function special(e,d,dt,alive){
   const rush=e.elite==='charger'
   if(e.dash>0){
    const step=min(e.dash,dt)*12
    const cover=blockingCover(e,{x:e.aimX,z:e.aimZ},step+.025)
    const x=e.x,z=e.z
    if(!cover)move(e,sin(e.a)*step,cos(e.a)*step)
    if(cover||hypot(e.x-x,e.z-z)<step*.85){
     if(cover)damageCover(e,cover)
     e.stun=2.2;e.dash=0
    }else{
     e.speed=12
     impact(e,alive,e,CHARGE_RADIUS,30,'charge')
     e.dash=max(0,e.dash-dt)
     if(e.dash<1e-7){e.dash=0;e.cool=1}
    }
    return true
   }
   if(e.cast>0){
    e.cast-=dt
    if(e.cast<=1e-7){
     e.cast=0;e.delay=rush?10:8
     if(rush){
      e.dash=8/12;e.hitMask=0;eliteEvent('chargerRush',e)
     }else{
      e.cool=1.2;e.swing=.36
      const target={x:e.aimX,z:e.aimZ}
      target.y=height(target)
      eliteEvent('spitterBurst',target)
      impact(e,alive,target,SPIT_RADIUS,24,'acid')
     }
    }
    return true
   }
   e.delay=max(0,e.delay-dt)
   if(e.delay||e.windup||e.cool||d<2.4||d>(rush?7.6:10)||Math.abs(e.y-p.y)>1.65||limit(angle(p,e),d)+.05<d)return false
   e.a=angle(e,p);e.cast=rush?CHARGE_SECONDS:SPIT_SECONDS
   e.aimX=rush?e.x+sin(e.a)*8:p.x
   e.aimZ=rush?e.z+cos(e.a)*8:p.z
   eliteEvent(e.elite+'Cast',e)
   return true
  }
  // Fuel is measured in seconds. A committed blow takes one fifth of the
  // full gauge, never a fifth of the remaining fire. Recheck newly built
  // cover and knockback at impact just as we do for an attack on a player.
  function fireInReach(e){
   return !practice&&!g.prepLeft&&g.fire>0&&dist(e,fire)<=e.reach+.04&&
    Math.abs(e.y-height(fire))<1.1&&!blockingCover(e,fire,e.reach+.04)
  }
  function hitFire(e){
   if(!fireInReach(e)||cos(angle(e,fire)-e.a)<=.26)return
   const damage=min(g.fire,FIRE_HIT)
   g.fire=max(0,g.fire-damage)
   send('fireHit',{x:fire.x,z:fire.z,y:height(fire),damage})
  }
  function advanceEnemies(dt,alive){
   const firePace=g.waves?.number>=3?.82:.48
   const crowdPace=firePace-.14*earlyBossGrace()
   let caller=null
   for(const e of g.enemies){
    if(e.dead){e.dead+=dt;continue}
    if(alive){
     // A committed bite cannot jump to another player mid-animation.
     const target=e.windup&&!e.fireTarget?alive.find(m=>m.slot===e.victim&&m.hp):
      alive.reduce((a,b)=>b.hp&&(!a||dist(b,e)<dist(a,e))?b:a,null)
     if(!target){e.windup=0;e.wallTarget=e.wallAim=null;e.fireTarget=false;continue}
     select(target)
     e.victim=p.slot
    }
    const d=dist(e,p)
    e.hurt=max(0,e.hurt-dt);e.stun=max(0,e.stun-dt);e.blind=max(0,e.blind-dt)
    e.swing=max(0,e.swing-dt);e.cool=max(0,e.cool-dt)
    e.speed=0
    if(e.howler)e.howlDelay=max(0,e.howlDelay-dt)
    if(g.waves?.quiet){
     // A running solo game can bring enemies into the opening calm.
     e.windup=e.swing=0;e.wallTarget=e.wallAim=null;e.fireTarget=false
     if(e.elite){e.cast=e.dash=0;if(e.howler)e.howl=0}
     if(!e.stun&&d<7){
      e.a=angle(p,e);e.speed=min(2.4,e.pace)
      move(e,sin(e.a)*e.speed*dt,cos(e.a)*e.speed*dt)
     }
     continue
    }
    if(e.fireTarget&&!g.fire){e.fireTarget=false;e.windup=0}
    if(e.dead||e.stun)continue
    if((e.elite==='charger'||e.elite==='spitter')&&special(e,d,dt,alive))continue
    if(e.howler&&g.waves?.overtime)e.howl=0
    if(e.howler&&!g.waves?.overtime){
     if(e.howl>0){
      e.howl-=dt
      if(e.howl<=1e-7){
       e.howl=0;e.howlDelay=16;e.cool=.7
       caller=e
      }
      continue
     }
     if(!e.howlDelay&&!e.windup&&!e.cool&&d<=6&&Math.abs(p.y-e.y)<1.65&&limit(angle(p,e),d)+.05>=d){
      e.howl=HOWL_SECONDS;e.firstAttacker=null;e.howlDamage=0;e.a=angle(e,p)
      eliteEvent('howlerCharge',e)
      continue
     }
    }
    if(e.windup>0){
     e.windup=max(0,e.windup-dt)
     if(!e.windup){
      e.swing=.36;e.cool=1.13-.38*g.pressure
      const b=e.wallTarget
      e.wallTarget=null
      if(e.fireTarget){
       e.fireTarget=false
       hitFire(e)
      }else if(b){
       const target=e.wallAim
       e.wallAim=null
       if(b.hp&&cos(angle(e,target)-e.a)>.26&&blockingCover(e,target,.74)===b)damageCover(e,b)
      }else if(d<e.reach+.23&&Math.abs(e.y-p.y)<1.1&&cos(angle(e,p)-e.a)>.26&&limit(angle(p,e),d)+.1>=d)hurt(e.damage,e.elite==='hound'?'hound':'bite',e)
     }
    }else if(!e.cool){
     const bite=d<=e.reach&&Math.abs(e.y-p.y)<1.1&&limit(angle(p,e),d)+.1>=d
     // Bite a survivor already in reach first. An unattended fire is
     // vulnerable even if a sound or scent would otherwise draw us away.
     e.fireTarget=!bite&&fireInReach(e)
     const target=bite?p:e.fireTarget?fire:pursue(e,d)
     if(bite){e.mark=e.search=null;e.tracking=false;e.passed=stainId}
     e.a=angle(e,target)
     e.wallTarget=bite?null:blockingCover(e,target,.54)
     e.wallAim=e.wallTarget?{x:target.x,z:target.z}:null
     if(e.wallTarget||bite||e.fireTarget){
      e.windup=e.fireTarget?FIRE_WIND:bite?e.wind:e.wallWind;send('snarl',{x:e.x,z:e.z,kind:e.kind,elite:e.elite})
     }
     else{
      // Trace actual drops, then keep some urgency in sight of a bleeding
      // survivor. Never speed up a boss, a mutant or a committed attack.
      const bloodRush=target===p&&p.bleeding&&!e.elite&&e.feralLeft==null
      const pace=target===e.mark ? 1.45+.2*e.mark.wound : bloodRush ? 1.2 : target===e.heard ? 1.16 : e.search ? .68 : 1
      const pursuit=e.elite==='hound'?(d<5.5?1.76:1):1+g.pressure*.39
      const surge=g.waves?.remaining<=WAVE_SECONDS-SURGE_AT&&!e.elite&&e.feralLeft==null
      const nearFire=g.fire>0&&dist(e,fire)<4.1
      const slow=e.elite||e.feralLeft!=null?firePace:crowdPace
      e.speed=e.pace*pace*pursuit*(surge?(e.kind==='walker'?1.26:1.12):1)*(nearFire?slow:1)
      if((e.search||target===fire)&&dist(e,target)<(target===fire?1.4:.25))e.speed=0
      const fromX=e.x,fromZ=e.z
      move(e,sin(e.a)*e.speed*dt,cos(e.a)*e.speed*dt)
      e.speed=min(e.speed,hypot(e.x-fromX,e.z-fromZ)/dt)
     }
    }
    if(d<.73)move(e,-sin(angle(e,p))*(.73-d),-cos(angle(e,p))*(.73-d))
    for(const other of g.enemies){
     if(other===e||other.dead)continue
     const r=e.r+other.r+.11
     if(Math.abs(e.x-other.x)>=r||Math.abs(e.z-other.z)>=r)continue
     const dd=dist(e,other)
     if(dd<r){const a=angle(other,e);move(e,sin(a)*(r-dd)*.48,cos(a)*(r-dd)*.48)}
    }
   }
   // Resolve reinforcements after the AI loop, never attacking on the
   // spawning frame. Use the same safe perimeter and cap as regular waves.
   if(caller&&!g.waves?.overtime){
    const standing=(alive||[p]).filter(m=>m.hp)
    if(standing.length){
     assault(standing,'runner')
     eliteEvent('howlerCall',caller)
    }
   }
  }
  function radar(dt){
   g.nearest=g.enemies.reduce((d,e)=>e.dead?d:min(d,dist(e,p)),Infinity)
   g.danger=clamp(1-g.nearest/14,0,1)
   g.bpm=g.danger?Math.round(60+110*g.danger**1.2):0
   g.pulse=g.bpm?g.pulse+dt*g.bpm/60:0
  }
  g.near=nearby()
  Object.assign(g,{tick,prepare,buildSite,gateBlocked,gateFence,action,cancelHold,syncBarricades,spawn,limit,trail,joinSquad:squad,addMember,detachFeral,select,nearby,radar,give,revive,risk})
  return practice?guide(g):g
 }
 return {start,supplyWave,supplyPacks,supplyAmmo,DAY,PREP_SECONDS,WAVE_SECONDS,WAVE_BREAK,WAVE_CYCLE,WAVE_CALM,SURGE_AT,FERAL_SECONDS,OMEN_SECONDS,TURN_SECONDS,REVIVE_SECONDS,RISE_SECONDS,RESTOCK:WAVE_CYCLE,HOWL_SECONDS,CHARGE_SECONDS,CHARGE_RADIUS,SPIT_SECONDS,SPIT_RADIUS,BARRICADE_HP,REINFORCE_HP,REINFORCE_SECONDS,maxSquadEnemies,FLASH_RADIUS,FLASH_SECONDS,GRENADE_RADIUS,oilCapacity:oil.capacity,fireCapacity,fireRadius,FIRE_HIT,FIRE_WIND,score,guns,gifts,fire:standardFire,tent:standardTent,dist,label,holdSeconds,speedFactor,staminaCost}
})()
if(typeof module!=='undefined')module.exports=ZGame
