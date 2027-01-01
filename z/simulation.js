// The simulation runs at 60 Hz and has no DOM, audio, or save dependencies.
const ZGame=(()=>{
 const TAU=Math.PI*2,DAY=180,EDGE=31.5
 const {sin,cos,hypot,max,min,atan2}=Math
 const clamp=(n,a,b)=>min(b,max(a,n))
 const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
 const angle=(a,b)=>atan2(b.x-a.x,b.z-a.z)
 const standardFire={x:-1.8,z:2.1,r:.56},standardTent={x:0,z:0,r:1.57}
 const flat={height:()=>0,rootAt:()=>false}
 const speedFactor=p=>.54+.25*clamp(p.hp/100,0,1)+.21*clamp(p.stamina/100,0,1)
 const label={log:'薪',vine:'蔓',food:'食材',kit:'救急包帯',ammo:'弾薬',cache:'補給箱'}
 const recipes={
  stake:{name:'杭の罠',wood:1,vine:0,time:2.5,icon:'trap',effect:'刺突 3回'},
  net:{name:'蔓の網',wood:0,vine:2,time:3.5,icon:'net',effect:'範囲拘束 5秒'},
  logfall:{name:'丸太落とし',wood:2,vine:1,time:5,icon:'wood',effect:'範囲に大打撃'}
 }
 const types={
  walker:{hp:64,pace:1.36,damage:16,wind:.68,reach:1.47,r:.37},
  runner:{hp:43,pace:3.42,damage:12,wind:.43,reach:1.45,r:.32},
  brute:{hp:154,pace:1.85,damage:29,wind:.87,reach:1.92,r:.52}
 }
 function start(trees=[],seed=502,event=()=>{},plan=null,terrain=flat){
  const fire=plan?.fire||standardFire,tent=plan?.tent||standardTent
  const height=o=>terrain.height(o.x,o.z)
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  let id=0,next=5,wave=0
  const p={x:.3,z:3.1,r:.36,a:Math.PI,hp:100,stamina:100,food:78,wood:1,vine:0,meal:0,kit:1,ammo:7,
   speed:0,gun:false,swing:0,cool:0,roll:0,hurt:0,inv:0,work:0,rest:0}
  if(plan)Object.assign(p,{x:plan.spawn.x,z:plan.spawn.z,a:angle(plan.spawn,fire)})
  Object.assign(p,{y:height(p),vaccine:0,stumble:0,vy:0,dropFrom:null})
  const g={p,t:0,fireplace:fire,tent,fire:54,night:0,pressure:0,kills:0,looted:0,meals:0,logs:0,made:0,crafting:null,result:'',reason:'',enemies:[],items:[],traps:[],solids:[tent,fire,...trees,...(plan?.obstacles||[])],near:null,danger:0,pulse:0,bpm:0,nearest:Infinity}
  const send=(type,data={})=>event({type,...data})
  const note=(text,warn=false)=>send('note',{text,warn})
  function clear(x,z,r){
   return Math.abs(x)<EDGE&&Math.abs(z)<EDGE&&g.solids.every(o=>(x-o.x)**2+(z-o.z)**2>(r+o.r)**2)
  }
  function add(kind,x,z){
   if(plan&&!clear(x,z,.53)){
    for(let n=1;n<=150;n++){
     const u=x+Math.sqrt(n)*.58*cos(n*2.4),v=z+Math.sqrt(n)*.58*sin(n*2.4)
     if(clear(u,v,.53)){x=u;z=v;break}
    }
    if(!clear(x,z,.4))return
   }
   g.items.push({id:++id,kind,x,z,y:terrain.height(x,z),...(kind==='cache'?{vaccine:rng()<.06}:{})})
  }
  for(const [k,x,z] of [['log',3.3,3.8],['food',-4.8,.2],['log',-.8,-4.4],['ammo',4.7,-2]])add(k,x,z)
  for(const [x,z] of [[19,0],[0,19],[-19,0],[0,-19],[26,26],[-26,-26],[26,-26],[-26,26]])add('cache',x,z)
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
  function move(a,x,z){
   const qx=a.x+x,qz=a.z+z
   a.x=qx;a.z=qz
   for(const o of g.solids){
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
   if(a!==p)a.y=height(a)
  }
  function spawn(kind,x,z){
   const st=types[kind]
   const e={...st,id:++id,kind,x,z,max:st.hp,a:angle({x,z},p),speed:0,windup:0,swing:0,hurt:0,stun:0,cool:0,dead:0}
   e.y=height(e);g.enemies.push(e);return e
  }
  function invade(kind,d=14){
   if(g.enemies.length>=15&&kind!=='brute')return
   for(let j=0;j<35;j++){
    const a=rng()*TAU,x=p.x+sin(a)*d,z=p.z+cos(a)*d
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
   for(const i of g.items){const d=dist(i,p);if(Math.abs(p.y-i.y)<1.45&&d<m){m=d;best=i}}
   return best|| (dist(p,fire)<2.9?fire:null)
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
   p.hp=max(0,p.hp-v);p.hurt=.48;p.work=0
   if(!p.hp)g.reason=cause
   if(g.crafting){
    const recipe=recipes[g.crafting.kind]
    p.wood+=recipe.wood;p.vine+=recipe.vine;g.crafting=null
    if(p.hp)note('ワクチン使用 · 製作中断、材料回収',true)
   }
   send('hurt',{x:p.x,z:p.z})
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
  function strike(e,n,a,force){
   if(e.dead)return
   e.hp-=n;e.hurt=.27;e.stun=e.kind==='brute'?.08:.32
   if(e.kind!=='brute')e.windup=0
   move(e,sin(a)*force,cos(a)*force)
   send('hit',{x:e.x,z:e.z,a})
   if(e.hp<=0){
    e.dead=.001;e.speed=e.windup=0;g.kills++
    if(rng()<.18)add(rng()<.7?'ammo':'kit',e.x,e.z)
   }
  }
  // Return the nearest solid on the ray. Wood, stone and tent block bullets.
  function limit(a,len){
   for(const o of g.solids){
    if(o===fire)continue
    const dx=o.x-p.x,dz=o.z-p.z,u=dx*sin(a)+dz*cos(a),v=Math.abs(dx*cos(a)-dz*sin(a))
    if(u>0&&v<o.r)len=min(len,u-Math.sqrt(o.r*o.r-v*v))
   }
   return max(0,len)
  }
  function beginCraft(kind){
   const r=recipes[kind]
   if(!r)return
   if(p.wood<r.wood||p.vine<r.vine){note('材料不足 · '+(p.wood<r.wood?'薪':'蔓')+'を拾おう',true);return}
   for(const offset of [0,.6,-.6,1.2,-1.2,1.8,-1.8,2.4,-2.4,Math.PI]){
    const a=p.a+offset,x=p.x+.92*sin(a),z=p.z+.92*cos(a)
    if(!clear(x,z,kind==='logfall'?1:.68)||g.traps.some(o=>dist(o,{x,z})<1.79)||terrain.height(x,z)>.01||p.y>.01)continue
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
     const target=g.enemies.find(e=>!e.dead&&e.y<.65&&dist(e,trap)<1.12)
     if(!target)continue
     if(trap.kind==='stake'){
      trap.hp--;trap.cd=.64;strike(target,70,angle(trap,target),1.1);continue
     }
     trap.spent=.001
     if(trap.kind==='logfall'){
      send('crash',{x:trap.x,z:trap.z})
      for(const e of g.enemies)if(!e.dead&&dist(e,trap)<=2.9)strike(e,165,angle(trap,e),1.45)
     }else send('snap',{x:trap.x,z:trap.z})
    }
    if(trap.kind==='net'&&trap.spent)for(const e of g.enemies){
     if(!e.dead&&dist(e,trap)<2.8){e.stun=.09;e.windup=0}
    }
   }
   g.traps=g.traps.filter(v=>v.hp>0)
  }
  function action(key,aim=null,recipe='stake'){
   if(g.result||p.roll>0||p.stumble||p.dropFrom!=null||g.crafting)return
   const i=nearby()
   if(key==='swap'){
    if(p.swing>0)return
    p.gun=!p.gun;send('click');return
   }
   if(key==='dodge'){
    if(p.stamina<24||p.rollCd>0)return
    p.dir=aim??p.a;p.a=p.dir;p.roll=.38;p.rollCd=.72;p.inv=max(.43,p.inv)
    p.rest=.68;p.stamina-=24;p.swing=p.work=0;send('roll')
    const perfect=g.enemies.some(e=>!e.dead&&e.windup>0&&e.windup<=.19&&
      dist(e,p)<e.reach+.23&&cos(angle(e,p)-e.a)>.26&&limit(angle(p,e),dist(e,p))+.1>=dist(e,p))
    if(perfect){
     p.stamina+=18;p.counter=2.55
     send('counter',{x:p.x,z:p.z});note('ジャスト回避！  次の一撃は威力2倍')
    }
    return
   }
   if(p.work>0||p.cool>0)return
   if(key==='attack'){
    if(p.gun&&!p.ammo){send('empty');note('弾切れ · 斧に切り替え');p.gun=false;p.cool=.24;return}
    if(!p.gun&&p.stamina<11)return
    const facing=aim??p.a
    let a=facing,best=Infinity
    for(const e of g.enemies){
     if(e.dead)continue
     const d=dist(e,p),b=angle(p,e),da=cos(facing-b)
     if(d>(p.gun?13:2.42)||aim!=null&&da<(p.gun?.94:.46)||limit(b,d)+.12<d)continue
     const cost=d+(1-da)*(aim!=null?3:.25)
     if(cost<best){best=cost; a=b}
    }
    p.a=a;p.swing=p.gun?.22:.42;p.cool=p.gun?.35:.49
    const power=p.counter>0?2:1
    p.counter=0
    if(p.gun){
     p.ammo--;let len=limit(a,14),target=null
     for(const e of g.enemies){
      if(e.dead)continue
      const d=dist(p,e),b=angle(p,e)-a
      if(d<len&&cos(b)>0&&Math.abs(sin(b))*d<e.r+.09){len=d;target=e}
     }
     send('shot',{x:p.x,z:p.z,a,len})
     if(target)strike(target,87*power,a,.42)
     if(!g.noise){invade('walker',11);g.noise=7;note('銃声に反応している',true)}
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
     const added=min(100-g.fire,48)
     p.wood--;g.logs++;g.fire+=added;p.work=.4
     send('light');note('薪をくべた  ＋'+Math.round(added)+'秒')
    }else{
     g.items.splice(g.items.indexOf(i),1);g.looted++;p.work=.23;send('pickup')
     if(i.kind==='cache'){
      p.wood++;p.vine++;p.meal++;p.ammo+=4;p.kit++
      if(i.vaccine){p.vaccine++;note('ワクチンを発見！ 噛まれると自動使用')}
      else note('補給箱 · 薪 / 蔓 / 食材 / 弾薬 / 包帯')
     }
     else{
      const key={food:'meal',log:'wood'}[i.kind]||i.kind
      const n=i.kind==='ammo'?4:1;p[key]+=n;note(label[i.kind]+'  ＋'+n)
     }
    }
   }else if(key==='cook'){
    if(dist(p,fire)>2.9||!g.fire){note('火のそばで調理しよう');return}
    if(!p.meal){note('森で食材を集めよう');return}
    p.meal--;p.food=min(100,p.food+65);p.hp=min(100,p.hp+22);p.work=1.35;p.a=angle(p,fire);g.meals++
    send('heal');note('焚き火料理 · 満腹度 ＋65   体力 ＋22')
   }else if(key==='heal'){
    if(!p.kit||p.hp>=100){note(!p.kit?'包帯を持っていない':'体力は満タン');return}
    p.kit--;p.hp=min(100,p.hp+46);p.work=.6;send('heal');note('応急手当  ＋46')
   }else if(key==='trap'){
    beginCraft(recipe)
   }
   g.near=nearby()
  }
  function tick(dt,input={}){
   if(g.result)return
   g.t+=dt
   const t=g.t
   g.night=clamp(min((t-4)/31,(DAY-t)/27),0,1)
   // The sky begins to brighten before the last rush ends.
   g.pressure=clamp(t/(DAY-12),0,1)
   if(g.fire>0&&(g.fire=max(0,g.fire-dt))===0)note('火が消えた · 薪をくべよう',true)
   g.noise=max(0,(g.noise||0)-dt)
   if(t>=next){
    const roll=rng()
    invade(t>125&&roll<.055?'brute':t>47&&roll<.12+.30*g.pressure?'runner':'walker',wave?14:9)
    next=t+8.6/(1+2.32*g.pressure)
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
   for(const k of ['inv','hurt','rest','swing','cool','roll','rollCd','work','counter'])p[k]=max(0,(p[k]||0)-dt)
   const warm=dist(p,fire)<3.9&&g.fire>0
   p.food=max(0,p.food-dt*(.58+(p.speed>4?.19:0)))
   p.stumble=max(0,p.stumble-dt)
   if(!p.rest)p.stamina=min(100,p.stamina+dt*(warm?(p.food?32:16):p.food?19:11))
   if(p.stamina<1)p.windDown=true
   if(p.stamina>=25)p.windDown=false
   let {x=0,z=0}=input
   const d=hypot(x,z),moving=d>.07
   if(input.attack)action('attack',input.aim)
   let pace=p.work||g.crafting||p.stumble?0:p.swing?1.8:3.85
   p.sprinting=false
   if(p.roll){x=sin(p.dir);z=cos(p.dir);pace=8.5}
   else if(moving){
    if(!p.swing&&pace>0)p.a=atan2(x,z)
    if(input.sprint&&pace>3&&!p.windDown&&p.stamina>=1){p.sprinting=true;pace=6.35;p.stamina-=dt*16;p.rest=.55}
    x/=max(d,1);z/=max(d,1)
   }else x=z=0
   pace*=speedFactor(p)
   move(p,x*pace*dt,z*pace*dt);p.speed=hypot(x,z)*pace
   footing(dt)
   if(!p.roll&&(p.steps=(p.steps||0)+p.speed*dt)>.98){send('step');p.steps=0}
   g.near=nearby()
   trigger(dt)
   for(const e of g.enemies){
    if(e.dead){e.dead+=dt;continue}
    const d=dist(e,p)
    e.hurt=max(0,e.hurt-dt);e.stun=max(0,e.stun-dt)
    e.swing=max(0,e.swing-dt);e.cool=max(0,e.cool-dt)
    e.speed=0
    if(e.dead||e.stun)continue
    if(e.windup>0){
     e.windup=max(0,e.windup-dt)
     if(!e.windup){
      e.swing=.36;e.cool=1.13-.38*g.pressure
      if(d<e.reach+.23&&Math.abs(e.y-p.y)<1.1&&cos(angle(e,p)-e.a)>.26&&limit(angle(p,e),d)+.1>=d)hurt(e.damage,'bite')
     }
    }else if(!e.cool){
     e.a=angle(e,p)
     if(d<=e.reach&&Math.abs(e.y-p.y)<1.1&&limit(angle(p,e),d)+.1>=d)e.windup=e.wind
     else{
      e.speed=e.pace*(1+g.pressure*.39)*(g.fire>0&&dist(e,fire)<4.1?.48:1)
      move(e,sin(e.a)*e.speed*dt,cos(e.a)*e.speed*dt)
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
   if(!p.hp||t>=DAY&&dist(p,fire)<3.9&&g.fire>0){
    g.result=p.hp?'win':'lose';send(g.result)
   }
  }
  g.near=nearby()
  return Object.assign(g,{tick,action,spawn})
 }
 return {start,DAY,fire:standardFire,tent:standardTent,dist,label,recipes,speedFactor}
})()
if(typeof module!=='undefined')module.exports=ZGame
