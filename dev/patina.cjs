'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 try {
  const p=await browser.newPage({viewport:{width:1240,height:820}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,920))})
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.waitForFunction(()=>typeof world!=='undefined'&&world)
  await p.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0))
   const photos=CampPhotos
   try{CampPhotos=w=>w;window.rig=world.postcard()}finally{CampPhotos=photos}
   Tempo.set(0)
  })
  // Draw the real furniture meshes in neutral light to compare four ages.
  const result=await p.evaluate(()=>{
   const fixture=StoneFurniture.templates([1])[0],T=THREE
   const cells=[['table',2.1,2],['campChair',3.5,2],['custom',-3.5,3.1],['vineShelf',1.2,4.1],['hammock',-2.3,-4.7],['light',1,-4.7],['jarShelf',4,4.2],['bootStand',-3,5]]
   const first=Layout.initial(s).length
   const items=cells.map(([type,x,z])=>({type,x,z,r:0,...(type==='custom'?{title:fixture.name,blocks:fixture.blocks,role:fixture.role}:{})}))
   const plan=Layout.initial(s).concat(items)
   const model=i=>rig.geo['extra'+(first+i)]
   const render=full=>world.editView(plan,false,false,!!full)
   render(true)
   const reference=model(0).material
   const stoneCount=Stones.data(fixture.blocks[0][4]).faces.length*3
   const stone=()=>model(2).geometry.attributes.color.array.slice(0,stoneCount*3).join(',')
   const originalRock=stone()
   const width=360,height=304
   const c=document.createElement('canvas');c.width=width*4;c.height=height*3+56
   const ctx=c.getContext('2d')
   ctx.fillStyle='#dedbd0';ctx.fillRect(0,0,c.width,c.height)
   const renderer=rig.renderer,target=renderer.getRenderTarget()
   const rt=new T.WebGLRenderTarget(width,height,{samples:2})
   rt.texture.colorSpace=T.SRGBColorSpace
   const display=new T.Scene(),light=new T.DirectionalLight(0xfff5da,2.2)
   light.position.set(3,5,4)
   display.add(light,new T.HemisphereLight(0xfff8ed,0xb3baca,1.9))
   display.background=new T.Color('#ece8dc')
   const lens=new T.OrthographicCamera(-width/height,width/height,1,-1,.02,40)
   lens.position.set(3.5,5,7);lens.lookAt(0,0,0);lens.updateMatrixWorld()
   const pixels=new Uint8Array(width*height*4),image=ctx.createImageData(width,height)
   function shot(mesh,x,y){
    const m=mesh.clone()
    m.geometry=mesh.geometry.clone();m.geometry.center()
    display.add(m)
    const pos=m.geometry.attributes.position,v=new T.Vector3()
    let edge=0
    for(let i=0;i<pos.count;i++){
     v.fromBufferAttribute(pos,i).applyMatrix4(lens.matrixWorldInverse)
     edge=Math.max(edge,Math.abs(v.x)*height/width,Math.abs(v.y))
    }
    lens.zoom=.88/edge;lens.updateProjectionMatrix()
    renderer.setRenderTarget(rt)
    renderer.render(display,lens)
    renderer.readRenderTargetPixels(rt,0,0,width,height,pixels)
    for(let i=0;i<height;i++)image.data.set(pixels.subarray(i*width*4,(i+1)*width*4),(height-1-i)*width*4)
    ctx.putImageData(image,width*x,56+height*y)
    m.geometry.dispose()
    m.removeFromParent()
    return pixels.slice()
   }
   const counts={},different=[]
   let clean
   for(const [column,wear] of [0,43,60,95].entries()){
    for(const p of items)p.wear=wear
    render(false)
    ctx.font='bold 19px sans-serif';ctx.textAlign='center';ctx.fillStyle='#2b493b'
    ctx.fillText(['新品','色あせ','カビの発生','劣化の進行'][column],(column+.5)*width,35)
    for(const [i,p] of items.entries()){
     const mesh=model(i),age=mesh.geometry.attributes.woodAge
     if(wear){
      if(!age||!age.array.some(n=>n%128===wear))throw Error(p.type+' has no weathered timber')
      if(!i&&age.array.some((n,j)=>n&&mesh.geometry.attributes.position.getY(j)>.87))throw Error('Patina on the cup or cloth')
      if(p.type==='bootStand'&&age.array.some((n,j)=>n&&mesh.geometry.attributes.position.getY(j)>.62))throw Error('Patina on the boots')
      if(i===2&&age.array.slice(0,stoneCount).some(Boolean))throw Error('Patina on natural stone')
      counts[p.type]=[age.array.filter(Boolean).length,age.count]
     }else if(age)throw Error('New timber has wear')
    }
    const table=shot(model(0),column,0)
    shot(model(1),column,1)
    shot(model(2),column,2)
    if(!wear)clean=table
    different.push(table.filter((v,i)=>Math.abs(v-clean[i])>12).length)
   }
   // A move preserves the local grain, repaint keeps the growth. After care
   // the item must render identically to the original, down to each pixel.
   const old=model(0)
   items[0].x+=.25;items[0].r=1;render(false)
   if(model(0)!==old||old.parent.position.x!==items[0].x)throw Error('Patina lost on move')
   for(const paint of ['white','black']){
    for(const p of items)p.paint=paint
    render(false)
    if(model(0)===old||!model(0).geometry.attributes.woodAge)throw Error('No patina on repainted piece')
    if(stone()!==originalRock)throw Error('Paint changed stone colors')
   }
   for(const p of items){delete p.wear;delete p.paint}
   render(false)
   if(model(0).material!==reference||model(0).geometry.attributes.woodAge)throw Error('Repair did not restore the original material')
   const restored=shot(model(0),0,0)
   if(!restored.every((v,i)=>v===clean[i]))throw Error('Repair did not restore original appearance')
   renderer.setRenderTarget(target);rt.dispose()
   return {counts,different,picture:c.toDataURL('image/jpeg',.95)}
  })
  assert.deepEqual(errors,[])
  console.log(result.counts,result.different)
  assert(result.different.slice(1).every(n=>n>3000))
  fs.writeFileSync('dev/patina.jpg',Buffer.from(result.picture.split(',')[1],'base64'))
 }finally{await browser.close()}
})()
