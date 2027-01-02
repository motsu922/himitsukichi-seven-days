// One authoritative host. Clients send controls only; health, pickups, enemy
// targets and the rescue result all come from a single shared 60 Hz simulation.
const ZSquad=(()=>{
 'use strict'
 const keys=s=>s.split(' ')
 const member=keys('slot x y z a speed hp stamina food wood meal kit ammo shells rounds grenade flashbang vaccine oil lantern weapon gun swing cool roll hurt work rollCd stumble counter bandaged onTarget focusId down rescue reviving turn feral')
 const infected=keys('id kind x y z a speed hp max windup wind swing hurt dead blind stun tracking feralSlot reach r')
 const item=keys('id kind x y z')
 const site=keys('id x z a hp')
 const task=keys('key duration elapsed progress x z a id kind')
 const aim=value=>Number.isFinite(value)&&Math.abs(value)<10?value:null
 const axis=value=>Number.isFinite(value)?Math.max(-1,Math.min(1,value)):0
 const motion=v=>({x:axis(v?.x),z:axis(v?.z),aim:aim(v?.aim),look:aim(v?.look),attack:v?.attack===true,sprint:v?.sprint===true})
 const weapons=keys('axe pistol shotgun rifle')
 const orders=keys('auto follow guard gather')
 const duties=keys('trap barricade')
 const gateOrders=keys('gateA gateB gateC')
 const directives=orders.concat(duties,'dutyOff',gateOrders)
 const gateCount=g=>g.noGateOrders?0:g.gates?.length||0
 const requests=keys('help rally fire ammo')
 const signals=requests.concat('ok','thanks')
 const signalDelay=1500
 const actions=keys('attack dodge grenade flashbang use swap trap barricade cook heal lantern release')
 const slotId=n=>Number.isInteger(n)&&n>=0&&n<4
 const validSlots=list=>Array.isArray(list)&&list.length>=1&&list.length<=4&&list[0]===0&&list.every(slotId)&&new Set(list).size===list.length
 const pack=(keys,o)=>keys.map(k=>typeof o[k]==='number'?Math.round(o[k]*1000)/1000:o[k])
 function check(ok){if(!ok)throw Error('network')}
 function bounded(rows,max){check(Array.isArray(rows)&&rows.length<=max);return rows}
 function readGates(rows){
  // Older hosts have no fixed entrances. Don't show the guest's local roll.
  if(rows===undefined)return []
  check(bounded(rows,3).length>=2)
  return rows.map(row=>{
   check(bounded(row,4).length===4&&row.every(Number.isFinite))
   const [x,z,y,a]=row
   check(Math.abs(x)<=32&&Math.abs(z)<=32&&Math.abs(y)<=10&&Math.abs(a)<=Math.PI)
   return {x,z,y,a}
  })
 }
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
 function packTask(job){
  if(!job)return null
  // Older peers can still display a construction animation.
  return job.key==='barricade'?[...pack(task,{...job,key:'trap',kind:'stake'}),1,!!job.reinforcing]:pack(task,job)
 }
 const eliteFields=keys('id cast dash aimX aimZ')
 function attacker(elite,heading){
  check(['hound','guard','charger','spitter','howler'].includes(elite))
  check(Number.isFinite(heading)&&heading>=0&&heading<=2*Math.PI)
  return {elite,heading}
 }
 function readOmen(data,number,calm,breakLeft){
  const raw=data.omen??data.approach
  if(raw==null){check(data.omenPartner==null);return null}
  const legacy=data.omen!=null,upcoming=number+Number(!!breakLeft)
  if(legacy)check(!breakLeft&&number%5===0&&data.approach==null&&data.omenPartner==null)
  const [left,elite,heading,...flashes]=legacy?[calm,...bounded(raw,5)]:bounded(raw,6)
  check(upcoming>=3&&Number.isFinite(left)&&left>0&&left<=ZGame.OMEN_SECONDS)
  // The break clock rounds up to whole seconds. Keep the genuine host
  // countdown on both sides of the title rather than restarting the cue.
  const rest=left-ZGame.WAVE_CALM
  check(breakLeft?rest>breakLeft-1-1e-6&&rest<=breakLeft+1e-6:Math.abs(left-calm)<1e-6)
  check(flashes.length>=2&&flashes.every((t,i)=>Number.isFinite(t)&&t>=.3&&t<=ZGame.OMEN_SECONDS&&(!i||flashes[i-1]-t>=.7)))
  const omen={...attacker(elite,heading),flashes,left}
  if(data.omenPartner!=null){
   const partner=attacker(...bounded(data.omenPartner,2))
   check(upcoming>=5&&partner.elite!==elite)
   omen.partner=partner
  }
  return omen
 }
 function snapshot(g,events,acks){
  const omen=g.omen,partner=omen?.partner
  // Use stable slots, not roster indices. Omission clears every assignment
  // without changing the legacy player row or its combat order indices.
  const builders=[],posts=[]
  for(const m of g.squad)if(m.cpu){
   if(duties.includes(m.duty))builders[m.slot]=m.duty
   if(m.gate!=null)posts[m.slot]=m.gate
  }
  // Even an empty claim list advertises support. Keep legacy player row
  // offsets intact and key by seat so late joiners cannot inherit a pick.
  const supply=[]
  for(const m of g.squad)if(m.supplyWave)supply[m.slot]=[m.supplyWave,...m.supplyPicks]
  const fireTargets=g.enemies.filter(e=>e.fireTarget&&e.windup&&!e.dead&&!e.wallTarget).map(e=>e.id)
  return {
   type:'state',t:g.t,fire:g.fire,night:g.night,kills:g.kills,result:g.result,
   prepLeft:g.prepLeft||undefined,
   fireTargets:fireTargets.length?fireTargets:undefined,
   waves:[g.waves.origin,g.waves.baseKills,g.waves.number,g.waves.remaining,g.waves.calm],
   breakLeft:g.waves.breakLeft||undefined,
   // Older guests reject longer warnings in the original omen field.
   // They can ignore these new keys and still see every enemy.
   approach:omen?[omen.left,omen.elite,omen.heading,...omen.flashes]:undefined,
   omenPartner:partner?[partner.elite,partner.heading]:undefined,
   builders:builders.length?builders:undefined,
   posts:posts.length?posts:undefined,
   supply:ZGame.supplyPacks?supply:undefined,
   players:g.squad.map(m=>{
    const row=[...pack(member,m),m.arsenal,packTask(m.holding),acks[m.slot]||0,m.kills]
    // Append only active orders. Existing peers retain all previous offsets.
    if(m.down||m.riseLeft||m.cpu&&m.order!=='auto')row.push(m.cpu?orders.indexOf(m.order):0,m.commander??null)
    if(m.down||m.riseLeft)row.push(!!m.eliminated,m.biterId??null)
    if(m.riseLeft)row.push(m.riseLeft)
    return row
   }),
   // Optional trailing timer: zero is an idle Howler, absent is a normal
   // infected. Older clients still see a brute and retain the wall flag.
   enemies:g.enemies.map(e=>{
    const row=[...pack(infected,e),!!e.wallTarget]
    if(e.howler)row.push(Math.round(e.howl*1000)/1000)
    return row
   }),
   elites:g.enemies.filter(e=>e.elite&&!e.howler).map(e=>[...pack(eliteFields,e),e.elite]),
   items:g.items.map(i=>{
    const row=pack(item,i)
    // Only dropped guns are marked. Do not reveal the contents of unopened supplies.
    if(i.dropped&&i.kind==='cache'&&i.weapon)row.push(i.weapon)
    return row
   }),
   traps:g.traps.map(o=>{
    const row=pack(site,o)
    if(o.kind==='barricade'){
     // Older builds accept HP up to 100. They see the fraction remaining.
     row[site.length-1]=Math.ceil(o.hp*ZGame.BARRICADE_HP/o.max)
     row.push(1,Math.round(o.flash*1000)/1000,o.reinforcements,o.hp)
    }
    return row
   }),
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
 const eliteEvents=keys('howlerArrive howlerCharge howlerStop howlerCall howlerKill chargerArrive spitterArrive guardArrive houndArrive chargerCast spitterCast chargerRush spitterBurst guardBlock eliteKill')
 const effects=keys('turned contained friendly grenade flashbang hurt breach shot swing counter hit drip wallHit fireHit snarl pickup light heal roll hammer build roar surge restock').concat(eliteEvents)
 function playEvent(e,slot,emit){
  if(e.type==='pickup'&&e.recipient===slot){emit(e);return}
  if(eliteEvents.includes(e.type)||e.slot===slot||['friendly','turned','contained'].includes(e.type)||e.type==='roar'||e.type==='surge'||e.type==='restock'||['wallHit','fireHit','snarl','breach','hit','swing','shot','drip','grenade','flashbang'].includes(e.type))emit(e)
 }
 function acceptFx(e,slot,emit){
  if(!e||!effects.includes(e.type))return
  const fx={type:e.type,slot:e.slot}
  if(e.type==='pickup'&&slotId(e.slot)&&slotId(e.recipient)&&typeof e.supply==='string'&&Object.hasOwn(ZGame.gifts,e.supply)){
   fx.recipient=e.recipient;fx.supply=e.supply
  }
  if(['friendly','turned','contained'].includes(e.type)){
   if(!slotId(e.slot)||!slotId(e.victim))return
   fx.victim=e.victim
  }
  for(const k of ['x','y','z','a','len','damage','count','kills','power','wound','gain'])fx[k]=Number.isFinite(e[k])&&Math.abs(e[k])<=200?e[k]:0
  for(const k of ['fatal','ranged','silent'])fx[k]=!!e[k]
  if(weapons.includes(e.weapon))fx.weapon=e.weapon
  if(e.type==='snarl'&&['hound','guard','charger','spitter','howler'].includes(e.elite))fx.elite=e.elite
  if(['walker','runner','brute','tent','tree','rock','log','barricade'].includes(e.kind))fx.kind=e.kind
  playEvent(fx,slot,emit)
 }
 function init({view,emit,begin,home,solo,stopDrop,standardize,notify,standby,onSignal=()=>{}}){
  let waiting=null,matchId,peak=0,prior=[],friendlyDown=0
  let conn,abort,slots=[],isPublic=false,game,me,pending=false,finished=false,lastPacket=0
  // Only human seats use the data channel, acknowledgements and timeouts.
  // CPU seats live in the same simulation and snapshots as human players.
  let hostAction,hostRelease,cpuSlots=[],driveTeam
  const vacant=humans=>[1,2,3].filter(i=>!humans.includes(i))
  // A data channel can be open before a phone is running its game loop.
  // Echo the last fully applied world frame on the normal control path.
  let links={},received=0,sentAck=0,syncing=false,starting=false
  // Private invitations can wait for a phone to return from another app.
  // A public player must never be able to freeze a stranger's game.
  const grace=45000,normalTimeout=12000
  let invited=false,waitSeconds=0,peerWait=0,away=false
  let inputs={},acks={},serial=0,events=[],frames=0,commands=[],lastInput=''
  const nextSignal=[0,0,0,0],nextRelay=[0,0,0,0],awaitingReply=[]
  function resetSignals(){
   nextSignal.fill(0);nextRelay.fill(0);awaitingReply.length=0
  }
  // Waiting runs use the same CPU rules and rankings. Never borrow a
  // network seat or let the practice clock, inventory or commands enter a match.
  let training,waveRecord
  const ui=ZSquadUI
  // Keep private names out of matchmaking, ranking uploads and snapshots.
  // Opt-in travels once, on the sender's ordered channel. A departed
  // player keeps their credit until someone else takes that seat.
  let names=[],listed=[],participants=[]
  function localIdentity(slot){
   const name=names[slot]=cleanName(ui.playerName?.())
   listed[slot]=ui.rankName?.()===true?name:''
  }
  const nickname=createZScores().nickname
  const cleanName=value=>typeof value==='string'&&value.length<=64&&nickname?.(value)||''
  function showLobby(){
   ui.lobby({slot:conn.slot,code:conn.code,slots,isPublic,names:names.slice()})
  }
  function refreshNames(){
   if(!conn.slot&&names.some(Boolean))broadcast({type:'nicknames',names})
   if(game){
    for(const m of game.squad)if(!m.cpu)m.nickname=names[m.slot]||''
   }else if(!training&&!waiting)showLobby()
  }
  function train(){
   if(game||training||waiting)return
   if(!conn&&!(isPublic&&abort)){cpu();return}
   const seed=crypto.getRandomValues(new Uint32Array(1))[0]
   const g=ZGame.start(view.obstacles,seed,e=>playEvent(e,0,emit),null,view.terrain)
   g.joinSquad([0,1,2,3])
   for(const m of g.squad)if(m.slot)markCpu(m)
   g.p.nickname=cleanName(ui.playerName?.())
   const player=g.p,act=g.action,release=g.cancelHold
   waveRecord=null
   resetSignals()
   training={g,player,act,release,id:createZScores().newId(),drive:ZTeammates.create(seed,ZGame)}
   // Spectating a bot during the recovery window must not take over its controls.
   g.action=(...args)=>{if(player.hp&&!g.result)act(...args)}
   g.cancelHold=()=>{if(player.hp)release()}
   ui.training(slots.length,!conn)
   begin(g,false)
  }
  // While down, follow our rescuer so the injection stays in view even
  // if the first surviving teammate is on the other side of camp.
  function focus(g,local){
   const target=local.hp?local:g.squad.find(m=>m.hp&&m.reviving===local.slot)||g.squad.find(m=>m.hp)||local
   if(g.p!==target){g.select(target);g.near=g.nearby();g.radar(0)}
  }
  function waveTick(dt,input){
   const {g,player,act,release,drive}=training,controls={0:input}
   drive(g,dt,controls,act,release)
   g.tick(dt,input,controls)
   clearOrphanedOrders(g)
   focus(g,player)
  }
  function saveWaves(){
   if(!training)return
   const {id,g}=training
   training=null
   // A run can end before its room opens. A late result must never put
   // the player back in that queue or interrupt a subsequent game.
   if(!conn&&abort)cleanup()
   waveRecord={id,kills:g.waves.kills,waves:g.waves.cleared,score:g.waves.score,size:4,cpu:3}
   const player=ui.rankName?.()===true&&cleanName(ui.playerName?.())
   if(player)waveRecord.players=[player]
   // Returning before a single kill or completed wave shouldn't fill the board with empty runs.
   if(waveRecord.score>0||g.result)ZTeamRank.recordCpu(waveRecord)
  }
  function stopTraining(){
   if(!training)return
   saveWaves();standby()
   if(conn)backToRoom()
   else ui.waveResult(waveRecord,0)
  }
  function backToRoom(){
   if(training||!waveRecord||game)return
   if(!conn){leave();return}
   ui.returnToRoom(waveRecord)
   showLobby()
  }
  function markCpu(m){Object.assign(m,{cpu:true,order:'auto',commander:null,duty:'none',gate:null})}
  function cleanup(){
   abort?.abort();conn?.close()
   hostAction=hostRelease=driveTeam=null;cpuSlots=[]
   abort=conn=game=me=waiting=matchId=null;slots=[];names=[];listed=[];participants=[];pending=finished=false;peak=0
   links={};received=sentAck=0;syncing=starting=false
   invited=away=false;waitSeconds=peerWait=0
   inputs={};acks={};events=[];frames=serial=0;commands=[];lastInput=''
   if(!training)resetSignals()
  }
  function leave(){
   const active=!!(game||training||waveRecord)
   saveWaves();waveRecord=null
   cleanup();ui.reset()
   if(active)home()
  }
  function error(why){
   if((conn||abort)&&(training||waveRecord)&&!game){
    // A lost room should not erase a player's ongoing local run.
    cleanup()
    if(training){ui.trainingRoster(0);notify('waveOffline')}
    else ui.waveResult(waveRecord,0)
    return
   }
   if(waiting&&!game){
    cleanup();stopDrop();ui.dropStatus('failed');return
   }
   if(game)leave()
   else cleanup()
   ui.error(why)
  }
  function resetLink(slot){
   const now=performance.now()
   links[slot]={sent:0,ack:0,confirmed:now,seen:now,lastSend:-Infinity,items:null,burst:0,first:null,fireHits:[],signals:new Map()}
   nextSignal[slot]=0
   inputs[slot]={};acks[slot]=0
  }
  function roster(ids){
   if(game?.result||!validSlots(ids))return
   for(const id of ids)if(!slots.includes(id)){nextRelay[id]=0;awaitingReply[id]=null}
   for(const id of slots)if(!ids.includes(id))names[id]=listed[id]=''
   slots=ids
   if(!conn)return
   refreshNames()
   if(waiting&&!game){
    if(slots.length===1){ui.dropStatus('open');return}
    if(waiting.g.result||waiting.g.t>=ZGame.DAY){stopDrop();return}
    matchId=createZScores().newId();peak=slots.length
    run(waiting.seed,waiting.g)
    return
   }
   if(training){ui.trainingRoster(slots.length);return}
   if(!game&&waveRecord)ui.trainingRoster(slots.length)
   if(game&&conn.slot===0){
    if(starting&&slots.length<2&&!cpuSlots.length){pending=true;return}
    // A departing survivor's infected form finishes its own rampage. Detach
    // before another participant can occupy the same network seat.
    for(const m of game.squad)if(!m.cpu&&!slots.includes(m.slot))game.detachFeral(m.slot)
    game.squad=game.squad.filter(m=>m.cpu||slots.includes(m.slot))
    for(const link of Object.values(links))for(const slot of link.signals.keys()){
     if(!slots.includes(slot))link.signals.delete(slot)
    }
    if(driveTeam)clearOrphanedOrders(game)
    for(const m of game.squad)if(!game.squad.some(q=>q.slot===m.reviving))m.reviving=null
    if(!game.squad.includes(game.p))game.select(me)
    for(const slot of slots){
     if(game.squad.some(q=>q.slot===slot))continue
     participants[slot]=listed[slot]||''
     game.addMember(slot).nickname=names[slot]||'';resetLink(slot)
     peak=Math.max(peak,slots.length)
     conn.send(slot,startMessage(game,waiting.seed))
    }
   }
  }
  function startMessage(g,seed){
   // Send the host's exact build positions once per join, never per frame.
   const gates=g.gates?.map(({x,z,y,a})=>[x,z,y,a])
   const world=waiting?{day:g.day,roots:view.terrain.roots}:{invite:!isPublic,cpu:!!cpuSlots.length}
   return {type:'start',slots,id:matchId,seed,gates,gateOrders:cpuSlots.length?true:undefined,...world}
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
   // Start locally in the tap handler. Authentication, room discovery and
   // the relay handshake run alongside the CPU game, never in front of it.
   if(options.cpuWait&&isPublic)train()
   try{
    const c=await ZCoopNet.open({...options,signal,
     onWait:()=>{if(!signal.aborted)ui.waitHost()},
     onRelay:()=>{if(!signal.aborted)ui.relaying()},
     onPeers:ids=>{if(!signal.aborted)roster(ids)},
     onMessage:(from,data)=>{
      if(signal.aborted||!conn||finished)return
      try{receive(from,data)}catch{if(conn?.slot)error('network')}
     },
     // A peer may leave the results page while our local death shot
     // is still playing. The final world has already arrived.
     onClose:why=>{if(!signal.aborted&&!finished&&!game?.result)error(why)}
    })
    if(signal.aborted){c.close();return}
    conn=c
    localIdentity(c.slot)
    roster(slots.includes(c.slot)?slots:c.slot?[0,c.slot]:[0])
    if(c.slot&&names[c.slot])c.send(0,{type:'nickname',name:names[c.slot],ranked:!!listed[c.slot]})
   }catch(e){if(!signal.aborted)error(e.message)}
  }
  function broadcast(data){
   for(const slot of slots)if(slot)conn.send(slot,data)
  }
  // Signals travel on the reliable data channel, independent of movement
  // and attacks. A downed player's normal input queue is deliberately empty.
  function canSignal(actor=training?.player??me){
   if(!actor||actor.cpu||actor.eliminated||actor.feral||!actor.hp&&!actor.down)return false
   if(training)return actor===training.player&&!training.g.result
   return !!(conn&&game&&!game.result&&!finished&&!pending&&!away&&!waitSeconds&&
    (slots.length>1||cpuSlots.length)&&slots.includes(actor.slot))
  }
  function signalReadyIn(){
   const local=training?.player??me
   return local?Math.max(0,nextSignal[local.slot]-performance.now())/1000:0
  }
  function flushSignals(to,now){
   const queue=links[to].signals
   for(const [from,{packets,expires}] of queue){
    while(now<expires&&packets.length){
     if(!conn.send(to,packets[0]))return
     packets.shift()
    }
    queue.delete(from)
   }
  }
  function cpuReply(actor,kind){
   const drive=training?.drive??driveTeam
   if(!drive||!requests.includes(kind))return null
   const world=training?.g??game
   const answer=drive.signal(world,actor,kind)
   const accepted=answer?.kind==='ok'&&world.squad.some(m=>m.cpu&&m.slot===answer.slot&&m.hp)
   return {type:'signalReply',requester:actor.slot,slot:accepted?answer.slot:-1,
    kind:accepted?'ok':kind==='ammo'?'noAmmo':'busy'}
  }
  function relaySignal(actor,kind){
   if(!signals.includes(kind)||!canSignal(actor))return false
   const slot=actor.slot,now=performance.now()
   if(now<nextSignal[slot])return false
   nextSignal[slot]=now+signalDelay
   // Rebuild a fixed vocabulary packet using only the authenticated seat.
   // A congested recipient retains at most one timely call per speaker.
   const packet={type:'signal',slot,kind},reply=cpuReply(actor,kind)
   // A waiting-room practice game is private even if its owner currently
   // has a peer connection. Only the host drives bots in a shared match.
   if(!training)for(const to of slots)if(to){
    const packets=[packet]
    if(reply&&(reply.slot!==-1||to===slot))packets.push(reply)
    links[to].signals.set(slot,{packets,expires:now+3000})
    flushSignals(to,now)
   }
   onSignal(slot,kind)
   if(reply&&(reply.slot!==-1||training||slot===me.slot))onSignal(reply.slot,reply.kind)
   return true
  }
  function signal(kind){
   if(!canSignal()||!signals.includes(kind)||signalReadyIn())return false
   if(training)return relaySignal(training.player,kind)
   if(!conn.slot)return relaySignal(me,kind)
   if(!conn.send(0,{type:'signal',kind}))return false
   nextSignal[me.slot]=performance.now()+signalDelay
   return true
  }
  function cpu(){
   if(game||training||waiting||conn?.slot||slots.length>=4)return
   if(!conn){
    if(abort||standardize({mode:'cpu'}))return
    // No room, signaling, relay or peer connection for a single human.
    conn={slot:0,lock(){},close(){}}
    localIdentity(0)
    slots=[0];isPublic=false
   }
   cpuSlots=vacant(slots)
   start()
  }
  function start(){
   if(!conn||conn.slot||game||training||slots.length+cpuSlots.length<2)return
   const seed=crypto.getRandomValues(new Uint32Array(1))[0]
   conn.lock()
   matchId=createZScores().newId();peak=slots.length
   run(seed)
  }
  function event(e){
   if(e.type==='friendly'&&e.fatal)friendlyDown|=1<<e.victim
   playEvent(e,0,emit)
   if(slots.length<2)return
   // If one data channel is congested, keep its fire strikes until the
   // next accepted snapshot. Never replay them to the other guests.
   if(e.type==='fireHit'){
    for(const slot of slots)if(slot){
     const pending=links[slot].fireHits
     if(pending.length>=8)pending.shift()
     pending.push(e)
    }
    return
   }
   if((eliteEvents.includes(e.type)||e.type==='surge')&&events.length>=48)events.pop()
   if(effects.includes(e.type)&&events.length<48)events.push(e)
  }
  function run(seed,current,info){
   saveWaves();waveRecord=null
   resetSignals()
   const slot=conn.slot
   const gates=slot&&readGates(info.gates)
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
   if(slot&&info?.cpu===true){
    check(slots.length<4&&!info.roots)
    cpuSlots=vacant(slots)
   }
   g.joinSquad(cpuSlots.length?[0,1,2,3]:slots,!!current)
   if(slot){
    g.gates=gates
    // Some hosts send the entrance layout but do not accept guard assignments.
    g.noGateOrders=info.gateOrders!==true
    g.noSupply=true // wait for the first authoritative state
   }else broadcast(startMessage(g,seed))
   for(const m of g.squad){
    if(cpuSlots.includes(m.slot))markCpu(m)
    else m.nickname=names[m.slot]||''
   }
   if(!slot)participants=listed.slice()
   if(!slot&&cpuSlots.length)driveTeam=ZTeammates.create(seed,ZGame)
   me=g.squad.find(q=>q.slot===slot)
   g.select(me)
   g.near=g.nearby()
   lastPacket=performance.now()
   starting=!slot&&!current&&slots.length>1
   invited=slot?info?.invite===true:!current&&!isPublic&&slots.length>1
   if(!slot)for(const i of slots)if(i)resetLink(i)
   const act=hostAction=g.action,release=hostRelease=g.cancelHold
   // A guest may preview the start of a hold for responsive touch feedback.
   // Keep that exact job object until a host acknowledgement arrives.
   g.action=(key,arg,move)=>{
    if(!me.hp||finished||waitSeconds)return
    if(!slot){act(key,arg,move);return}
    if(key==='supply'&&(g.noSupply||!arg||g.pendingSupply?.wave===arg.wave||me.supplyWave===arg.wave))return
    if(commands.length>=12)return
    if(Object.hasOwn(ZGame.holdSeconds,key)){
     if(g.holding)return
     g.holding={key,progress:0,duration:ZGame.holdSeconds[key],elapsed:0}
    }
    commands.push([++serial,key,arg,move])
    // Dismiss the tray on tap, but leave the inventory to the host.
    if(key==='supply')g.pendingSupply={wave:arg.wave,id:serial}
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
   notify(cpuSlots.length?'squadOrdersTip':'squadLive',g.squad.length)
   if(!slot)sendWorld(lastPacket)
   if(globalThis.document?.hidden)visibility(true)
  }
  function visibility(hidden){
   if(!invited||!game||!conn||finished||hidden===away)return
   away=hidden
   commands=[];lastInput='';game.pendingSupply=null
   if(conn.slot){
    if(hidden)conn.send(0,{type:'away'})
    else sentAck=0 // acknowledge the newest world on the next visible frame
   }else if(hidden){
    broadcast({type:'away'})
   }else{
    // Old packets may be delivered together on resume. Wait for an
    // acknowledgement of a NEW frame, not a queued pre-background input.
    for(const i of slots)if(i){
     links[i].resumeAfter=links[i].sent
     links[i].items=null
     inputs[i]={}
    }
    waitSeconds=grace/1000
    sendWorld(performance.now())
   }
  }
  function give(slot,key){
   if(training)return training.player.hp&&training.g.give(slot,key)
   if(!game||!me?.hp||finished||waitSeconds)return
   if(conn.slot===0)game.give(slot,key)
   else if(commands.length<12)commands.push([++serial,'give',slot,key])
  }
  function revive(slot){
   if(training)return training.player.hp&&training.g.revive(slot)
   if(!game||!me?.hp||finished||waitSeconds)return
   if(conn.slot===0)game.revive(slot)
   else if(commands.length<12)commands.push([++serial,'revive',slot])
  }
  // A command belongs to the human who sent it, never the local camera
  // (the camera may be spectating another seat). The latest valid order wins.
  function accepts(m,target,key,world){
   if(!m.cpu||!m.hp||(target!==-1&&m.slot!==target)||!directives.includes(key))return false
   const gate=gateOrders.indexOf(key)
   if(gate>=0)return gate<gateCount(world)
   return m.gate==null||orders.includes(key)
  }
  function issue(actor,target,key,world=game){
   if(!actor?.hp||actor.cpu||world.result)return false
   let changed=false
   for(const m of world.squad){
    if(!accepts(m,target,key,world))continue
    const gate=gateOrders.indexOf(key)
    if(gate>=0){
     // Guarding an entrance temporarily takes over this CPU's break duty.
     if(m.gate==null)m.priorDuty=m.duty
     m.gate=gate
     m.order='guard'
     m.commander=actor.slot
     m.duty='barricade'
    }else if(orders.includes(key)){
     if(m.gate!=null){
      m.gate=null
      m.duty=m.priorDuty
      delete m.priorDuty
     }
     m.order=key
     m.commander=key==='auto'?null:actor.slot
    }else m.duty=key==='dutyOff'?'none':key
    changed=true
   }
   return changed
  }
  function order(target,key){
   if(training)return issue(training.player,target,key,training.g)
   if(!game||!me?.hp||game.result||finished||pending||away||waitSeconds||!cpuSlots.length)return false
   if(!conn.slot)return issue(me,target,key)
   if(commands.length>=12||!game.squad.some(m=>accepts(m,target,key,game)))return false
   commands.push([++serial,'order',target,key])
   return true
  }
  function clearOrphanedOrders(world){
   for(const m of world.squad){
    if(!m.cpu||m.order==='auto')continue
    if(m.hp&&(m.commander==null||world.squad.some(q=>q.slot===m.commander&&q.hp)))continue
    if(m.gate==null&&(!m.hp||m.order!=='guard'))m.order='auto'
    m.commander=null
   }
  }
  function remote(from,data){
   const g=game,actor=g.squad.find(q=>q.slot===from)
   const link=links[from]
   if(!actor||!link||data.type!=='input'||!Array.isArray(data.commands)||data.commands.length>13)return
   link.seen=performance.now()
   if(Number.isSafeInteger(data.ack)&&data.ack>link.ack&&data.ack<=link.sent){
    link.ack=data.ack;link.confirmed=link.seen
   }
   if(link.resumeAfter!=null&&link.ack>link.resumeAfter)link.resumeAfter=undefined
   if(!actor.hp||away||waitSeconds||link.resumeAfter!=null){
    inputs[from]={};link.first=null;link.burst=0
    return
   }
   const move=inputs[from]=motion(data.move)
   // An ordered channel can deliver a short drag and its release before
   // the next host step. Preserve only the unsimulated part, capped at
   // 100 ms. Never replay attacks, or advance the host's clock to catch up.
   if(Math.hypot(move.x,move.z)>.07){
    link.burst=0
    if(!link.first)link.first={x:move.x,z:move.z,frame:data.frame}
   }else if(link.first){
    const span=data.frame-link.first.frame
    link.burst=Number.isSafeInteger(span)?Math.min(6,Math.max(1,span)):1
   }
   const local=g.p
   try{
    g.select(actor)
    for(const command of data.commands){
     if(!Array.isArray(command))continue
     const [id,key,arg,move]=command
     if(!Number.isSafeInteger(id)||id<=(acks[from]||0))continue
     acks[from]=id
     if(key==='order'){issue(actor,arg,move);continue}
     if(key==='give'){g.give(arg,move);continue}
     if(key==='revive'){g.revive(arg);continue}
     if(key==='supply'){
      // The sender's seat is already selected. Only the host determines
      // the stock, timing and whether this wave has already been claimed.
      if(Number.isSafeInteger(arg?.wave)&&arg.wave>0&&typeof arg.kind==='string'&&
         ZGame.supplyPacks&&Object.hasOwn(ZGame.supplyPacks,arg.kind))
       hostAction(key,{wave:arg.wave,kind:arg.kind})
      continue
     }
     if(!actions.includes(key))continue
     if(key==='release'){hostRelease();continue}
     const value=key==='swap'?(weapons.includes(arg)?arg:null):aim(arg)
     hostAction(key,value,motion(move))
    }
   }finally{g.select(local);g.near=g.nearby()}
  }
  function receive(from,data){
   if(!data||typeof data!=='object'||!slots.includes(from))return
   if(data.type==='nickname'){
    // A guest can designate only its own seat, once per connection.
    if(conn.slot||!from||names[from])return
    const name=cleanName(data.name)
    if(name){
     names[from]=name
     listed[from]=data.ranked===true?name:''
     if(game&&game.squad.some(m=>m.slot===from&&!m.cpu))participants[from]=listed[from]
     refreshNames()
    }
    return
   }
   if(data.type==='nicknames'){
    if(!conn.slot||from!==0||!Array.isArray(data.names)||data.names.length>4)return
    for(const id of slots)if(id!==conn.slot&&!names[id])names[id]=cleanName(data.names[id])
    refreshNames()
    return
   }
   if(data.type==='signalReply'){
    // Only the authority replies, once per preceding human request.
    const id=data.requester
    if(from!==0||!conn.slot||!game||game.result||!cpuSlots.length||!slots.includes(id)||
       !awaitingReply[id]||performance.now()>nextRelay[id]+2000)return
    if(data.slot===-1){
     if(me.slot!==id||data.kind!==(awaitingReply[id]==='ammo'?'noAmmo':'busy'))return
    }else if(!cpuSlots.includes(data.slot)||data.kind!=='ok')return
    awaitingReply[id]=null
    onSignal(data.slot,data.kind)
    return
   }
   if(data.type==='signal'){
    if(!game||game.result||!signals.includes(data.kind))return
    if(!conn.slot){
     const actor=game.squad.find(m=>m.slot===from)
     if(from&&actor&&links[from]?.resumeAfter==null)relaySignal(actor,data.kind)
    }else if(from===0&&slots.includes(data.slot)){
     // Bound an untrusted host too. Allow modest packet jitter between
     // consecutive calls while suppressing bursts on a resumed channel.
     const now=performance.now()
     if(now<nextRelay[data.slot])return
     nextRelay[data.slot]=now+1000
     awaitingReply[data.slot]=requests.includes(data.kind)?data.kind:null
     onSignal(data.slot,data.kind)
    }
    return
   }
   if(invited&&game&&data.type==='away'){
    if(conn.slot)peerWait=grace/1000
    else if(from){
     const link=links[from]
     link.resumeAfter=link.sent;link.first=null;link.burst=0
     inputs[from]={}
    }
    return
   }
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
   check(Number.isSafeInteger(data.seq)&&data.seq>received)
   const g=game
   check(Number.isFinite(data.t)&&data.t>=g.t&&Number.isFinite(data.fire)&&Number.isFinite(data.night)&&Number.isInteger(data.kills))
   if(data.prepLeft!=null)check(Number.isFinite(data.prepLeft)&&data.prepLeft>=0&&data.prepLeft<=ZGame.PREP_SECONDS)
   g.prepLeft=data.prepLeft??0
   check(['','lose'].includes(data.result))
   // The host clock determines the exact wave boundary, also for late joins.
   const [origin,baseKills,number,remaining,calm]=bounded(data.waves,5)
   check(Number.isFinite(origin)&&origin>=0&&origin<=data.t&&Number.isInteger(baseKills)&&baseKills>=0&&baseKills<=data.kills)
   check(Number.isSafeInteger(number)&&number>=1&&Number.isInteger(remaining)&&remaining>=0&&remaining<=ZGame.WAVE_SECONDS)
   check(Number.isFinite(calm)&&calm>=0&&calm<=ZGame.WAVE_CALM)
   const breakLeft=data.breakLeft??0
   check(Number.isInteger(breakLeft)&&breakLeft>=0&&breakLeft<=ZGame.WAVE_BREAK)
   check(!breakLeft||(!calm&&!remaining))
   g.omen=readOmen(data,number,calm,breakLeft)
   Object.assign(g.waves,{origin,baseKills,number,cleared:breakLeft?number:number-1,remaining,calm,breakLeft})
   g.t=data.t;g.fire=data.fire;g.night=data.night;g.kills=data.kills;g.result=data.result
   const builders=bounded(data.builders??[],4)
   check(builders.every((key,slot)=>key==null||cpuSlots.includes(slot)&&duties.includes(key)))
   const posts=bounded(data.posts??[],4)
   check(posts.every((gate,slot)=>gate==null||builders[slot]==='barricade'&&Number.isInteger(gate)&&gate>=0&&gate<gateCount(g)))
   g.noSupply=data.supply==null||!ZGame.supplyPacks
   const supply=g.noSupply?[]:bounded(data.supply,4)
   for(const claim of supply)if(claim!=null){
    const [wave,...picks]=bounded(claim,3)
    check(Number.isSafeInteger(wave)&&wave>0&&wave<=number+Number(!!breakLeft))
    check(picks.length&&picks[0]!==picks[1]&&picks.every(k=>typeof k==='string'&&Object.hasOwn(ZGame.supplyPacks,k)))
   }
   const players=bounded(data.players,4).map(line=>{
    const state=read(member,line)
    check(slotId(state.slot))
    const player=g.squad.find(m=>m.slot===state.slot)||g.addMember(state.slot)
    pose(player,state)
    if(!player.cpu)player.nickname=names[player.slot]||''
    const claim=supply[player.slot]
    player.supplyWave=claim?.[0]??0
    player.supplyPicks=claim?.slice(1)??[]
    // Appended after the action acknowledgement so older clients keep their offsets.
    const [arsenal,job,ack,kills,orderId=0,issuer=null,out=false,biter=null,riseLeft=0]=line.slice(member.length)
    check(typeof out==='boolean'&&(biter===null||Number.isSafeInteger(biter)))
    player.eliminated=Number(!!player.down&&out)
    player.biterId=player.down?biter:null
    check(Number.isFinite(riseLeft)&&riseLeft>=0&&riseLeft<=ZGame.RISE_SECONDS)
    player.riseLeft=player.hp?riseLeft:0
    if(player.cpu){
     check(Number.isInteger(orderId)&&orderId>=0&&orderId<orders.length)
     check(issuer===null||slotId(issuer)&&!cpuSlots.includes(issuer))
     player.order=orders[orderId]
     player.commander=issuer
     player.duty=builders[player.slot]??'none'
     player.gate=posts[player.slot]??null
     check(player.gate==null||player.order==='guard')
    }
    player.kills=Number.isSafeInteger(kills)&&kills>=0&&kills<=g.kills?kills:null
    check(bounded(arsenal,4).every(w=>weapons.includes(w)))
    player.arsenal=arsenal
    if(player===me&&g.pendingSupply&&(ack>=g.pendingSupply.id||!player.hp||data.wait||away))g.pendingSupply=null
    if(player!==me||ack>=serial||!player.hp||data.wait||away){
     if(!job)player.holding=null
     else{
      const fence=job[task.length]===1
      const key=fence?'barricade':job[0]
      const hold=read(task,job,player.holding?.key===key?player.holding:{})
      if(fence){
       check(hold.key==='trap'&&hold.kind==='stake')
       hold.reinforcing=job[task.length+1]===true
       hold.key=hold.kind='barricade';hold.y=view.terrain?.height(hold.x,hold.z)||0
      }
      player.holding=hold
     }
    }
    return player
   })
   check(players.includes(me)&&new Set(players).size===players.length)
   g.squad=players;peak=Math.max(peak,players.length)
   focus(g,me)
   const extras=new Map()
   // Defeated pack members remain visible briefly as the next wave arrives.
   for(const row of bounded(data.elites??[],ZGame.maxSquadEnemies)){
    const info=read(eliteFields,row)
    info.elite=row[eliteFields.length]
    check(['charger','spitter','guard','hound'].includes(info.elite)&&!extras.has(info.id))
    const duration=info.elite==='charger'?ZGame.CHARGE_SECONDS:info.elite==='spitter'?ZGame.SPIT_SECONDS:0
    check(info.cast>=0&&info.cast<=duration&&info.dash>=0&&info.dash<=(info.elite==='charger'?1:0))
    if(info.cast||info.dash)check([info.aimX,info.aimZ].every(n=>Number.isFinite(n)&&Math.abs(n)<42))
    extras.set(info.id,info)
   }
   const fireTargets=new Set(bounded(data.fireTargets??[],ZGame.maxSquadEnemies))
   g.enemies=applySet(g.enemies,data.enemies,infected,ZGame.maxSquadEnemies,(o,state,line)=>{
    check(['walker','runner','brute'].includes(state.kind)&&state.reach>0&&state.r>0&&state.wind>0)
    const timer=line[infected.length+1]
    if(timer!==undefined){
     check(state.kind==='brute'&&state.feralSlot==null&&Number.isFinite(timer)&&timer>=0&&timer<=ZGame.HOWL_SECONDS)
     state.elite='howler';state.howler=true;state.howl=timer
    }else if(extras.has(state.id)){
     const info=extras.get(state.id)
     check(state.feralSlot==null&&state.kind===(info.elite==='hound'?'runner':'brute'))
     Object.assign(state,info)
    }
    pose(o,state);o.wallTarget=!!line[infected.length]
    o.fireTarget=fireTargets.delete(state.id)
    check(!o.fireTarget||!o.wallTarget&&!o.dead)
   })
   check(!fireTargets.size)
   if(data.items!=null)g.items=applySet(g.items,data.items,item,256,(o,state,line)=>{
    const gun=line[item.length]
    if(gun!=null){
     check(state.kind==='cache'&&(gun==='rifle'||gun==='shotgun'))
     state.dropped=true;state.weapon=gun
    }else if(o.dropped){
     delete o.dropped;delete o.weapon
    }
    Object.assign(o,state)
   })
   g.traps=applySet(g.traps,data.traps,site,128,(o,state,line)=>{
    const fence=line[site.length]===1
    if(fence){
     const n=line[site.length+2]??0,hp=line[site.length+3]??state.hp
     check(Number.isSafeInteger(n)&&n>=0&&n<=100000)
     check(Number.isInteger(hp)&&hp>0&&hp<=ZGame.BARRICADE_HP+n*ZGame.REINFORCE_HP)
     state.reinforcements=n;state.hp=hp
    }
    const flash=fence&&Number.isFinite(line[site.length+1])?line[site.length+1]:0
    Object.assign(o,state,{kind:fence?'barricade':'stake',flash})
   })
   g.syncBarricades()
   let broken=false
   for(const [i,hp,time,flash] of bounded(data.cover,g.breakables.length)){
    check(Number.isInteger(i)&&g.breakables[i]&&[hp,time,flash].every(Number.isFinite))
    const b=g.breakables[i]
    if(!hp&&b.hp)broken=true
    Object.assign(b,{hp,broken:time,flash})
   }
   if(broken)g.solids=g.solids.filter(o=>!o.cover||o.cover.hp)
   for(const e of bounded(data.events,48)){
    if(e?.type==='friendly'&&slotId(e.victim)&&(e.fatal||e.damage==null))friendlyDown|=1<<e.victim
    acceptFx(e,conn.slot,emit)
   }
   g.near=g.nearby()
   starting=data.sync===true
   peerWait=invited&&Number.isInteger(data.wait)?Math.min(grace/1000,Math.max(0,data.wait)):0
   received=data.seq
   lastPacket=performance.now()
  }
  function sendWorld(now){
   if(slots.length<2)return
   const state=snapshot(game,events,acks)
   const items=JSON.stringify(state.items)
   for(const slot of slots)if(slot){
    const link=links[slot]
    // Bound the number of in-flight frames on slow links. Periodically
    // send a fresh full snapshot even if an acknowledgement stalls.
    const stalled=link.sent-link.ack>=6
    if(stalled&&!state.result&&now-link.lastSend<500)continue
    const packet={...state,seq:link.sent+1,sync:starting,wait:waitSeconds||undefined,
     items:link.items===items&&!stalled&&!state.result?undefined:state.items}
    if(link.fireHits.length)packet.events=link.fireHits.concat(state.events).slice(0,48)
    if(conn.send(slot,packet)){
     link.fireHits.length=0
     link.sent++;link.lastSend=now;link.items=items
    }
   }
  }
  function tick(dt,input){
   if(training)return waveTick(dt,input)
   if(!conn||!game||finished||pending||away)return
   frames++
   if(conn.slot){
    const silence=performance.now()-lastPacket
    if(silence>(invited?grace:normalTimeout)){pending=true;return}
    waitSeconds=invited&&(peerWait||silence>1200)?Math.max(1,Math.ceil((peerWait||grace/1000)-silence/1000)):0
    syncing=!received||starting||silence>1200||waitSeconds>0
    const move=me.hp&&!waitSeconds?motion(input):motion(null),next=JSON.stringify(move)
    if(!me.hp||waitSeconds)commands=[]
    if(commands.length||lastInput!==next||received&&!sentAck||frames%6===0){
     if(conn.send(0,{type:'input',move,commands,frame:frames,ack:received})){
      lastInput=next;commands=[];sentAck=received
     }
    }
    for(const m of game.squad)ease(m)
    for(const e of game.enemies)ease(e)
    game.radar(dt)
   }else{
    const now=performance.now()
    for(const i of slots)if(i&&links[i].signals.size)flushSignals(i,now)
    for(const i of slots)if(i&&now-links[i].confirmed>(invited?grace:normalTimeout)){
     if(starting&&slots.length===2&&!cpuSlots.length){pending=true;return}
     conn.disconnect(i)
    }
    // The first state must have reached every starting player AND an
    // input frame must have returned. A drop-in never pauses a live night.
    if(starting)starting=slots.some(i=>i&&!links[i].ack)
    waitSeconds=0
    if(invited)for(const i of slots)if(i){
     const link=links[i],silence=now-link.confirmed
     if(link.resumeAfter!=null||silence>(starting?1200:2500)){
      const left=Math.max(1,Math.ceil((grace-silence)/1000))
      waitSeconds=Math.min(waitSeconds||left,left)
     }
    }
    syncing=starting||waitSeconds>0||slots.some(i=>i&&now-links[i].confirmed>1200)
    if(starting||waitSeconds){
     if(waitSeconds)for(const player of game.squad)player.holding=null
     if(frames%18===0)sendWorld(now)
     return
    }
    const controls={0:input}
    for(const i of slots)if(i){
     const link=links[i]
     if(now-link.seen>700){inputs[i]={};link.burst=0}
     // A lost release must not keep spending a disconnected builder's wood.
     if(now-link.seen>1200){
      const builder=game.squad.find(m=>m.slot===i)
      if(builder?.holding?.reinforcing)builder.holding=null
     }
     controls[i]=inputs[i]
     if(link.burst){
      controls[i]={...inputs[i],x:link.first.x,z:link.first.z}
      link.burst--
     }
     if(!link.burst)link.first=null
    }
    driveTeam?.(game,dt,controls,hostAction,hostRelease)
    game.tick(dt,input,controls)
    if(driveTeam)clearOrphanedOrders(game)
    if(waiting&&game.result){conn.lock();waiting=null}
    focus(game,me)
    if(frames%3===0||game.result)sendWorld(now)
   }
  }
  function hud(){
   if(training){ui.hud(training.g.squad,0,false,0,gateCount(training.g));return}
   if(pending){error('syncLost');return}
   // Report transitions only. A friendly-fire alert already names both players.
   for(let i=0;i<4;i++){
    const member=game.squad.find(m=>m.slot===i)
    const alive=member?member.hp>0:undefined
    if(prior[i]===alive)continue
    const key=!member?'squadLeave':prior[i]===undefined?'squadJoin':alive?'squadBack':'squadDown'
    if(!game.result&&!(key==='squadDown'&&(friendlyDown&(1<<i))))notify(key,i+1)
    prior[i]=alive
   }
   friendlyDown=0
   ui.hud(game.squad,conn.slot,syncing,waitSeconds,gateCount(game))
  }
  function finish(){
   if(training){
    saveWaves()
    ui.waveResult(waveRecord,slots.length)
    return
   }
   if(finished)return
   finished=true
   conn.lock()
   const {kills,cleared:waves,score}=game.waves
   ui.finish(false,kills,waves,game.squad,conn.slot)
   // Keep the starting CPU count on the result even when a guest has left.
   const row={id:matchId,score,waves,kills,size:peak}
   if(cpuSlots.length){row.size=4;row.cpu=cpuSlots.length}
   if(!conn.slot){
    // Drop-ins may occupy a different network slot after a departure.
    // Keep the current team first when filling the peak roster.
    const seats=participants.map((_,i)=>i).filter(i=>participants[i])
    if(seats.length>peak)seats.sort((a,b)=>Number(slots.includes(b))-Number(slots.includes(a)))
    const players=seats.slice(0,peak).map(i=>participants[i])
    if(players.length)row.players=players
   }
   ZTeamRank.finish(row,conn.slot===0)
  }
  ui.init({connect,start,cpu,train,stopTraining,backToRoom,order,give,revive,signal,canSignal,signalReadyIn,leave,solo,stopDrop,pointAt:member=>view.pointAt?.(member),refresh:()=>conn?.refresh?.(),accepting:()=>!!(waiting&&game)})
  ZTeamRank.init()
  globalThis.document?.addEventListener('visibilitychange',()=>visibility(document.hidden))
  addEventListener('pagehide',e=>{
   if(e.persisted&&invited){visibility(true);return}
   if(conn||abort||training||waveRecord)leave()
  })
  addEventListener('pageshow',()=>visibility(!!globalThis.document?.hidden))
  return {tick,hud,finish,event,listen,suspend,signal,canSignal,signalReadyIn,localPlayer:()=>training?.player??me,renderFailed:()=>{if(training||waveRecord)leave();error('renderFailed')}}
 }
 return {init}
})()
