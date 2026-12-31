'use strict'
// Winter survival still matters, with no score gate or final year.
const assert=require('node:assert/strict')
const Field=require('../field'),Game=require('../game')
Field.configure(0)
const fresh=()=>{const s=Game.start(0,Field.survey(0,210,0));Object.assign(s,{eventSeed:2,hp:100,full:90,hydration:90,stress:0,wood:80});return s}
// A week of varied days fills the pillar; the window forgets older days.
const s=fresh()
s.turn=1
for(const [op,i] of [['wood',0],['stone',0],['get',0],['moment',5]])assert(Game.act(s,op,i),op)
const day1=Game.fulfilment(s)
assert(day1.kinds>=3,'Different work counts: '+JSON.stringify(day1))
assert.equal(day1.calm,0,'a short break is not a restful day yet')
s.days.at(-1).u=1
assert.equal(Game.fulfilment(s).calm,1)
assert(day1.points>0&&day1.points<=100)
s.turn+=4*8
Game.act(s,'wood',0)
assert.equal(Game.fulfilment(s).kinds,1,'Days older than a week drop out')
for(const year of [1,2,5,6,12]){
 const camp=fresh();camp.turn=(year*Game.yearDays-1)*4+3
 assert(Game.act(camp,"sleep",0))
 assert.equal(camp.end,"");assert(!camp.cleared&&!camp.yearReport&&!camp.passedYears)
 assert.equal(Game.dateOf(camp).year,year+1)
}
const old=Object.assign(fresh(),{end:"lost",loss:{quota:true},yearReport:{n:5},cleared:true,quotaOffset:1})
Game.retireQuotas(old)
assert(!old.end&&!old.loss&&!old.yearReport&&!old.cleared&&!old.quotaOffset)
assert.equal(Game.retireQuotas({end:"lost",hp:0}).end,"lost")
assert.equal(Game.retireQuotas({end:"lost",hp:5,loss:{cause:"cold"}}).end,"lost")
console.log("No score gates, no fifth-year ending, legacy score-only saves recover")
// Finds stay after a game over: stocked and placed, nothing else.
const ended=fresh();ended.salvage={RFpiano:1,tv:2,sprayBlack:1};ended.layout=require('../layout').initial(ended)
ended.layout.push({type:'radio',x:1,z:1,r:0},{type:'RFpiano',x:-2,z:1,r:0});ended.gems={ruby:3};ended.end='lost'
assert.deepEqual(Game.heirlooms(ended),{RFpiano:2,tv:2,radio:1},'Stock plus placed finds, no sprays or gems')
assert.deepEqual(Game.heirlooms({...ended,end:''}),{},'A running adventure carries nothing unless the player starts again')
assert.deepEqual(Game.heirlooms({...ended,end:''},true),Game.heirlooms(ended),'Starting again by choice keeps the same finds')
// Finds at the other spots count too, the current spot's empty entry adds none.
ended.spots=[{layout:[{type:'tv',x:0,z:0,r:0},{type:'radio',x:1,z:0,r:0}]},null,{layout:[{type:'RFpiano',x:0,z:0,r:0}]}];ended.spotId=1
assert.deepEqual(Game.heirlooms(ended),{RFpiano:3,tv:3,radio:2},'Main and sub spots both carry their finds')
// Walls: cheaper, warmer, and no wood from rebuilding old ones.
const L2=require('../layout')
const cold=fresh();cold.layout=L2.initial(cold);cold.woodVersion=2
assert.equal(L2.woodFor({type:'wall'},cold),10)
const before=Game.winterPlan?.(cold)?.per
for(const x of [-1,1,3,5])cold.layout.push({type:'wall',x,z:-6,r:0})
const after=Game.winterPlan?.(cold)?.per
assert(before==null||after<=before-2||after===2,'Four joined walls save two logs a night: '+before+' -> '+after)
assert(after>=2,'At least two logs a night are always needed')
assert.equal(L2.refund({type:'wall',woodPaid:25},cold),10,'An old 25-bundle wall gives back today\'s 10')
console.log('walls ok',before,'->',after)
// A freezing night that ends the run names the cold as its cause.
const frozen=fresh();Object.assign(frozen,{turn:46*4+3,hp:10,wood:0,quotaOffset:99})
assert(Game.act(frozen,'sleep',0))
assert.equal(frozen.end,'lost');assert(frozen.loss.causes.includes('寒さ'),JSON.stringify(frozen.loss))
console.log('frost cause ok')
