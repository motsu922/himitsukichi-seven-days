const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730}}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,280));console.log(errors.at(-1))}})
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const results=await p.evaluate(()=>{
   const real=Expedition
   let rig,pose
   Expedition=(w,...args)=>{window.hikingRig=rig=w;window.outdoorTerrain=args[0];return real(w,...args)}
   Field.configure(324916);begin(false,Field.survey(0,-284,-164));s.eventSeed=1
   const start=[-.65,4.08],end=[start[0]-18*Math.cos(.08),start[1]+18*Math.sin(.08)]
   const target={start,path:[start,end],fungus:{x:end[0]-.7,z:end[1],name:'こごみ',lift(){}},focus:new THREE.Vector3(0,1,0)}
   const stage=world.watch('forage',7,s,true,target),fn=rig.actor.pose
   rig.actor.pose=(t,opts)=>{pose=opts;fn(t,opts)}
   const first=stage.frame(.20),moved=rig.actor.root.position.x<start[0]-.02
   let up=0,down=0,normal=0
   for(let t=.3;t<stage.duration;t+=.1){
    stage.frame(t)
    if(!pose?.walk)continue
    if(!pose.hike){normal++;continue}
    const pole=rig.actor.root.getObjectByName('WalkingStick')
    if(!pole.visible)continue
    if(pose.hike.scramble>.7)up++
    if(pose.hike.grade<-.42)down++
   }
   world.endWatch();rig.actor.pose=fn;Expedition=real
   return {first,moved,up,down,normal,stowed:!rig.actor.root.getObjectByName('WalkingStick').visible}
  })
  console.log(results)
  assert.match(results.first,/こごみへ/)
  assert(results.moved&&results.up>2&&results.down>2&&results.normal&&results.stowed)
  const rocks=await p.evaluate(()=>{
   Field.configure(324916);begin(false,Field.survey(0,210,0))
   const sample=()=>{
    const rocks=[],m=new THREE.Matrix4()
    for(const obj of hikingRig.scene.children){
     if(!obj.isInstancedMesh||!obj.name.startsWith('outcrop'))continue
     for(let i=0;i<obj.count;i++){
      obj.getMatrixAt(i,m)
      rocks.push([obj.name,...m.elements])
     }
    }
    return rocks.sort()
   }
   const initial=sample(),counts=[0,0,0,0]
   let blocked=0
   for(const [id,...m] of initial){
    const h=m[5],r=Math.hypot(m[0],m[2]),[x,y,z]=m.slice(12,15)
    counts[h<.3?0:h<1?1:h<2?2:3]++
    if(Math.max(Math.abs(x),Math.abs(z))<Layout.radius+r||y<=Resources.waterY(s)||
      Field.shore(s.map,x+s.site.x,z+s.site.z)<r||Resources.rock(s,x,z))blocked++
   }
   outdoorTerrain.follow(112,0)
   outdoorTerrain.follow(0,0)
   return {counts,blocked,stable:JSON.stringify(initial)===JSON.stringify(sample())}
  })
  console.log(rocks)
  assert(rocks.stable&&!rocks.blocked&&rocks.counts.every(n=>n>0))
  const shore=await p.evaluate(async()=>{
   Field.configure(324916);begin(false,Field.survey(0,-10,-189));s.turn=1;hud();world.quality(true)
   const {scene,cam,sun,renderer,actor}=hikingRig,sea=Resources.waterY(s),x=-21.15
   document.body.classList.add('quiet')
   const start=[-.65,4.08],stage=world.watch('forage',7,s,true,{
    start,path:[start,[x,0]],fungus:{x:x-.7,z:0,name:'こごみ',lift(){}},focus:new THREE.Vector3(0,1.32,.43)
   })
   // Pause the outing at the river, but allow the regular solar, sky,
   // contact shadow and planar reflection passes to run each frame.
   stage.onFrame=()=>{
    stage.render=true;stage.frame(stage.duration*.5)
    cam.position.set(x+2.42,sea+2.46,5.47);cam.lookAt(x-.92,sea+.925,-.56)
   }
   let reflections=0,frames=0,waterBlue=0
   const render=renderer.render
   renderer.render=function(view,eye){
    render.call(this,view,eye)
    if(view===scene&&eye!==cam&&this.getRenderTarget())reflections++
    // Read the open water before WebGL discards the backbuffer. Even a
    // completed mirror pass is not enough if the river shader outputs black.
    // With the forest lens enabled the main camera renders offscreen.
    // Read the final composite, or the camera itself in low power mode.
    if(!this.getRenderTarget()&&(view===scene&&eye===cam||eye.isOrthographicCamera)&&++frames===2){
     const ctx=document.createElement('canvas').getContext('2d'),c=this.domElement
     ctx.drawImage(c,c.width*.06,c.height*.4,c.width*.26,c.height*.14,0,0,16,8)
     const pixels=ctx.getImageData(0,0,16,8).data
     for(let i=2;i<pixels.length;i+=4)waterBlue+=pixels[i]/128
    }
   }
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   renderer.render=render
   const stones=scene.children.filter(o=>o.isInstancedMesh&&o.name.endsWith('-cobbles'))
   return {count:stones.reduce((n,m)=>n+m.count,0),cover:Field.gravel(0,x+s.site.x,s.site.z),
    frames,reflections,waterBlue,sun:sun.intensity,shadow:!!sun.shadow.map,arrival:Math.abs(actor.root.position.x-x)<.01}
  })
  console.log(shore)
  assert(shore.count>0&&shore.cover>.25)
  await p.screenshot({path:'dev/river-shore.jpg',quality:93})
  assert(shore.arrival&&shore.frames>=2&&shore.reflections>0&&shore.waterBlue>80&&shore.sun>3.2&&shore.shadow)
  assert.deepEqual(errors,[])
  console.log('Immediate departure, slope gait, seeded outcrops, noon shadows and river reflections passed')
 }finally{await b.close()}
})()
