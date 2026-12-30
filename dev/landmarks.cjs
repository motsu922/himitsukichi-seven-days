const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const source=['rare-furniture','extra-appliances','salvage','skills','camp-clock','health','game','field','stones','layout','visit-code','spots']
 .map(f=>fs.readFileSync(require.resolve('../'+f+'.js'),'utf8')).join('\n')
const {Field,Game,Layout,Spots,VisitCode}=vm.runInThisContext(source+';({Field,Game,Layout,Spots,VisitCode})')
const seeds=[0,1,324916,2147483647,...Array.from({length:40},(_,i)=>(i+1)*6971)]
for(const seed of seeds){
 Field.configure(seed)
 for(let m=0;m<4;m++){
  const marks=Field.landmarks(m)
  for(const kind of ['cave','falls']){
   const places=marks.filter(p=>p.kind===kind)
   assert.equal(places.length,2)
   if(m!==1)assert.equal(places.filter(p=>p.x<Field.channel(m,p.z)).length,1)
  }
  for(const mark of marks){
   const {x,z,kind}=mark,cave=kind==='cave'
   assert(Field.shore(m,x,z)>=(cave?100:60))
   for(const [a,b] of Field.nodes(m))assert(Math.hypot(x-a,z-b)>=88)
   for(const p of marks)if(p!==mark)assert(Math.hypot(x-p.x,z-p.z)>100)
   const site=Field.survey(m,x,cave?z:z+20)
   assert.equal(site.err,'')
   assert.equal(Field.campError(m,site),'')
   assert.equal(site[kind],true)
   assert.match(site.title,cave?/洞窟/:/滝/)
   const edge=cave?25:14
   assert(Field.campError(m,{x:x+edge-1,z:z-edge+1}))
   assert.equal(Field.campError(m,{x:x-edge,z}),'')
   if(seed===324916){
    for(let u=-20;u<20;u+=20)for(let v=-20;v<20;v+=20)for(let season=0;season<4;season++){
     for(const p of Field.foraging(m,x+u,z+v,season)){
      const dx=Math.abs(p.x-x),dz=p.z-z
      assert(cave?Math.max(dx,Math.abs(dz))>17.8:dx>=7||dz< -6||dz>7)
     }
    }
   }
   for(const u of [-7,7])for(const v of [-7,7]){
    assert(Field.shore(m,site.x+u,site.z+v)>0)
    if(cave)assert.equal(Math.abs(Layout.terrain(site,u,v)),0)
   }
   if(cave){
    assert(!site.loft)
    assert(Field.survey(m,x+3,z).cave)
    assert(!Field.survey(m,x+4,z).cave)
   }
  }
 }
}
;(async()=>{
 for(const seed of [0,324916]){
  Field.configure(seed)
  const marks=structuredClone(Field.landmarks(0))
  const {x,z}=marks.find(p=>p.kind==='cave')
  const state=Game.start(0,Field.survey(0,210,0))
  const wall=Field.survey(0,x+12,z)
  assert.equal(wall.err,'')
  assert(Spots.error(state,wall,true))
  assert.equal(Spots.error(state,wall,false),'')
  const legacy=await VisitCode.encode(Game.start(0,wall))
  assert.deepEqual((await VisitCode.decode(legacy)).site,wall)
  assert.equal(Layout.toggleTent(state),'')
  const moved=Spots.move(state,null,Field.survey(0,x,z))
  assert(moved.site.cave)
  assert.equal(Layout.toggleTent(moved),'')
  assert(Layout.initial(moved).some(p=>p.folding))
  assert(Spots.error(moved,moved.site,true))
  const link=await VisitCode.encode(moved)
  Field.configure(17)
  const guest=await VisitCode.decode(link)
  assert.equal(Field.seed,17)
  assert.deepEqual(guest.site,moved.site)
  Field.configure(seed)
  assert.deepEqual(Field.landmarks(0),marks)
 }
 console.log('Landmarks OK across '+seeds.length+' seeds and four regions, including sub-camps and guest links')
})()
