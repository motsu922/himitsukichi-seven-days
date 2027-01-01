// The simulation runs at 60 Hz and has no DOM, audio, or save dependencies.
const ZGame=(()=>{
 const TAU=Math.PI*2,DAY=180,EDGE=31.5
 const STAIN_SECONDS=8,LAND_AFTER=.28
 const FLASH_RADIUS=9,FLASH_SECONDS=4
 // Fuel is always measured in actual seconds of light, including the HUD.
 const oil={start:20,can:18,cache:12,capacity:72}
 const fireCapacity=100
 const {sin,cos,hypot,max,min,atan2}=Math
 const clamp=(n,a,b)=>min(b,max(a,n))
 const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
 const angle=(a,b)=>atan2(b.x-a.x,b.z-a.z)
 const standardFire={x:-1.8,z:2.1,r:.56},standardTent={x:0,z:0,r:1.57}
 const flat={height:()=>0,rootAt:()=>false}
 const speedFactor=p=>.54+.25*clamp(p.hp/100,0,1)+.21*clamp(p.stamina/100,0,1)
 const label={log:'薪',vine:'蔓',food:'食材',kit:'救急包帯',ammo:'弾薬',cache:'補給箱',oil:'燃料缶'}
 const recipes={
  stake:{name:'杭の罠',wood:1,vine:0,time:5,icon:'trap',effect:'刺突 3回'},
  net:{name:'蔓の網',wood:0,vine:2,time:7,icon:'net',effect:'範囲拘束 5秒'},
  logfall:{name:'丸太落とし',wood:2,vine:1,time:10,icon:'wood',effect:'範囲に大打撃'}
 }
 const types={
  walker:{hp:64,pace:1.36,damage:16,wind:.68,reach:1.47,r:.37},
  runner:{hp:43,pace:3.42,damage:12,wind:.43,reach:1.45,r:.32},
  brute:{hp:154,pace:1.85,damage:29,wind:.87,reach:1.92,r:.52}
 }
 const guns={
  pistol:{ammo:'ammo',reach:14,damage:87,cool:.35,assist:.113,rounds:4},
  shotgun:{ammo:'shells',reach:8,damage:48,cool:.91,assist:.078,rounds:2},
  rifle:{ammo:'rounds',reach:21,damage:187,cool:.73,assist:.060,rounds:3}
 }
 // Distance along a finite, normalized ray to the first face of a section.
 function entry(o,dx,dz,b,pad=0){
  const x=b.x-o.x,z=b.z-o.z,w=b.hx+pad,h=b.hz+pad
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
 function start(trees=[],seed=502,event=()=>{},plan=null,terrain=flat,prior=null){
  const terrainSeed=seed
  if(prior&&(prior.result!=='win'||prior.day>=50))prior=null
  const day=prior?prior.day+1:1,level=day-1,ramp=level/49
  const fire=plan?.fire||standardFire,tent=plan?.tent||standardTent
  const height=o=>terrain.height(o.x,o.z)
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  let id=0,next=5,wave=0,stainId=0
  const trail=[]
  const p={x:.3,z:3.1,r:.36,a:Math.PI,hp:100,stamina:100,food:78,wood:1,vine:0,meal:0,kit:1,ammo:7,
   speed:0,gun:false,swing:0,cool:0,roll:0,hurt:0,inv:0,work:0,rest:0,dripIn:0,bandaged:false,
   get bleeding(){return this.hp>0&&this.hp<100&&!this.bandaged}}
  if(plan)Object.assign(p,{x:plan.spawn.x,z:plan.spawn.z,a:angle(plan.spawn,fire)})
  Object.assign(p,{y:height(p),vaccine:0,flashbang:prior?.p.flashbang??0,stumble:0,vy:0,dropFrom:null})
  Object.assign(p,{weapon:'axe',arsenal:['axe','pistol'],shells:0,rounds:0,lantern:false,oil:oil.start})
  const barriers=(plan?.barriers||[]).map((b,j)=>{
   const side=Math.abs(sin(b.a))>.5,cap=b.kind==='fence'?60:120
   const hp=prior?.barriers[j]?.hp??cap
   return {...b,hx:(side?b.d:b.w)/2,hz:(side?b.w:b.d)/2,max:cap,hp,broken:hp?0:4,flash:0}
  })
  const solids=[tent,fire,...trees,...(plan?.obstacles||[]).filter(o=>!o.barrierId||barriers[o.barrierId-1]?.hp)]
  const g={p,day,seconds:level*DAY,totalKills:prior?prior.totalKills+prior.kills:0,t:0,fireplace:fire,tent,fire:54,night:0,pressure:0,kills:0,looted:0,meals:0,logs:0,made:0,crafting:null,result:'',reason:'',enemies:[],items:[],traps:[],barriers,solids,near:null,danger:0,pulse:0,bpm:0,nearest:Infinity}
  if(prior){
   for(const k of ['wood','vine','meal','kit','vaccine','ammo','shells','rounds','weapon','gun','oil'])p[k]=prior.p[k]
   p.arsenal=prior.p.arsenal.slice()
   p.hp=min(100,prior.p.hp+30);p.food=min(100,prior.p.food+50)
   p.bandaged=prior.p.bandaged&&p.hp<100
   g.traps=prior.traps.filter(o=>!o.spent).map(o=>({...o,id:++id,cd:0}))
   if(prior.crafting){const r=recipes[prior.crafting.kind];p.wood+=r.wood;p.vine+=r.vine}
   g.fire=max(54,prior.fire)
  }
  const send=(type,data={})=>event({type,...data})
  const note=(text,warn=false)=>send('note',{text,warn})
  g.sight=o=>{
   const beam=(p.lantern?12:3.5)-dist(p,o)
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
  function clear(x,z,r){
   return Math.abs(x)<EDGE&&Math.abs(z)<EDGE&&g.solids.every(o=>o.barrierId||(x-o.x)**2+(z-o.z)**2>(r+o.r)**2)
    &&barriers.every(b=>!b.hp||Math.abs(x-b.x)>b.hx+r||Math.abs(z-b.z)>b.hz+r)
  }
  // Keep an existing trail of obstacles clear when restocking after dawn.
  let keepRoots=!!prior
  const nearRoot=(x,z,r)=>keepRoots&&terrain.nearRoot?.(x,z,r)
  const freeDrop=(x,z,r)=>clear(x,z,r)&&!nearRoot(x,z,r)&&!terrain.nearCliff?.(x,z,r)
  function add(kind,x,z){
   if(!freeDrop(x,z,.53)){
    for(let n=1;n<=150;n++){
     const u=x+Math.sqrt(n)*.58*cos(n*2.4),v=z+Math.sqrt(n)*.58*sin(n*2.4)
     if(freeDrop(u,v,.53)){x=u;z=v;break}
    }
    if(!freeDrop(x,z,.4))return
   }
   g.items.push({id:++id,kind,x,z,y:terrain.height(x,z),...(kind==='cache'?{vaccine:rng()<.06}:{})})
  }
  for(const [k,x,z] of [['log',3.3,3.8],['food',-4.8,.2],['log',-.8,-4.4],['ammo',4.7,-2]])add(k,x,z)
  for(const [x,z] of [[19,0],[0,19],[-19,0],[0,-19],[26,26],[-26,-26],[26,-26],[-26,26]])add('cache',x,z)
  const crates=g.items.filter(i=>i.kind==='cache')
  // The closest crate is a reliable escape tool. Use the independent loot
  // seed for a second cache so weapons, vaccines and wave rolls stay intact.
  if(crates.length)crates.reduce((a,b)=>dist(p,a)<=dist(p,b)?a:b).flashbang=true
  let lootSeed=seed>>>0
  for(const weapon of ['shotgun','rifle','shotgun','rifle']){
   if(!crates.length)break
   lootSeed=(Math.imul(lootSeed,1664525)+1013904223)>>>0
   crates.splice(Math.floor(lootSeed/4294967296*crates.length),1)[0].weapon=weapon
  }
  const extras=crates.filter(i=>!i.flashbang&&!i.vaccine)
  if(extras.length){
   lootSeed=(Math.imul(lootSeed,1664525)+1013904223)>>>0
   extras[Math.floor(lootSeed/4294967296*extras.length)].flashbang=true
  }
  for(let n=0;n<53;n++){
   const x=rng()*57-28.5,z=rng()*57-28.5
   if(hypot(x,z)<6||!clear(x,z,1.2)||g.items.some(i=>dist(i,{x,z})<3))continue
   add(['log','food','ammo','log','food','kit'][n%6],x,z)
  }
  add('vine',4.3,.72);add('vine',-3.64,-2.8)
  let vines=0
  for(let i=0;i<trees.length&&vines<13;i++){
   const o=trees[i],x=o.x+cos(i*7)*(o.r+.92),z=o.z+sin(i*7)*(o.r+.92)
   if(clear(x,z,.77)&&g.items.every(item=>dist(item,{x,z})>2.9)){add('vine',x,z);vines++}
  }
  for(let i=0;i<7;i++){
   const a=.72+i*2.4,r=i===0?6.7:12+i*1.6
   add('oil',r*sin(a),r*cos(a))
  }
  terrain.populate?.(day,terrainSeed,g.solids,[{...p,r:5},{...fire,r:6},...barriers,...g.items,...g.traps])
  keepRoots=true
  function move(a,x,z){
   const qx=a.x+x,qz=a.z+z
   a.x=qx;a.z=qz
   for(const o of g.solids){
    if(o.barrierId)continue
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
   for(const b of barriers)if(b.hp&&Math.abs(oz-b.z)<b.hz+a.r){
    const edge=b.hx+a.r
    if(ox<=b.x-edge+1e-7)a.x=min(a.x,b.x-edge)
    if(ox>=b.x+edge-1e-7)a.x=max(a.x,b.x+edge)
   }
   for(const b of barriers)if(b.hp&&Math.abs(a.x-b.x)<b.hx+a.r-1e-7){
    const edge=b.hz+a.r
    if(oz<=b.z-edge+1e-7)a.z=min(a.z,b.z-edge)
    if(oz>=b.z+edge-1e-7)a.z=max(a.z,b.z+edge)
   }
   if(a!==p)a.y=height(a)
  }
  function spawn(kind,x,z){
   const st=types[kind]
   const e={...st,id:++id,kind,x,z,max:st.hp,a:angle({x,z},p),speed:0,windup:0,swing:0,hurt:0,stun:0,blind:0,cool:0,dead:0}
   e.max=e.hp=Math.round(e.hp*(1+.8*ramp+1.4*ramp*ramp))
   e.tracking=false;e.mark=null;e.passed=0;e.scanAfter=0;e.search=null
   e.wind*=1-ramp*.46;e.pace*=1+.94*ramp
   e.y=height(e);g.enemies.push(e);return e
  }
  function invade(kind,d=14){
   if(g.enemies.length>=15&&kind!=='brute')return
   for(let j=0;j<35;j++){
    const a=rng()*TAU,rad=d+(barriers.length?Math.floor(j/7)*4:0),x=p.x+sin(a)*rad,z=p.z+cos(a)*rad
    if(wallOn({x,z},{x:x+sin(a)*40,z:z+cos(a)*40},40,.37))continue
    if(clear(x,z,.8)){
     if(g.enemies.length>=15){
      const far=g.enemies.reduce((u,v)=>dist(u,p)>dist(v,p)?u:v)
      g.enemies.splice(g.enemies.indexOf(far),1)
     }
     spawn(kind,x,z);return
    }
   }
  }
  function nearby(){
   let best=null,m=1.96
   for(const i of g.items){const d=dist(i,p);if(Math.abs(p.y-i.y)<1.45&&d<m&&!wallOn(p,i)){m=d;best=i}}
   return best|| (dist(p,fire)<2.9&&!wallOn(p,fire)?fire:null)
  }
  function hurt(v,cause){
   if(!p.hp)return
   if(cause==='bite'){
    if(p.inv>0)return
    if(p.vaccine){
     p.vaccine--;v=min(35,p.hp-1)
     note('ワクチンを使用 · 残りHP '+Math.ceil(p.hp-v),true)
    }else v=p.hp
   }else{
    p.stumble=.65;p.swing=p.roll=p.inv=0;p.speed=0
    note((cause==='fall'?'崖から転落':'木の根で転倒')+' · HP −'+v,true)
   }
   p.hp=max(0,p.hp-v);p.hurt=.48;p.work=p.dressing=0
   p.bandaged=false;p.dripIn=0
   if(!p.hp)g.reason=cause
   if(g.crafting){
    const recipe=recipes[g.crafting.kind]
    p.wood+=recipe.wood;p.vine+=recipe.vine;g.crafting=null
    if(p.hp)note('ワクチン使用 · 製作中断、材料回収',true)
   }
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
     if(drop>1.1)hurt(Math.round(drop*10),'fall')
    }
   }else{
    p.y=y
    const onRoot=terrain.rootAt(p.x,p.z)
    if(onRoot&&!p.onRoot&&p.sprinting&&!p.roll)hurt(14,'trip')
    p.onRoot=onRoot
   }
  }
  function strike(e,n,a,force,ranged=false){
   if(e.dead)return
   e.hp-=n;e.hurt=.27;e.stun=max(e.stun,e.kind==='brute'?.08:.32)
   if(e.kind!=='brute')e.windup=0
   send('hit',{x:e.x,y:e.y,z:e.z,a,kind:e.kind,fatal:e.hp<=0,ranged})
   move(e,sin(a)*force,cos(a)*force)
   if(e.hp<=0){
    e.dead=.001;e.speed=e.windup=0;g.kills++
    if(rng()<.18)add(rng()<.7?'ammo':'kit',e.x,e.z)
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
    const reach=(6+mark.wound*2)*(1-.42*(g.t-mark.born)/STAIN_SECONDS)
    if(d2<=reach*reach&&d2<nearest){best=mark;nearest=d2}
   }
   return best
  }
  function pursue(e,d){
   const wasTracking=e.tracking
   e.tracking=false
   if(!trail.length&&!e.mark&&!e.search)return p
   // Close visual contact beats scent. Never divert an attacker mid-bite.
   const close=d<(p.lantern?7:4.5)
   if(close&&Math.abs(p.y-e.y)<1.45&&limit(angle(p,e),d)+.05>=d){
    e.mark=e.search=null;e.passed=stainId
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
    e.tracking=true;e.search=null
    return mark
   }
   if(wasTracking||inspected){
    // Search near the last trace, then head for camp. A distant survivor
    // who stopped bleeding does not leak their live position to this hunter.
    e.search={x:e.x+sin(e.a)*1.4,z:e.z+cos(e.a)*1.4,until:g.t+2.4}
   }
   if(e.search)return e.search.until>g.t?e.search:fire
   return p
  }
  function beginCraft(kind){
   const r=recipes[kind]
   if(!r)return
   if(p.wood<r.wood||p.vine<r.vine){note('材料不足 · '+(p.wood<r.wood?'薪':'蔓')+'を拾おう',true);return}
   for(const offset of [0,.6,-.6,1.2,-1.2,1.8,-1.8,2.4,-2.4,Math.PI]){
    const a=p.a+offset,x=p.x+.92*sin(a),z=p.z+.92*cos(a)
    const radius=kind==='logfall'?1:.68
    if(!clear(x,z,radius)||nearRoot(x,z,radius)||g.traps.some(o=>dist(o,{x,z})<1.79)||terrain.height(x,z)>.01||p.y>.01)continue
    p.a=a;p.speed=0;p.wood-=r.wood;p.vine-=r.vine;p.inv=0
    g.crafting={x,z,a,id:++id,kind,elapsed:0,duration:r.time,progress:0,spent:0,cd:0,hp:kind==='stake'?3:1}
    send(kind==='net'?'tie':'hammer')
    return
   }
   note('少し離れた平地で設置しよう',true)
  }
  function assemble(dt){
   const job=g.crafting
   const beat=Math.floor(job.elapsed/.56)
   job.elapsed+=dt;job.progress=min(1,job.elapsed/job.duration)
   if(job.elapsed+1e-7>=job.duration){
    job.progress=1;g.traps.push(job);g.made++;g.crafting=null
    send('build');note(recipes[job.kind].name+' を設置した')
   }else if(Math.floor(job.elapsed/.56)>beat){
    send(job.kind==='net'||job.kind==='logfall'&&beat%2===0?'tie':'hammer')
   }
  }
  function trigger(dt){
   for(const trap of g.traps){
    trap.cd=max(0,trap.cd-dt)
    if(trap.spent){
     trap.spent+=dt
     if(trap.spent>=(trap.kind==='net'?5:1)){trap.hp=0;continue}
    }else if(!trap.cd){
     const target=g.enemies.find(e=>!e.dead&&e.y<.65&&dist(e,trap)<1.12&&!wallOn(trap,e))
     if(!target)continue
     if(trap.kind==='stake'){
      trap.hp--;trap.cd=.64;strike(target,70,angle(trap,target),1.1);continue
     }
     trap.spent=.001
     if(trap.kind==='logfall'){
      send('crash',{x:trap.x,z:trap.z})
      for(const e of g.enemies)if(!e.dead&&dist(e,trap)<=2.9&&!wallOn(trap,e))strike(e,165,angle(trap,e),1.45)
     }else send('snap',{x:trap.x,z:trap.z})
    }
    if(trap.kind==='net'&&trap.spent)for(const e of g.enemies){
     if(!e.dead&&dist(e,trap)<2.8&&!wallOn(trap,e)){e.stun=max(e.stun,.09);e.windup=0}
    }
   }
   g.traps=g.traps.filter(v=>v.hp>0)
  }
  function vault(a){
   if(!barriers.length)return
   const dx=sin(a),dz=cos(a)
   const b=wallOn(p,{x:p.x+dx*1.25,z:p.z+dz*1.25})
   if(!b)return
   const acrossX=b.hx<b.hz
   if(Math.abs(acrossX?dx:dz)<.48)return
   const x=acrossX?b.x+Math.sign(dx)*(b.hx+p.r+.19):p.x
   const z=acrossX?p.z:b.z+Math.sign(dz)*(b.hz+p.r+.19)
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
  function equip(name){
   if(!p.arsenal.includes(name))return
   p.gun=name!=='axe';p.weapon=name;send('click')
  }
  function shoot(a,power){
   const gun=guns[p.weapon],spray=p.weapon==='shotgun'
   p[gun.ammo]--
   const hits=new Map()
   for(const offset of spray?[-.21,-.14,-.07,0,.07,.14,.21]:[0]){
    const dir=a+offset
    let len=limit(dir,gun.reach),target=null
    for(const e of g.enemies){
     if(e.dead)continue
     const d=dist(p,e),b=angle(p,e)-dir
     if(d<len&&cos(b)>0&&Math.abs(sin(b))*d<e.r&&!wallOn(p,e)){len=d;target=e}
    }
    send('shot',{x:p.x,z:p.z,a:dir,len,weapon:p.weapon,silent:offset!==0})
    if(target)hits.set(target,(hits.get(target)||0)+gun.damage)
   }
   for(const [target,damage] of hits)strike(target,damage*power,a,spray?.96:.42,true)
   if(!g.noise&&g.t<DAY){invade('walker',11);g.noise=7;note('銃声に反応している',true)}
  }
  function action(key,aim=null,recipe='stake'){
   if(g.result||p.roll>0||p.stumble||p.dropFrom!=null||g.crafting)return
   if(key==='lantern'){
    p.lantern=p.oil>0&&!p.lantern;send(p.lantern?'light':'click');return
   }
   const i=nearby()
   if(key==='swap'){
    if(p.swing>0)return
    equip(aim??p.arsenal[(p.arsenal.indexOf(p.weapon)+1)%p.arsenal.length]);return
   }
   if(key==='dodge'){
    if(p.stamina<24||p.rollCd>0)return
    p.dir=aim??p.a;p.a=p.dir;p.roll=.38;p.rollCd=.72;p.inv=max(.43,p.inv)
    p.rest=.68;p.stamina-=24;p.swing=p.work=p.dressing=0;send('roll')
    vault(p.dir)
    const perfect=g.enemies.some(e=>!e.dead&&!e.wallTarget&&e.windup>0&&e.windup<=.19&&
      dist(e,p)<e.reach+.23&&cos(angle(e,p)-e.a)>.26&&limit(angle(p,e),dist(e,p))+.1>=dist(e,p))
    if(perfect){
     p.stamina+=18;p.counter=2.55
     send('counter',{x:p.x,z:p.z});note('ジャスト回避！  次の一撃は威力2倍')
    }
    return
   }
   if(p.work>0)return
   if(key==='flashbang'){
    if(!p.flashbang){send('noFlashbang');return}
    // Emergency use still works during weapon recovery. Do not let the
    // interrupted bite or barrier strike resume once the stun wears off.
    if(p.flashCd>0)return
    p.flashbang--;p.flashCd=.5
    let count=0
    for(const e of g.enemies){
     if(e.dead||dist(p,e)>FLASH_RADIUS)continue
     e.blind=FLASH_SECONDS;e.stun=max(e.stun,e.blind)
     e.speed=e.windup=e.swing=0;e.wallTarget=e.wallAim=null
     count++
    }
    send('flashbang',{x:p.x,z:p.z,count})
    return
   }
   if(p.cool>0)return
   if(key==='attack'){
    const gun=guns[p.weapon]
    if(gun&&!p[gun.ammo]){send('empty');note('弾切れ · 斧に切り替え');equip('axe');p.cool=.24;return}
    if(!p.gun&&p.stamina<11)return
    const facing=aim??p.a
    let a=facing,best=Infinity
    for(const e of g.enemies){
     if(e.dead)continue
     const d=dist(e,p),b=angle(p,e),da=cos(facing-b)
     if(d>(gun?gun.reach:2.42)||limit(b,d)+(gun?0:.12)<d)continue
     if(gun){
      // A direct shot always wins. Cap both the angle and lateral correction
      // so long shots stay deliberate, especially with explicit mouse/touch aim.
      const offset=Math.abs(sin(facing-b))*d
      if(da>0&&offset<e.r){a=facing;break}
      const margin=aim==null?1.1:min(.42,d*.024)
      if(da<cos(gun.assist)||offset>e.r+margin)continue
     }else if(aim!=null&&da<.46)continue
     const cost=d+(1-da)*(aim!=null?3:.25)
     if(cost<best){best=cost; a=b}
    }
    p.a=gun?facing:a;p.swing=p.gun?.22:.42;p.cool=gun?gun.cool:.49
    const power=p.counter>0?2:1
    p.counter=0
    if(p.gun){
     shoot(a,power)
    }else{
     p.stamina-=11;p.rest=.58
     send('swing',{x:p.x,z:p.z,a,power})
     for(const e of g.enemies){
      const d=dist(p,e),b=angle(p,e)
      if(!e.dead&&d<=2.16+e.r&&cos(a-b)>.26&&limit(b,d)+.15>=d)strike(e,38*power,b,.49)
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
      p.oil=min(oil.capacity,p.oil+oil.cache)
      p.wood++;p.vine++;p.meal++;p.ammo+=4;p.kit++
      if(i.weapon){
       if(!p.arsenal.includes(i.weapon))p.arsenal.push(i.weapon)
       p[guns[i.weapon].ammo]+=i.weapon==='shotgun'?5:6
      }
      if(i.vaccine){p.vaccine++;note('ワクチンを発見！ 噛まれると自動使用')}
      else if(!i.weapon&&!i.flashbang)note('補給箱 · 薪 / 蔓 / 食材 / 弾薬 / 包帯')
      if(i.flashbang){p.flashbang++;send('flashLoot',{added:1,vaccine:!!i.vaccine})}
     }
     else{
      const gun=i.kind==='ammo'&&guns[p.weapon]
      const key=gun?gun.ammo:{food:'meal',log:'wood'}[i.kind]||i.kind
      const n=gun?gun.rounds:i.kind==='ammo'?4:1;p[key]+=n;note(label[i.kind]+'  ＋'+n)
     }
    }
   }else if(key==='cook'){
    if(dist(p,fire)>2.9||!g.fire||wallOn(p,fire)){note('火のそばで調理しよう');return}
    if(!p.meal){note('森で食材を集めよう');return}
    p.meal--;p.food=min(100,p.food+65);p.hp=min(100,p.hp+22);p.work=1.35;p.a=angle(p,fire);g.meals++
    send('heal');note('焚き火料理 · 満腹度 ＋65   体力 ＋22')
   }else if(key==='heal'){
    if(!p.kit||p.hp>=100){note(!p.kit?'包帯を持っていない':'体力は満タン');return}
    const stopped=p.bleeding,gain=min(46,100-p.hp)
    p.kit--;p.hp+=gain;p.dressing=p.work=.6;p.bandaged=true;p.dripIn=0
    send('heal',{stopped,gain})
   }else if(key==='trap'){
    beginCraft(recipe)
   }
   g.near=nearby()
  }
  function tick(dt,input={}){
   if(g.result)return
   p.oldX=p.x;p.oldZ=p.z;p.oldY=p.y
   for(const b of barriers){
    b.flash=max(0,b.flash-dt)
    if(b.broken)b.broken+=dt
   }
   g.t+=dt
   const t=g.t
   while(trail.length&&trail[0].expires<=t)trail.shift()
   g.night=clamp(min((t-4)/31,(DAY-t)/27),0,1)
   if(p.lantern&&(p.oil=max(0,p.oil-dt))===0){p.lantern=false;send('empty')}
   // The sky begins to brighten before the last rush ends.
   g.pressure=clamp(t/(DAY-12),0,1)
   if(g.fire>0&&(g.fire=max(0,g.fire-dt))===0)note('火が消えた · 薪をくべよう',true)
   g.noise=max(0,(g.noise||0)-dt)
   if(t>=next&&t<DAY){
    const roll=rng()
    invade(t>125-level*3&&roll<.055+ramp*.37?'brute':t>47-2*level&&roll<.12+.30*g.pressure+ramp*.78?'runner':'walker',wave?14:9)
    next=t+8.6/((1+2.32*g.pressure)*(1+3.85*ramp+3*ramp*ramp))
    if(!wave)send('roar')
    wave++
   }
   if(t>=53&&!g.rush){g.rush=1;note('走る感染者が接近中',true);send('roar');invade('runner',10)}
   if(t>=116&&!g.big){g.big=1;note('大型感染者が現れた',true);send('roar');invade('brute',11)}
   if(t>=151&&!g.last){g.last=1;note('夜明けまであと少し',true);send('roar');invade('runner',12);invade('walker',11)}
   if(t>=DAY&&!g.dawn){g.dawn=1;note('夜明けだ · 火のそばに戻ろう')}
   if(!g.fire&&!g.crafting&&!p.wood&&!g.items.some(i=>i.kind==='log'||i.kind==='cache')){
    add('log',-.8,-4.4);note('テントの裏に落ち枝を見つけた')
   }
   for(const k of ['inv','hurt','rest','swing','cool','roll','rollCd','work','dressing','counter','flashCd'])p[k]=max(0,(p[k]||0)-dt)
   const warm=dist(p,fire)<3.9&&g.fire>0&&!wallOn(p,fire)
   p.food=max(0,p.food-dt*(.58+(p.speed>4?.19:0)))
   p.stumble=max(0,p.stumble-dt)
   if(!p.rest)p.stamina=min(100,p.stamina+dt*(warm?(p.food?32:16):p.food?19:11))
   if(p.stamina<1)p.windDown=true
   if(p.stamina>=25)p.windDown=false
   let {x=0,z=0}=input
   const d=hypot(x,z),moving=d>.07
   if(input.attack&&!p.vault)action('attack',input.aim)
   let pace=p.work||g.crafting||p.stumble?0:p.swing?1.8:3.85
   p.sprinting=false
   if(p.roll){x=sin(p.dir);z=cos(p.dir);pace=8.5}
   else if(moving){
    if(!p.swing&&pace>0)p.a=atan2(x,z)
    if(input.sprint&&pace>3&&!p.windDown&&p.stamina>=1){p.sprinting=true;pace=6.35;p.stamina-=dt*16;p.rest=.55}
    x/=max(d,1);z/=max(d,1)
   }else x=z=0
   // Mouse aim is independent of movement. Dodge, swing and jobs own the pose.
   if(Number.isFinite(input.look)&&!p.roll&&!p.vault&&!p.swing&&pace>0)p.a=input.look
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
    if(p.bleeding&&(p.dripIn-=travel)<=0){
     leaveBlood()
     p.dripIn+=.56+p.hp*.011
    }
   }
   g.near=nearby()
   trigger(dt)
   for(const e of g.enemies){
    if(e.dead){e.dead+=dt;continue}
    const d=dist(e,p)
    e.hurt=max(0,e.hurt-dt);e.stun=max(0,e.stun-dt);e.blind=max(0,e.blind-dt)
    e.swing=max(0,e.swing-dt);e.cool=max(0,e.cool-dt)
    e.speed=0
    if(e.dead||e.stun)continue
    if(e.windup>0){
     e.windup=max(0,e.windup-dt)
     if(!e.windup){
      e.swing=.36;e.cool=1.13-.38*g.pressure
      const b=e.wallTarget
      e.wallTarget=null
      if(b){
       const target=e.wallAim||p
       e.wallAim=null
       if(b.hp&&wallOn(e,target,e.r+.73,.035)===b&&cos(angle(e,target)-e.a)>.26){
        b.hp=max(0,b.hp-Math.round(({walker:20,runner:12,brute:40})[e.kind]*(1+1.3*ramp)))
        b.flash=.24
        if(!b.hp){
         b.broken=.001;g.solids=g.solids.filter(o=>o.barrierId!==b.barrierId)
         note(b.kind==='wall'?'壁を突破された！':'柵を突破された！',true)
        }
        send(b.hp?'wallHit':'breach',{x:b.x,z:b.z,barrierId:b.barrierId})
       }
      }else if(d<e.reach+.23&&Math.abs(e.y-p.y)<1.1&&cos(angle(e,p)-e.a)>.26&&limit(angle(p,e),d)+.1>=d)hurt(e.damage,'bite')
     }
    }else if(!e.cool){
     const bite=d<=e.reach&&Math.abs(e.y-p.y)<1.1&&limit(angle(p,e),d)+.1>=d
     const target=bite?p:pursue(e,d)
     if(bite){e.mark=e.search=null;e.tracking=false;e.passed=stainId}
     e.a=angle(e,target)
     e.wallTarget=wallOn(e,target,e.r+.53,.035)
     e.wallAim=e.wallTarget?target:null
     if(e.wallTarget||bite){
      e.windup=e.wind;send('snarl',{x:e.x,z:e.z,kind:e.kind})
     }
     else{
      const pace=e.tracking ? 1.28 : e.search ? .68 : 1
      e.speed=e.pace*pace*(1+g.pressure*.39)*(g.fire>0&&dist(e,fire)<4.1?.48:1)
      if(e.search&&dist(e,target)<(target===fire?1.4:.25))e.speed=0
      const fromX=e.x,fromZ=e.z
      move(e,sin(e.a)*e.speed*dt,cos(e.a)*e.speed*dt)
      e.speed=min(e.speed,hypot(e.x-fromX,e.z-fromZ)/dt)
     }
    }
    if(d<.73)move(e,-sin(angle(e,p))*(.73-d),-cos(angle(e,p))*(.73-d))
    for(const other of g.enemies){
     if(other===e||other.dead)continue
     const dd=dist(e,other),r=e.r+other.r+.11
     if(dd<r){const a=angle(other,e);move(e,sin(a)*(r-dd)*.48,cos(a)*(r-dd)*.48)}
    }
   }
   if(g.crafting&&p.hp)assemble(dt)
   g.enemies=g.enemies.filter(e=>e.dead<1.38&&dist(e,p)<34)
   g.nearest=g.enemies.reduce((d,e)=>e.dead?d:min(d,dist(e,p)),Infinity)
   g.danger=clamp(1-g.nearest/14,0,1)
   g.bpm=g.danger?Math.round(60+110*g.danger**1.2):0
   g.pulse=g.bpm?g.pulse+dt*g.bpm/60:0
   if(!p.hp||t>=DAY&&dist(p,fire)<3.9&&g.fire>0&&!wallOn(p,fire)&&!p.vault){
    g.result=p.hp?'win':'lose';send(g.result)
   }
  }
  g.near=nearby()
  return Object.assign(g,{tick,action,spawn,limit,trail})
 }
 return {start,DAY,FLASH_RADIUS,FLASH_SECONDS,oilCapacity:oil.capacity,fireCapacity,score,guns,fire:standardFire,tent:standardTent,dist,label,recipes,speedFactor}
})()
if(typeof module!=='undefined')module.exports=ZGame
