'use strict'
const assert=require('node:assert/strict')
const Game=require('../game'),Layout=require('../layout'),WoodCare=require('../wood-care')
const Maintenance=require('../maintenance'),Clock=require('../camp-clock')

const camp=()=>Object.assign(Game.start(0),{
 eventSeed:1,wood:17,lumber:20,water:3,weave:4,plantRope:5,staves:3,
 stone:2,stones:[13,14],serial:15,woodVersion:2,skills:{4:900},layout:[]
})
function furniture(type,wear=60){
 const p={type,x:3,z:3,r:1,wear}
 if(type==='custom')Object.assign(p,{title:'<unsafe>',role:'desk',paint:'black',
  blocks:[[0,0,0,1,2,0],[1,0,0],[2,0,0,1,8,0],[0,1,0],[1,1,0],[2,1,0]]})
 p.woodPaid=Layout.woodFor(p)
 return p
}
function broken(type){
 const s=camp()
 s.layout=[{...furniture(type,99),mended:true},{type:'tank',x:-5,z:-5,r:0}]
 s.turn=4
 assert.match(WoodCare.advance(s),/壊れた/)
 assert.equal(s.brokenFurniture.length,1)
 assert.equal(s.brokenFurniture[0].wear,100)
 assert.deepEqual(s.layout.map(p=>p.type),['tank'])
 return s
}
function perform(s,mode,minutes,cost,index=0){
 const original=structuredClone(s),q=Maintenance.quote(s,mode,index)
 assert(!q.error,q.error)
 assert.deepEqual(q.cost,cost)
 assert.deepEqual(q.missing,[])
 assert.equal(q.minutes,minutes)
 const result=Maintenance.run(s,mode,index)
 assert.deepEqual(s,original,'Working on a preview must not spend the original inventory')
 assert(!result.error,result.error)
 const {next}=result
 assert.equal(Clock.minutes(next)-Clock.minutes(s),minutes)
 for(const key of ['wood','lumber','water',...Layout.components]){
  assert.equal(next[key],s[key]-(cost[key]||0),mode+' '+key)
 }
 if(mode!=='scrap'){
  assert.deepEqual(next.stones,s.stones)
  assert.equal(next.stone,s.stone)
 }
 assert.equal(next.serial,s.serial)
 assert(!next.log.join().includes('<unsafe>'))
 return result
}
function blocked(s,mode,pattern,index=0){
 const before=structuredClone(s),q=Maintenance.quote(s,mode,index),r=Maintenance.run(s,mode,index)
 assert.match(q.error,pattern)
 assert.equal(r.error,q.error)
 assert(!r.next)
 assert.deepEqual(s,before)
 return q
}

// A worn piece is restored to 90 durability, even at wear 99, and can be cared for again.
for(const [type,wear,lumber] of [['table',60,1],['campChair',99,1],['light',85,.75],['custom',91,1]]){
 const s=camp(),old=furniture(type,wear)
 s.layout=[old]
 const before=Game.comfort(s).score
 const {next,piece}=perform(s,'care',15,{water:1,lumber})
 assert.deepEqual(piece,{...old,wear:10})
 assert.strictEqual(next.layout[0],piece)
 assert.equal(Game.comfort(next).score,before+6)
 assert(!WoodCare.mold(piece))
 piece.wear=80
 assert(WoodCare.mold(piece))
 assert(perform(JSON.parse(JSON.stringify(next)),'care',15,{water:1,lumber}).piece.wear===10)
}
{
 const s=camp()
 s.layout=[furniture('table',29)]
 blocked(s,'care',/不要/)
 s.layout[0].wear=60
 s.water=0;s.lumber=.75
 assert.deepEqual(blocked(s,'care',/材料不足/).missing,['water','lumber'])
 s.water=1;s.lumber=1;s.turn=3;s.clockMinutes=475;s.wood=0 // no morning firewood to spend
 const {next}=perform(s,'care',15,{water:1,lumber:1})
 assert.equal(next.turn,4)
 assert.equal(next.layout[0].wear,16,'The 15-minute job crosses one dry dawn')
}
// Replacement pays for fresh planks at the current DIY level and every binding.
assert.equal(Layout.assemblyMinutes({type:'table'}),30)
assert.equal(Layout.assemblyMinutes({type:'campChair'}),20)
perform(broken('table'),'rebuild',30,{lumber:3.75})
for(const [type,cost] of [['hammock',{lumber:10.25,plantRope:3}],['canopyBench',{lumber:11,plantRope:1,weave:2}],
 ['timberSink',{lumber:5,staves:1}],['vineChair',{lumber:5.75,weave:2}]]){
 const s=broken(type),old=s.brokenFurniture[0]
 assert(cost.lumber<old.woodPaid)
 assert.equal(Maintenance.quote({...s,skills:{}},'rebuild',0).cost.lumber,old.woodPaid)
 for(const [key,n] of Object.entries(cost)){
  assert.deepEqual(blocked({...s,[key]:n-.25},'rebuild',/材料不足/).missing,[key])
 }
 const {next,piece}=perform(s,'rebuild',Layout.assemblyMinutes(old),cost)
 assert.deepEqual(next.brokenFurniture,[])
 assert.deepEqual(piece,{type,x:3,z:3,r:1,woodPaid:cost.lumber})
 assert(next.layout.includes(piece))
 assert.equal(Layout.stock(next,Layout.initial(next)).wood,next.lumber)
 const scrap=perform(s,'scrap',0,{}).next
 assert.deepEqual(scrap.stones,s.stones)
 assert.deepEqual(scrap.brokenFurniture,[])
}
{
 const s=broken('custom'),old=s.brokenFurniture[0]
 const {next,piece}=perform(s,'rebuild',Layout.assemblyMinutes(old),{lumber:Layout.woodFor(old,s)})
 assert.deepEqual(piece.blocks,old.blocks)
 assert.equal(piece.paint,old.paint)
 assert.equal(piece.r,old.r)
 assert.deepEqual(Layout.stock(next,Layout.initial(next)).stones,[13,14])
 const scrap=perform(s,'scrap',0,{}).next
 assert.deepEqual(scrap.stones,[13,14,2,8])
 assert.equal(scrap.stone,4)
 blocked(scrap,'scrap',/対象/)
 blocked(next,'rebuild',/対象/)
 s.layout=[furniture('table',10)]
 blocked(s,'rebuild',/元の位置/)
}

// The editor commits a clone of the plan. Neither moving nor repainting
// should reset wear or replace historical payments with today's DIY price.
for(const type of ['table','custom','vineChair']){
 const s=camp(),old={...furniture(type,67),mended:true}
 s.layout=[old]
 const plan=structuredClone(Layout.initial(s)),item=plan.find(p=>p.type===type)
 Object.assign(item,{x:-3,z:3.5,r:2,paint:'white'})
 assert(!Layout.check(plan,item))
 const preview=Layout.stock(s,plan),left=Layout.stock(s,plan,true)
 assert.deepEqual(left,preview)
 assert.equal(left.wood,s.lumber)
 assert.deepEqual(left.stones,s.stones)
 for(const k of Layout.components)assert.equal(left[k],s[k])
 assert.deepEqual(item,{...old,x:-3,z:3.5,r:2,paint:'white'})
 const refund=Layout.stock(s,[])
 assert.equal(refund.wood,s.lumber+Math.floor(old.woodPaid*4*.33)/4)
 assert.deepEqual(refund.stones,type==='custom'?[13,14,2,8]:s.stones)
}
{
 const s=camp(),old={...furniture('table',75),mended:true}
 s.layout=[old]
 for(const [wear,refund] of [[0,5],[18,4],[25,3.75],[60,2],[99,0],[100,0]]){
  assert.equal(Layout.refund({...old,wear},s),refund)
 }
 const plan=[structuredClone(old),{...old,x:-3}]
 assert.equal(Layout.stock(s,plan,true).wood,s.lumber-3.75)
 assert.deepEqual(plan[0],old)
 assert.equal(plan[1].woodPaid,3.75)
 assert(!('wear' in plan[1])&&!('mended' in plan[1]))
}
{
 const s=camp()
 s.site={rise:1.5,terrace:{w:4,d:2,north:null,south:0}}
 s.brokenFurniture=[{...furniture('table',100),x:0,z:3}]
 assert.match(Maintenance.quote(s,'rebuild',0).error,/元の位置/)
 s.site.terrace.south=null
 assert(!Maintenance.quote(s,'rebuild',0).error)
}
console.log('Maintenance, DIY rebuilds, stone conservation, wear-aware refunds and reversible layout edits passed')
