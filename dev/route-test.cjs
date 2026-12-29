const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const Game=require('../game.js')
const source=['stones','layout','field','resources','cave','route'].map(f=>fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8')).join('\n')
const {Field,Trail}=vm.runInNewContext(source+';({Field,Trail})',{Game})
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
