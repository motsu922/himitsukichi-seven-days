'use strict'
// Exercise the real fitting room and live field in an empty offline profile.
// BROWSER_CHANNEL=msedge or YAEI_WEBKIT=1. YAEI_CAPTURE=1 saves screenshots.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const browser=await (mobile?webkit.launch():chromium.launch({
  ...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']
 }))
 try{
  const p=await browser.newPage({locale:'ja-JP',serviceWorkers:'block',
   ...(mobile?{isMobile:true,hasTouch:true,viewport:{width:390,height:844}}:{viewport:{width:970,height:680}})})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{
   if(/Camera effects unavailable|GL_INVALID|NaN values/i.test(m.text())||
      m.type()==='error'&&/THREE|shader|GLSL|WebGL/i.test(m.text()))
    errors.push(m.text().slice(0,900))
  })
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(__dirname,'..',u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [key,value] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true'}))
    localStorage.setItem(key,value)
  })
  const frames=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const capture=async name=>{
   if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/portrait-'+(mobile?'webkit':'edge')+'-'+name+'.jpg',quality:94})
  }
  await p.goto('https://yaei.invalid/index.html')
  await p.locator('[data-a=wardrobe]').first().click()
  const wardrobe=p.locator('#wardrobe'),press=selector=>wardrobe.locator(selector).click()
  await press('[data-peek]')
  assert.equal(await wardrobe.locator('[data-peek]').getAttribute('aria-pressed'),'true')
  await frames()
  const preview=wardrobe.locator('canvas')
  assert(await preview.isVisible(),'Fitting room should have a live WebGL preview')
  await capture('classic')
  await press('[data-gender=female]')
  await press('[data-wear=cap]');await press('[data-style=none]')
  await press('[data-wear=hairColor]');await press('[data-style=waves]')
  await press('[data-color="#201c1b"]');await frames()
  const black=await preview.screenshot()
  await press('[data-color="#c18a52"]');await frames()
  assert(!black.equals(await preview.screenshot()),'Hair dye should change the visible hairstyle')
  await capture('waves')
  await press('[data-save]')
  await wardrobe.waitFor({state:'detached'})
  assert.deepEqual(await p.evaluate(()=>{
   const {gender,headwear,hair,hairColor}=Wardrobe.load()
   return [gender,headwear,hair,hairColor]
  }),['female','none','waves','#c18a52'])
  assert.deepEqual(errors,[])

  await p.evaluate(()=>{
   Field.configure(41306);area=0;begin(false,Field.survey(0,210,0));Tempo.set(0)
   s.turn=1;s.eventSeed=1;world.set(0,s)
   const original=CampPhotos
   try{CampPhotos=env=>env;window.rig=world.postcard()}finally{CampPhotos=original}
   // Read a real camera pass after Three has updated the world matrices.
   const {renderer,actor,cam}=rig,render=renderer.render
   if(renderer.capabilities.isWebGL2)renderer.render=function(stage,camera){
    const frame=render.call(this,stage,camera)
    const lens=stage.children[0]?.material?.uniforms
    if(lens?.focusZ&&lens.aperture&&camera.isOrthographicCamera){
     const eye=actor.eyePoint(new THREE.Vector3()).applyMatrix4(cam.matrixWorldInverse)
     window.sharp={depth:-eye.z,focus:lens.focusZ.value,aperture:lens.aperture.value}
     renderer.render=render
    }
    return frame
   }
  })
  await frames()
  const sharp=await p.evaluate(()=>rig.renderer.capabilities.isWebGL2)
  if(sharp){
   await p.waitForFunction(()=>window.sharp)
   const {depth,focus,aperture}=await p.evaluate(()=>window.sharp)
   assert(aperture>0&&Math.abs(depth-focus)<.001,'Lens should focus on the eye plane')
  }
  const result=await p.evaluate(()=>{
   const {actor,scene,renderer,cam}=rig,T=THREE,root=actor.root
   const outfits=Wardrobe.load(),checked=new Set()
   const check=(ok,why)=>{if(!ok)throw Error(why)}
   const finite=arr=>arr.every(Number.isFinite)
   const styles=['classic','crop','bob','ponytail','bun','waves']
   const hats=['cap','none','beanie','bucket','wide']
   const eyes=root.getObjectByName('CamperEyes'),brows=root.getObjectByName('CamperBrows')
   const skin=root.getObjectByName('CamperSkin'),mouth=actor.mouth
   const blink=()=>{
    for(const part of [eyes,brows]){
     for(let node=part;node;node=node.parent)check(node.visible,'Hidden '+part.name+' during animation')
     check(part.material.visible&&part.material.opacity>0&&part.geometry.drawRange.count>0,'Invisible '+part.name)
    }
    const v=eyes.morphTargetInfluences[0]
    check(v===skin.morphTargetInfluences[0]&&v>=0&&v<=1,'Eyelid motion should match the eyes')
    return v
   }
   let combos=0,maxMeshes=0,maxTriangles=0
   const visible=()=>{
    const names=[]
    let meshes=0,triangles=0
    root.updateMatrixWorld(true)
    root.traverseVisible(o=>{
     if(o.name)names.push(o.name)
     if(!o.isMesh)return
     meshes++
     const g=o.geometry
     triangles+=(g.index||g.attributes.position).count/3
     check(finite(o.matrixWorld.elements)&&finite(o.morphTargetInfluences||[]),'Non-finite transform on '+o.name)
     // One mesh carries both eyes, another both brows. Check the vertices
     // actually drawn on each side, even when a hat reuses the same mesh.
     if(o===eyes||o===brows){
      const pos=g.attributes.position,motion=g.morphAttributes.position[0]
      const {start,count}=g.drawRange,end=Math.min((g.index||pos).count,start+count)
      const left=new Set(),right=new Set()
      for(let j=start;j<end;j++){
       const i=g.index?g.index.getX(j):j
       if(Math.abs(motion.getY(i))>.001)(pos.getX(i)<0?left:right).add(i)
      }
      check(left.size>=3&&right.size>=3,'Missing animated side on '+o.name)
     }
     if(checked.has(g))return
     checked.add(g)
     const buffers=[...Object.values(g.attributes),...Object.values(g.morphAttributes).flat()]
     check(buffers.every(b=>finite(b.array)),'Non-finite mesh or morph target on '+o.name)
     check(!g.index||g.index.array.every(i=>i<g.attributes.position.count),'Invalid triangle on '+o.name)
    })
    maxMeshes=Math.max(maxMeshes,meshes);maxTriangles=Math.max(maxTriangles,triangles)
    return names
   }
   for(const gender of ['male','female'])for(const hair of styles)for(const headwear of hats){
    const label=[gender,hair,headwear].join('/')
    actor.outfit({...outfits,gender,hair,headwear})
    actor.pose(.37,{look:.16,focus:-.07,walk:.5,grounded:false})
    const names=visible()
    check(names.includes('CamperFace')&&names.includes('CamperNeck'),'Missing portrait '+label)
    check(names.includes('CamperEyes')&&names.includes('CamperBrows'),'Missing eyes or brows '+label)
    check(blink()<.05,'Eyes should be open '+label)
    actor.pose(.37,{eyesClosed:1})
    check(blink()>.95,'Eyes should close under any hat '+label)
    actor.pose(.37)
    check(blink()<.05,'Eyes should reopen '+label)
    const cuts=names.filter(n=>n.startsWith('hair-'))
    const caps=names.filter(n=>n.startsWith('headwear-'))
    check(cuts.length<=1&&(!cuts.length?hair==='classic':cuts[0]==='hair-'+hair),'Overlapping or missing hairstyle '+label)
    check(caps.length<=1&&(!caps.length?headwear==='none'||headwear==='cap':caps[0]==='headwear-'+headwear),'Wrong hat '+label)
    combos++
   }
   const faceShapes=new Set()
   const eye=()=>actor.eyePoint(new T.Vector3())
   const point=()=>mouth.getWorldPosition(new T.Vector3())
   for(const gender of ['male','female']){
    actor.outfit({...outfits,gender,hair:'classic',headwear:'cap'})
    faceShapes.add(skin.geometry)
    actor.pose(.2)
    const upright=eye(),anchor=mouth.parent.worldToLocal(upright.clone())
    check(blink()<.05&&actor.eyesVisible(),'Eyes should start open')
    let closed=0,low=1,high=0
    for(let i=0;i<=100;i++){
     actor.pose(i*.05)
     closed=Math.max(closed,blink())
     const lift=brows.morphTargetInfluences[0]
     low=Math.min(low,lift);high=Math.max(high,lift)
    }
    check(closed>.6&&blink()<.05,'Natural blink should close and reopen')
    check(high-low>.1,'Eyebrows should move under the brim')
    actor.pose(.2,{slumber:{lie:1,closed:1}})
    check(blink()>.95&&eye().distanceTo(upright)>.5,'Sleeping pose must lower head and close eyes')
    visible()
    const q={seated:1,chair:1,look:.25,focus:.17}
    actor.pose(.2,q)
    const shut=point()
    let contact
    actor.pose(.2,{...q,mouth:1,atMouth:v=>contact=v.clone()})
    const open=point(),target=eye()
    check(blink()<.05&&skin.morphTargetInfluences[1]>.95&&shut.distanceTo(open)>.001,'Jaw did not open after waking')
    check(contact&&root.localToWorld(contact).distanceTo(open)<.001,'Serving missed mouth anchor')
    check(target.distanceTo(upright)>.19&&mouth.parent.worldToLocal(target.clone()).distanceTo(anchor)<.008,'Camera should follow the moving head')
    check(target.distanceTo(open)>.035&&target.distanceTo(open)<.105,'Eye and mouth anchors do not line up')
    visible()
    actor.eyeView(true);check(!actor.eyesVisible(),'Hide portrait in first-person mode')
    actor.eyeView(false);check(actor.eyesVisible()&&blink()<.05,'Restore portrait on return')
    renderer.render(scene,cam)
   }
   check(faceShapes.size===2,'Each gender should select its own face geometry')
   actor.outfit(outfits);actor.pose(.22)
   check(!skin.morphTargetInfluences[1],'Jaw should close after the bite')
   renderer.render(scene,cam)
   const projected=eye().project(cam)
   return {combos,checked:checked.size,maxMeshes,maxTriangles,projected:projected.toArray()}
  })
  await frames()
  await capture('field')
  assert.deepEqual(errors,[])
  assert.equal(result.combos,60)
  assert(result.projected.every(v=>Math.abs(v)<1),'Eye focus should be in the field camera frustum')
  console.log(mobile?'WebKit':'Chromium',result)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
