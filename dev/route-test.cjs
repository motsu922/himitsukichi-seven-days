const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const Game=require('../game.js')
const source=['stones','layout','field','resources','cave','route'].map(f=>fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8')).join('\n')
const {Field,Trail,Layout}=vm.runInNewContext(source+';({Field,Trail,Layout})',{Game})
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`)
function sample(points,visit){
 for(let j=1;j<points.length;j++){
  const [x,z]=points[j-1],[u,v]=points[j]
  const count=Math.ceil(Math.hypot(x-u,z-v)*4)
  for(let n=0;n<count;n++)visit(x+(u-x)*n/count,z+(v-z)*n/count,j)
 }
}
let trips=0
for(const [map,x,z] of [[0,-452,-300],[0,470,430],[1,425,-260],[1,-127,400],[2,-455,454],[2,295,-241],[3,245,-90],[3,-447,310]]){
 const site=Field.survey(map,x,z),s=Game.start(map,site),nodes=Field.nodes(map)
 assert.equal(site.err,'')
 const start=[-.41,1.89]
 for(const action of ['berry','roots','wood','stone','bamboo','hunt','fish','mixed','river','pond']){
  if(map===1&&action==='river')continue
  const i=+(action==='pond'),k=action==='river'||action==='pond'?'fetch':action
  const before=JSON.stringify(s)
  const {stops}=Trail.plan(s,k,i,start)
  assert.equal(JSON.stringify(s),before)
  assert.equal(stops.map(p=>p.kind).join(','),k==='mixed'?'wood,stone':k)
  let last=start
  for(const p of stops){
   const {path,kind}=p
   assert(path.length>=2)
   close(path[0][0],last[0]);close(path[0][1],last[1])
   close(path.at(-1)[0],p.x);close(path.at(-1)[1],p.z)
   close(Math.hypot(p.x-p.faceX,p.z-p.faceZ),.85)
   const u=x+p.faceX,v=z+p.faceZ
   if(kind==='fish'||kind==='fetch'){
    const source=kind==='fish'?0:i
    close(Field.waterInfo(map,u,v)[source],-.2)
    close(Field.waterInfo(map,x+p.x,z+p.z)[source],.65)
    if(kind==='fish')close(v,nodes[4][1])
   }else if(kind==='bamboo')assert(Math.hypot(u-nodes[0][0],v-nodes[0][1])<10)
   else{
    const [a,b]=nodes[['wood','stone','berry','roots','fish','hunt'].indexOf(kind)]
    close(u,a);close(v,b)
   }
   const side=([a,b])=>Math.sign(x+a-Field.channel(map,z+b))
   const wet=new Set()
   sample(path,(a,b,j)=>{
    assert(Math.abs(x+a)<=500&&Math.abs(z+b)<=500)
    const [river,pond]=Field.waterInfo(map,x+a,z+b)
    assert(pond>0)
    if(river<0)wet.add(j)
   })
   assert.equal(wet.size,side(last)===side(path.at(-1))?0:1)
   for(const j of wet)assert(Math.hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1])<85)
   last=[p.x,p.z]
  }
  trips++
 }
}
// A direct path to the woods would run through the shelter, loft and a player-built wall.
const s=Game.start(0,Field.survey(0,380,148))
s.built=[0];s.pit=true
s.pieces=[{k:'bamboo',dir:1,x:-7,z:-6,y:1}]
const trees=[[-10,-10]]
const route=Trail.plan(s,'wood',0,[0,2],trees).stops[0].path
assert(route.length>2)
sample(route,(x,z)=>{
 for(const [a,b,w,d] of [[.75,-.75,4.5,4],[-1.5,2.25,1.7,1.7],[-3.375,-3.375,3.25,3.25],[-7,-6,.125,1.5]]){
  assert(Math.abs(x-a)>w/2+.15||Math.abs(z-b)>d/2+.15)
 }
 assert(Math.hypot(x+10,z+10)>.4)
})
const closed=Game.start(0,Field.survey(0,210,0))
closed.pieces=[[0,1.25,0],[0,2.75,0],[-.75,2,1],[.75,2,1]].map(([x,z,dir])=>({x,y:1,z,dir,k:'bamboo'}))
const [px,pz]=Trail.idle(closed)
assert(Math.abs(px)>1.0||Math.abs(pz-2)>1.0)
console.log(`Walking routes OK (${trips} journeys, four regions and camp obstacles)`)

function bedtime(state,type,extra=[]){
 const start=Trail.idle(state),before=JSON.stringify(state),result=Trail.bedtime(state,start,extra)
 const {bed,path,x,z,faceX,faceZ}=result
 assert.equal(JSON.stringify(state),before)
 assert.equal(bed.type,type)
 assert([0,1,2,3].includes(bed.r))
 close(faceX,bed.x);close(faceZ,bed.z)
 close(path[0][0],start[0]);close(path[0][1],start[1])
 close(path.at(-1)[0],x);close(path.at(-1)[1],z)
 const layout=Layout.initial(state)
 const boxes=layout.map(item=>{
  const piece=Layout.absolute(layout,item),[w,d]=Layout.dimensions(piece)
  return {x:piece.x,z:piece.z,w,d}
 }).concat(extra)
 const check=(x,z,w,d)=>{
  assert(Field.shore(state.map,state.site.x+x,state.site.z+z)>0)
  for(const o of boxes)assert(Math.abs(x-o.x)>o.w/2+w||Math.abs(z-o.z)>o.d/2+d)
 }
 sample(path,(x,z)=>check(x,z,.26,.26))
 check(x,z,.26,.26)
 if(type==='ground'){
  const w=bed.r%2?1:.5,d=bed.r%2?.5:1
  check(bed.x,bed.z,w,d)
  for(const a of [-w,w])for(const b of [-d,d])assert(Field.shore(state.map,state.site.x+bed.x+a,state.site.z+bed.z+b)>0)
 }
 return result
}
// A rotated entrance is independent of the orientation of the mat inside.
for(const r of [0,1,2,3])for(const folding of [true,false]){
 const state=Game.start(0,Field.survey(0,210,0))
 if(!folding)state.built=[0]
 const home={type:'shelter',x:1,z:-1,r}
 state.layout=[home]
 const [dx,dz]=Layout.rotate(0,(folding?3.125:4)/2+.35,r)
 const tent=bedtime(state,'shelter')
 close(tent.x,home.x+dx);close(tent.z,home.z+dz)
 state.bag.push(1);state.usedBed=true
 state.layout.push({type:'bed',x:.25,z:-.25,r:2})
 const mat=bedtime(state,'bed'),[u,v]=Layout.rotate(.25,-.25,r)
 close(mat.x,tent.x);close(mat.z,tent.z)
 close(mat.bed.x,home.x+u);close(mat.bed.z,home.z+v)
 assert.equal(mat.bed.r,(r+2)%4)
}
const camp=Game.start(0,Field.survey(0,87,0))
camp.usedBed=true;camp.bag.push(1)
camp.layout=[{type:'bed',x:4,z:0,r:3,detached:true}]
const solo=bedtime(camp,'bed')
assert(solo.x>solo.bed.x+1.25)
const loft={...camp,site:Field.survey(0,380,148),layout:[{type:'bed',x:-3.25,z:-3.25,r:0,detached:true}]}
bedtime(loft,'shelter')
loft.ladder=true
const raised=bedtime(loft,'bed')
close(raised.x,-3.25);close(raised.z,-1.4)
sample(raised.path,(x,z)=>assert(Math.abs(x+3.375)>1.89||Math.abs(z+3.375)>1.89))
camp.usedBed=false
const blocks=Array.from({length:32},(_,i)=>[i%4,0,Math.floor(i/4),0])
const cot={type:'custom',role:'bed',title:'寝台',blocks,x:4,z:0,r:0}
camp.layout=[cot]
const handBuilt=bedtime(camp,'custom')
assert(handBuilt.z>cot.z+1)
// Wall off every side. Use the tent if available, otherwise find dry ground
// with space for the whole body clear of the fire, furnishings and stockpiles.
camp.layout.push(...[[4,-1.25,0],[4,1.25,0],[3,0,1],[5,0,1]].map(([x,z,r])=>({type:'wall',x,z,r})))
bedtime(camp,'shelter')
camp.tentAt=-1;camp.pit=true
bedtime(camp,'ground')
camp.layout=[{...cot,blocks:blocks.slice(0,4)},{type:'table',x:0,z:0,r:2}]
bedtime(camp,'ground',[{x:1.8,z:2,w:1.6,d:1.45}])
console.log('Bedtime routes OK (rotated tents, shelters, mats, detached/custom beds and open ground)')

function refuge(state,type,extra=[]){
 const start=Trail.idle(state),before=JSON.stringify(state),trip=Trail.refuge(state,start,extra)
 assert.equal(JSON.stringify(state),before)
 assert.equal(trip?.cover.type,type)
 const {x,z,path,cover,yaw}=trip
 assert(Number.isFinite(yaw))
 close(path[0][0],start[0]);close(path[0][1],start[1])
 close(path.at(-1)[0],x);close(path.at(-1)[1],z)
 const layout=Layout.initial(state)
 for(const item of layout){
  if(['shelter','roof','tarp','deck'].includes(item.type))continue
  const p=Layout.absolute(layout,item),[w,d]=Layout.dimensions(p)
  const clear=(a,b)=>assert(Math.abs(a-p.x)>w/2+.26||Math.abs(b-p.z)>d/2+.26)
  sample(path,clear);clear(x,z)
 }
 if(type==='shelter'){
  const [u,v]=Layout.rotate(x-cover.x,z-cover.z,-cover.r)
  assert(Math.abs(u)<1.25&&v>0&&v<(cover.folding?1.56:2))
  close(yaw,-cover.r*Math.PI/2)
  assert(path.some(([x,z])=>{
   const [a,b]=Layout.rotate(x-cover.x,z-cover.z,-cover.r)
   return Math.abs(a)<.5&&Math.abs(b-(cover.folding?1.5625:2)-.35)<1e-7
  }))
 }else assert(Math.max(Math.abs(x-cover.x),Math.abs(z-cover.z))<(type==='tarp'?1.7:.7))
 return trip
}
for(const r of [0,1,2,3])for(const folding of [true,false]){
 const state=Game.start(0,Field.survey(0,210,0))
 if(!folding)state.built=[0]
 state.layout=[{type:'shelter',x:1,z:-1,r}]
 refuge(state,'shelter')
 state.bag.push(1);state.usedBed=true
 for(const angle of [0,1]){
  state.layout[1]={type:'bed',x:0,z:0,r:angle}
  refuge(state,'shelter')
 }
}
const rain=Game.start(0,Field.survey(0,210,0))
const canopy={type:'roof',x:3.25,z:2.25,r:1}
rain.layout=[canopy]
refuge(rain,'roof',[{x:0,z:1.18,w:1.4,d:.5}])
rain.tentAt=-1
rain.layout.push({type:'table',x:canopy.x,z:canopy.z-.75,r:0})
// The main camp's tank (Dec 30), standing out of the way at the back.
rain.layout.push({type:'tank',x:-5,z:-5,r:0})
refuge(rain,'roof')
rain.layout[1].z=canopy.z
assert.equal(Trail.refuge(rain),null)
rain.layout[1]={...canopy,type:'deck',x:canopy.x+1}
assert(refuge(rain,'roof').x>canopy.x)
rain.layout[1].x=canopy.x
assert.notEqual(Trail.bedtime(rain).bed.x,canopy.x)
rain.turn=5
assert(Game.weather(rain).rain>0)
const sheltered=Trail.bedtime(rain)
close(sheltered.bed.x,canopy.x);close(sheltered.bed.z,canopy.z)
const large={type:'tarp',x:-3.5,z:2.25,r:3}
rain.layout.push(large,{...large,type:'table',r:0},{...large,type:'campChair',z:large.z+1})
const seat=refuge(rain,'tarp')
const dryBed=Trail.bedtime(rain)
assert.equal(dryBed.bed.type,'ground')
assert(Math.abs(dryBed.bed.x-large.x)<=1&&Math.abs(dryBed.bed.z-large.z)<=1.5)
assert(dryBed.bed.z<large.z-1.25)
for(const route of [seat,dryBed])sample(route.path,(x,z)=>{
 for(const a of [-1.92,1.92])for(const b of [-1.92,1.92])
  assert(Math.max(Math.abs(x-large.x-a),Math.abs(z-large.z-b))>.31)
})
rain.layout=[]
assert.equal(Trail.refuge(rain),null)
console.log('Rain cover OK (front entrances, furniture clearance, reachable tarps and rainy nights)')

// A freestanding cottage can be crossed only through the front opening,
// regardless of which side of the camp the player draws it on.
function doorway(house,trip){
 const {x,z,r,cw,cd}=house,side=cw/2-.31,back=.31-cd/2,front=cd/2-.64
 const points=trip.path.map(([a,b])=>Layout.rotate(a-x,b-z,-r))
 let crossed=false
 sample(points,(u,v)=>{
  if(Math.abs(v-back)<.38)assert(Math.abs(u)>side+.38)
  if(v>=back-.38&&v<=front+.38)assert(Math.abs(Math.abs(u)-side)>.38)
  if(Math.abs(v-front)<.38&&Math.abs(u)<side){
   assert(Math.abs(u)<.42)
   crossed=true
  }
 })
 assert(crossed)
 close(trip.path.at(-1)[0],trip.x);close(trip.path.at(-1)[1],trip.z)
}
for(const r of [0,1,2,3])for(const [cw,cd] of [[4,4],[8,6],[14,14]]){
 const state=Game.start(0,Field.survey(0,210,0))
 state.tentAt=-1
 const house={type:'cottage',x:0,z:0,r,cw,cd}
 state.layout=[house]
 const before=JSON.stringify(state),start=Layout.rotate(0,-cd/2-1,r)
 const seat=Trail.refuge(state,start),night=Trail.bedtime(state,start)
 assert.equal(JSON.stringify(state),before)
 assert.equal(seat.cover.type,'cottage')
 close(seat.yaw,-r*Math.PI/2)
 assert.equal(night.bed.type,'cottage')
 assert.equal(night.bed.cover.r,r)
 close(night.faceX,night.bed.x);close(night.faceZ,night.bed.z)
 doorway(house,seat);doorway(house,night)
 const onward=Trail.bedtime(state,[seat.x,seat.z])
 assert.equal(onward.bed.type,'cottage')
 sample(onward.path,(x,z)=>{
  const [a,b]=Layout.rotate(x,z,-r)
  assert(Math.abs(a)<cw/2-.43&&b>.43-cd/2&&b<cd/2-.76)
 })
}
const lodge=Game.start(0,Field.survey(0,210,0)),behind=[2,-6]
const house={type:'cottage',x:2,z:-1,r:0,cw:6,cd:6}
const table={type:'table',x:2,z:-1,r:0}
lodge.layout=[{type:'shelter',x:-4,z:0,r:0},house,table]
const shelteredBed=Trail.bedtime(lodge,behind),mat=shelteredBed.bed
assert.equal(mat.type,'cottage')
assert(Math.abs(mat.x-table.x)>.75+(mat.r%2?1:.5)||Math.abs(mat.z-table.z)>.5+(mat.r%2?.5:1))
doorway(house,shelteredBed)
doorway(house,Trail.approach(lodge,behind,table))
doorway(house,Trail.refuge(lodge,behind))
// When the front is sealed, try a different cottage, then the tent.
const barrier=[{x:2,z:1.36,w:2,d:.45}]
const alternative={type:'cottage',x:-4,z:-4.5,r:1,cw:4,cd:4}
lodge.layout.push(alternative)
assert.equal(Trail.refuge(lodge,behind,barrier).cover.x,alternative.x)
assert.equal(Trail.bedtime(lodge,behind,barrier).bed.cover.x,alternative.x)
lodge.layout.pop()
assert.equal(Trail.refuge(lodge,behind,barrier).cover.type,'shelter')
assert.equal(Trail.bedtime(lodge,behind,barrier).bed.type,'shelter')
lodge.layout[2]={...cot,x:2,z:-1}
const handmade=Trail.bedtime(lodge,behind)
assert.equal(handmade.bed.type,'custom')
assert.equal(handmade.bed.cover.type,'cottage')
doorway(house,handmade)
lodge.usedBed=true;lodge.bag.push(1)
lodge.layout.push({type:'bed',x:0,z:0,r:0})
assert.equal(Trail.bedtime(lodge,behind).bed.type,'bed')
lodge.layout.splice(2,2,{type:'bed',x:2,z:-1,r:0,detached:true})
const inside=Trail.bedtime(lodge,behind)
assert.equal(inside.bed.type,'bed')
assert.equal(inside.bed.cover.type,'cottage')
doorway(house,inside)
console.log('Cottage routes OK (all rotations, interior furniture, blocked doors and bedtime priority)')

// Reach chairs from the kitchen, even if the gap between a chair and its
// table is too small to walk through. No furniture must still allow eating.
for(const r of [0,1,2,3]){
 const s=Game.start(0,Field.survey(0,210,0))
 s.tentAt=-1
 const from=[-2.8,1.4]
 assert.equal(Trail.dining(s,from),null)
 const [x,z]=Layout.rotate(0,1.225,r)
 s.layout=[{type:'bench',x:0,z:0,r},{type:'table',x,z,r}]
 const before=JSON.stringify(s)
 const result=Trail.dining(s,from)
 assert.equal(result.seat.type,'bench')
 assert.equal(result.seatHeight,Game.furnitureHeight.bench)
 close(result.path[0][0],from[0]);close(result.path[0][1],from[1])
 const [u,v]=Layout.rotate(0,1,r)
 close(result.faceX-result.x,u);close(result.faceZ-result.z,v)
 assert.equal(JSON.stringify(s),before)
 s.layout.shift()
 const standing=Trail.dining(s,from)
 assert(standing.path.length&&!standing.seat)
}
console.log('Dining routes OK (four rotations, side approaches, table and standing)')
