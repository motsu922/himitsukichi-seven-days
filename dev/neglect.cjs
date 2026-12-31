'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const G=require('../game'),F=require('../field'),C=require('../camp-clock'),Will=require('../will')
const M=require('../maintenance'),N=require('../neglect')
const Spots=vm.runInNewContext(fs.readFileSync('spots.js','utf8')+';Spots',{Game:G,Field:F,Skills:require('../skills'),structuredClone})
F.configure(0)
const camp=()=>Object.assign(G.start(0,F.survey(0,210,0)),{
 eventSeed:1,water:8,wood:12,full:80,lumber:1,stress:10,hygiene:90,
 layout:[{type:'table',x:-3,z:2,r:0,wear:68}]
})
// Washing-up keeps its own age through a cold spell. A prepared meal still
// reaches the one-day limit while the dishes are cold.
{
 const s=camp(),at=C.minutes(s)
 const d=G.leaveDish(s,0)
 s.site.temp=-30
 s.prepared=[{id:1,cookedAt:at-1440+120}]
 C.advance(s,119)
 assert.deepEqual([G.flies(s),s.stress,G.stale(s).length],[0,10,0])
 C.advance(s,1)
 assert.equal(G.plateFlies(s,d),0)
 assert(G.flies(s)>0&&G.stale(s).length===1)
 const cool=G.flies(s)
 s.site.temp=0
 assert(G.plateFlies(s,d)>0&&G.flies(s)>cool)
 const warm=G.flies(s)
 s.site.temp=20
 assert(G.flies(s)>warm)
 C.advance(s,20)
 assert.equal(s.stress,11,'Do not charge for both piles')
 assert(G.act(s,'tidy',1))
 assert.deepEqual([s.water,G.flies(s),G.dirty(s),s.prepared.length],[7,0,0,0])
}
// The cleaning intention can replenish water, using an existing hearth.
{
 const s=camp()
 s.water=0;s.pit=[1,2]
 G.leaveDish(s,0);C.advance(s,60)
 for(const op of ['fetch','heat','boil','tidy']){
  const {job}=Will.choose(s)
  assert.equal(job[0],op)
  assert(G.act(s,...job))
 }
 assert.equal(G.flies(s),0)
}
// A tired piece costs one point a day, a moldy one two. Partial points
// belong to the campsite, while the camper's normal hygiene clock follows them.
{
 const s=camp(),p=s.layout[0]
 assert.equal(N.dust(s).loss,2)
 assert.equal(N.dust({...s,layout:[{...p,wear:38}]}).loss,1)
 const many={...s,layout:Array(6).fill(p)}
 assert.equal(N.dust(many).loss,6)
 assert.deepEqual(N.wear(many,1440,41,45),{left:0,clean:1,mood:0})
 G.elapseCare(s,360,719)
 assert.equal(s.dustMinutes,1438)
 const saved=JSON.parse(JSON.stringify(s))
 G.elapseCare(saved,1079,1)
 assert.deepEqual([saved.stress,saved.hygiene,saved.dustMinutes],[11,83,undefined])
 const away=Spots.move(s,null,F.survey(0,300,0))
 assert(away&&!away.dustMinutes)
 const previous=away.spots[0].dustMinutes
 assert(previous>0)
 C.advance(away,20)
 const back=Spots.move(away,0)
 assert.equal(back.dustMinutes,previous)
}
{
 const s=camp(),before=C.minutes(s)
 assert.deepEqual(Will.choose(s).job,['care',0])
 assert(G.act(s,'care',0))
 assert.deepEqual([C.minutes(s)-before,s.water,s.lumber,s.layout[0].wear],[15,7,0,10])
 assert(!M.due(s)&&!N.dust(s).loss&&!G.act(s,'care',0))
}
console.log('Cold dishes, day-old food, water supply, care, daily limits and spot clocks passed')
