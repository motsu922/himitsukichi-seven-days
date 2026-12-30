'use strict'
const assert=require('node:assert/strict')
const Game=require('../game'),Layout=require('../layout'),StoneFurniture=require('../stone-furniture')
const camp=()=>Object.assign(Game.start(0),{woodVersion:2,lumber:50,wood:11,weave:5,plantRope:6,staves:3})
const item=(type,x=3,z=3,extra={})=>({type,x,z,r:0,...extra})
const custom=blocks=>item('custom',-3,3,{title:'作品',role:'chair',blocks})
function check(s,plan,expected){
 const before=structuredClone({s,plan}),minutes=expected.map(p=>Layout.assemblyMinutes(p))
 const actual=Layout.assembly(s,plan)
 assert.deepEqual(actual,{pieces:expected,minutes,total:minutes.reduce((a,b)=>a+b,0)})
 actual.pieces.forEach((p,i)=>assert.strictEqual(p,expected[i],'Use the placed piece in plan order'))
 assert.deepEqual({s,plan},before,'A time estimate must not spend or rewrite the save or plan')
 return actual
}
{
 const s=camp(),layout=Layout.initial(s),{pieces}=Layout.diningLesson(s,layout)
 s.lumber=0
 assert.deepEqual(check(s,layout.concat(pieces),pieces).minutes,[20,30])
 assert.equal(Layout.assembly(s,layout.concat(pieces)).total,50)
 assert.equal(Layout.assemblyMinutes(item('stool')),15)
 assert.equal(Layout.assemblyMinutes(item('sawBench')),60)
 assert.equal(Layout.assemblyMinutes(item('sauna')),180)
 const types=['bench','chest','light','plant','table',...Layout.shapes,...Object.keys(Layout.spa)]
 for(const type of types){
  const minutes=Layout.assemblyMinutes(item(type))
  assert(minutes>=15&&minutes<=180&&minutes%5===0,type)
  assert.equal(Layout.assemblyMinutes(item(type,2,3,{wear:100,mended:true,woodPaid:.25})),minutes)
 }
 const ignored=['shelter','cottage','wall','roof','tarp','deck','farm','tank','fire','logs','stump','stove','bed',...Layout.recovered]
 for(const type of ignored)assert.equal(Layout.assemblyMinutes(item(type)),0,type)
 const built=types.map(t=>item(t))
 check(s,ignored.map(t=>item(t)).concat(built),built)
 s.skills={4:900}
 assert.deepEqual(Layout.assembly(s,built).minutes,built.map(p=>Layout.assemblyMinutes(p)))
}
{
 const s=camp()
 s.skills={4:900}
 s.layout=[item('table',2,3,{woodPaid:5,wear:67,mended:true}),item('bench',4,2,{woodPaid:3})]
 const plan=structuredClone(Layout.initial(s)),original=plan.find(p=>p.type==='table')
 Object.assign(original,{x:-3,z:3.5,r:3,paint:'black'})
 check(s,plan,[])
 check(s,[],[])
 const first={...original,x:0},second={...original,x:3}
 const stool=item('stool'),extra=item('table')
 plan.push(first,item('tarp'),stool,second,item('RFsofa'),extra)
 const time=check(s,plan,[first,stool,second,extra])
 assert.equal(time.total,105)
 const left=Layout.stock(s,plan,true)
 assert.equal(left.wood,s.lumber-3*Layout.woodFor(extra,s)-Layout.woodFor(stool,s)-Layout.woodFor(item('tarp'),s))
 assert.deepEqual([original.woodPaid,original.wear,original.mended],[5,67,true])
 for(const copy of [first,second,extra]){
  assert.equal(copy.woodPaid,3.75)
  assert(!copy.wear&&!copy.mended)
 }
}
// Existing plans get their original invoices through Layout.initial, including
// saves made before wood was sold in bundles. A new placement has no invoice.
for(const version of [undefined,1,2]){
 const s=camp()
 s.woodVersion=version
 s.layout=[item('table'),custom([[0,0,0],[1,0,0],[2,0,0,1,2,0]])]
 const plan=structuredClone(Layout.initial(s))
 const table=plan.find(p=>p.type==='table'),chair=plan.find(p=>p.type==='custom')
 table.x-=1;table.r=1
 chair.title='改名';chair.role='shelf';chair.blocks.reverse()
 const cost=table.woodPaid
 check(s,plan,[])
 assert.equal(Layout.stock(s,plan).wood,s.lumber)
 const fresh=item('table')
 plan.splice(plan.indexOf(table),1,fresh)
 check(s,plan,[fresh])
 assert.equal(Layout.stock(s,plan).wood,s.lumber+cost-Layout.woodFor(fresh,s))
}
{
 const s=camp(),stone=custom([[0,0,0,1,2,0],[1,0,0,1,8,0]])
 s.stones=[2,8,14];s.stone=3
 assert.equal(Layout.woodFor(stone,s),0)
 assert(check(s,[stone],[stone]).total>0)
 const stored=Layout.stock(s,[stone],true)
 s.stones=stored.stones;s.stone=stored.stone;s.layout=[stone]
 const plan=structuredClone(Layout.initial(s)),piece=plan.find(p=>p.type==='custom')
 piece.r=2;piece.role='shelf';piece.title='棚';piece.blocks.reverse()
 check(s,plan,[])
 piece.blocks[0][0]=2
 check(s,plan,[piece])
 piece.blocks[0][0]=1;piece.blocks[0][4]=14
 check(s,plan,[piece])
 const left=Layout.stock(s,plan)
 assert.deepEqual(left.stones,[8])
 assert.equal(left.wood,s.lumber)
}
{
 const s=camp(),small=custom([[0,0,0],[1,0,0]])
 const large=custom(Array.from({length:50},(_,i)=>[i%5,Math.floor(i/25),Math.floor(i/5)%5,0]))
 assert(Layout.assemblyMinutes(large)>Layout.assemblyMinutes(small))
 small.woodPaid=Layout.woodFor(small,s)
 s.layout=[small]
 const changed=structuredClone(small)
 changed.blocks[1][0]=2
 check(s,[changed],[changed])
 for(const {name,role,blocks} of StoneFurniture.templates([1,2,3,4,5,6])){
  const p={...custom(blocks),title:name,role}
  assert(check(camp(),[p],[p]).total>0,name)
 }
}
console.log('Assembly times, starter dining pair, old invoices, copies, worn moves and stone-only edits passed')
