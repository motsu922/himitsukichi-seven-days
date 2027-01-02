// Decisions run on the host only. Use the same equipment, input, collision,
// visibility and recovery rules as a player. Never change a survivor's stats.
const ZTeammates=(()=>{
 'use strict'
 const {atan2,abs,hypot,sin,cos,min,max}=Math
 const bearing=(a,b)=>atan2(b.x-a.x,b.z-a.z)
 function create(seed,rules=typeof ZGame==='undefined'?require('./simulation.js'):ZGame){
  const {dist,guns,staminaCost}=rules
  // Independent of the world RNG. Each bot holds its last stick input between
  // decisions, but a trigger pull only happens on the decision itself.
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const minds=new WeakMap()
  function steer(g,p,b,a,sprint=false,strength=1){
   // Circle a human instead of crossing their sight or constantly opening
   // the 2.5 m trade controls. Sprinting to a casualty takes priority.
   if(!sprint)for(const m of g.squad){
    if(m.cpu||!m.hp||dist(m,p)>3.05)continue
    const away=bearing(m,p)
    if(cos(a-away)<.26)a=away+(sin(a-away)<0?-1:1)*1.28
   }
   // Look a short distance ahead, sliding around the same side of a trunk
   // until the path clears. The low fire ring is transparent to g.limit.
   const open=dir=>{
    const x=sin(dir),z=cos(dir)
    const f=g.fireplace,dx=f.x-p.x,dz=f.z-p.z
    if(dx*x+dz*z>0&&hypot(dx-x*.68,dz-z*.68)<f.r+p.r)return false
    return g.limit(dir,1.05)>=1.05&&g.limit(dir+.35,.86)>=.86&&g.limit(dir-.35,.86)>=.86
   }
   if(!open(a)){
    if(b.slide<g.t){
     b.side=g.limit(a+.87,2)>g.limit(a-.87,2)?1:-1
     b.slide=g.t+1.1
    }
    for(const turn of [.76,1.37,1.88,-1.37,-1.88]){
     if(open(a+b.side*turn)){a+=b.side*turn;break}
    }
   }
   return {x:sin(a)*strength,z:cos(a)*strength,sprint:sprint&&p.stamina>32}
  }
  // Check the entire shot cone, including possible aim assist, pellet spread
  // and movement while a rifle burst is in flight. Prefer an axe in a scrum.
  function clearShot(g,p,dir,gun){
   const cone=gun.assist+(gun.pellets?.at(-1)||0)
   for(const m of g.squad){
    if(m===p||!m.hp)continue
    const d=dist(p,m),a=bearing(p,m)-dir
    const pad=m.r+(gun.burst?2.35:.12)
    if(d<gun.reach+pad&&d*cos(a)>-pad&&abs(d*sin(a))<pad+d*sin(cone))return false
   }
   return true
  }
  // Claim through the host's regular action path. The survivor's own
  // history survives order changes, rescues and the break-to-calm transition.
  function provision(g,p,wave,act){
   // One explosives specialist leaves the other seats free for ammo and
   // barricade stock, even when human players occupy the first few seats.
   const grenadier=g.squad.find(m=>m.cpu&&m.hp>0&&!m.down&&!m.feral&&!m.eliminated)===p
   const guard=p.order==='guard',builder=p.duty==='trap'||p.duty==='barricade'
   const gun=guard||p.order!=='follow'&&p.slot%2?'shotgun':'rifle'
   const loaded=p.arsenal.includes(gun)&&p[guns[gun].ammo]
   // Spread the opening equipment across the team. On later waves urgent
   // shortages take precedence, including flashes for armoured enemies.
   const support=guard||builder?'wood':p.order==='gather'?'ammo':['flashbang','ammo','wood'][p.slot-1]
   const wantsFlash=!p.flashbang&&(grenadier||support!=='wood')
   const options=[
    (builder||guard)&&p.wood<(builder?3:2)&&'wood',
    !loaded&&gun,
    !p.wood&&'wood',
    (p.ammo<4||p.order==='gather'&&p.ammo<12)&&'ammo',
    wave>=3&&wantsFlash&&'flashbang',
    grenadier&&!p.grenade&&'grenade',
    wave===1&&support,
    loaded<rules.supplyPacks[gun]/2&&gun,
    wantsFlash&&'flashbang',
    'ammo',grenadier?'grenade':'wood'
   ]
   for(const kind of options){
    if(!kind||p.supplyWave===wave&&p.supplyPicks.includes(kind))continue
    if(!act('supply',{wave,kind})||p.supplyPicks.length===2)break
   }
  }
  function supply(g,p,b,friend,anchor,fireCall=false){
   const hearth=g.fireplace
   const gather=!fireCall&&b.order==='gather',guard=fireCall||b.order==='guard'
   let item,best=0
   for(const i of g.items){
    const d=dist(p,i)
    if(b.skip===i&&b.retry>g.t)continue
    if(gather){
     if(i.kind==='oil'||d>24||dist(i,friend)>22)continue
    }else if(guard){
     if(i.kind!=='log'||dist(i,hearth)>10)continue
    }else if(d>13||anchor&&dist(i,friend)>6)continue
    // Leave pickups under a human's feet to them. Don't send two bots
    // chasing the same supply, or go after a box based on its hidden loot.
    if(g.squad.some(m=>m!==p&&m.hp&&(m.cpu?minds.get(m)?.goal===i:dist(m,i)<3.25)))continue
    let score=0
    if(gather){
     // Fetch supplies the caller can receive. Never inspect a crate's contents.
     score=18+(i.kind==='ammo'&&!friend.ammo||i.kind==='kit'&&!friend.kit||
      i.kind==='food'&&friend.food<45||i.kind==='log'&&g.fire<25?4:0)
    }else if(guard)score=16
    else switch(i.kind){
     case 'cache': if(!p.vaccine&&p.ammo<6)score=10;break
     case 'ammo': if(p.ammo<5)score=p.ammo<2?12:7;break
     case 'log': if(!p.wood)score=g.fire<30?15:8;break
     case 'kit': if(!p.kit&&p.hp<85)score=9;break
     case 'food': if(!p.meal&&p.food<55)score=10;break
     case 'oil': if(p.oil<5)score=7;break
    }
    if(!score)continue
    score-=d*.67+(gather?dist(i,friend)*.11:max(0,dist(i,hearth)-10)*.2)
    if(i===b.goal)score+=1
    if(score>best){item=i;best=score}
   }
   if(item&&item===b.goal&&g.t>b.until){
    b.skip=item;b.retry=g.t+12;item=null
   }
   if(item!==b.goal){b.goal=item;b.until=g.t+(gather?10:6)}
   return item
  }
  // Account for the actual pickup, including crates and multi-round ammo.
  // Delivery still requires a physical rendezvous and a valid trade per unit.
  const transferable=Object.keys(rules.gifts)
  function collect(p,b,friend,item,act){
   if(item.kind==='ammo'){
    const weapon=guns[friend.weapon]&&p.arsenal.includes(friend.weapon)?friend.weapon:'pistol'
    if(weapon!==p.weapon)act('swap',weapon)
   }
   const before=transferable.map(k=>p[k])
   act('use')
   // Keep the pre-trip reserve if the CPU uses some ammunition on the way.
   b.cargo=transferable.flatMap((key,i)=>p[key]>before[i]?
    [{key,reserve:before[i],remaining:p[key]-before[i]}]:[])
  }
  function refuel(g,p,b,act,near){
   const fire=g.fireplace
   if(near===fire){act('use');return {}}
   // A pickup can take precedence over the fire. Walk around it so
   // tending the fire doesn't accidentally take a player's supplies.
   if(near&&dist(p,fire)<2.9)return steer(g,p,b,bearing(p,fire)+b.side*1.18,true)
   return steer(g,p,b,bearing(p,fire),b.order==='guard'||g.fire<8)
  }
  // Construction is a separate standing assignment. Track the actual
  // paid holds so changing a combat order cannot reset a worker's budget.
  const shifts=new WeakMap()
  const secondsLeft=g=>g.prepLeft||(g.waves?.breakLeft?
   max(0,g.waves.origin+g.waves.number*rules.WAVE_CYCLE-g.t):0)
  function paid(g,plan){
   const job=plan.job
   return plan.done||job?.progress===1||!!(job?.reinforcing&&(!plan.existing||
    g.traps.some(t=>t.id===job.id&&t.reinforcements>plan.base)))
  }
  function shift(g,p,b,release){
   const left=secondsLeft(g),task=left?p.duty:'none'
   let plan=shifts.get(p)
   const period=g.prepLeft?-1:g.waves?.number
   if(!plan||period!==plan.period||plan.task!==task||plan.gate!==b.gate){
    if(p.holding?.dutyJob){g.select(p);release()}
    b.next=0
    if(!left){shifts.delete(p);return}
    const spent=!!(plan&&period===plan.period&&paid(g,plan))
    plan={task,period,gate:b.gate,done:spent,workedAt:spent?plan.workedAt:null}
    shifts.set(p,plan)
   }
   const job=plan.job
   if(job){
    if(job!==p.holding){
     plan.done=paid(g,plan)
     plan.job=null;b.next=0
    }else if(left<=job.duration-job.elapsed+1e-7||job.reinforcing&&
     g.traps.find(t=>t.id===job.id)?.reinforcements>=plan.base+2){
     g.select(p);release()
     plan.done=true;plan.job=null;b.next=0
    }
   }
   return plan
  }
  // Approach on the camp side. Keep the centre clear for the builder and
  // cover each end of a standing barricade instead of aiming through it.
  function postPoint(gate,inset,side){
   const s=sin(gate.a),c=cos(gate.a)
   return {x:gate.x+s*inset+c*side,z:gate.z+c*inset-s*side}
  }
  function approach(g,p,b,point,look){
   const d=dist(p,point)
   if(d<.28)return {look}
   let dir=bearing(p,point),first=d,obstacle,turn
   // Walk a tangent around the tent / trunks. Short collision probes
   // alone can make a runner alternate sides in the narrow fire gap.
   const dx=sin(dir),dz=cos(dir)
   for(const o of g.solids){
    if(o.barrierId)continue
    const x=o.x-p.x,z=o.z-p.z,u=x*dx+z*dz,v=x*dz-z*dx,r=o.r+p.r+.05
    if(u<=0||u>=first||abs(v)>=r||u>r+2.2)continue
    obstacle=o;first=u
    turn=Math.asin(min(1,r/hypot(x,z)))*(v>0?-1:1)
   }
   if(obstacle){
    const centre=bearing(p,obstacle)
    // Keep the chosen side until the line to the post clears.
    if(b.around===obstacle)turn=abs(turn)*b.turn
    else{
     const blocked=a=>g.solids.some(o=>{
      if(o.barrierId||o===obstacle)return false
      const x=o.x-p.x,z=o.z-p.z,u=x*sin(a)+z*cos(a)
      return u>0&&u<first+.5&&abs(x*cos(a)-z*sin(a))<o.r+p.r
     })
     if(blocked(centre+turn)&&!blocked(centre-turn))turn=-turn
     b.turn=Math.sign(turn)
    }
    dir=centre+turn
   }
   b.around=obstacle
   return {...steer(g,p,b,dir,true,min(1,d*.92)),look}
  }
  function defend(g,p,b,gate){
   const peers=g.squad.filter(m=>m.cpu&&m.hp&&m.gate===b.gate)
   const i=peers.indexOf(p)
   const side=i===2?0:(i?-1:1)*(peers[0].slot%2?1:-1)
   const covered=g.gateBlocked(gate)
   const flank=covered?2.12:peers.length>1?1.24:0
   const goal=postPoint(gate,!side?2.2:covered?.14:1.15,side*flank)
   return approach(g,p,b,goal,gate.a+Math.PI)
  }
  function beginWork(p,plan,act,dir,panel){
   act(plan.task,dir)
   if(p.holding){
    plan.workedAt=plan.gate
    plan.existing=!!panel;plan.base=panel?.reinforcements||0
    plan.job=p.holding;plan.job.dutyJob=true
   }
   return {}
  }
  function build(g,p,b,act,near,plan,gate){
   if(gate){
    // A shared post has just one work site. Keep the paid worker in
    // charge until the next break, even after spending their last log.
    const crew=g.squad.filter(m=>{
     if(!m.cpu||!m.hp||m.gate!==b.gate)return false
     const s=shifts.get(m)
     return s?.period!==plan.period||!s.done||s.workedAt===b.gate
    })
    const builder=crew.find(m=>{
     const s=shifts.get(m)
     return s?.period===plan.period&&s.workedAt===b.gate&&(s.job||s.done)
    })||crew.find(m=>m.wood)||crew[0]
    if(builder!==p)return
   }
   const left=secondsLeft(g),fire=g.fireplace,home=dist(p,fire)
   const fence=plan.task==='barricade',duration=rules.holdSeconds[plan.task]
   if(left<=duration+.035||plan.done)return
   // If no wood is left, seek one unclaimed log or field box only when
   // there is time for the trip back. Never loot a human's feet.
   if(!p.wood){
    let closest=Infinity,item
    for(const i of g.items){
     if(i.kind!=='log'&&(i.kind!=='cache'||i.dropped))continue
     const route=dist(p,i)+max(0,gate?dist(gate,i)-1:dist(fire,i)-4)
     if(route>min(31,(left-duration-.65)*4.35)||route>=closest)continue
     if(g.squad.some(m=>m!==p&&m.hp&&(m.cpu?minds.get(m)?.goal===i:dist(m,i)<2.3)))continue
     item=i;closest=route
    }
    b.goal=item
    if(!item)return
    if(near===item){act('use');b.goal=null;return {}}
    return steer(g,p,b,bearing(p,item),true)
   }
   b.goal=null
   if(gate){
    const panel=g.gateFence(gate),goal=postPoint(gate,1.15,0)
    if(panel&&(left<=rules.REINFORCE_SECONDS+.04||g.squad.some(m=>m.holding?.id===panel.id)))return
    const dir=bearing(p,panel||gate)
    // An existing fence can also be reached from its end. Use the same
    // short, unobstructed interaction ray as a player, without trying
    // to squeeze through a gap between a trunk and the panel first.
    if(panel?dist(p,panel)<3.1:dist(p,goal)<.54){
     const site=g.buildSite(plan.task,dir)
     // Refuse the generic placement fallback when a person or an
     // unrelated structure obstructs this particular opening.
     if(site&&(panel?site.id===panel.id:site.id==null&&dist(site,gate)<.001))
      return beginWork(p,plan,act,dir,panel)
    }
    return approach(g,p,b,goal,dir)
   }
   // Repair battered camp panels first, including panels placed by a
   // player. Avoid competing for a panel already under reinforcement.
   let repair,best=Infinity
   if(fence&&left>rules.REINFORCE_SECONDS+.04){
    for(const panel of g.traps){
     if(panel.kind!=='barricade'||!panel.hp||dist(panel,fire)>7.5)continue
     if(g.squad.some(m=>m!==p&&m.hp&&(m.holding?.id===panel.id||shifts.get(m)?.repair===panel&&
      shifts.get(m)?.period===plan.period&&!shifts.get(m)?.done)))continue
     const d=dist(p,panel),damaged=panel.hp<panel.max
     const cost=d+(damaged?0:10)
     if(!damaged&&(d>4||panel.reinforcements>=2))continue
     if(cost<best&&d<min(11,(left-rules.REINFORCE_SECONDS)*4+1)){best=cost;repair=panel}
    }
   }
   plan.repair=repair
   if(repair){
    const dir=bearing(p,repair)
    if(g.buildSite(plan.task,dir)?.id===repair.id)return beginWork(p,plan,act,dir,repair)
    return steer(g,p,b,dir,true)
   }
   // Stay on a ring outside the hearth, facing out so the centre and
   // paths between panels stay open. Try nearby angles before walking.
   const a=home>.1?bearing(fire,p):p.slot*2.09
   if(home>=1.9&&home<5.6){
    for(const turn of [0,.5,-.5,1,-1,1.48,-1.48]){
     const dir=a+turn,site=g.buildSite(plan.task,dir)
     if(!site||site.id!=null||dist(site,fire)<2.75)continue
     return beginWork(p,plan,act,dir)
    }
   }
   const dir=home>=5.6?bearing(p,fire):home<1.9?a:a+b.side*1.48
   return steer(g,p,b,dir,true)
  }
  // A call is a short detour, separate from the standing role and duty.
  // Use simulation seconds (including staging), never a wall-clock timer.
  const calls=new WeakMap()
  const now=g=>g.t-g.prepLeft
  function activeCall(g,p){
   const call=calls.get(p)
   if(!call)return
   const {who,kind,ammo}=call
   if(now(g)<call.until&&p.hp&&g.squad.includes(who)&&!who.eliminated&&!who.feral&&
      (who.hp||who.down&&kind==='help')&&(!ammo||p[ammo]>0))return call
   calls.delete(p)
   const mind=minds.get(p)
   if(mind)mind.next=0
  }
  function signal(g,who,kind){
   if(!who||who.cpu||g.result||!g.squad?.includes(who)||who.eliminated||who.feral||
      !who.hp&&!(who.down&&kind==='help')||!['help','rally','fire','ammo'].includes(kind))return null
   const ammo=kind==='ammo'?(guns[who.weapon]?.ammo||'ammo'):null
   const target=kind==='fire'?g.fireplace:who
   const candidates=[]
   for(const p of g.squad){
    if(!p.cpu||!p.hp||p.down||p.eliminated||p.feral||p.reviving!=null||ammo&&!p[ammo])continue
    const task=activeCall(g,p)
    // Don't divert a medic or take another player's delivery.
    if(task&&task.who!==who&&(task.kind==='ammo'||task.kind==='help'))continue
    if(task&&kind==='rally'&&task.kind!=='rally')continue
    let cost=dist(target,p)
    if(kind==='help'&&who.down&&!p.vaccine)cost+=100
    if(kind==='fire'&&!p.wood)cost+=100
    candidates.push({p,cost})
   }
   candidates.sort((a,b)=>a.cost-b.cost||a.p.slot-b.p.slot)
   if(!candidates.length)return null
   // Refreshing a call replaces that request instead of sending a second
   // courier. Only a rally asks multiple available bots to converge.
   for(const p of g.squad){
    const old=calls.get(p)
    if(old?.who===who&&old.kind===kind)calls.delete(p)
   }
   for(const {p} of candidates){
    calls.set(p,{who,kind,ammo,until:now(g)+12})
    const mind=minds.get(p)
    if(mind){mind.next=0;mind.goal=null}
    if(kind!=='rally')break
   }
   return {slot:candidates[0].p.slot,kind:'ok'}
  }
  function think(g,p,b,act,release){
   if(p.riseLeft||p.reviving!=null||p.roll||p.stumble||p.dropFrom!=null||p.work)return {}
   const fire=g.fireplace,home=dist(p,fire)
   const humans=g.squad.filter(m=>m.hp&&!m.cpu)
   const index=g.squad.filter(m=>m.hp&&m.cpu).indexOf(p)
   const call=activeCall(g,p)
   const guard=call?call.kind==='fire':b.order==='guard',gather=!call&&b.order==='gather'
   const escort=call?!guard:b.order==='follow'
   const caller=call?.who||humans.find(m=>m.slot===b.commander)
   const gate=!call&&guard&&g.gates?.[b.gate]
   const friend=guard?gate||fire:caller||humans[index%humans.length]||fire
   // The first living CPU stays on escort. The others can range farther
   // for supplies, but all rally around survivors outside the camp.
   const anchor=guard||escort||humans.length&&index===0
   let enemy,distance=Infinity,nearest=Infinity,pack=0,shield,warning
   if(!g.waves?.quiet)for(const e of g.enemies){
    if(e.dead||!e.hp)continue
    const d=dist(p,e)
    if(d>10)continue
    if(e.cast||e.dash)warning=e
    if(d<7&&!e.blind)nearest=min(nearest,d)
    if(g.sight(e)<.16||abs(e.y-p.y)>1.5||g.limit(bearing(p,e),d)<d)continue
    if(d<5&&!e.blind)pack++
    if(e.elite==='guard'&&!e.blind)shield=e
    if(d<distance){distance=d;enemy=e}
   }
   if(p.holding){
    if(nearest>2.6&&call?.kind!=='help'&&call?.kind!=='ammo')return {}
    release()
   }
   if(!p.lantern&&p.oil&&g.night>.48&&nearest<6.5)act('lantern')
   else if(p.lantern&&nearest>6.5)act('lantern')
   if(warning&&!p.swing){
    const e=warning
    if(e.elite==='spitter'){
     const point={x:e.aimX,z:e.aimZ}
     if(dist(point,p)<rules.SPIT_RADIUS+.35)return steer(g,p,b,bearing(point,p),true)
    }else{
     const side=(p.x-e.x)*cos(e.a)-(p.z-e.z)*sin(e.a)
     if(abs(side)<1.5)return steer(g,p,b,e.a+(side>0?1:-1)*Math.PI/2,true)
    }
   }
   if(!p.flashCd){
    if(p.flashbang&&(shield&&dist(p,shield)<rules.FLASH_RADIUS||enemy?.howl>0||pack>=4&&!p.grenade))act('flashbang')
    else if(p.grenade&&pack>=4){act('grenade');return {}}
   }
   if(call){
    const d=dist(p,friend)
    const rush=()=>steer(g,p,b,bearing(p,friend),true)
    if(call.ammo&&g.give(caller.slot,call.ammo)){
     calls.delete(p)
     return {}
    }
    if(call.kind==='help'&&caller.down&&p.vaccine&&nearest>2.7&&
       !g.squad.some(q=>q.reviving===caller.slot)){
     if(g.revive(caller.slot))return {}
     return rush()
    }
    // Close threats and area attacks still require self-defense. A far
    // target should never lure a courier away or consume the promised round.
    if(nearest>3){
     if(call.ammo)return rush()
     if(guard&&p.wood&&g.fire<48)return refuel(g,p,b,act,g.nearby())
     if(d>(guard?4:3.4))return rush()
    }
   }
   // If there is time to reach the fire, don't let a distant target
   // distract the guard until the last of the fuel has burned away.
   if(guard&&!gate&&p.wood&&g.fire<14&&nearest>3.8&&home<5)return refuel(g,p,b,act,g.nearby())
   if(enemy){
    const a=bearing(p,enemy)
    if(!b.target)b.react=g.t+.15+rng()*.2
    b.target=true
    const close=distance<2.16+enemy.r
    const armored=enemy.elite==='guard'&&!enemy.blind
    const axe=close&&p.stamina>=staminaCost(p,'axe')
    const ready=!p.cool&&!p.swing&&g.t>=b.react
    if(ready&&!armored){
     const shot=a+(rng()-.5)*.24
     let weapon
     if(!axe||enemy.kind==='brute'||enemy.elite){
      for(const k of ['shotgun','rifle','pistol']){
       const gun=guns[k]
       if(p[gun.ammo]>(call?.ammo===gun.ammo?1:0)&&p.arsenal.includes(k)&&distance<gun.reach&&clearShot(g,p,shot,gun)){weapon=k;break}
      }
     }
     if(!weapon&&axe)weapon='axe'
     if(weapon){
      if(p.weapon!==weapon)act('swap',weapon)
      act('attack',shot)
      // Reacquire the firing line after each shot or burst. A supplied
      // squad should still need human cover during a sustained rush.
      if(weapon!=='axe')b.react=g.t+guns[weapon].cool+.45
     }
    }
    if(!enemy.dead){
     if(enemy.victim===p.slot&&enemy.windup>0&&enemy.windup<.37&&!enemy.wallTarget&&
        !p.rollCd&&p.stamina>=staminaCost(p,'dodge')&&rng()<.62){
      act('dodge',a+Math.PI+(rng()-.5)*.85)
      return {}
     }
     const retreat=armored||p.stamina<staminaCost(p,'axe')||distance<enemy.reach+.26
     if(gate&&!retreat&&distance>2.8){
      if(dist(p,gate)>3.3)return {...defend(g,p,b,gate),look:a}
      if(p.ammo||p.shells||p.rounds)return {look:a}
     }
     if(!retreat&&distance>3){
      // Don't let a distant target drag a sentry away from camp or
      // keep an escort fighting in a clearing the player has left.
      if(guard&&!gate&&home>4.5||escort&&dist(p,friend)>5||gather&&b.cargo?.length&&dist(p,friend)>3)
       return steer(g,p,b,bearing(p,friend),true)
      if(!gather&&dist(friend,p)>(anchor?6:11))return steer(g,p,b,bearing(p,friend))
     }
     const direction=retreat?a+Math.PI:distance>2.32?a:a+b.side*Math.PI/2
     return {...steer(g,p,b,direction,false,retreat?1:.74),look:a}
    }
    return {}
   }
   b.target=false
   if(p.vaccine){
    const fallen=g.squad.find(m=>m.down&&!m.eliminated&&!m.feral&&dist(p,m)<10&&
     (!(guard||escort)||dist(friend,m)<6)&&!g.squad.some(q=>q.reviving===m.slot))
    if(fallen){
     if(g.revive(fallen.slot))return {}
     return steer(g,p,b,bearing(p,fallen),true)
    }
   }
   if(call){
    if(call.ammo)return steer(g,p,b,bearing(p,caller),true)
    if(guard&&!p.wood&&g.fire<48){
     const item=supply(g,p,b,friend,true,true)
     if(item){
      if(g.nearby()===item){act('use');b.goal=null;return {}}
      return steer(g,p,b,bearing(p,item),true)
     }
    }
    // Hold a loose protective ring without standing on the caller.
    const a=p.slot*2.09,r=guard?2.8:2.25
    const post={x:friend.x+sin(a)*r,z:friend.z+cos(a)*r}
    return dist(p,post)>.68?steer(g,p,b,bearing(p,post),true,.72):{}
   }
   const plan=shifts.get(p)
   if(plan&&!plan.done&&(plan.task==='trap'||plan.task==='barricade')){
    const near=g.nearby()
    // Keep the last log available for a dying fire. A nearer teammate
    // can tend it while other workers build.
    if(!gate&&g.fire<14&&p.wood&&!g.squad.some(q=>q!==p&&q.hp&&q.cpu&&q.wood&&
      (dist(q,fire)<home||dist(q,fire)===home&&q.slot<p.slot)))return refuel(g,p,b,act,near)
    const input=build(g,p,b,act,near,plan,gate)
    if(input)return input
   }
   if(p.kit&&p.hp<78&&nearest>4.8){act('heal');return {}}
   if(gate)return defend(g,p,b,gate)
   if(gather&&caller&&b.cargo?.length){
    const goods=b.cargo.find(({key,reserve,remaining})=>remaining&&p[key]>reserve)
    if(goods){
     if(g.give(caller.slot,goods.key)){goods.remaining--;return {}}
     return steer(g,p,b,bearing(p,caller),true)
    }
    b.cargo=null
   }
   if(!gather)for(const m of humans){
    if(m.ammo<1&&p.ammo>3&&!g.squad.some(q=>calls.get(q)?.who===m&&calls.get(q).ammo==='ammo')&&
       g.give(m.slot,'ammo'))break
    if(!m.kit&&m.hp<60&&p.kit&&g.give(m.slot,'kit'))break
   }
   const free=b.order==='auto'
   const feed=(guard||free)&&g.fire<(guard?36:21)&&p.wood&&
    !g.squad.some(m=>m!==p&&m.hp&&m.cpu&&m.wood&&
     (m.order||'auto')===b.order&&dist(m,fire)<home)
   const cook=p.food<42&&p.meal&&(free||guard||!gather&&home<2.9)
   const near=g.nearby()
   if(feed)return refuel(g,p,b,act,near)
   if(cook&&g.fire&&home<2.9&&nearest>5){
    act('cook')
    if(p.holding)return {}
   }
   if((free||guard)&&cook&&g.fire)return steer(g,p,b,bearing(p,fire),guard||g.fire<8)
   const follow=dist(p,friend)>(anchor?6:12)
   const search=free&&!follow||gather&&caller||guard&&!p.wood&&home<12
   const item=search?supply(g,p,b,friend,anchor):null
   if(!search)b.goal=null
   if(item){
    if(near===item){
     if(gather)collect(p,b,caller,item,act)
     else act('use')
     b.goal=null;return {}
    }
    return steer(g,p,b,bearing(p,item),guard&&g.fire<12)
   }
   // Leave the centre of the player's view and firing lane clear.
   const a=guard?(p.slot-2)*1.25:p.slot*2.09,r=guard?2.8:3.55
   const point={x:friend.x+sin(a)*r,z:friend.z+cos(a)*r}
   const d=dist(p,point)
   return d>.72?steer(g,p,b,bearing(p,point),follow,min(1,d*.66)):{}
  }
  function update(g,dt,controls,act=g.action,release=g.cancelHold){
   if(g.result||!g.squad||dt<=0)return
   const original=g.p,wave=rules.supplyWave?.(g)
   try{
    for(const p of g.squad){
     if(!p.cpu)continue
     if(!p.hp||p.down||p.feral||p.eliminated){calls.delete(p);minds.delete(p);shifts.delete(p);controls[p.slot]={};continue}
     if(wave&&(p.supplyWave<wave||p.supplyWave===wave&&p.supplyPicks.length<2)){
      g.select(p)
      provision(g,p,wave,act)
     }
     let b=minds.get(p)
     const order=p.order||'auto'
     if(!b||b.order!==order||b.commander!==p.commander||b.gate!==p.gate){
      b={order,gate:p.gate,commander:p.commander,next:0,slide:-1,side:p.slot%2?1:-1}
      minds.set(p,b)
     }
     if(shifts.has(p)||secondsLeft(g)&&p.duty&&p.duty!=='none')shift(g,p,b,release)
     b.next-=dt
     if(b.next<=0){
      b.next=.125+.065*rng()
      g.select(p)
      b.input=think(g,p,b,act,release)
     }
     controls[p.slot]=b.input
    }
   }finally{g.select(original)}
  }
  update.signal=signal
  return update
 }
 return {create}
})()
if(typeof module!=='undefined')module.exports=ZTeammates
