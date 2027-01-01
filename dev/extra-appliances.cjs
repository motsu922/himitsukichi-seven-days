const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const src=['rare-furniture','extra-appliances','salvage','skills','field','camp-clock','health','relax','kitchen-a','kitchen-b','kitchen-c','kitchen','game','layout','appliances']
 .map(f=>fs.readFileSync(require.resolve('../'+f+'.js'),'utf8')).join('\n')
const {Game,ExtraAppliances,Appliances,Salvage,RareFurniture}=vm.runInThisContext(src+';({Game,ExtraAppliances,Appliances,Salvage,RareFurniture})')
const types=Object.keys(ExtraAppliances.catalog)
assert.equal(types.length,15)
function model(type,active){
 const [,width,depth]=ExtraAppliances.catalog[type],shapes=[]
 const record=(shape,args)=>{
  assert(args.flat().every(n=>typeof n==='string'||Number.isFinite(n)),type)
  shapes.push([shape,...args])
 }
 const point=([x,y,z])=>assert(Math.abs(x)<=width/2+.001&&Math.abs(z)<=depth/2+.001&&y>=-.001,type+' '+[x,y,z])
 ExtraAppliances.draw({
  box(...args){
   const [x,y,z,w,h,d]=args
   assert(w>0&&h>0&&d>0)
   point([Math.abs(x)+w/2,y-h/2,Math.abs(z)+d/2]);record('box',args)
  },
  rod(...args){
   const [a,b,r]=args
   point(a);point(b);assert.notDeepEqual(a,b);assert(r>0);record('rod',args)
  },
  tri(...args){args.slice(0,3).forEach(point);record('tri',args)}
 },type,active)
 assert(shapes.length>=10,type)
 return shapes
}
function camp(type){
 const s=Game.start(0)
 s.layout=[{type,x:4,z:4,r:0},{type:'farm',x:-3,z:3,crop:19,growth:2,wet:type==='growLamp'}]
 Object.assign(s,{wattHours:480,hp:45,stress:70,wet:65,raw:3,water:2,hydration:55,full:40,scraps:1,compostWaste:2})
 if(type==='steamPot')s.layout.push({type:'slatCounter',x:-4,z:-4,r:0})
 s.food.fill(1);s.fresh={4:[3],5:[4]}
 return s
}
const effects={
 purifier:s=>s.raw===1&&s.water===4,iceShaver:s=>s.prepared[0].key==='iceShaver'&&!s.food[0]&&s.water===1,
 dehydrator:s=>s.fresh[5][0]===8,sealer:s=>s.fresh[4][0]===6,
 footBath:s=>s.hp===54&&s.raw===1,massager:s=>s.hp===59&&s.stress===46,
 dehumidifier:s=>s.wet===15&&s.raw===4,growLamp:s=>s.layout[1].growth===3&&!s.layout[1].wet,
 sprinkler:s=>s.layout[1].wet&&s.raw===2,wormBin:s=>s.fertilizer===1&&s.compostWaste===0,
 nutMill:s=>s.prepared[0].key==='nutMill'&&!s.food[0],steamPot:s=>s.prepared[0].id===3&&!s.wood&&!s.heat
}
for(const type of types){
 assert.notDeepEqual(model(type,false),model(type,true),type)
 const s=camp(type),code=type==='steamPot'?'steamPot:3':type
 assert(Appliances.has(type)&&Appliances.name(code))
 for(const failed of [{...s,layout:[]},{...s,wattHours:0}]){
  const before=structuredClone(failed)
  assert(!Game.act(failed,'device',code))
  assert.deepEqual(failed,before)
 }
 assert.equal(Appliances.reason(s,code),'',type)
 assert(Game.act(s,'device',code),type)
 assert(s.wattHours<480&&s.deviceAt[type]===s.turn)
 assert(effects[type]?effects[type](s):s.stress<70,type)
 assert(!Game.act(s,'device',code))
 if(['iceShaver','nutMill','steamPot'].includes(type)){
  const [{id,gain,cookedAt}]=s.prepared,power=s.wattHours
  assert.equal(Kitchen.skill(s,type==='steamPot'?3:type).xp,1)
  assert.equal(cookedAt,CampClock.minutes(s))
  assert.deepEqual([s.full,s.hydration,s.meals.length,Game.dirty(s)],[40,55,0,1])
  assert(Game.act(s,'eat',id))
  const amount=type==='iceShaver'?17:type==='nutMill'?21:gain
  assert.deepEqual([s.full,s.hydration,s.wattHours,s.prepared.length,Game.dirty(s)],
   [40+amount,type==='iceShaver'?81:55,power,0,2])
 }
}
for(const [k,[label]] of Object.entries(RareFurniture.use||{}))assert.equal(Appliances.name(k),label)
const nearlyFull=camp('purifier')
nearlyFull.water=19
assert(Game.act(nearlyFull,'device','purifier'))
assert.equal(nearlyFull.water,20);assert.equal(nearlyFull.raw,2)
for(const k of types)assert.deepEqual(Salvage.catalog[k],ExtraAppliances.catalog[k],k)
console.log('15 appliances, active and idle models, power requirements, cooldowns, consumables and farm effects OK')
