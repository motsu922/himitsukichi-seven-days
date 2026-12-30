'use strict'
// 自律・おまかせ choose the sauna only as the whole round, ending in ととのう,
// at most once a day, with or without a cold bath.
const assert=require('assert')
const Field=require('../field.js'),Game=require('../game.js'),Will=require('../will.js'),Layout=require('../layout.js')
Field.configure(324916)
for(const cold of [true,false]){
 const s=Game.start(0,Field.survey(0,210,0));s.layout=Layout.initial(s)
 for(const type of cold?['sauna','coldBath']:['sauna'])for(const [x,z] of [[-4,4],[4,4],[-4,-4],[4,-4],[0,5],[5,0],[-5,0]]){const p={type,x,z,r:0};if(!Layout.check(s.layout,p)){s.layout.push(p);break}}
 assert.equal(Game.spaOptions(s)[3],true)
 assert.equal(Game.spaPlan(s,3).name,cold?'サウナ → 水風呂 → 外気浴':'サウナ → 外気浴')
 const days=new Set();let rounds=0
 for(let steps=0;s.turn<30*4&&!s.end&&steps<1500;steps++){
  Object.assign(s,{stress:Math.max(s.stress,40),wood:Math.max(s.wood,30),raw:Math.max(s.raw||0,20),water:Math.max(s.water,4),full:Math.max(s.full,60),hp:Math.max(s.hp,60),hydration:Math.max(s.hydration,60)})
  const p=Will.choose(s)
  if(p?.job[0]==='spa'){
   assert.equal(p.job[1],3,'Never the sauna alone')
   assert(Game.spaPlan(s,3).complete)
   const day=Math.floor(s.turn/4);assert(!days.has(day),'Once a day');days.add(day);rounds++
  }
  if(!p||!Game.act(s,...p.job))Game.act(s,'sleep',0)||Game.act(s,'idle',0)
 }
 assert(rounds>3,'The round is chosen when stressed')
 // Without a cold bath it recovers no more than resting outside alone.
 if(!cold){const plan=Game.spaPlan({...s,spa:null,turn:s.turn},3);assert(plan.relief<=14+10)}
 // Firewood set aside for winter is never spent on it.
 const winter={...s,wood:5,spa:null};assert(!Will.choose(winter)||Will.choose(winter).job[0]!=='spa')
}
console.log('Sauna rounds by 自律 end in ととのう, once a day, with or without a cold bath passed')
