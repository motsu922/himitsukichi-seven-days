const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const sources=['rare-furniture','extra-appliances','salvage','skills','camp-clock','health','game','field','stones','layout','visit-code','stone-furniture']
const src=sources.map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n')
const {Game,Field,Layout,Stones,StoneFurniture,VisitCode}=vm.runInThisContext(src+';({Game,Field,Layout,Stones,StoneFurniture,VisitCode})')
const templates=StoneFurniture.templates
const requirements=[1,2,1,2,3,4,2,3,4]
function check(plan,inv,index){
 const {name,role,blocks,missing}=plan
 assert(name&&name.length<=16&&Object.hasOwn(Game.roles,role))
 const ids=new Set(),voxels=new Set(),supported=new Set()
 for(const block of blocks){
  const [x,y,z,m,id,r]=block,[w,h,d]=Stones.size(block)
  assert([x,y,z].every(n=>Number.isInteger(n)&&n>=0))
  assert(x+w<=10&&y+h<=10&&z+d<=10)
  if(m){
   assert(!ids.has(id)&&Number.isInteger(r)&&r>=0&&r<4)
   ids.add(id)
   if(!missing)assert(inv.includes(id))
  }
  for(let u=x;u<x+w;u++)for(let v=y;v<y+h;v++)for(let k=z;k<z+d;k++){
   const key=u+v*16+k*256
   assert(!voxels.has(key),'Overlapping pieces in '+name)
   voxels.add(key)
   if(v===0)supported.add(key)
  }
 }
 // A panel can span two legs, but no group can float above its supports.
 for(const key of supported)for(const step of [-1,1,-256,256,16]){
  if(voxels.has(key+step))supported.add(key+step)
 }
 assert.equal(supported.size,voxels.size,'Floating part in '+name)
 for(const b of blocks)if(b[3]&&b[1]>0){
  const [w,,d]=Stones.size(b)
  let contact=false
  for(let x=b[0];x<b[0]+w;x++)for(let z=b[2];z<b[2]+d;z++)
   contact||=voxels.has(x+16*(b[1]-1)+256*z)
  assert(contact,'Stone has no support in '+name)
 }
 assert.equal(ids.size,requirements[index])
 assert.equal(missing,ids.size>inv.length?'自然石 あと'+(ids.size-inv.length)+'個':'')
}
// Every ordered combination, including four different specimens of the same shape.
for(let n=0;n<6**4;n++){
 const ids=Object.freeze(Array.from({length:4},(_,i)=>1+6*i+Math.floor(n/6**i)%6))
 templates(ids).forEach((plan,i)=>check(plan,ids,i))
}
for(let n=0;n<4;n++){
 const ids=[1,2,3,4].slice(0,n)
 templates(ids).forEach((plan,i)=>check(plan,ids,i))
}
assert(templates([1,1])[1].missing)
async function placement(){
 const state=Game.start(0,Field.survey(0,210,0))
 Object.assign(state,{wood:11,lumber:50,woodVersion:2,stone:4,stones:[1,2,3,4]})
 const plans=templates(state.stones)
 assert.equal(plans.length,9)
 assert.equal(new Set(plans.map(p=>p.role)).size,9)
 assert.deepEqual(Layout.cost(plans[0].blocks),{wood:2,stone:1,iron:0})
 for(const [i,{name,role,blocks}] of plans.entries()){
  const piece={type:'custom',title:name,role,blocks,x:3,z:3,r:i%4}
  const {wood:lumber,...left}=Layout.stock(state,[piece],true)
  assert.equal(left.stone,state.stone-requirements[i])
  assert(lumber>=0&&lumber<state.lumber)
  assert.equal(lumber,state.lumber-Layout.cost(blocks,state).wood)
  const camp={...state,...left,lumber,layout:[piece]}
  assert.equal(camp.wood,11)
  const restored=Layout.stock(camp,[])
  assert.equal(restored.wood,state.lumber)
  assert.deepEqual(restored.stones.sort(),state.stones)
  const guest=await VisitCode.decode(await VisitCode.encode(camp))
  assert.equal(guest.layout[0].role,role)
  assert.deepEqual(guest.layout[0].blocks,blocks)
 }
 console.log('Stone furniture OK: 9 plans × 1296 inventories, shortages, refunds and visitor round trips')
}
placement().catch(error=>{console.error(error);process.exitCode=1})
