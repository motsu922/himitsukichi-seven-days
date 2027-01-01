// One authoritative host. Clients send controls only; health, pickups, enemy
// targets and the rescue result all come from a single shared 60 Hz simulation.
const ZSquad=(()=>{
 'use strict'
 const keys=s=>s.split(' ')
 const member=keys('slot x y z a speed hp stamina food wood meal kit ammo shells rounds grenade flashbang vaccine oil lantern weapon gun swing cool roll hurt work rollCd stumble counter bandaged onTarget focusId down rescue reviving turn feral')
 const infected=keys('id kind x y z a speed hp max windup wind swing hurt dead blind stun tracking feralSlot')
 const item=keys('id kind x y z')
 const site=keys('id x z a hp')
 const task=keys('key duration elapsed progress x z a id kind')
 const aim=value=>Number.isFinite(value)&&Math.abs(value)<10?value:null
 const axis=value=>Number.isFinite(value)?Math.max(-1,Math.min(1,value)):0
 const motion=v=>({x:axis(v?.x),z:axis(v?.z),aim:aim(v?.aim),look:aim(v?.look),attack:v?.attack===true,sprint:v?.sprint===true})
 const weapons=keys('axe pistol shotgun rifle')
 const actions=keys('attack dodge grenade flashbang use swap trap cook heal lantern release')
 const slotId=n=>Number.isInteger(n)&&n>=0&&n<4
 const validSlots=list=>Array.isArray(list)&&list.length>=1&&list.length<=4&&list[0]===0&&list.every(slotId)&&new Set(list).size===list.length
 const pack=(keys,o)=>keys.map(k=>typeof o[k]==='number'?Math.round(o[k]*1000)/1000:o[k])
 function check(ok){if(!ok)throw Error('network')}
 function bounded(rows,max){check(Array.isArray(rows)&&rows.length<=max);return rows}
 function read(fields,line,o={}){
  check(Array.isArray(line)&&line.length>=fields.length)
  fields.forEach((k,i)=>{
   const v=line[i]
   if(k==='weapon')check(weapons.includes(v))
   else if(k==='key')check(['cook','trap','heal'].includes(v))
   else if(k==='kind')check(v===null||['walker','runner','brute','stake','log','food','cache','kit','ammo','oil'].includes(v))
   else check(v===null||typeof v==='boolean'||Number.isFinite(v)&&Math.abs(v)<1000000)
   o[k]=v
  })
  return o
 }
 // Sets keyed by ID retain mesh identity when the order of items changes.
 function applySet(dest,rows,fields,max,decorate){
  const existing=new Map(dest.map(o=>[o.id,o]))
  return bounded(rows,max).map(line=>{
   check(Number.isInteger(line?.[0]))
   const obj=existing.get(line[0])||{}
   const state=read(fields,line)
   if(decorate)decorate(obj,state,line)
   else Object.assign(obj,state)
   return obj
  })
 }
 function snapshot(g,events,acks){
  return {
   type:'state',t:g.t,fire:g.fire,night:g.night,kills:g.kills,result:g.result,
   players:g.squad.map(m=>[...pack(member,m),m.arsenal,m.holding?pack(task,m.holding):null,acks[m.slot]||0]),
   enemies:g.enemies.map(e=>[...pack(infected,e),!!e.wallTarget]),
   items:g.items.map(i=>pack(item,i)),traps:g.traps.map(o=>pack(site,o)),
   cover:g.breakables.flatMap((b,i)=>b.hp===b.max?[]:[[i,b.hp,b.broken,b.flash]]),
   events:events.splice(0,48)
  }
 }
 function pose(o,state){
  if(o.x==null||Math.hypot(state.x-o.x,state.z-o.z)>3){Object.assign(o,state);o.dest=null;return}
  const {x,y,z,a,...rest}=state
  Object.assign(o,rest);o.dest={x,y,z,a}
 }
 function ease(o){
  o.oldX=o.x;o.oldY=o.y;o.oldZ=o.z
  if(!o.dest)return
  for(const k of ['x','y','z'])o[k]+=(o.dest[k]-o[k])*.46
  const turn=o.dest.a-o.a
  o.a+=Math.atan2(Math.sin(turn),Math.cos(turn))*.57
 }
 const effects=keys('turned contained friendly grenade flashbang hurt breach shot swing counter hit drip wallHit snarl pickup light heal roll hammer build roar')
 function playEvent(e,slot,emit){
  if(e.slot===slot||['friendly','turned','contained'].includes(e.type)||e.type==='roar'||['wallHit','snarl','breach','hit','swing','shot','drip','grenade','flashbang'].includes(e.type))emit(e)
 }
 function acceptFx(e,slot,emit){
  if(!e||!effects.includes(e.type))return
  const fx={type:e.type,slot:e.slot}
  if(['friendly','turned','contained'].includes(e.type)){
   if(!slotId(e.slot)||!slotId(e.victim))return
   fx.victim=e.victim
  }
  for(const k of ['x','y','z','a','len','damage','count','kills','power','wound','gain'])fx[k]=Number.isFinite(e[k])&&Math.abs(e[k])<=200?e[k]:0
  for(const k of ['fatal','ranged','silent'])fx[k]=!!e[k]
  if(weapons.includes(e.weapon))fx.weapon=e.weapon
  if(['walker','runner','brute','tent','tree','rock','log'].includes(e.kind))fx.kind=e.kind
  playEvent(fx,slot,emit)
 }
 function init({view,emit,begin,home,solo,stopDrop,standardize,notify}){
  let waiting=null,matchId,peak=0,prior=[],friendlyDown=0
  let conn,abort,slots=[],isPublic=false,game,me,pending=false,finished=false,lastPacket=0
  let hostAction,hostRelease
  let inputs={},seen={},acks={},serial=0,events=[],frames=0,commands=[],lastInput=''
  const ui=ZSquadUI
  function cleanup(){
   abort?.abort();conn?.close()
   hostAction=hostRelease=null
   abort=conn=game=me=waiting=matchId=null;slots=[];pending=finished=false;peak=0
   inputs={};seen={};acks={};events=[];frames=serial=0;commands=[];lastInput=''
  }
  function leave(){
   const active=!!game
   cleanup();ui.reset()
   if(active)home()
  }
  function error(why){
   if(waiting&&!game){
    cleanup();stopDrop();ui.dropStatus('failed');return
   }
   if(game)leave()
   else cleanup()
   ui.error(why)
  }
  function roster(ids){
   if(!validSlots(ids))return
   slots=ids
   if(!conn)return
   if(waiting&&!game){
    if(slots.length===1){ui.dropStatus('open');return}
    if(waiting.g.result||waiting.g.t>=ZGame.DAY){stopDrop();return}
    matchId=createZScores().newId();peak=slots.length
    broadcast(startMessage())
    run(waiting.seed,waiting.g)
    return
   }
   if(!game)ui.lobby({slot:conn.slot,code:conn.code,slots,isPublic})
   else if(conn.slot===0){
    game.squad=game.squad.filter(m=>slots.includes(m.slot))
    for(const m of game.squad)if(!slots.includes(m.reviving))m.reviving=null
    if(!game.squad.includes(game.p))game.select(me)
    for(const slot of slots){
     if(game.squad.some(q=>q.slot===slot))continue
     game.addMember(slot);acks[slot]=0;inputs[slot]={};seen[slot]=0
     peak=Math.max(peak,slots.length)
     conn.send(slot,startMessage())
    }
   }
  }
  function startMessage(){
   return {type:'start',slots,id:matchId,seed:waiting.seed,day:waiting.g.day,roots:view.terrain.roots}
  }
  function listen(g,seed){
   if(!conn&&!abort&&!g.result&&!g.practice&&g.t<ZGame.DAY){
    ui.dropStatus('waiting')
    connect({mode:'dropin'},{g,seed})
   }
  }
  function suspend(){
   if(waiting&&game){conn.lock();waiting=null}
   else if(waiting)cleanup()
   ui.dropStatus('off')
  }
  async function connect(options,drop=null){
   if(!drop&&standardize(options))return
   cleanup()
   waiting=drop
   isPublic=options.mode==='public'
   abort=new AbortController()
   const {signal}=abort
   try{
    const c=await ZCoopNet.open({...options,signal,
     onWait:()=>{if(!signal.aborted)ui.waitHost()},
     onRelay:()=>{if(!signal.aborted)ui.relaying()},
     onPeers:ids=>{if(!signal.aborted)roster(ids)},
     onMessage:(from,data)=>{
      if(signal.aborted||!conn||finished)return
      try{receive(from,data)}catch{if(conn?.slot)error('network')}
     },
     onClose:why=>{if(!signal.aborted&&!finished)error(why)}
    })
    if(signal.aborted){c.close();return}
    conn=c
    roster(slots.includes(c.slot)?slots:c.slot?[0,c.slot]:[0])
   }catch(e){if(!signal.aborted)error(e.message)}
  }
  function broadcast(data){
   for(const slot of slots)if(slot)conn.send(slot,data)
  }
  function start(){
   if(!conn||conn.slot||game||slots.length<2)return
   const seed=crypto.getRandomValues(new Uint32Array(1))[0]
   conn.lock()
   matchId=createZScores().newId();peak=slots.length
   broadcast({type:'start',slots,seed,id:matchId})
   run(seed)
  }
  function event(e){
   if(e.type==='friendly')friendlyDown|=1<<e.victim
   playEvent(e,0,emit)
   if(effects.includes(e.type)&&events.length<48)events.push(e)
  }
  function run(seed,current,info){
   const slot=conn.slot
   const g=game=current||ZGame.start(view.obstacles,seed,event,null,view.terrain)
   if(info?.roots){
    const roots=bounded(info.roots,57).map(o=>{
     const r={kind:o.kind==='branch'?'branch':'root',vertical:!!o.vertical}
     for(const k of ['x','z','dx','dz','r','half']){
      check(Number.isFinite(o[k])&&Math.abs(o[k])<60)
      r[k]=o[k]
     }
     return r
    })
    view.terrain.roots.splice(0,view.terrain.roots.length,...roots)
    check(Number.isInteger(info.day)&&info.day>=1&&info.day<=50)
    g.day=info.day
   }
   g.joinSquad(slots,!!current)
   me=g.squad.find(q=>q.slot===slot)
   g.select(me)
   g.near=g.nearby()
   lastPacket=performance.now()
   const act=hostAction=g.action,release=hostRelease=g.cancelHold
   // A guest may preview the start of a hold for responsive touch feedback.
   // Keep that exact job object until a host acknowledgement arrives.
   g.action=(key,arg,move)=>{
    if(!me.hp||finished)return
    if(!slot){act(key,arg,move);return}
    if(commands.length>=12)return
    if(Object.hasOwn(ZGame.holdSeconds,key)){
     if(g.holding)return
     g.holding={key,progress:0,duration:ZGame.holdSeconds[key],elapsed:0}
    }
    commands.push([++serial,key,arg,move])
   }
   g.cancelHold=()=>{
    if(!me.hp)return
    if(slot&&g.holding)commands.push([++serial,'release'])
    release()
   }
   prior=[];friendlyDown=0
   for(const m of g.squad)prior[m.slot]=m.hp>0
   ui.play()
   begin(g,!!current)
   notify('squadLive',slots.length)
  }
  function give(slot,key){
   if(!game||!me?.hp||finished)return
   if(conn.slot===0)game.give(slot,key)
   else if(commands.length<12)commands.push([++serial,'give',slot,key])
  }
  function revive(slot){
   if(!game||!me?.hp||finished)return
   if(conn.slot===0)game.revive(slot)
   else if(commands.length<12)commands.push([++serial,'revive',slot])
  }
  function remote(from,data){
   const g=game,actor=g.squad.find(q=>q.slot===from)
   if(!actor?.hp||data.type!=='input'||!Array.isArray(data.commands)||data.commands.length>13)return
   inputs[from]=motion(data.move);seen[from]=performance.now()
   const local=g.p
   try{
    g.select(actor)
    for(const command of data.commands){
     if(!Array.isArray(command))continue
     const [id,key,arg,move]=command
     if(!Number.isSafeInteger(id)||id<=(acks[from]||0))continue
     acks[from]=id
     if(key==='give'){g.give(arg,move);continue}
     if(key==='revive'){g.revive(arg);continue}
     if(!actions.includes(key))continue
     if(key==='release'){hostRelease();continue}
     const value=key==='swap'?(weapons.includes(arg)?arg:null):aim(arg)
     hostAction(key,value,motion(move))
    }
   }finally{g.select(local);g.near=g.nearby()}
  }
  function receive(from,data){
   if(!data||typeof data!=='object'||!slots.includes(from))return
   if(!conn.slot){
    if(game&&from)remote(from,data)
    return
   }
   if(from!==0)return
   if(data.type==='start'&&!game){
    check(Number.isInteger(data.seed)&&validSlots(data.slots)&&data.slots.includes(conn.slot))
    check(typeof data.id==='string'&&/^[0-9a-f]{32}$/.test(data.id))
    matchId=data.id
    slots=data.slots;peak=slots.length;conn.lock();run(data.seed,null,data);return
   }
   if(!game||data.type!=='state')return
   lastPacket=performance.now()
   const g=game
   check(Number.isFinite(data.t)&&data.t>=g.t&&Number.isFinite(data.fire)&&Number.isFinite(data.night)&&Number.isInteger(data.kills))
   check(['','lose','win'].includes(data.result))
   g.t=data.t;g.fire=data.fire;g.night=data.night;g.kills=data.kills;g.result=data.result
   const players=bounded(data.players,4).map(line=>{
    const state=read(member,line)
    check(slotId(state.slot))
    const player=g.squad.find(m=>m.slot===state.slot)||g.addMember(state.slot)
    pose(player,state)
    const [arsenal,job,ack]=line.slice(member.length)
    check(bounded(arsenal,4).every(w=>weapons.includes(w)))
    player.arsenal=arsenal
    if(player!==me||ack>=serial||!player.hp){
     if(!job)player.holding=null
     else player.holding=read(task,job,player.holding?.key===job[0]?player.holding:{})
    }
    return player
   })
   check(players.includes(me)&&new Set(players).size===players.length)
   g.squad=players;peak=Math.max(peak,players.length)
   g.select(me.hp?me:players.find(m=>m.hp)||me)
   g.enemies=applySet(g.enemies,data.enemies,infected,20,(o,state,line)=>{
    check(['walker','runner','brute'].includes(state.kind))
    pose(o,state);o.wallTarget=!!line[infected.length]
   })
   g.items=applySet(g.items,data.items,item,256)
   g.traps=applySet(g.traps,data.traps,site,128,(o,state)=>Object.assign(o,state,{kind:'stake'}))
   let broken=false
   for(const [i,hp,time,flash] of bounded(data.cover,g.breakables.length)){
    check(Number.isInteger(i)&&g.breakables[i]&&[hp,time,flash].every(Number.isFinite))
    const b=g.breakables[i]
    if(!hp&&b.hp)broken=true
    Object.assign(b,{hp,broken:time,flash})
   }
   if(broken)g.solids=g.solids.filter(o=>!o.cover||o.cover.hp)
   for(const e of bounded(data.events,48)){
    if(e?.type==='friendly'&&slotId(e.victim))friendlyDown|=1<<e.victim
    acceptFx(e,conn.slot,emit)
   }
   g.near=g.nearby()
  }
 function tick(dt,input){
   if(!conn||!game||finished)return
   frames++
   if(conn.slot){
    if(performance.now()-lastPacket>16000){pending=true;return}
    const move=motion(input),next=JSON.stringify(move)
    if(me.hp&&(commands.length||frames%2===0&&lastInput!==next||frames%12===0)){
     if(conn.send(0,{type:'input',move,commands})){lastInput=next;commands=[]}
    }
    for(const m of game.squad)ease(m)
    for(const e of game.enemies)ease(e)
    game.radar(dt)
   }else{
    inputs[0]=input
    for(const i of slots)if(i&&performance.now()-seen[i]>700)inputs[i]={}
    game.tick(dt,input,inputs)
    if(waiting&&game.t>=ZGame.DAY){conn.lock();waiting=null}
    if(me.hp&&game.p!==me){
     game.select(me);game.near=game.nearby();game.radar(0)
    }
    if(frames%3===0||game.result)broadcast(snapshot(game,events,acks))
   }
  }
  function hud(){
   if(pending){error('timeout');return}
   // Report transitions only. A friendly-fire alert already names both players.
   for(let i=0;i<4;i++){
    const member=game.squad.find(m=>m.slot===i)
    const alive=member?member.hp>0:undefined
    if(prior[i]===alive)continue
    const key=!member?'squadLeave':prior[i]===undefined?'squadJoin':alive?'squadBack':'squadDown'
    if(!game.result&&!friendlyDown)notify(key,i+1)
    prior[i]=alive
   }
   friendlyDown=0
   ui.hud(game.squad,conn.slot)
  }
  function finish(){
   if(finished)return
   finished=true
   conn.lock()
   const cleared=Number(game.result==='win'),kills=game.kills
   const seconds=Math.min(ZGame.DAY,Math.floor(game.t))
   ui.finish(!!cleared,kills,seconds)
   ZTeamRank.finish({id:matchId,score:seconds*10+100*kills+2500*cleared,seconds,kills,cleared,size:peak},conn.slot===0)
  }
  ui.init({connect,start,give,revive,leave,solo,stopDrop,refresh:()=>conn?.refresh?.(),accepting:()=>!!(waiting&&game)})
  ZTeamRank.init()
  addEventListener('pagehide',()=>{if(conn||abort)leave()})
  return {tick,hud,finish,event,listen,suspend}
 }
 return {init}
})()
