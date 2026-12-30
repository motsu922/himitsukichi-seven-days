'use strict'
// Compare visible Three.js instances across four biomes, both aspect ratios
// and eight bearings. Optional comparison to a local git revision.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({
  ...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']
 }))
 try{
  const p=await b.newPage({locale:'ja-JP',viewport:{width:390,height:844},isMobile:mobile,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  const base=process.env.YAEI_FOREST_BASE
  if(base)assert.match(base,/^[a-f0-9]{7,40}$/)
  p.setDefaultTimeout(55000)
  p.on('console',m=>{if(/WebGL.*(ERROR|INVALID)|program failed|shader error/i.test(m.text()))errors.push(m.text().slice(0,300))})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  const cache=new Map()
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(__dirname,'..',u.pathname)
   if(/^\/(?:index\.html|[\w.-]+\.js)$/.test(u.pathname)&&(base||u.pathname==='/roam.js')){
    let body=cache.get(file)??(base?require('node:child_process').execFileSync('git',['show',base+':'+u.pathname.slice(1)],{encoding:'utf8',maxBuffer:4000000}):fs.readFileSync(file,'utf8'))
    cache.set(file,body)
    if(u.pathname==='/roam.js')body=body.replace('function syncSources(){','function syncSources(){window.audit={batches,cam,trees,foods,follow,syncSources,props};')
    return r.fulfill({contentType:u.pathname==='/index.html'?'text/html':'application/javascript',body})
   }
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   if(location.origin!=='https://yaei.invalid')return
   localStorage.clear()
   let seed=924
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true'}))localStorage.setItem(k,v)
  })
  const record=[]
  for(const map of [0,1,2,3]){
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('[data-a=go]')
  const next=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))

  await p.evaluate(map=>{
   Field.configure(41306);area=map;begin(false,Field.survey(map,210,0));Tempo.set(0)
   const original=CampPhotos
   try{CampPhotos=w=>w;window.rig=world.postcard()}finally{CampPhotos=original}
   world.explore()
   CampTime.now=()=>5823
  },map)
  await p.waitForSelector('#roam')
  await next()
  const row=await p.evaluate(base=>{
   const T=THREE,{cam,batches,trees,foods,follow,syncSources,props}=window.audit
   const matrix=new T.Matrix4(),sphere=new T.Sphere(),pos=new T.Vector3()
   function check(){
    const meshes=[...batches.values()].filter(m=>m.visible&&m.count)
    for(const m of meshes){
     if(m.count>m.instanceMatrix.count)throw Error('overflow')
     if(base)continue
     for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,matrix)
      sphere.copy(m.geometry.boundingSphere).applyMatrix4(matrix)
      if(m.boundingSphere.center.distanceTo(sphere.center)+sphere.radius+1>m.boundingSphere.radius)
       throw Error('bounds '+m.name)
     }
    }
    for(const {object,instance,x,z} of [...trees,...foods]){
     if(!object.visible||instance>=object.count)throw Error('invalid target index')
     object.getMatrixAt(instance,matrix);pos.setFromMatrixPosition(matrix)
     if(Math.hypot(pos.x-x,pos.z-z)>.001)throw Error('target moved')
    }
    return meshes
   }
   const meshes=check(),keys=()=>[...props.keys()].sort().join('|'),start=keys()
   const totals=meshes.map(m=>({m,n:m.count*(m.geometry.index||m.geometry.attributes.position).count/3}))
   const views=[390/844,844/390].map(aspect=>{
    let triangles=0,calls=0
    for(let i=0;i<8;i++){
     const c=cam.clone()
     c.aspect=aspect;c.updateProjectionMatrix()
     c.rotateOnWorldAxis(new T.Vector3(0,1,0),i*Math.PI/4)
     c.updateMatrixWorld()
     const f=new T.Frustum().setFromProjectionMatrix(c.projectionMatrix.clone().multiply(c.matrixWorldInverse))
     for(const {m,n} of totals)if(!m.frustumCulled||f.intersectsObject(m)){triangles+=n;calls++}
    }
    return [Math.round(triangles/8),calls/8]
   })
   const whole=totals.reduce((n,t)=>n+t.n,0),targets=trees.length+foods.length
   const slots=meshes.reduce((n,m)=>n+m.instanceMatrix.count,0)
   for(const [x,z] of [[24,18],[50,34],[0,0]]){follow(x,z);check()}
   if(keys()!==start)throw Error('stations changed on return')
   const n=batches.size
   for(let i=0;i<2;i++){syncSources();check()}
   if(n!==batches.size)throw Error('pool grew on repeat')
   return {map:s.map,targets,slots,whole,views,keys:start}
  },!!base)
  assert.equal(row.map,map)
  assert(row.targets>0)
  if(!base)assert(row.views[0][0]<.85*row.whole)
  const {keys,...report}=row
  console.log(report);record.push(row)
  assert.deepEqual(errors,[])
  if(map<3)await p.goto('about:blank')
  }
  if(process.env.YAEI_FOREST_OUTPUT)fs.writeFileSync(path.join(__dirname,'forest-'+(base?'before':'after')+'.json'),JSON.stringify(record))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
