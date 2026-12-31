'use strict'
// くつろぎ: time spent, 満足度 in proportion to it, and getting up early.
const assert=require('assert')
for(const f of ['salvage','rare-furniture','extra-appliances'])try{require('../'+f)}catch{}
const Game=require('../game'),Field=require('../field'),Relax=require('../relax'),Clock=require('../camp-clock')
const camp=()=>{const s=Game.start(0,Field.survey(0,397,130));Object.assign(s,{wood:30,water:8,hp:60,full:80,hydration:80,stress:70,turn:9});s.built=[0,3];return s}
assert(Relax.is('spa',5)&&Relax.is('moment',4)&&Relax.is('rest',0)&&!Relax.is('moment',12)&&!Relax.is('wood',0))
assert(Relax.seconds('spa',5)>=40&&Relax.seconds('moment',6)>=28&&Relax.seconds('rest',0)>=20)
Relax.quick=true;assert(Relax.seconds('spa',5)<30&&Relax.seconds('spa',1)>=12);Relax.quick=false
let last=-1
for(const f of [.1,.25,.5,.75,1]){
 const s=camp(),m=Clock.minutes(s),a=s.stress
 assert(Game.partial(f,()=>Game.act(s,'moment',6)))
 const eased=a-s.stress,spent=Clock.minutes(s)-m
 assert(eased>=last,'more rest, more 満足度');last=eased
 assert(Math.abs(spent-45*f)<=1,'minutes follow the time rested '+spent)
}
assert(last>0);assert.equal(Game.part,1)
{const a=camp(),b=camp();Game.partial(.01,()=>Game.act(a,'moment',6));Game.act(b,'moment',6);assert(a.stress-b.stress>=4)}
// A stretched pose starts and ends as the old one did, with no jump between.
{const old={pose:u=>u},p=Relax.stretch(old,8,45);assert.equal(p.pose(0),0);assert.equal(p.pose(1),1)
 let v=0;for(let k=1;k<=4500;k++){const n=p.pose(k/4500);assert(Math.abs(n-v)<.01);v=n}}
// A few minutes of rest is not yet a restful day; two and a half hours are.
{const s=camp();Game.act(s,'moment',6);assert.equal(Game.fulfilment(s).calm,0)}
console.log('relax ok')
