'use strict'
// Exercise the same browser modules as the base farm and visit-code tests.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm')
const src=['rare-furniture','extra-appliances','salvage','camp-clock','health','cellar','game','skills','field','stones','layout','wood-care','player-name','farm','farm-model','visit-code','souvenirs'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n')
const {Game,Farm,FarmModel,Field,VisitCode,Souvenirs}=vm.runInThisContext(src+';({Game,Farm,FarmModel,Field,VisitCode,Souvenirs})')
const reload=s=>JSON.parse(JSON.stringify(s))
const crop=Farm.coffee,sow='sow:0:'+crop
function model(bed){
 const colors=new Set()
 let top=0
 const test=(v)=>{assert(v.every(Number.isFinite));top=Math.max(top,v[1])}
 const env={
  box(x,y,z){test([x,y,z])},
  tri(a,b,c,color){[a,b,c].forEach(test);colors.add(color)},
  rod(a,b,r,c,r2){[a,b].forEach(test);assert(r>0&&r2>0);colors.add(c)}
 }
 FarmModel(env,bed)
 return {top,colors}
}
async function main(){
 Field.configure(0)
 let s=Game.start(0,Field.survey(0,210,0))
 s.eventSeed=1;s.lastIncident=0;s.wood=8;s.raw=4;s.bag.push(Farm.hoe)
 s.fertilizer=1;s.food[0]=4
 assert(!Farm.ids.includes(crop))
 assert(Game.act(s,'farm','till'))
 assert(Farm.ids.includes(s.blessing))
 const legacy=reload(s)
 const tryJob=code=>Game.act(s,'farm',code)
 function refused(code){
  const before=structuredClone(s)
  assert.equal(tryJob(code),false)
  assert.deepEqual(s,before)
 }
 const bed=()=>Farm.beds(s)[0]
 s.traffic={wood:1,stone:1}
 refused(sow)
 s.traffic.wood=2;s.food[0]=3
 refused(sow)
 s.food[0]=4
 const seeds=structuredClone(s.seeds)
 assert(tryJob(sow))
 assert.deepEqual(s.seeds,seeds)
 assert.equal(s.food[0],0)
 assert.equal(bed().crop,crop)
 assert.equal(Farm.cropName(crop),'コーヒーノキ')
 assert.equal(Farm.cropName(2),Game.foods[2])
 refused(sow)
 refused('gift:'+crop)
 refused('harvest:0')
 Farm.grow(s,false)
 assert.equal(bed().growth,0)
 assert(tryJob('water:0'))
 assert.equal(s.raw,3)
 refused('water:0')
 Farm.grow(s,false)
 assert.equal(bed().growth,1)
 Farm.grow(s,true)
 assert.equal(bed().growth,2)
 const flowers=model(bed())
 assert(flowers.colors.has('#fff4d1'))
 s=reload(s)
 assert(tryJob('water:0'))
 // A private coffee plant must remain a valid invitation to an empty bed.
 const guest=await VisitCode.decode(await VisitCode.encode(s))
 assert.equal(Farm.beds(guest)[0].crop,0)
 assert.equal(Souvenirs.collect(s,guest,()=>.8),'')
 assert.equal(bed().crop,crop)
 assert.equal(bed().wet,true)
 Farm.grow(s,false)
 const ripe=model(bed())
 assert(ripe.colors.has('#be1929')&&ripe.top>flowers.top)
 const food=structuredClone(s.food)
 assert(tryJob('harvest:0'))
 assert.deepEqual(s.food,food)
 assert.equal(s.coffeeCherry,6)
 assert.equal(s.coffeeSeedling,1)
 assert.equal(bed().crop,0)
 refused('harvest:0')
 const batch=reload(s)
 assert(Game.act(batch,'cellar','coffeeDry'))
 assert.equal(batch.coffeeCherry,3)
 assert.equal(batch.coffeeSeedling,1)
 assert.equal(batch.cellar.coffee.stage,'dry')
 assert(!Game.act(batch,'cellar','coffeeDry'))
 assert.equal(batch.coffeeCherry,3)
 // One cutting survives reload, so no second barter is necessary.
 s=reload(s);s.traffic={}
 assert(tryJob(sow))
 assert.equal(s.coffeeSeedling,0)
 assert.equal(s.food[0],0)
 assert(tryJob('feed:0'))
 Farm.grow(s,true)
 assert.equal(bed().growth,2)
 Farm.grow(s,true)
 assert(tryJob('harvest:0'))
 assert.equal(s.coffeeCherry,15)
 assert.equal(s.coffeeSeedling,1)
 // Other beds and visits still carry their original crop, growth and water.
 s=legacy
 assert(tryJob('sow:0:'+s.blessing))
 Farm.grow(s,true)
 assert(tryJob('water:0'))
 const ordinary=Farm.beds(await VisitCode.decode(await VisitCode.encode(s)))[0]
 assert.deepEqual([ordinary.crop,ordinary.growth,ordinary.wet],[s.blessing,1,true])
 assert.equal(s.coffeeCherry,undefined)
 console.log('Coffee farm OK: barter, water, blossoms, cherries, cutting, fertilizer and existing visit links')
}
main().catch(e=>{console.error(e);process.exitCode=1})
