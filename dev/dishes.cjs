'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const Game=require('../game.js'),Field=require('../field.js'),Skills=require('../skills.js')
const Clock=require('../camp-clock')
const Barbecue=require('../barbecue.js'),Will=require('../will.js')
const load=(file,name,globals={})=>vm.runInNewContext(fs.readFileSync(require.resolve('../'+file+'.js'),'utf8')+';'+name,
 {Game,Field,Skills,structuredClone,...globals})
const Spots=load('spots','Spots'),guide=load('first-camp','FirstCamp',{Layout:require('../layout.js')})
Field.configure(0)
function camp(){
 const s=Game.start(0,Field.survey(0,210,0))
 s.eventSeed=1;s.food[0]=s.food[1]=s.food[2]=4
 return s
}
const s=camp()
assert.equal(Game.dirty(s),0)
assert(Game.act(s,'pack',0))
assert.equal(Game.dirty(s),0)
assert(Game.act(s,'cook',0))
assert.equal(Game.dirty(s),0)
assert(Game.act(s,'eat',0))
assert.deepEqual(s.dishes,[{id:0,at:Clock.minutes(s)}])
s.ate=false;s.pit=[1,2];s.heat=true
const grill=structuredClone(s)
grill.food[3]=3
const skewers=Barbecue.preview(grill,[2,3]).key
assert.equal(Game.workMinutes(grill,'bbq',skewers),45)
assert(Barbecue.plate(grill,[3,2],'perfect'))
assert.equal(Game.workMinutes(grill,'bbq',skewers),43)
assert.equal(Game.workMinutes(grill,'bbq','bbq:2'),45)
assert(Barbecue.plate(grill,[2,3],'done'))
assert.equal(Clock.minutes(grill)-Clock.minutes(s),88)
assert.equal(grill.prepared.at(-1).cookedAt,Clock.minutes(grill))
assert(Barbecue.serve(s,[2],'done'))
assert.equal(Game.dirty(s),2)
assert.equal(s.dishes.at(-1).id,-1)
s.raw=0
const before=structuredClone(s)
assert.match(Game.tidyReason(s),/飲み水.*1L/)
assert.equal(Game.act(s,'tidy',0),false)
assert.deepEqual(s,before)
// No drinking water, as on a rainy day with the fire out: 生活用水 does.
{const wet=structuredClone(s);wet.raw=1
 assert.equal(Game.tidyReason(wet),'');assert(Game.act(wet,'tidy',0))
 assert.deepEqual([wet.raw,wet.water,Game.dirty(wet)],[0,0,0]);assert.match(wet.log[0],/生活用水−1L/)}
s.raw=9
assert(Game.act(s,'boil',0))
assert.equal(Game.workMinutes(s,'tidy',0),10)
assert.equal(Game.tidyReason(s),'')
assert(Game.act(s,'tidy',0))
assert.deepEqual([s.turn,s.raw,s.water,Game.dirty(s),s.scraps],[0,3,5,0,0])
assert(!Game.act(s,'tidy',0))
assert.equal(s.water,5)
const old=camp()
Object.assign(old,{turn:3,scraps:2,water:1})
assert.equal(Game.dirty(old),2)
assert(Game.act(old,'sleep',0))
assert.equal(old.scraps,0)
assert.equal(Game.dirty(old),2)
assert(Game.act(old,'tidy',0))
for(let i=0;i<30;i++)Game.leaveDish(old,i).x=i/10
assert.equal(old.dishes.length,12)
assert.equal(Game.dirty(old),30)
assert.equal(old.dishes.at(-1).x,2.9)
const main=camp()
const dish={id:37,x:3.5,z:2,y:.77,at:Clock.minutes(main)}
Object.assign(main,{dishes:[dish],scraps:1,water:3})
const other=Spots.move(main,null,Field.survey(0,300,0))
assert(other&&!Game.dirty(other))
Game.leaveDish(other,3)
const back=Spots.move(other,0)
assert.deepEqual(back.dishes,[dish])
assert.equal(back.spots[1].dishes[0].id,3)
assert(Game.act(back,'tidy',0))
assert.equal(Game.dirty(back.spots[1]),1)
const learner=camp()
learner.pit=[1,2];learner.wood=8
learner.guide={open:true,water:true,fire:true,meal:true}
Game.leaveDish(learner,12)
for(const op of ['fetch','heat','boil','tidy']){
 const step=guide.next(learner)
 assert.equal(step.action,op)
 assert(Game.act(learner,op,step.i));guide.note(learner,op)
}
const tired=camp()
Object.assign(tired,{turn:3,scraps:0,dishes:[dish],water:3})
assert.deepEqual(Will.choose(tired).job,['tidy',0])
const defs=['rare-furniture','extra-appliances','salvage','skills','field','camp-clock','health','relax','game','appliances']
const model=vm.runInNewContext(defs.map(n=>fs.readFileSync(require.resolve('../'+n+'.js'),'utf8')).join('\n')+';Game')
for(const device of ['vacuum']){
 const p=camp()
 Object.assign(p,{water:1,stress:65,wattHours:480,layout:[{type:device,x:2,z:2,r:0}]})
 Game.leaveDish(p,2)
 assert(model.act(p,'device',device))
 assert.equal(p.scraps,0)
 assert.equal(Game.dirty(p),1)
 assert(model.act(p,'tidy',0))
}
// Washing up leaves kitchen waste; the compost bin turns 2 into 1 fertilizer.
{
 const p=camp()
 Object.assign(p,{water:3,stress:65,wattHours:480,layout:[{type:'wormBin',x:2,z:2,r:0}]})
 Game.leaveDish(p,2)
 assert(!model.act(structuredClone(p),'device','wormBin'))
 assert(model.act(p,'tidy',0));assert.equal(p.compostWaste,1)
 p.compostWaste=2
 assert(model.act(p,'device','wormBin'))
 assert.equal(p.compostWaste,0);assert.equal(p.fertilizer,1)
}
console.log('Dishes OK: meals, BBQ, clean water, batch cost, legacy saves, animals, devices, spots, guide and autonomy')
