'use strict'
// A contact sheet made from the same dishes the camper carries and eats.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {readFileSync,writeFileSync}=require('node:fs')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1200,height:900}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.waitForSelector('.brand h1 svg')
  const result=await p.evaluate(async wood=>{
   const T=THREE,selected=[2,55,68,88,80,37,89,26,50],all=Game.recipes.map((_,id)=>id),extra=all.slice(90)
   Tempo.set(0)
   const timber=new Image()
   timber.src=wood
   await Promise.all([timber.decode(),document.fonts.load('800 22px Round','キャンプ料理'),document.fonts.ready])
   function canvas(w,h){
    const node=document.createElement('canvas')
    node.width=w;node.height=h
    const c=node.getContext('2d')
    c.imageSmoothingQuality='high'
    return c
   }
   function logo(c,x,y){
    c.save();c.translate(x,y);c.scale(.44,.44)
    for(const el of document.querySelectorAll('.brand h1 svg path')){
     const path=new Path2D(el.getAttribute('d')),fill=el.getAttribute('fill'),stroke=el.getAttribute('stroke')
     if(fill){
      c.fillStyle=fill==='currentColor'?'#fff3d8':fill
      c.fill(path,el.getAttribute('fill-rule')||'nonzero')
     }
     if(stroke){
      c.strokeStyle=stroke;c.lineWidth=+(el.getAttribute('stroke-width')||el.parentNode.getAttribute('stroke-width'))
      c.lineCap='round';c.stroke(path)
     }
    }
    c.restore()
   }
   function sheet(ids,cols,width,height,density){
    const c=canvas(width*density,height*density)
    const small=ids!==all,edge=30,top=84,dx=(width-edge*2)/cols,dy=(height-top-14)/Math.ceil(ids.length/cols)
    c.scale(density,density)
    c.fillStyle='#211f1b';c.fillRect(0,0,width,height)
    c.save();c.translate(width,0);c.rotate(Math.PI/2);c.globalAlpha=.52
    c.fillStyle=c.createPattern(timber,'repeat');c.fillRect(0,0,height,width);c.restore()
    const light=c.createRadialGradient(width*.46,height*.31,0,width*.49,height*.42,Math.hypot(width,height)*.62)
    light.addColorStop(0,'rgba(174,130,86,.15)');light.addColorStop(1,'rgba(5,12,12,.55)')
    c.fillStyle=light;c.fillRect(0,0,width,height)
    logo(c,edge+6,23)
    c.textAlign='right';c.textBaseline='middle';c.font='800 24px Round, sans-serif'
    c.fillStyle='#f9deb0'
    const title=ids===extra?'新しいキャンプ料理  '+extra.length+'品':small?'キャンプ料理  9選':'キャンプ料理  全'+ids.length+'品'
    c.fillText(title,width-edge-6,46)
    c.fillStyle='rgba(246,218,168,.37)'
    c.fillRect(edge+169,43,width-edge*2-205-c.measureText(title).width,1)
    function add(id,source){
     const i=ids.indexOf(id)
     if(i<0)return
     const x=edge+dx*(i%cols+.5),y=top+dy*Math.floor(i/cols)
     const h=dy*.792,w=h*4/3
     c.save()
     c.shadowColor='rgba(0,0,0,.75)';c.shadowBlur=16*density
     c.shadowOffsetX=4*density;c.shadowOffsetY=10*density
     c.drawImage(source,x-w/2,y+2,w,h)
     c.shadowOffsetX=0;c.shadowOffsetY=2*density;c.shadowBlur=6*density
     c.textAlign='center';c.fillStyle='#fff4db'
     const label=Game.recipes[id][0]
     let size=small?22:17
     do{c.font='800 '+size+'px Round, "Yu Gothic", sans-serif';size--}while(c.measureText(label).width>dx-24)
     c.fillText(label,x,y+dy*.895)
     c.restore()
    }
    function jpeg(){
     const output=canvas(width,height)
     output.drawImage(c.canvas,0,0,width,height)
     return output.canvas.toDataURL('image/jpeg',small?.96:.93).split(',')[1]
    }
    return {add,jpeg}
   }
   const sample=sheet(selected,3,1200,1050,2),catalog=sheet(all,9,2880,3260,1)
   const specials=sheet(extra,3,1200,1370,2),menu=canvas(144*10,108*Math.ceil(all.length/10))
   const scene=new T.Scene(),cam=new T.OrthographicCamera(-.2,.2,.15,-.15,.01,4)
   const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
   renderer.setSize(680,510)
   renderer.outputColorSpace=T.SRGBColorSpace
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
   const sky=new T.HemisphereLight(0xfff8ed,0xeec4a3,1.38)
   const sun=new T.DirectionalLight(0xfff4e1,2.24)
   sun.position.set(-.75,1.2,.5);sun.castShadow=true
   Object.assign(sun.shadow.camera,{left:-.2,right:.2,top:.21,bottom:-.19,near:.4,far:2})
   sun.shadow.mapSize.set(768,768);sun.shadow.normalBias=.0006;sun.shadow.bias=-.00015
   const rim=new T.DirectionalLight(0xe7f2ff,1.18)
   rim.position.set(.5,.38,-.86)
   scene.add(sky,sun,rim)
   // Project actual vertices rather than a world-space box. A cup handle
   // or a protruding skewer should have the same margin as a plate rim.
   function frame(meal,id){
    cam.position.set(.24,CampPlating(id).juice?.81:1.09,.94)
    cam.lookAt(0,.05,0);cam.updateMatrixWorld()
    meal.updateMatrixWorld(true)
    const bounds=new T.Box3(),v=new T.Vector3(),view=new T.Matrix4()
    meal.traverseVisible(o=>{
     // The unit quad behind the contact shadows is instanced per bite.
     // Frame only the solid food and its serving dish.
     if(!o.isMesh||o.name==='MealContacts')return
     view.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld)
     const a=o.geometry.attributes.position
     for(let i=0;i<a.count;i++)bounds.expandByPoint(v.fromBufferAttribute(a,i).applyMatrix4(view))
    })
    const {x,y}=bounds.getCenter(v),size=bounds.getSize(v)
    const h=Math.max(size.x*.75,size.y)*.54
    if(!Number.isFinite(h)||h<.05)throw Error('Invalid meal bounds for '+id)
    cam.left=x-h*4/3;cam.right=x+h*4/3;cam.bottom=y-h;cam.top=y+h
    cam.updateProjectionMatrix()
   }
   const root=new T.Group(),s=Game.start(0),check=canvas(144,108),seen=new Map(),duplicates=[]
   for(const i of all){
    const action=CampMeal({actor:{root}},s,{i})
    try{
     action.pose(.05,action.duration*.05)
     const meal=root.getObjectByName('Meal'),dish=meal.getObjectByName('MealDish')
     if(!meal.visible||meal.userData.remaining!==1)throw Error('Missing full serving for '+i)
     meal.position.copy(dish.position).negate()
     meal.getObjectByName('MealUtensil').visible=false
     // Keep only food and crockery. Steam is a transient sprite.
     meal.traverse(o=>{if(o.isSprite)o.visible=false})
     scene.add(meal);frame(meal,i)
     renderer.render(scene,cam)
     // Compare the unlabelled, transparent renders before adding the
     // independent wood grain, typography and contact shadows.
     check.clearRect(0,0,144,108);check.drawImage(renderer.domElement,0,0,144,108)
     const pixels=check.getImageData(0,0,144,108).data
     let filled=0
     for(let a=3;a<pixels.length;a+=4)if(pixels[a]>128){
      filled++
      const x=(a>>2)%144,y=(a>>2)/144|0
      if(!x||x===143||!y||y===107)throw Error('Meal clipped at edge for '+i)
     }
     if(filled<3200)throw Error('Missing dish for '+i)
     const key=check.canvas.toDataURL()
     if(seen.has(key))duplicates.push([seen.get(key),i])
     else seen.set(key,i)
     sample.add(i,renderer.domElement);catalog.add(i,renderer.domElement);specials.add(i,renderer.domElement)
     menu.drawImage(check.canvas,i%10*144,Math.floor(i/10)*108)
    }finally{action.dispose()}
   }
   sun.shadow.dispose();renderer.dispose()
   return {selection:sample.jpeg(),new:specials.jpeg(),all:catalog.jpeg(),count:all.length,unique:seen.size,duplicates,
    atlas:menu.canvas.toDataURL('image/webp',.90).split(',')[1]}
  },'data:image/jpeg;base64,'+readFileSync('assets/wood_table_001.jpg','base64'))
  for(const k of ['selection','all','new'])writeFileSync('dev/meal-'+k+'.jpg',Buffer.from(result[k],'base64'))
  assert.deepEqual(errors,[])
  assert.equal(result.count,102)
  assert.deepEqual(result.duplicates,[],'Identical meal renders '+JSON.stringify(result.duplicates))
  if(process.env.YAEI_MEAL_ATLAS)writeFileSync('assets/meals.webp',Buffer.from(result.atlas,'base64'))
  console.log(result.unique+' distinct dishes at full serving, no clipping')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
