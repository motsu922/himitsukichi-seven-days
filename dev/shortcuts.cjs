'use strict'
// The daily jobs a player pins as buttons (Dec 31): what may be pinned, how
// many, what one press works out to, and that they stay with the player.
const assert=require('assert')
const Field=require('../field.js'),Game=require('../game.js'),Shortcuts=require('../shortcuts.js')
Field.configure(324916)
const s=Game.start(0,Field.survey(0,210,0))
assert.deepEqual(Shortcuts.own(s),[],'An older save has none')
for(const k of ['drink','eat','rest','wash','fire'])assert.equal(Shortcuts.toggle(s,k),'on')
assert.equal(Shortcuts.toggle(s,'tidy'),'full');assert(!Shortcuts.has(s,'tidy'))
assert.equal(Shortcuts.toggle(s,'fire'),'off');assert.equal(Shortcuts.toggle(s,'get:2'),'on')
assert.deepEqual(Shortcuts.own(JSON.parse(JSON.stringify(s))),['drink','eat','rest','wash','get:2'],'Kept by the save, in order')
// Nothing broken, unknown or one-off ever becomes a button.
for(const bad of ['build:0','gear:3','cook:9999','get:7','x','',null,'__proto__','constructor','drink:0'])assert(!Shortcuts.parse(bad),String(bad))
assert.deepEqual(Shortcuts.own({shortcuts:['nope','drink','drink',7]}),['drink']);assert.deepEqual(Shortcuts.own({shortcuts:'drink'}),[])
for(const k of [...Object.keys(Shortcuts.daily),...Shortcuts.gathering])assert(Shortcuts.parse(k).jobs(s).length,k)
assert.equal(Shortcuts.keyOf(['sleep',0]),'rest');assert.equal(Shortcuts.keyOf(['fetch',1]),'water');assert.equal(Shortcuts.keyOf(['cook',3]),'cook:3');assert.equal(Shortcuts.keyOf(['build',1]),'')
const go=(k,p=s)=>Shortcuts.plan(p,Shortcuts.parse(k))
// Rest by day, sleep by night.
assert.deepEqual(go('rest',{...s,turn:1}).jobs,[['rest',0]]);assert.deepEqual(go('rest',{...s,turn:3}).jobs,[['sleep',0]])
// Working out a plan never touches the camp itself.
const before=JSON.stringify(s);for(const k of Object.keys(Shortcuts.daily))go(k);assert.equal(JSON.stringify(s),before)
// The meal: tins are kept for last, the fire is lit first when it is needed.
const camp={...s,food:s.food.map(()=>0),full:40,wood:20,water:5,pit:true,heat:0,embers:false,ate:false,turn:1,fresh:{}}
assert.equal(go('eat',camp).bad[0],'cook','Nothing to eat')
camp.food[6]=2;assert(!go('eat',camp).bad,'A tin when there is nothing else')
camp.food[0]=2;assert.deepEqual(go('eat',camp).jobs,[['cook',12],['eat',12]],'Berries before the tins')
const prepared=go('cook:12',camp).after
assert.equal(prepared.meals.length,0)
assert.equal(Game.dirty(prepared),0)
assert.equal(Shortcuts.keyOf(['eat',12]),'eat:12')
assert.equal(Shortcuts.keyOf(['eat',-1]),'')
for(const key of ['eat','eat:12']){
 assert.deepEqual(go(key,camp).jobs,[['cook',12],['eat',12]])
 const ready=go(key,prepared)
 assert.deepEqual(ready.jobs,[['eat',12]])
 assert.deepEqual(ready.after.food,prepared.food)
 assert.deepEqual(ready.after.meals,[12])
 assert.equal(Game.dirty(ready.after),1)
}
const potato={...camp,food:camp.food.map((n,i)=>i===2?1:0),fresh:{}}
const plan=go('eat',potato)
if(!Game.hazard(potato).fireBlocked){assert.deepEqual(plan.jobs,[['heat',0],['cook',1],['eat',1]]);assert(!plan.bad&&plan.after.full>potato.full&&plan.after.wood<potato.wood)}
assert(go('eat',{...camp,ate:true}).bad,'One meal in each part of the day')
assert(go('drink',{...s,water:0,raw:0}).bad)
// They belong to the player: a new camp starts with the same ones.
assert.deepEqual(Shortcuts.carry(s),{shortcuts:Shortcuts.own(s)});assert.deepEqual(Shortcuts.carry(null),{});assert.deepEqual(Shortcuts.carry({}),{})
// Every hobby brings one button of its own. It never touches the pinned ones,
// changes with the hobby, goes when the hobby goes, and can be hidden.
const Hobby=require('../hobby.js'),fan={...s,shortcuts:['drink','eat','rest','wash','fire'],turn:1}
assert.equal(Shortcuts.hobby(fan),null)
for(const k of Hobby.keys){
 fan.hobby=k
 const h=Shortcuts.hobby(fan);assert(h&&h.name&&h.icon&&h.jobs(fan).length,k)
 assert.deepEqual(Shortcuts.own(fan),['drink','eat','rest','wash','fire'])
 Shortcuts.plan(fan,h)
}
fan.cutHidden='fish';fan.hobby='fish';assert(Shortcuts.hidden(fan));fan.hobby='hunt';assert(!Shortcuts.hidden(fan),'A new hobby shows its button again')
assert.deepEqual(Shortcuts.hobby({...fan,hobby:'fish'}).jobs({...fan,worms:0}),[['worms',0]],'Bait first')
delete fan.hobby;assert.equal(Shortcuts.hobby(fan),null)
console.log('Shortcuts: pinning, five at most, day and night, meals and a new camp passed')
