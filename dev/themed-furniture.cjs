'use strict'
const assert=require('node:assert/strict')
const G=require('../game'),L=require('../layout'),F=require('../field'),Goal=require('../build-goal'),Care=require('../wood-care')
const piece=(type,x=2,z=2)=>({type,x,z,r:0})
const home=(layout=[])=>Object.assign(G.start(0,F.survey(0,397,130)),{eventSeed:2,hp:48,full:100,stress:75,hydration:98,woodVersion:2,lumber:60,tentAt:-1,layout})
const reload=s=>JSON.parse(JSON.stringify(s))
const i=G.processes.findIndex(p=>p.key==='cloth')
{
 let s=home()
 s.tentAt=0
 s.weave=1
 assert(!G.act(s,'process',i))
 s.weave=2
 s.wish={id:'lodgeSettle'};s.autoPolicy='goal'
 assert.equal(Goal.status(s).short.cloth,1)
 assert(Goal.wishes(s).some(w=>w.job[0]==='process'&&w.job[1]===i))
 for(const [step,day] of [0,1,5,7].entries()){
  s.turn=day*4;s.clockMinutes=0
  const preview=G.estimate(s,'process',i),before=s.hp
  assert(!preview.unavailable)
  assert(G.act(s,'process',i))
  assert.equal(s.hp-before,preview.hp)
  assert.equal(s.weave,0)
  assert.equal(s.cloth,+(step===3))
  s=reload(s)
  assert.equal(G.weaving(s).done,(step+1)%4)
  assert.equal(G.weaving(s).locked,true)
  assert(!G.act(s,'process',i))
  s.turn+=2
  assert(!G.act(s,'process',i))
  assert.equal(s.cloth,+(step===3))
 }
 assert(Goal.status(s).ready)
 s.turn+=2
 assert(!G.act(s,'process',i))
}
for(const type of L.themedTypes.concat('hammock','campChair','table','vineBed')){
 const p=piece(type),s=home([p])
 for(const k of L.components)s[k]=L.spa[type]?.[k]||0
 const total=L.assemblyDays(p,s)
 assert(total>=2&&total<=4)
 for(let d=1;d<=total;d++){
  assert(L.workOn(s,p))
  if(d===total)break
  assert.equal(p.joinery.done,d)
  assert(!G.furnitureRole(p))
  assert(!G.restEffect(p))
  assert(!Care.eligible(p))
  assert(!G.spaOptions(s)[5])
  assert(!L.workOn(s,p))
  assert.deepEqual(L.initial(s).find(q=>q.type===type).joinery,p.joinery)
  s.turn+=4
 }
 assert(!p.joinery)
 assert(G.furnitureRole(p)||type==='hammock'&&G.spaOptions(s)[5])
}
for(const [key,[,a,b,c]] of Object.entries(L.themes)){
 const s=home([piece(a,0,0),piece(b,0,1.75),piece(c,2.25,1.75)])
 const set=()=>G.furnitureSet(s,key)
 assert.equal(set().count,3)
 assert.equal(set().value,key==='astro'?10:8)
 s.layout[2].joinery={day:0,done:1,days:3}
 assert.equal(set().count,2)
 delete s.layout[2].joinery;s.layout[2].x=6
 assert.equal(set().count,2)
 s.layout[1]=piece(a,0,1.75)
 assert.equal(set().value,0)
}
{
 const s=home([piece('stool',2,-2),piece('lodgeSettle',-2,2)])
 s.layout=L.initial(s)
 for(const type of ['stool','lodgeSettle']){
  const j=s.layout.findIndex(p=>p.type===type),after=reload(s)
  const preview=G.estimate(s,'rest',0,false,j)
  assert.equal(G.restBenefit(s,'rest',j).piece.type,type)
  assert(G.actAt(after,'rest',0,j))
  assert.deepEqual([after.hp-s.hp,after.stress-s.stress],[preview.hp,preview.stress])
  assert.equal(preview.hp,16+G.restEffect({type}).hp)
 }
 const bed=home([piece('astroBed'),piece('vineBed',-3,-3)])
 bed.turn=3;bed.layout=L.initial(bed)
 const high=bed.layout.findIndex(p=>p.type==='vineBed')
 assert(L.base(bed.site,bed.layout[high])>=2)
 assert.equal(G.restBenefit(bed,'sleep',high).piece.type,'astroBed','No ladder to the loft')
 bed.layout[high].z=2
 for(const type of ['astroBed','vineBed']){
  const j=bed.layout.findIndex(p=>p.type===type)
  assert.equal(G.restBenefit(bed,'sleep',j).piece.type,type)
 }
}
for(const type of 'bench stool campChair armchair vineChair canvasSeat canopyBench lodgeSettle lakeChair astroChair RFsofa RFegg RFrocker RFthrone RFswing massager hammock RFhammock RFcanopy bed vineBed astroBed'.split(' ')){
 const stat=G.restEffect({type})
 assert(stat.hp>0&&stat.relief>0,type)
}
for(const type of [...L.craftTypes,...L.shapes,...L.ironTypes,'light','plant','chest','bucket'])assert(G.furnitureText({type}),type)
console.log('4-day fabric, save/load, supply goal, staged builds, sets, seats and beds OK')
