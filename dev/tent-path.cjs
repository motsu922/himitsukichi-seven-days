const assert=require('node:assert/strict')
const Game=require('../game'),Field=require('../field'),Layout=require('../layout'),Trail=require('../route')
const s=Game.start(0,Field.survey(0,210,0)),home=Layout.initial(s)[0]
const dist=([x,z],[a,b])=>Math.hypot(x-a,z-b)
function check(path,boxes){
 assert(path.length>=2)
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],n=Math.max(1,Math.ceil(dist(path[i],path[i-1])*40))
  for(let j=0;j<=n;j++){
   const a=x+(u-x)*j/n,b=z+(v-z)*j/n
   assert(Field.shore(s.map,s.site.x+a,s.site.z+b)>0)
   for(const {x,z,w,d} of boxes)assert(Math.abs(a-x)>w/2+.26||Math.abs(b-z)>d/2+.26)
  }
 }
}
for(const r of [0,1,2,3]){
 const p={...home,r}
 s.layout=[p]
 const start=Trail.idle(s),before=JSON.stringify(s)
 const {walk,left,right,back}=Trail.tent(s,p,start)
 let last=start
 for(const [path,x,z] of [[walk,0,1.98],[left,-1.46,1.95],[right,1.46,1.95],[back]]){
  assert.deepEqual(path[0],last)
  check(path,[{...p,w:3.125,d:3.125}])
  last=path.at(-1)
  if(path===back)assert.deepEqual(last,start)
  else{
   const [dx,dz]=Layout.rotate(x,z,r)
   assert(dist(last,[p.x+dx,p.z+dz])<1e-7)
  }
 }
 assert.equal(JSON.stringify(s),before)
}
s.layout=[home];s.pit=true
const stock=[{x:2,z:2.125,w:1.6,d:1.5}],trees=[[.2,1.23]]
const blocked=Trail.tent(s,home,Trail.idle(s),trees,stock)
const boxes=[{...home,w:3.125,d:3.125},{x:-1.5,z:2.25,w:1.7,d:1.7},{x:.2,z:1.23,w:.30,d:.30},...stock]
for(const path of Object.values(blocked))check(path,boxes)
for(const [path,x] of [[blocked.left,-1.46],[blocked.right,1.46]])assert(dist(path.at(-1),[x,1.2])<.7)

// Gathering uses the current bank even after a boat trip. A sealed patch
// must not trigger the long-trip fallback that ignores camp obstacles.
const node={x:-400,z:10},box={x:-400,z:5,w:2,d:1}
const path=Trail.pick(s,[-400,0],node,[[-400,2]],[box])
assert(path.length>2)
check(path,[box,{x:-400,z:2,w:.30,d:.30}])
assert(Math.abs(dist(path.at(-1),[node.x,node.z])-.75)<1e-7)
const enclosure=[[-2,0,1,5],[2,0,1,5],[0,-2,5,1],[0,2,5,1]].map(([a,b,w,d])=>({x:node.x+a,z:node.z+b,w,d}))
assert.equal(Trail.pick(s,[-400,0],node,[],enclosure),null)
assert.equal(Trail.pick(s,[0,4],home),null)
assert.equal(Trail.pick(s,[0,4],{x:Field.channel(0,0)-s.site.x,z:0}),null)
console.log('Tent rotations, blocked work spots and gathering paths OK')
