'use strict'
// The water tank stands at the main camp from the start, and laundry by hand
// is hung out to dry until it is dry or the rain brings it in (Dec 30).
const assert=require('assert')
const Field=require('../field.js'),Game=require('../game.js'),Layout=require('../layout.js'),Comfort=require('../comfort.js')
global.Game=Game;global.Layout=Layout
Field.configure(324916)
const s=Game.start(0,Field.survey(0,210,0))
assert(Layout.initial(s).some(p=>p.type==='tank'),'A new camp has a tank')
assert(!Layout.initial({...s,spotId:1}).some(p=>p.type==='tank'),'A sub spot needs its own pipe')
assert(Layout.initial({...s,spotId:1,pipe:{}}).some(p=>p.type==='tank'))
// Moved off furniture, and never into the doorway or the fire.
const crowded={...s,layout:[{type:'table',x:4,z:3.5,r:0}]}
const tank=Layout.initial(crowded).find(p=>p.type==='tank')
assert(tank&&!(tank.x===4&&tank.z===3.5))
assert(!(Math.abs(tank.x)<1.6&&tank.z>.9&&tank.z<4.6))
// No free score from the tank.
const all=Layout.initial(s)
assert.equal(Comfort.inspect({...s,layout:all}).score,Comfort.inspect({...s,layout:all.filter(p=>p.type!=='tank')}).score)
// Hand laundry: 生活用水2L, once a day, in daylight.
s.turn=1;s.raw=5;s.wet=40;s.hygiene=50
assert.equal(Game.launderReason(s),'')
assert(Game.act(s,'launder'))
assert.equal(s.raw,3);assert.equal(s.wet,25);assert(s.hygiene>50)
assert.equal(Game.launderReason(s),'今日はもう洗濯しました')
assert(!Game.act(s,'launder'))
assert.equal(Game.launderReason({...s,laundryDay:-1,turn:3}),'夜は洗濯できません')
assert.equal(Game.launderReason({...s,laundryDay:-1,raw:1}),'生活用水2Lが必要です')
assert.equal(s.drying.where,'roof','No rope line: the shelter roof')
// Dry after one sunny or two cloudy daytime periods; rain takes it in.
for(let from=1;from<200;from++){
 const d={...s,drying:{from,spot:0,where:'roof'}},w=k=>Game.weather(d,k)
 const left=Game.drying(d,from+3)
 if(w(from).rain>0){assert.equal(Game.drying(d,from),null);continue}
 assert(Game.drying(d,from))
 let rained=false,dry=0
 for(let k=from;k<from+3;k++){if(w(k).rain>0)rained=true;else if(k%4!==3)dry++}
 rained||=w(from+3).rain>0
 if(rained||dry>=(w(from).w===0?1:2))assert.equal(left,null)
 else assert(left)
}
// With a rope line the washing goes there, washer included.
const line={...s,laundryDay:-1,layout:[{type:'clothesLine',x:-4,z:-4,r:0}]}
assert(Game.act(line,'launder'));assert.equal(line.drying.where,'rack')
// The main camp keeps its tank when the pipe comes down.
const piped=Game.start(0,Field.survey(0,210,0));piped.pipe=Game.pipePlan(piped,1,true);piped.pipe.stones=[];piped.layout=Layout.initial(piped)
assert(Game.act(piped,'unpipe'));assert(piped.layout.some(p=>p.type==='tank'))
console.log('Tank at the main camp from the start, hand laundry once a day and washing that dries or comes in passed')
