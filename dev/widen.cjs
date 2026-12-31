// node dev/widen.cjs — widening the camp plot in stages up to twice the area.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm')
const src=['rare-furniture','extra-appliances','salvage','camp-clock','health','game','skills','field','stones','layout','wood-care','player-name','farm','visit-code','resources','terrace'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n;\n')
const {VisitCode,Game,Field,Layout,Terrace,Resources}=vm.runInThisContext(src+';({VisitCode,Game,Field,Layout,Terrace,Resources})')
;(async()=>{
 // Find a camp with room on every side.
 let s
 for(const x of [210,150,100,260,300,-200,0]){
  const site=Field.survey(0,x,40)
  if(site.err)continue
  s=Game.start(0,site)
  if(!Terrace.quote(s,'grade',{expand:true}).reason?.includes('かかる'))break
 }
 assert(s,'no camp site')
 assert.equal(Layout.extent(s.site),7)
 const first=Terrace.quote(s,'grade',{expand:true})
 assert.equal(first.expand,8);assert.equal(first.area,60)
 assert.deepEqual(first.materials,{wood:30,stone:18})
 assert.equal(first.reason,'素材不足')
 assert(!Game.act(s,'grade',{expand:true}))
 Object.assign(s,{wood:480,stones:Array.from({length:350},(_,i)=>i+1),stone:350})
 // Old layout keeps working, nothing beyond the original frame yet.
 s.layout=Layout.initial(s)
 const chair={type:'campChair',x:7.5,z:0,r:0}
 assert.equal(Layout.check(s.layout,chair,s.site),'白い枠の内側に置いてください')
 const costs=[]
 for(const to of [8,9,9.9,11,12,13,14]){
  const q=Terrace.quote(s,'grade',{expand:true})
  assert.equal(q.reason,'',q.reason);assert.equal(q.expand,to)
  costs.push([to*2,q.materials.wood,q.materials.stone,q.minutes])
  const wood=s.wood,stones=s.stones.length
  assert(Game.act(s,'grade',{expand:true}))
  assert.equal(s.site.radius,to)
  assert.equal(s.wood,wood-q.materials.wood);assert.equal(s.stones.length,stones-q.materials.stone)
  s.turn=0;s.bruisedUntil=0;s.hp=100;s.stress=0
 }
 console.log('stages (size, wood, stone, minutes):',JSON.stringify(costs))
 assert.equal(Terrace.quote(s,'grade',{expand:true}).reason,'これ以上は広げられません')
 assert(Math.abs((2*Layout.extent(s.site))**2/392.04-2)<.001)
 Layout.use(s.site)
 assert.equal(Layout.size,28)
 assert.equal(Layout.check(s.layout,chair,s.site),'')
 assert(Layout.free(s.layout,'campChair',0,{},s.site))
 // Original layout still valid; terrain inside the old frame unchanged.
 for(const p of s.layout)assert.equal(Layout.check(s.layout,p,s.site),'',p.type)
 const plain={...s.site};delete plain.radius
 for(const [x,z] of [[0,0],[3,-6],[-6.5,6.5]])assert.equal(Layout.terrain(s.site,x,z),Layout.terrain(plain,x,z))
 // Resource stations keep out of the widened frame.
 for(const p of Resources.nearby(s)){
  const r=Math.max(Math.abs(p.x),Math.abs(p.z))
  assert(r<7.8||r>=Layout.extent(s.site)+1,'station in the new ring at '+r)
 }
 // A visit link carries the size and the furniture outside the old frame.
 const far={...chair,x:13.5,z:11}
 assert.equal(Layout.check(s.layout,far,s.site),'')
 s.layout=[...s.layout,chair,far]
 Object.assign(s,{sand:450,lumber:100})
 assert.equal(Terrace.apply(s,'grade',{w:3,d:2,x:12,z:5}),false)
 assert(Terrace.apply(s,'grade',{w:3,d:2,x:9,z:5}))
 assert(Layout.onTerrace(s.site,8,4))
 assert(!Layout.onTerrace(s.site,0,0))
 const level=Layout.terrain(s.site,9,5)
 assert.equal(Layout.terrain(s.site,11,6),level)
 assert.equal(Terrace.apply(s,'grade',{w:4,d:4,x:6,z:5}),false)
 assert(Terrace.apply(s,'grade',{w:4,d:4,x:8,z:3}))
 assert.equal(Layout.terrain(s.site,9,5),level)
 assert(Terrace.apply(s,'stairs',{side:'north',x:9}))
 const flight=Layout.stair(s.site,'north')
 assert.equal(flight.z,-1)
 assert.equal(flight.x,9)
 assert(Math.abs(flight.height/flight.steps)<=.20001)
 assert.equal(Layout.terrain(s.site,9,-1.25),level+.5*flight.height/flight.steps)
 const guest=await VisitCode.decode(await VisitCode.encode(JSON.parse(JSON.stringify(s))))
 assert.equal(guest.site.radius,14)
 assert.deepEqual(guest.site.terrace,s.site.terrace)
 assert(guest.layout.some(p=>p.x===13.5))
 assert(guest.layout.some(p=>p.type==='campChair'&&p.x===7.5))
 // Unwidened camps keep the original link layout.
 const plainCamp=Game.start(0,Field.survey(0,210,0))
 const g2=await VisitCode.decode(await VisitCode.encode(plainCamp))
 assert.equal(g2.site.radius,undefined)
 Layout.use(null);assert.equal(Layout.radius,7)
 // Caves cannot be widened.
 assert.equal(Terrace.quote({...s,site:{...s.site,radius:7,cave:true}},'grade',{expand:true}).reason,'洞窟の中は広げられません')
 console.log('Widening stages, costs, saves, layout checks and visit links OK')
})().catch(e=>{console.error(e);process.exit(1)})
