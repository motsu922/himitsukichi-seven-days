'use strict'
// Run at repo root with Playwright. Set YAEI_WEBKIT=1 for WebKit,
// BROWSER_CHANNEL=msedge for Edge, YAEI_CAPTURE=1 to save the close-ups.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium,webkit}=require(process.env.YAEI_WEBKIT?'playwright-core':'playwright')
;(async()=>{
 const b=await (process.env.YAEI_WEBKIT?webkit.launch():chromium.launch({
  ...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']
 }))
 try{
  const p=await b.newPage({viewport:{width:900,height:650},locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'&&/THREE|shader|GLSL/i.test(m.text()))errors.push(m.text().slice(0,850))})
  // Exercise a fresh offline scene without any player accounts.
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(__dirname,'..',u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true'}))localStorage.setItem(k,v)
  })
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('[data-a=go]')
  assert.deepEqual(errors,[])
  const result=await p.evaluate(async capture=>{
   Field.configure(41306);area=0;begin(false,Field.survey(0,210,0));Tempo.set(0)
   s.turn=1;s.clockMinutes=5;s.eventSeed=1
   const first=Layout.initial(s).length
   s.layout=[...Layout.initial(s),{type:'chest',x:3,z:2,r:0,wear:21},{type:'bench',x:3,z:4,r:0,paint:'black'},
     {type:'table',x:1,z:4,r:0},{type:'chest',x:-3,z:2,r:0,wear:66}]
   world.set(0,s)
   const postcard=CampPhotos
   let env
   try{CampPhotos=w=>w;env=world.postcard()}finally{CampPhotos=postcard}
   for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
   const {scene,renderer,cam,geo}=env
   const part=n=>geo['extra'+(first+n)]
   const kinds=o=>[...new Set(o.geometry.attributes.surfaceKind.array)].sort((a,b)=>a-b)
   const tags=[geo.camp,part(0),part(1),part(2),part(3)].map(kinds)
   const validUV=geo.camp.geometry.attributes.uv.array.every(Number.isFinite)
   for(const k of ['bench','table','armchair','coldBath','goemon','chest'])world.thumbnail(k)
   const maps=new Set()
   for(const kind of ['cloth','wood','steel','stone']){
    const m=CampSurfaces.detail(new THREE.MeshStandardMaterial({
     color:'#968276',roughness:.37,metalness:kind==='steel'?.84:0
    }),kind)
    const shader={...THREE.ShaderLib.standard,uniforms:{}}
    m.onBeforeCompile(shader,renderer)
    maps.add(shader.uniforms.craftSurface.value)
    const box=new THREE.Mesh(new THREE.BoxGeometry(.3,.31,.28),m)
    box.position.set(.58,1,3)
    scene.add(box);renderer.render(scene,cam)
    box.removeFromParent();box.geometry.dispose();m.dispose()
   }
   const atlas=[...maps][0]
   const images={}
   let reacts=false
   for(const [key,n,y,dx,dy,dz] of [['brass',0,.39,.48,.5,1.36],['table',2,.82,.64,.64,1.36],
      ['tent',-1,.78,2.04,.85,3.23],['age',3,.39,-.48,.5,1.36]]){
    if(n!==0&&!capture)continue
    const eye=new THREE.PerspectiveCamera(44,900/650,.02,110)
    const target=n<0?new THREE.Vector3():part(n).parent.position.clone()
    target.y+=y
    eye.position.copy(target).add(new THREE.Vector3(dx,dy,dz));eye.lookAt(target)
    const shot=()=>SceneExposure(renderer,scene,eye,900,650).toDataURL('image/jpeg',.95).split(',')[1]
    const dry=shot()
    if(capture)images[key]=dry
    if(n===0){
     const prior=CampSurfaces.rain.value
     CampSurfaces.rain.value=1
     const wet=shot()
     reacts=dry!==wet
     if(capture)images.wet=wet
     CampSurfaces.rain.value=prior
    }
   }
   return {tags,validUV,images,reacts,atlas:[maps.size,atlas.image.width,atlas.image.height,atlas.generateMipmaps]}
  },!!process.env.YAEI_CAPTURE)
  assert.deepEqual(errors,[])
  assert.deepEqual(result.atlas,[1,256,256,true])
  assert(result.tags[0].includes(6)&&result.validUV,'The tent keeps its metalwork and fabric coordinates')
  assert.deepEqual(result.tags.slice(1),[[6,8,9],[11],[0,9,10],[6,8,9]])
  assert(result.reacts,'Wet materials should respond to the same lighting')
  for(const [key,image] of Object.entries(result.images))fs.writeFileSync('dev/pbr-'+key+'.jpg',Buffer.from(image,'base64'))
  console.log('PBR shaders compiled, one shared atlas, metal/wood/paint/cloth tags, furniture wear and rain passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
