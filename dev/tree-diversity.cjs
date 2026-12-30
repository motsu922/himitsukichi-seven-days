'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const Forest=require('../trees'),Game=require('../game'),Field=require('../field'),Resources=require('../resources')
const previous=[
 ['maple','beech','oak','beech','wingnut','whitepine'],
 ['alexandra','fig','laurel','eucalyptus','fig','alexandra'],
 ['downy','scots','downy','scots','spruce','scots'],
 ['buriti','arapari','cecropia','tauari','cecropia','tauari']
]
const locales={}
vm.runInNewContext(fs.readFileSync(require.resolve('../tree-locale.js'),'utf8'),{YaeiLocale:{rows:r=>Object.assign(locales,r)}})
assert.equal(new Set(Forest.catalog.map(item=>item.id)).size,Forest.catalog.length)
function draw(s,v,detail,cut=0,distant=false){
 let top=0,triangles=0
 const colors=new Set()
 function check(points,color,n){
  for(const p of points){
   assert.equal(p.length,3)
   assert(p.every(Number.isFinite))
   top=Math.max(top,p[1])
  }
  colors.add(color)
  triangles+=n
 }
 const rod=(a,b,r,c,d=r,n=6)=>{
  assert(r>0&&d>=0)
  check([a,b],c,2*n)
 }
 const tri=(a,b,c,color)=>check([a,b,c],color,1)
 const quad=(a,b,c,d,color)=>check([a,b,c,d],color,2)
 const batch={rod,tri,quad,trunk:rod,bark:quad,leaves:quad,needles:quad}
 assert(Forest.draw(batch,s.map,v,detail,cut,s,distant))
 assert(top>cut+.55)
 assert(triangles>0&&triangles<=(detail?2300:distant?300:900))
 return colors
}
for(let map=0;map<4;map++){
 Field.configure(8154)
 const s=Game.start(map,Field.survey(map,210,0)),counts=Array(8).fill(0)
 previous[map].forEach((name,v)=>assert.equal(Forest.kind(map,v).id,'tree-'+name))
 // Sample the actual harvestable stations, not arbitrary map coordinates.
 let first
 for(let cx=-32;cx<13;cx+=2)for(let cz=-23;cz<23;cz+=2){
  const {stations,beds}=Resources.tile(s,cx,cz)
  for(const node of stations){
   if(node.k!=='wood'||!Resources.visible(s,node,beds))continue
   const {x,z}=node,v=Forest.variant(x,z,s),entry=Forest.kind(map,v)
   assert.equal(entry.map,map)
   counts[v]++
   if(v<6)continue
   first??=node
   const {sea,water,hill,canopy}=Resources.forestSite(s,x,z)
   if(map===0)assert(v===6?water<36:hill>22&&canopy>.24)
   if(map===1)assert(v===6?sea<43:sea>43&&water<Math.min(sea,68))
   if(map===2)assert(v===6?hill>23&&canopy<.28:water<43&&canopy<.47)
   if(map===3)assert(v===6?water<52&&canopy<.38:water>60&&hill>7&&canopy>.33)
   // The same tree survives a different local origin and change of season.
   const shifted={map,turn:180,site:{...s.site,x:s.site.x+8,z:s.site.z-2}}
   assert.equal(Forest.variant(x-8,z+2,shifted),v)
  }
 }
 assert(counts.every(n=>n>0))
 const restored=JSON.parse(JSON.stringify(s))
 assert.equal(Forest.variant(first.x,first.z,restored),Forest.variant(first.x,first.z,s))
 restored.picked={[first.key]:s.turn+5}
 assert(!Resources.visible(restored,first,[]))
 for(const v of [6,7]){
  const entry=Forest.kind(map,v)
  assert.equal(entry.rare,v===7)
  for(const key of [entry.name,entry.habitat,entry.description]){
   assert.equal(locales[key]?.length,5,key)
   assert(locales[key].every(line=>line.trim().length>0))
  }
  const short=['tree-pandanus','tree-juniper'].includes(entry.id)
  for(let i=0;i<(map===0?4:1);i++){
   s.turn=i*4*Game.seasonDays
   draw(s,v,false,0,true);draw(s,v,false)
   const colors=draw(s,v,true)
   if(map===0&&v===6)assert.equal(colors.has('#ffdf47'),i===2)
   for(const scale of [.83,1.18])draw(s,v,true,(.565+3*(short?.55:.69))/scale)
  }
 }
 console.log(map,'tree slots',counts.join(', '))
}
