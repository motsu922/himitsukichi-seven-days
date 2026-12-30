'use strict'
const assert=require('node:assert/strict')
const Rhythm=require('../work-rhythm.js'),Clock=require('../camp-clock.js')
const camp=()=>({turn:0,clockMinutes:0})
const start={run:1,saved:0,hp:0,risk:0},second={run:2,saved:6,hp:1,risk:3},third={run:3,saved:11,hp:2,risk:7}
const none={run:0,saved:0,hp:0,risk:0}
const job=(s,op='wood',i=0)=>Rhythm.quote(s,op,i,55)
function finish(s,op='wood',i=0){
 const {run,saved}=job(s,op,i)
 s.clockMinutes+=55-saved
 Rhythm.record(s,op,i,Clock.minutes(s),run)
}
for(const op of ['wood','stone','mixed','bamboo','forage','worms','get','drift','sand','mine','pan','process','build','pipe','gear','pack']){
 const s=camp()
 assert.deepEqual(job(s,op),start)
 assert.deepEqual(s,camp())
 finish(s,op)
 const before=structuredClone(s)
 assert.deepEqual(job(s,op),second,op)
 assert.deepEqual(job(JSON.parse(JSON.stringify(s)),op),second)
 assert.deepEqual(s,before)
 finish(s,op)
 assert.deepEqual(job(s,op),third)
 finish(s,op)
 assert.deepEqual(job(s,op),third)
}
const s=camp()
finish(s)
assert.deepEqual(job(s,'wood',3),second)
assert.deepEqual(job(s,'stone'),start)
assert.deepEqual(Rhythm.quote(s,'wood',0),{...second,saved:0})
for(const minutes of [1,2,3,5,10,15,40,55,60,180])assert(Rhythm.quote(s,'wood',0,minutes).saved<minutes)
assert.equal(Rhythm.quote(s,'wood',0,2).saved,1)
for(const [gap,expected] of [[-1,start],[0,second],[29,second],[30,start],[31,start]]){
 assert.deepEqual(job({...s,clockMinutes:s.clockMinutes+gap}),expected)
}
for(const op of ['idle','layout','road']){
 Rhythm.record(s,op,0,Clock.minutes(s))
 assert.deepEqual(job(s),second)
}
for(const op of ['rest','sleep','wash','cook','quick','chop','detour','study','med']){
 assert.deepEqual(job(s,op),none)
 const copy=structuredClone(s)
 Rhythm.record(copy,op,0,Clock.minutes(copy)+10)
 assert.deepEqual(job(copy),start)
}
for(const bad of [false,{},['wood',10,Clock.minutes(s)],['wood',2,null],['wood',1,'']]){
 assert.deepEqual(job({...s,workRhythm:bad}),start)
}
finish(s,'get',2)
assert.deepEqual(job(s,'get',2),second)
for(const i of [0,1,3])assert.deepEqual(job(s,'get',i),start)
finish(s,'process',3)
assert.deepEqual(job(s,'process',4),second)
finish(s,'process',4)
assert.deepEqual(job(s,'process',5),third)
for(const i of [0,1,2])assert.deepEqual(job(s,'process',i),start)
const late={turn:3,clockMinutes:474}
Rhythm.record(late,'wood',1,Clock.minutes(late))
late.turn++;late.clockMinutes=10
assert.deepEqual(job(late),second)
late.clockMinutes=24
assert.deepEqual(job(late),start)
console.log('Repeat work: setup time, fatigue, injury, change of task, breaks, day boundary and save continuity passed')
// A dry pause on either side of a river, then another between hammer blows.
// Scrubbing in either direction must restore exactly the same route point.
const Breaks=require('../walk-breaks.js')
const legs=[
 {mode:'walk',from:0,to:50,meters:100},
 {mode:'work',from:50,to:56,stop:{kind:'build'}},
 {mode:'walk',from:56,to:106,meters:100}
]
const {extra,frame}=Breaks.plan(legs,{trailBreaks:2,workBreaks:1},(l,t)=>2*(t-l.from),(_,d)=>[d,0],x=>Math.abs(x-50)>4)
assert.equal(extra,12)
let last=frame(0),rests=0,held=0
for(let t=.125;t<=106+extra;t+=.125){
 const p=frame(t)
 assert(p.walkProgress>=last.walkProgress&&p.workProgress>=last.workProgress)
 if(p.phase!==null){
  if(last.phase===null)rests++
  else assert.equal(p.main,last.main)
  assert.equal(p.motion,0)
  if(p.distance!=null)assert(Math.abs(p.distance-50)>4)
  held++
 }
 last=p
}
assert.deepEqual([rests,held/8,last.walkProgress,last.workProgress],[3,12,1,1])
assert.equal(frame(60).workProgress,frame(61).workProgress)
console.log('Trail breaks: dry stops, elapsed time, progress and resume passed')
