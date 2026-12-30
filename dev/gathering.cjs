// node dev/gathering.cjs
const assert=require('node:assert/strict')
const Field=require('../field.js'),Game=require('../game.js')
const Trail=require('../route.js'),Roads=require('../roads.js')
const maps=[0,1,2,3],kinds=['wood','stone','berry','roots','fish','hunt']
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' ≠ '+b)
function generate(seed){
 Field.configure(seed)
 return maps.map(m=>{
  const groups=Field.spotNodes(m)
  assert.equal(groups.length,6)
  assert.deepEqual(groups.map(g=>g[0]),Field.nodes(m))
  assert.equal(new Set(groups.flat().map(String)).size,18)
  for(const [k,group] of groups.entries()){
   assert.equal(group.length,3)
   for(const id of [1,2]){
    const [x,z]=group[id]
    if(k===4)near(x,Field.channel(m,z)-(m===1?24:0))
    else{
     assert(Field.shore(m,x,z)>=28)
     assert.equal(m===1?z>0:x>Field.channel(m,z),id===2)
    }
   }
  }
  Field.spotNodes(m)[3][2][0]=NaN
  assert.deepEqual(Field.spotNodes(m),groups)
  return groups
 })
}
const original=generate(0),seeded=generate(324916),other=generate(73199)
for(const m of maps)for(const k of kinds.keys())
 assert.notDeepEqual(seeded[m][k].slice(1),other[m][k].slice(1))
assert.deepEqual(generate(324916),seeded)
assert.deepEqual(generate(0),original)

function checkSite(m,x,z){
 const site=Field.survey(m,x,z),s=Game.start(m,site),start=Trail.idle(s)
 assert(!site.err)
 assert.deepEqual(Field.destinations(m,site),Field.nodes(m))
 const closest=Field.closestSpots(m,structuredClone(site))
 for(const [k,kind] of kinds.entries()){
  const op=k<2?kind:'get',i=k<2?1:k-2
  const expected=original[m][k].map(([x,z],id)=>({
   id,x,z,distance:Math.round(Math.hypot(x-site.x,z-site.z)),
   boat:m!==1&&k!==4&&site.west!==(x<Field.channel(m,z))
  }))
  assert.deepEqual(Field.options(m,site,k),expected)
  const best=expected.filter(p=>!p.boat).sort((a,b)=>a.distance-b.distance)[0]
  assert.equal(Field.choice(closest,k),best.id)
  assert.equal(closest.dist[k],best.distance)
  for(const {id,x,z,distance,boat} of expected){
   const dist=site.dist.slice()
   dist[k]=distance
   assert(Field.choose(m,site,k,id))
   assert.deepEqual(site.dist,dist)
   assert.deepEqual(Field.destinations(m,site)[k],[x,z])
   assert.equal(Game.needsBoat(s,op,i),boat)
   assert.equal(Game.needsBoat({...s,bag:[9]},op,i),false)
   const suffix=id?'@'+id:''
   assert.equal(Roads.key(s,op,i),(k<2?op:'get'+i)+suffix)
   if(!k)assert.equal(Roads.key(s,'bamboo',1),'bamboo'+suffix)
   const p=Trail.plan(s,kind,i,start).stops[0]
   assert.equal(p.kind,kind)
   assert.deepEqual(p.path[0],start)
   assert.deepEqual(p.path.at(-1),[p.x,p.z])
   near(Math.hypot(p.x-p.faceX,p.z-p.faceZ),.85)
   near(p.faceZ+site.z,z)
   if(k===4){
    near(Field.waterInfo(m,site.x+p.faceX,z)[0],-.2)
    near(Field.waterInfo(m,site.x+p.x,z)[0],.65)
   }else near(p.faceX+site.x,x)
   const banks=p.path.map(([a,b])=>site.x+a<Field.channel(m,site.z+b))
   assert.equal(banks.filter((v,j)=>j&&v!==banks[j-1]).length,+boat)
  }
 }
 for(const [op,i,key] of [['fetch',0,'fetch0'],['forage',7,'forage7'],['worms',0,'worms'],['drift',0,'drift']])
  assert.equal(Roads.key(s,op,i),key)
 const before=structuredClone(site)
 for(const [k,id] of [[-1,0],[6,0],[1.1,1],[1,3],[0,-1],[0,'1']])assert(!Field.choose(m,site,k,id))
 assert.deepEqual(site,before)
}
for(const args of [[0,-452,-300],[0,470,430],[1,425,-260],[1,-127,400],
                   [2,-455,454],[2,295,-241],[3,245,-90],[3,-447,310]])checkSite(...args)

// Traffic, costs, endurance and drawn roads belong to each visited destination.
{
 const s=Game.start(0,Field.survey(0,470,430))
 s.eventSeed=1;s.wood=3000
 s.stones.push(...Array(400).fill(0));s.stone=s.stones.length
 const choose=id=>Field.choose(0,s.site,0,id)
 const build=level=>{
  const wood=s.wood,stone=s.stone,k=Roads.key(s,'wood',1)
  // A path needs several trips first; pretend the camper kept walking there.
  if(level===1){assert(!Roads.build(s,'wood',1,1)||s.traffic[k]>=Roads.visits);s.traffic[k]=Math.max(s.traffic[k],Roads.visits)}
  assert(Roads.build(s,'wood',1,level))
  assert.equal(wood-s.wood,Roads.cost(s.site.dist[0],level))
  assert.equal(stone-s.stone,Roads.stones(s.site.dist[0],level))
 }
 choose(1)
 assert(!Game.act(s,'wood',1))
 s.bag.push(9)
 assert(Game.act(s,'wood',1))
 assert.deepEqual(s.traffic,{'wood@1':1})
 build(1);build(2)
 const lines=structuredClone(Roads.segments(s))
 assert(lines.length&&lines.every(line=>line.level===2))
 const stop=Trail.plan(s,'wood',1,Trail.idle(s)).stops[0]
 assert.deepEqual(lines.at(-1).points.at(-1),[stop.x,stop.z])
 choose(2)
 assert.equal(Roads.level(s,'wood',1),0)
 assert(!Roads.build(s,'wood',1,1))
 assert.deepEqual(Roads.segments(s),lines)
 assert(Game.act(s,'wood',1))
 assert.deepEqual(s.traffic,{'wood@1':Roads.visits,'wood@2':1})
 build(1)
 assert.equal(Roads.level(s,'wood',1),1)
 choose(0)
 assert.equal(Roads.level(s,'wood',1),0)
 choose(1)
 assert.equal(Roads.level(s,'wood',1),2)
 assert.deepEqual(Roads.segments(s).filter(line=>line.level===2),lines)
 const unpaved=structuredClone(s)
 delete unpaved.roads['wood@1']
 for(const t of [s,unpaved])assert(Game.act(t,'wood',1))
 assert(s.hp>unpaved.hp)
}

// A detour shares the outing's clock and grants one practice award per patch.
for(const m of maps){
 const s=Game.start(m),plot={}
 s.turn=13;s.skills={5:90};s.queue=[['wood',1]]
 const before=structuredClone(s)
 for(const id of [-1,1,3,6,19,26,42,8.5,'7'])assert(!Game.pickAlong(s,id,'A',plot))
 assert(!Game.pickAlong(s,7,'',plot))
 assert(!Game.pickAlong({...s,end:'lost'},7,'A',plot))
 assert.deepEqual(s,before)
 assert.deepEqual(plot,{})
 assert(Game.pickAlong(s,34,'A',plot))
 assert.equal(s.food[34],1)
 assert.equal(s.skills[5],100)
 assert.deepEqual(s.fresh[34],[13+[5,3,8,3][m]])
 assert.deepEqual(plot.picked,{A:29})
 assert(!s.picked)
 const picked=structuredClone(s)
 assert(!Game.pickAlong(s,34,'A',plot))
 assert(!Game.pickAlong(s,10,'A',plot))
 assert.deepEqual(s,picked)
 s.layout=[{type:'chest'}]
 s.fresh[10]=[17,26];s.food[10]=2
 assert(Game.pickAlong(s,10,'B'))
 assert.deepEqual(s.fresh[10],[17,20,26])
 assert.equal(s.food[10],3)
 assert.equal(s.skills[5],110)
 for(const id of [0,2,13,14,17,36,41]){
  assert(Game.pickAlong(s,id,'C'+id))
  assert.equal(s.food[id],1)
  assert.equal(s.fresh[id],undefined)
 }
 for(const k of ['turn','hp','full','stress','hydration','queue','eventSeed','traffic'])
  assert.deepEqual(s[k],before[k])
 s.turn=28
 assert(!Game.pickAlong(s,34,'A',plot))
 s.turn++
 assert(Game.pickAlong(s,34,'A',plot))
 assert.equal(plot.picked.A,45)
 s.skills[5]=900
 assert(Game.pickAlong(s,27,'D'))
 assert.equal(s.skills[5],900)
 assert.equal(s.food[27],2)
 assert.deepEqual(s.fresh[27],[39,39])
}
console.log('Gathering OK: 4 regions, 144 paths, independent roads, detour XP and freshness')
