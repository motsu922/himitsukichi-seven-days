'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const Field=require('../field.js'),Game=require('../game.js'),Clock=require('../camp-clock.js'),Mow=require('../mowing.js')
const Skills=require('../skills.js'),Shortcuts=require('../shortcuts.js')
const Spots=vm.runInNewContext(fs.readFileSync(require.resolve('../spots.js'),'utf8')+';Spots',{Game,Field,Skills,structuredClone})
Field.configure(0)
const fresh=()=>Object.assign(Game.start(0,Field.survey(0,210,0)),{eventSeed:1})
const camp=fresh(),base=Clock.minutes(camp)
assert.equal(Mow.patch(camp),null)
assert.equal(Shortcuts.keyOf(['mow',0]),'mow:0')
assert.equal(Mow.reason(camp),'')
assert.equal(Game.timing(camp,'mow',0).minutes,35)
assert(Game.act(camp,'mow',0))
assert.equal(Clock.minutes(camp),base+35)
assert.equal(camp.hp,91)
assert.equal(Game.hygiene(camp),93)
assert.equal(camp.mown.until,Clock.minutes(camp)+3*1440)
const saved=JSON.parse(JSON.stringify(camp))
assert(Mow.inside(Mow.patch(saved),.1,-4))
const Layout=require('../layout.js')
for(const radius of Layout.stages){
 const site={...saved.site,radius}
 Layout.use({radius:radius===7?9.9:7})
 for(const mown of [saved.mown,{...saved.mown,x:3,z:-2}]){
  const cut=Mow.patch({...saved,site,mown})
  for(const a of [-1,1])for(const b of [-1,1]){
   assert(Mow.inside(cut,a*radius,b*radius))
   assert(!Mow.inside(cut,a*(radius+.001),b*radius))
   assert(!Mow.inside(cut,0,b*(radius+.001)))
  }
 }
}
Layout.use(camp.site)
assert(!Game.act(camp,'mow',0))
assert.deepEqual([Clock.minutes(camp),camp.hp],[base+35,91])
const sub=Spots.move(saved,null,Field.survey(0,270,0))
assert(sub)
assert(!Mow.patch(sub))
assert.deepEqual(sub.spots[0].mown,saved.mown)
assert.deepEqual(Spots.move(sub,0).mown,saved.mown)
saved.turn+=12;saved.clockMinutes--
assert(Mow.patch(saved))
saved.clockMinutes++
assert.equal(Mow.patch(saved),null)
for(const [change,explain] of [[{tentAt:-1},/設営/],[{turn:3},/明るい/],[{turn:5},/雨/],[{site:{...fresh().site,cave:true}},/洞窟/]]){
 const s=Object.assign(fresh(),change)
 assert.match(Mow.reason(s),explain)
 assert(!Game.act(s,'mow',0))
 assert(!s.mown)
}
const cabin=Object.assign(fresh(),{built:[0]})
assert(Game.act(cabin,'mow',0))
console.log('Mowing costs, shelter, rain, time, plot isolation, save and 72-hour regrowth passed')
