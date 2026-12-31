'use strict'
// Rain and the camp fire (user's ask, Dec 31): in the open it cannot be used on
// a rainy day. Under a tarp it can. Snow and blizzards keep the old rule.
const assert=require('node:assert/strict')
const Game=require('../game'),Layout=require('../layout'),Will=require('../will'),Field=require('../field'),BBQ=require('../barbecue')
Field.configure(324916)
const site=Field.survey(0,210,0)
const camp=(extra={})=>{const s=Object.assign(Game.start(0,site),{eventSeed:1,wood:20,raw:8,water:0,pit:[1,2],serial:3},extra);s.food[2]=3;return s}
const wet=(s,t)=>Game.rainy(Game.weather(s,t))
const first=[...Array(40).keys()].find(t=>wet(camp(),t)&&!wet(camp(),t-1)&&Game.weather(camp(),t).w===2)
// In the open: lighting, boiling, hot food and embers are all out of use.
const open=camp({turn:first,heat:true})
assert.equal(Game.hazard(open).soaked,true);assert.equal(Game.boilReason(open),Game.wetFire);assert.equal(BBQ.ready(open),Game.wetFire)
Game.checkWind(open);assert(!open.heat&&open.putOut);assert.match(open.log[0],/雨で火が消えた/)
assert.equal(Game.act(structuredClone(open),'heat',0),false)
// A tarp over the fire, whichever size; one that stands elsewhere does not help.
for(const type of ['tarp','roof']){
 const s=camp({turn:first}),spot=Layout.overFire(Layout.initial(s),type,site)
 s.layout=[spot]
 {const plan=Layout.initial(s);assert.equal(Layout.check(plan,plan.find(p=>p.type===type),site),'')}
 assert(Game.fireCovered(s)&&Game.act(s,'heat',0)&&Game.act(s,'boil',0));assert.equal(s.water,6)
 const away={...camp({turn:first}),layout:[{type,x:4,z:-4,r:0}]}
 assert(!Game.fireCovered(away)&&Game.hearth(away).reason===Game.wetFire)
 // …and the fire can be moved under it instead.
 const plan=Layout.initial(away),to=Layout.underCover(plan,site);assert(to)
 away.layout.push({type:'fire',x:to.x,z:to.z,r:0});assert(Game.fireCovered(away))
}
// No pole stands in the flames.
assert.equal(Layout.check([...Layout.initial(camp())],{type:'roof',x:-.5,z:3.25,r:0},site),'タープの支柱に重なっています')
// A high floor built by hand counts, and so does a cave.
assert(Game.fireCovered(camp({pieces:[-2,-1].flatMap(x=>[2,3].map(z=>({k:'floor',x,y:2.4,z,dir:0})))})))
assert(Game.fireCovered(camp({site:{...site,cave:true}})))
// A fire that burns when rain begins goes out with the time, and says why.
{const s=camp({turn:first-1,heat:true,food:camp().food});assert(!Game.hazard(s).soaked&&Game.rainOnFire(s)===1)
 assert(Game.act(s,'rest',0));while(s.turn<first)assert(Game.act(s,'rest',0));assert(!s.heat&&!s.embers);assert(s.log.some(l=>l.includes('雨で焚き火が消えた')))}
// The camper boils while the fire still burns, and never tries to light it in the rain.
{const s=camp({turn:first-1,water:3,heat:true,hydration:80,full:90});assert.deepEqual(Will.choose(s).job,['boil',0])}
for(let t=first;wet(camp(),t);t++)assert(!['heat','boil'].includes(Will.choose(camp({turn:t}))?.job[0]))
// Snow is unchanged.
{let n=0
 for(let t=180;t<240;t++){const s=camp({turn:t}),w=Game.weather(s);if(!w.rain||wet(s,t))continue;n++;assert.equal(Game.hazard(s).soaked,false)}
 assert(n>5)}
const north=Object.assign(Game.start(2,Field.survey(2,225,-50)),{pit:[1,2],wood:9});for(let t=0;t<240;t++)assert.equal(Game.hazard({...north,turn:t}).soaked,false)
console.log('Rain on an open fire, tarps, moving the fire, rain beginning, foresight and snow OK')
