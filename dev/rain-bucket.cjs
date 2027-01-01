'use strict'
// The rain pail: fills only while it rains or snows, never past a day's need.
const assert=require('node:assert/strict')
const Game=require('../game'),Field=require('../field'),Layout=require('../layout'),Pail=require('../rain-bucket'),Will=require('../will'),Shortcuts=require('../shortcuts'),Comfort=require('../comfort')
Field.configure(0)
const piece=()=>({type:'bucket',x:4,z:-3,r:0})
const camp=(map=0,extra={})=>{const s=Object.assign(Game.start(map,Field.survey(map,397,130)),{eventSeed:1,water:0,raw:0,...extra});s.layout=[...Layout.initial(s),piece()];return s}
// Cheap, one to a camp, worth no points, and last in the stable order.
assert.equal(Layout.options.at(-1-Layout.ironTypes.length-Layout.themedTypes.length),'bucket')
assert.equal(Layout.woodFor({type:'bucket'}),2)
assert.match(Layout.check([piece()],{...piece(),x:0},null),/1つまで/)
for(const type of ['roof','tarp','shelter','cottage']){
 const roof={type,x:0,z:0,r:0,cw:6,cd:6},pail={...piece(),x:0,z:0}
 assert.match(Layout.check([roof],pail,null),/重な/,type+' above the pail')
 assert.match(Layout.check([pail],roof,null),/重な/,'Adding '+type+' after the pail')
}
const bare=camp();bare.layout.pop()
assert.equal(Comfort.inspect(camp()).score,Comfort.inspect(bare).score)
// Over 400 days on every map: nothing on a dry day, at most a day's need on a wet one.
for(const map of [0,1,2,3]){
 const s=camp(map);let wetDays=0,most=0,total=0,snow=0
 Pail.collect(s)
 for(let day=0;day<400;day++){
  let got=0,wet=false
  for(let k=0;k<4;k++){
   const t=s.turn,before=Pail.amount(s);s.turn++;Pail.collect(s)
   const n=Pail.amount(s)-before,rain=Game.weather(s,t).rain>0
   wet||=rain;if(!rain)assert.equal(n,0)
   got+=n;assert(Pail.amount(s)<=Pail.daily)
   // Emptied at once, every time: the day's limit still holds.
   if(n){s.raw=0;snow+=Pail.snowy(s);assert.equal(Pail.pour(s),n);assert.equal(s.raw,n)}
  }
  assert(got<=Pail.daily);most=Math.max(most,got);total+=got;wetDays+=wet
 }
 assert.equal(most,Pail.daily);assert(total<=wetDays*Pail.daily)
 assert.equal(snow>0,map===2||map===0,'Snow where it snows: '+map)
}
// Taking it down and setting out a new one does not start the day again.
const wetTurn=(()=>{const s=camp(2);for(let t=0;t<2000;t+=4)if([0,1,2,3].every(k=>Game.weather(s,t+k).rain>0))return t})()
// Let assembly itself start the collection clock. The first action afterwards
// may be a long rest or waiting until the next period on a reloaded save.
{
 const CampClock=require('../camp-clock'),env={Game,Layout,CampClock,RainBucket:Pail}
 require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../editor.js'),'utf8'),env)
 for(const remaining of [20,10]){
  const state=camp(2,{turn:wetTurn}),pail=state.layout.pop()
  state.clockMinutes=CampClock.remaining(state)-remaining
  const plan=[...state.layout,pail],work=Layout.assembly(state,plan)
  assert.equal(work.total,15)
  state.layout=plan
  env.advanceAssembly(state,work)
  assert.equal(state.turn,wetTurn+Number(remaining<15))
  assert.equal(Pail.amount(state),0,'Do not count weather during assembly')
  const back=JSON.parse(JSON.stringify(state))
  CampClock.advance(back,CampClock.remaining(back))
  assert.equal(Pail.amount(back),1,'Count the first wet period after assembly')
  Pail.collect(back)
  assert.equal(Pail.amount(back),1,'Reopening should not count the same period twice')
 }
}
const s=camp(2,{turn:wetTurn});Pail.collect(s)
s.turn+=2;Pail.collect(s);assert.equal(Pail.amount(s),2);assert(Pail.snowy(s))
s.layout=s.layout.filter(p=>p.type!=='bucket').concat(piece());Pail.collect(s)
s.turn++;Pail.collect(s);assert.equal(Pail.amount(s),0)
s.turn+=2;Pail.collect(s);assert(Pail.amount(s)<=2)
// Looking twice, reloading, or coming back much later gives the same day's worth.
const a=camp(2,{turn:wetTurn});Pail.collect(a);const b=JSON.parse(JSON.stringify(a))
for(let k=0;k<4;k++){a.turn++;Pail.collect(a);Pail.collect(a)}
b.turn+=4;Pail.collect(b);assert.equal(Pail.amount(a),Pail.amount(b))
b.turn+=400;Pail.collect(b);assert(Pail.amount(b)<=2)
// Poured through the ordinary rules, day or night, in a blizzard too.
const blizzard=(()=>{const c=camp(2);for(let t=0;t<2000;t++)if(t%4!==3&&Game.blizzard(c,t))return t})()
const c=camp(2,{turn:blizzard,hydration:40});c.layout.at(-1).rain={l:2,at:blizzard,snow:true}
assert(!Game.act(structuredClone(c),'fetch',1),'No one goes out for water in a blizzard')
assert.deepEqual(Will.choose(c).job,['pour',0])
assert.deepEqual(Shortcuts.plan(c,Shortcuts.parse('water')).jobs,[['pour',0]])
assert(Game.act(c,'pour',0));assert.equal(c.raw,2);assert.equal(Pail.amount(c),0)
assert.match(c.log[0],/雪/);assert(!Game.act(c,'pour',0))
const full=camp(0,{raw:19});full.layout.at(-1).rain={l:2,at:0}
assert(Game.act(full,'pour',0));assert.deepEqual([full.raw,Pail.amount(full)],[20,1]);assert(!Game.act(full,'pour',0))
console.log('Rain pail: only in rain or snow, at most '+Pail.daily+' L a day, kept through reloads and rebuilds')
