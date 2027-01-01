const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const RareFurniture=require('../rare-furniture.js'),Game=require('../game.js'),Salvage=require('../salvage.js')
const Appliances=vm.runInNewContext(fs.readFileSync(require.resolve('../appliances.js'),'utf8')+';Appliances',{Game,Salvage,RareFurniture})
const keys=Object.keys(RareFurniture.catalog)
assert.equal(keys.length,40)
assert.equal(keys[24],'RFparasol')
assert.deepEqual(keys.slice(25),Object.keys(RareFurniture.use))
assert.equal(new Set(Object.values(RareFurniture.catalog).map(r=>r[0])).size,40)
for(const type of keys.slice(25)){
 const [name,width,depth]=RareFurniture.catalog[type]
 const colours=new Set()
 let count=0,base=Infinity
 function vertex([x,y,z],colour){
  assert([x,y,z].every(Number.isFinite))
  assert(Math.abs(x)<=width/2+.001&&Math.abs(z)<=depth/2+.001,type+' '+[x,y,z])
  assert.match(colour,/^#[0-9a-f]{6}$/i)
  colours.add(colour);count++;base=Math.min(base,y)
 }
 Salvage.draw({
  box(x,y,z,a,b,d,c,angle=0,tilt=0){
   assert(!angle&&!tilt)
   for(const s of [-1,1])vertex([x+s*a/2,y+s*b/2,z+s*d/2],c)
  },
  rod(a,b,r,c,r2=r){
   const v=b.map((n,i)=>n-a[i]),len=Math.hypot(...v)
   assert(len>0&&r>0&&r2>0)
   for(const [p,size] of [[a,r],[b,r2]])for(const s of [-1,1])
    vertex(p.map((n,i)=>n+s*size*Math.sqrt(Math.max(0,1-(v[i]/len)**2))),c)
  },
  quad(a,b,c,d,t){for(const p of [a,b,c,d])vertex(p,t)},
  tri(a,b,c,t){for(const p of [a,b,c])vertex(p,t)}
 },type)
 assert(Math.abs(base)<.023&&count>25&&colours.size>=3,type+' '+[base,count,colours.size])
 const [label,wh,stress,desc]=RareFurniture.use[type]
 assert.equal(wh,0);assert(stress>0&&desc.length>5)
 assert.equal(Appliances.name(type),label)
 const s=Game.start(0)
 s.stress=70
 assert(Appliances.reason(s,type))
 s.layout=[{type,x:0,z:0,r:0}]
 assert.equal(Appliances.reason(s,type),'')
 const log=Appliances.act(s,type)
 assert(log.includes(name)&&log.includes(label))
 // The swing has its own seat benefit. Its second use crosses the 40 stress threshold.
 assert.equal(s.stress,type==='RFswing'?48:70-stress)
 assert(Appliances.reason(s,type))
 s.turn++
 assert(Appliances.act(s,type))
 assert.equal(s.stress,type==='RFswing'?39:70-stress-Math.round(stress/2))
}
console.log('15 new furniture models, footprints, placement, stress relief and repeat cooldowns passed')
