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
  function supply(g,p,b,friend,anchor){
   const hearth=g.fireplace
   let item,best=0
   for(const i of g.items){
    const d=dist(p,i)
    if(d>13||anchor&&dist(i,friend)>6||b.skip===i&&b.retry>g.t)continue
    // Leave pickups under a human's feet to them. Don't send two bots
    // chasing the same supply, or go after a box based on its hidden loot.
    if(g.squad.some(m=>m!==p&&m.hp&&(m.cpu?minds.get(m)?.goal===i:dist(m,i)<3.25)))continue
    let score=0
    switch(i.kind){
     case 'cache': if(!p.vaccine&&p.ammo<6)score=10;break
     case 'ammo': if(p.ammo<5)score=p.ammo<2?12:7;break
     case 'log': if(!p.wood)score=g.fire<30?15:8;break
     case 'kit': if(!p.kit&&p.hp<85)score=9;break
     case 'food': if(!p.meal&&p.food<55)score=10;break
     case 'oil': if(p.oil<5)score=7;break
    }
    if(!score)continue
    score-=d*.67+max(0,dist(i,hearth)-10)*.2
    if(i===b.goal)score+=1
    if(score>best){item=i;best=score}
   }
   if(item&&item===b.goal&&g.t>b.until){
    b.skip=item;b.retry=g.t+12;item=null
   }
   if(item!==b.goal){b.goal=item;b.until=g.t+6}
   return item
  }
  function think(g,p,b,act,release){
   if(p.reviving!=null||p.roll||p.stumble||p.dropFrom!=null||p.work)return {}
   const fire=g.fireplace,home=dist(p,fire)
   const humans=g.squad.filter(m=>m.hp&&!m.cpu)
   const index=g.squad.filter(m=>m.hp&&m.cpu).indexOf(p)
   const friend=humans.length?humans[index%humans.length]:fire
   // The first living CPU stays on escort. The others can range farther
   // for supplies, but all rally around survivors outside the camp.
   const anchor=humans.length&&index===0
   let enemy,distance=Infinity,nearest=Infinity,pack=0,guard,warning
   for(const e of g.enemies){
    if(e.dead||!e.hp)continue
    const d=dist(p,e)
    if(d>10)continue
    if(e.cast||e.dash)warning=e
    if(d<7&&!e.blind)nearest=min(nearest,d)
    if(g.sight(e)<.16||abs(e.y-p.y)>1.5||g.limit(bearing(p,e),d)<d)continue
    if(d<5&&!e.blind)pack++
    if(e.elite==='guard'&&!e.blind)guard=e
    if(d<distance){distance=d;enemy=e}
   }
   if(p.holding){
    if(nearest>2.6)return {}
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
    if(p.flashbang&&(guard&&dist(p,guard)<rules.FLASH_RADIUS||enemy?.howl>0||pack>=4&&!p.grenade))act('flashbang')
    else if(p.grenade&&pack>=4){act('grenade');return {}}
   }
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
       if(p[gun.ammo]&&p.arsenal.includes(k)&&distance<gun.reach&&clearShot(g,p,shot,gun)){weapon=k;break}
      }
     }
     if(!weapon&&axe)weapon='axe'
     if(weapon){
      if(p.weapon!==weapon)act('swap',weapon)
      act('attack',shot)
     }
    }
    if(!enemy.dead){
     if(enemy.victim===p.slot&&enemy.windup>0&&enemy.windup<.37&&!enemy.wallTarget&&
        !p.rollCd&&p.stamina>=staminaCost(p,'dodge')&&rng()<.62){
      act('dodge',a+Math.PI+(rng()-.5)*.85)
      return {}
     }
     const retreat=armored||p.stamina<staminaCost(p,'axe')||distance<enemy.reach+.26
     if(!retreat&&distance>3&&dist(friend,p)>(anchor?6:11))return steer(g,p,b,bearing(p,friend))
     const direction=retreat?a+Math.PI:distance>2.32?a:a+b.side*Math.PI/2
     return {...steer(g,p,b,direction,false,retreat?1:.74),look:a}
    }
    return {}
   }
   b.target=false
   if(p.vaccine){
    const fallen=g.squad.find(m=>m.down&&!m.feral&&dist(p,m)<10&&!g.squad.some(q=>q.reviving===m.slot))
    if(fallen){
     if(g.revive(fallen.slot))return {}
     return steer(g,p,b,bearing(p,fallen),true)
    }
   }
   if(p.kit&&p.hp<78&&nearest>4.8){act('heal');return {}}
   for(const m of humans){
    if(m.ammo<1&&p.ammo>3&&g.give(m.slot,'ammo'))break
    if(!m.kit&&m.hp<60&&p.kit&&g.give(m.slot,'kit'))break
   }
   const feed=g.fire<21&&p.wood&&
    !g.squad.some(m=>m!==p&&m.hp&&m.cpu&&m.wood&&dist(m,fire)<home)
   const cook=p.food<42&&p.meal
   const near=g.nearby()
   if(feed&&near===fire){act('use');return {}}
   // A dropped pickup can take precedence over the fire's interaction.
   // Walk around it so we can refuel without taking the player's loot.
   if(feed&&near&&home<2.9)return steer(g,p,b,bearing(p,fire)+b.side*1.18,true)
   if(cook&&g.fire&&home<2.9&&nearest>5){
    act('cook')
    if(p.holding)return {}
   }
   if(feed||cook&&g.fire)return steer(g,p,b,bearing(p,fire),g.fire<8)
   const follow=dist(p,friend)>(anchor?6:12)
   const item=follow?null:supply(g,p,b,friend,anchor)
   if(follow)b.goal=null
   if(item){
    if(near===item){act('use');b.goal=null;return {}}
    return steer(g,p,b,bearing(p,item))
   }
   // Leave the centre of the player's view and firing lane clear.
   const a=p.slot*2.09
   const point={x:friend.x+sin(a)*3.55,z:friend.z+cos(a)*3.55}
   const d=dist(p,point)
   return d>.72?steer(g,p,b,bearing(p,point),follow,min(1,d*.66)):{}
  }
  return function update(g,dt,controls,act=g.action,release=g.cancelHold){
   if(g.result||!g.squad||dt<=0)return
   const original=g.p
   try{
    for(const p of g.squad){
     if(!p.cpu)continue
     if(!p.hp){minds.delete(p);controls[p.slot]={};continue}
     let b=minds.get(p)
     if(!b){
      b={next:0,slide:-1,side:p.slot%2?1:-1}
      minds.set(p,b)
     }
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
 }
 return {create}
})()
if(typeof module!=='undefined')module.exports=ZTeammates
