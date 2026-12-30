const assert=require('node:assert/strict'),Game=require('../game.js'),Field=require('../field.js'),Trail=require('../route.js'),Resources=require('../resources.js'),Thought=require('../thought.js')
const Clock=require('../camp-clock.js')
for(const [map,x,z] of [[0,-391,-244],[0,205,-58],[1,303,45],[2,-405,51],[2,456,-125]]){
 const s=Game.start(map,Field.survey(map,x,z))
 s.eventSeed=1 // test harvesting here, falls are exercised below
 assert.equal(s.site.err,'')
 const visible=Resources.nearby(s)
 const nearest=Game.materials(s,'wood')
 const start=Trail.idle(s)
 for(const k of ['wood','bamboo','stone']){
  const r=nearest[k]
  assert(r&&visible.some(p=>p.key===r.key&&k===p.k))
  assert(r.meters<10)
  assert(!Game.needsBoat(s,k))
  const route=Trail.plan(s,k,0,start,visible.filter(p=>Math.hypot(p.x,p.z)<14).map(p=>[p.x,p.z]),nearest)
  const stop=route.stops[0]
  assert(Math.hypot(stop.faceX-r.x,stop.faceZ-r.z)<1e-7)
  const copy=structuredClone(s)
  assert(Game.act(copy,k))
  assert.equal(copy.picked[r.key],9)
  assert(!Resources.nearby(copy).some(p=>p.key===r.key))
  assert(!copy.log[0].includes('遠出'))
  assert.equal(copy.traffic?.[k],undefined)
  copy.turn=9
  assert(Resources.nearby(copy).some(p=>p.key===r.key))
 }
 const copy=structuredClone(s)
 assert(Game.act(s,'mixed')&&Game.act(copy,'mixed'))
 assert.deepEqual(copy,s)
 assert.equal(Object.keys(s.picked).length,2)
 assert.equal(s.wood,4)
 assert.equal(s.stone,4)
 assert(Game.act(s,'wood')&&Game.act(s,'wood'))
 assert.equal(Object.keys(s.picked).length,4)
 assert.equal(s.turn,0)
 assert(Game.act(s,'wood'))
 assert.equal(Object.keys(s.picked).length,5)
 Clock.advance(s,22*60-Clock.minutes(s))
 assert(!s.end&&s.turn===3)
 assert.equal(Game.clockText(s),'22:00')
 const after=JSON.stringify(s)
 assert(!Game.act(s,'wood'))
 assert.equal(JSON.stringify(s),after)
 console.log(map,x,z,'nearest walk',nearest.wood.meters.toFixed(2),'m')
}
const west=Game.start(0,Field.survey(0,-391,-244))
assert(!Game.act(west,'wood',1))
assert(!Game.act(west,'get',0))
west.picked=Object.fromEntries(Resources.nearby(west).filter(r=>r.k==='wood').map(r=>[r.key,4]))
assert(Game.needsBoat(west,'wood'))
west.bag.push(9)
assert(Game.act(west,'wood'))
assert.equal(west.traffic.wood,1)
delete west.lastIncident;delete west.bruisedUntil
const hist={}
for(let seed=0;seed<5000;seed++){
 west.eventSeed=seed
 const k=Game.incident(west,'get',0)
 hist[k]=(hist[k]||0)+1
}
for(const type in Game.incidentNames)assert(hist[type]>40)
assert(hist['']>3200)
const injured=Game.start(0,Field.survey(0,205,-58))
injured.eventSeed=34
assert(Game.act(injured,'wood'))
assert.equal(injured.incident,'fall')
assert.equal(Thought.read(injured).need,'bruise')
assert.equal(Game.incident(injured,'wood',0),'')
assert(Game.act(injured,'rest'))
assert(!injured.bruisedUntil)
console.log('Nearby harvest, regrowth, river rules, recovery and event mix passed',hist)
