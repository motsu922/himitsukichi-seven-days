const assert=require('node:assert/strict'),Game=require('../game'),Field=require('../field'),Skills=require('../skills')
const s=Game.start(0,Field.survey(0,210,0))
s.eventSeed=1
function rejects(s,op,i){
 const old=structuredClone(s)
 assert(!Game.act(s,op,i),op+' '+i)
 assert.deepEqual(old,s)
}
for(let i=0;i<6;i++)rejects(s,'spa',i)
s.layout=['sauna','coldBath','goemon','hammock','vineChair','vineShelf','vineBed'].map(type=>({type}))
for(const k of ['bed','chair','shelf'])assert(Game.equipped(s,k))
Object.assign(s,{hp:40,stress:80,wet:44,lumber:100,raw:9})
rejects(s,'spa',3)
s.wood=15;s.raw=0
rejects(s,'spa',3)
s.raw=9
const rain=structuredClone(s)
while(!Skills.raining(rain))rain.turn++
rejects(rain,'spa',3)
rejects(s,'spa',2)
rejects({...s,hydration:7},'spa',0)
const combo=structuredClone(s)
const predicted=Game.estimate(s,'spa',3)
assert.equal(predicted.hp,23)
assert.equal(predicted.stress,Game.settle(80,-84)-80)
assert(Game.act(combo,'spa',3))
assert.equal(combo.raw,3);assert.equal(combo.wood,11);assert.equal(combo.wet,0)
for(const i of [0,1,2]){assert(Game.act(s,'spa',i));rejects(s,'spa',i)}
for(const k of ['wood','raw','hp','hydration','turn','wet','spa'])assert.deepEqual(combo[k],s[k])
assert.deepEqual([0,1,2,3,4,5].map(i=>Game.workMinutes(s,'spa',i)),[40,5,20,65,75,60])
const other={...s,spa:null}
for(const i of [0,2])assert(Game.act(other,'spa',i))
rejects(other,'spa',1)
rejects(s,'spa',4)
s.raw=6
assert(Game.act(s,'spa',4))
assert(Game.act(s,'spa',5))
assert.equal(s.raw,0);assert.equal(s.wood,8)
assert.equal(s.lumber,100,'only raw logs fuel the bath')
rejects(s,'spa',5)
do{s.turn++}while(Skills.raining(s))
assert(Game.act(s,'spa',5))
const stock=Game.start(0,s.site)
stock.eventSeed=1
for(const i of Game.processes.keys())rejects(stock,'process',i)
stock.vine=11;stock.wood=12
const jobs=[0,0,0,1,1,2,2]
for(const i of jobs){
 const original=structuredClone(stock)
 Game.estimate(stock,'process',i)
 assert.deepEqual(stock,original)
 assert(Game.act(stock,'process',i))
}
assert.deepEqual([stock.vine,stock.wood,stock.plantRope,stock.weave,stock.staves],[0,0,3,2,2])
assert.equal(stock.lumber,0,'barrel staves are separate from planks')
const mill=Game.start(0,s.site)
mill.wood=17;mill.eventSeed=1
// Plank batches share one setup. Savings round to whole minutes before
// subtraction. Repetition costs one, then two HP, with a higher injury risk.
for(const [id,amount,base,repeat,risk] of [[3,1,15,0,2],[4,4,55,1,4],[5,12,150,2,7]]){
 const before=structuredClone(mill)
 rejects({...before,wood:amount-1},'process',id)
 assert.equal(Game.processes[id].key,'lumber')
 const minutes=base-Math.round(base*repeat/10)
 const estimate=Game.estimate(mill,'process',id)
 assert.equal(estimate.minutes,minutes)
 assert.equal(estimate.hp,-3-repeat)
 assert.equal(estimate.injuryRisk,risk)
 assert.deepEqual(mill,before)
 assert(Game.act(mill,'process',id))
 assert.equal(mill.clockMinutes-(before.clockMinutes||0),minutes)
 assert.equal(mill.hp,before.hp-3-repeat)
 assert.equal(mill.wood,before.wood-amount)
 assert.equal(mill.lumber,before.lumber+amount)
 assert.equal(mill.staves,0)
}
assert.deepEqual([mill.wood,mill.lumber,mill.clockMinutes],[0,17,15+49+120])
rejects(mill,'process',2)
console.log('Hot and cold baths, rest, hammock, staged materials, weather and estimates passed.')
const Trail=require('../route'),Layout=require('../layout')
const SpaAction=require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../spa-action'),'utf8')+';SpaAction',{Game,Layout,Trail})
const Clock=require('../camp-clock')
const hotBath=Game.start(0,Field.survey(0,210,0))
const tub={type:'goemon',x:-4,z:3,r:0,stoneIds:Array.from({length:24},(_,j)=>85+j)}
const walls=[0,1,2,3].map(r=>[-1,1].map(n=>{
 const [dx,dz]=Layout.rotate(n,1.5,r)
 return {type:'wall',x:tub.x+dx,z:tub.z+dz,r}
}))
Object.assign(hotBath,{wood:12,raw:8,hp:31,stress:92,hygiene:20,eventSeed:1,layout:[tub]})
assert.equal(Game.spaPlan(hotBath,4).relief,58)
for(const r of [0,1,2,3]){
 tub.r=r
 for(const open of [0,1,2,3]){
  hotBath.layout=[tub,...walls.filter((_,j)=>j!==open).flat()]
  const plan=SpaAction.plan(hotBath,4,Trail.idle(hotBath))
  assert(plan,'open '+open+' rotation '+r)
  assert.deepEqual([...plan.home].reverse(),plan.stops[0].path)
  assert(Game.spaPlan(hotBath,4).screened)
 }
}
hotBath.layout=[tub,...walls.flat()]
assert(!SpaAction.canReach(hotBath,4))
hotBath.layout=[tub,...walls.slice(0,3).flat()]
const half=structuredClone(hotBath),start=Clock.minutes(hotBath)
assert(Game.partial(.5,()=>Game.act(half,'spa',4)))
assert.equal(half.bathWarmUntil-Clock.minutes(half),90)
assert.deepEqual([half.hp,half.stress],[47,58])
const quote=Game.estimate(hotBath,'spa',4)
assert(Game.act(hotBath,'spa',4))
assert.deepEqual([hotBath.hp,hotBath.stress,hotBath.hygiene],[62,Game.settle(92,-68),100])
assert.equal(hotBath.stress-92,quote.stress)
assert.equal(Clock.minutes(hotBath)-start,75)
assert.equal(hotBath.bathWarmUntil-Clock.minutes(hotBath),180)
const frost=Game.start(0,Field.survey(0,210,0))
frost.eventSeed=1;frost.site.temp=-38;frost.hygiene=100;frost.wood=10;frost.pit=[1,2]
assert.equal(Game.climate(frost).cold,100)
const warm={...frost,heat:true}
assert(Game.climate(warm).cold<100)
Clock.advance(warm,1)
assert(!warm.unwell)
const afterBath={...frost,bathWarmUntil:Clock.minutes(frost)+2}
assert.equal(Game.climate(afterBath).t,Game.climate(frost).t+8)
Clock.advance(afterBath,1)
assert(!afterBath.unwell)
Clock.advance(afterBath,1)
assert(afterBath.hasCold&&afterBath.unwell)
assert(!Game.act(afterBath,'wood',0))
afterBath.heat=true
assert(Game.act(afterBath,'rest',0))
assert(!afterBath.unwell&&!afterBath.hasCold)
console.log('16 bath approaches, closed walls, full and partial rewards, expiry and cold recovery passed')
