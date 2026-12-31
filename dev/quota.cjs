'use strict'
// 日々の充実, the winter-end comfort quota, the five-year clear and endless play.
const assert=require('node:assert/strict')
const Field=require('../field'),Game=require('../game')
Field.configure(0)
const fresh=()=>{const s=Game.start(0,Field.survey(0,210,0));Object.assign(s,{hp:100,full:90,hydration:90,stress:0,wood:80});return s}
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
// Quotas: 80, 130, 180, then 50 more a year.
assert.deepEqual([1,2,3,4,5,6].map(Game.quotaFor),[80,130,180,230,280,330])
// Missing the quota at the end of the first winter ends the run.
const poor=fresh();poor.turn=59*4+3
assert(Game.act(poor,'sleep',0))
assert.equal(poor.end,'lost')
assert.deepEqual([poor.loss.quota,poor.loss.year,poor.loss.need],[true,1,80])
// Meeting it carries on; the fifth winter clears, then endless.
const rich=fresh();rich.gems={ruby:30};rich.layout=require('../layout').initial(rich)
const Layout=require('../layout')
for(let n=0;n<10;n++){const p=Layout.free(rich.layout,'jarShelf',0,{},rich.site);if(p)rich.layout.push(p)}
// A varied camp: many original pieces of different shapes, not only gems.
const roles=['kitchen','bed','rack','heater','work','wash','decor','grill','shelf']
for(let n=0;n<16;n++)rich.layout.push({type:'wall',x:-8+n*2,z:-6,r:0},{type:'deck',x:-8+n*2,z:-4,r:0},{type:'deck',x:-8+n*2,z:-2,r:0})
rich.layout.push({type:'sauna',x:6,z:6,r:0},{type:'coldBath',x:3,z:6,r:0})
for(let n=0;n<18;n++){const w=3+n%4,blocks=Array.from({length:56},(_,i)=>[i%w,Math.floor(i/(w*5)),Math.floor(i/w)%5,0,0]);rich.layout.push({type:'custom',role:roles[n%9],title:'作品'+n,x:0,z:0,r:0,blocks})}
for(let year=1;year<=6;year++){
 rich.turn=(year*60-1)*4+3;Object.assign(rich,{hp:100,full:90,hydration:90,stress:0,wood:80})
 assert(Game.act(rich,'sleep',0),'year '+year)
 assert.equal(rich.end,'','Year '+year+' passes: '+rich.log[0])
 assert.equal(rich.passedYears,year)
 assert.equal(!!rich.cleared,year>=5)
}
assert.match(rich.log.find(l=>l.includes('クリア')),/5年目の冬を乗り切った/)
// Camps from before the calendar get a free first winter.
const old=fresh();delete old.calendar;old.turn=44
Game.migrateCalendar(old)
assert(Game.quotaInfo(old).grace)
old.turn=(Math.ceil((Math.floor(old.turn/4)+old.calendarShift)/60)*60-old.calendarShift-1)*4+3
assert(Game.act(old,'sleep',0))
assert.equal(old.end,'','No quota at the first winter after the update')
assert.equal(Game.quotaInfo(old).n,1)
console.log('quota ok',JSON.stringify(day1))
// Finds stay after a game over: stocked and placed, nothing else.
const ended=fresh();ended.salvage={RFpiano:1,tv:2,sprayBlack:1};ended.layout=require('../layout').initial(ended)
ended.layout.push({type:'radio',x:1,z:1,r:0},{type:'RFpiano',x:-2,z:1,r:0});ended.gems={ruby:3};ended.end='lost'
assert.deepEqual(Game.heirlooms(ended),{RFpiano:2,tv:2,radio:1},'Stock plus placed finds, no sprays or gems')
assert.deepEqual(Game.heirlooms({...ended,end:''}),{},'A running adventure carries nothing unless the player starts again')
assert.deepEqual(Game.heirlooms({...ended,end:''},true),Game.heirlooms(ended),'Starting again by choice keeps the same finds')
// Finds at the other spots count too, the current spot's empty entry adds none.
ended.spots=[{layout:[{type:'tv',x:0,z:0,r:0},{type:'radio',x:1,z:0,r:0}]},null,{layout:[{type:'RFpiano',x:0,z:0,r:0}]}];ended.spotId=1
assert.deepEqual(Game.heirlooms(ended),{RFpiano:3,tv:3,radio:2},'Main and sub spots both carry their finds')
// Time away stops before a year's end instead of judging it unseen.
const away=fresh();away.turn=59*4+3
Game.holdYearEnd(true)
try{assert.equal(Game.act(away,'sleep',0),false,'No year end while away')}finally{Game.holdYearEnd(false)}
assert.equal(away.end,'')
assert(Game.act(away,'sleep',0),'Judged once the player is back')
console.log('carry and away ok')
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
