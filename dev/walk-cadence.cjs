// node dev/walk-cadence.cjs [--webkit] [--low] [--job] [--live] [--before] [--bundle]
// Local saves and real WebGL. Replay a 60 Hz frame stream with integer
// timestamps and one slow frame, or capture unconstrained browser frames.
const {chromium,webkit}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const flag=k=>process.argv.includes('--'+k)
const wk=flag('webkit'),low=flag('low'),live=flag('live'),job=flag('job'),before=flag('before')
const root=path.resolve(__dirname,'..')
const base=flag('bundle')?path.join(root,'ios/YAEI/Game'):root
;(async()=>{
 const browser=wk?await webkit.launch():await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({locale:'ja-JP',hasTouch:true,isMobile:true,viewport:{width:650,height:380},deviceScaleFactor:1,serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,160))})
  p.setDefaultTimeout(65000)
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(base,u.pathname.slice(1))
   if(before&&['/camper.js','/world.js'].includes(u.pathname)){
    const body=require('node:child_process').execFileSync('git',['show','d75ca88:'+u.pathname.slice(1)],{cwd:root,windowsHide:true})
    return r.fulfill({body,contentType:'application/javascript; charset=utf-8'})
   }
   if(!flag('bundle')&&u.pathname==='/index.html')return r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(file,'utf8').replace('<html ','<html data-native-viewport="1" ')})
   return fs.existsSync(file)?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(({low,live})=>{
   let seed=924
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true',campQuality:'standard'}))localStorage.setItem(k,v)
   window.yaeiThermal=low?2:0
   if(!live){
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=f=>{
     if(f.name==='draw'&&String(f).includes('lastFrame')){
      window.pump=f
      if(window.testing)return 0
     }
     return raf(f)
    }
   }
  },{low,live})
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('#playerName')
  const result=await p.evaluate(async({low,live,job})=>{
   Tempo.set(0);Field.configure(324916);area=0;begin(false,Field.survey(0,job?210:-284,job?0:-164));closeMenu()
   s.eventSeed=1
   let rig
   const photo=CampPhotos
   try{CampPhotos=w=>w;rig=world.postcard()}finally{CampPhotos=photo}
   const {scene,actor,cam,renderer,canvas}=rig,sk=actor.rig.skeleton,T=THREE
   const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d')
   sheet.width=5*190;sheet.height=4*188
   let rows=[],frame=0,clock=performance.now(),step,walk,err
   const pose=actor.pose
   actor.pose=(t,opts)=>{pose(t,opts);step=opts.step;walk=opts.walk}
   const old=scene.onAfterRender
   scene.onAfterRender=function(...args){
    old.apply(this,args)
    const hip=new T.Matrix4().multiplyMatrices(sk.bones[0].matrixWorld,sk.boneInverses[0])
    err=Math.hypot(...[12,13,14].map(i=>hip.elements[i]-sk.boneMatrices[i]))
   }
   let capture=false
   const render=renderer.render.bind(renderer)
   renderer.render=(sc,c)=>{
    render(sc,c)
    if(!capture||renderer.getRenderTarget())return
    const root=actor.root,v=root.position.clone()
    v.y+=.85;v.project(cam)
    const x=(1+v.x)*canvas.width/2,y=(1-v.y)*canvas.height/2
    const stamp=live?performance.now():clock
    rows.push({time:stamp,x:root.position.x,z:root.position.z,err,step,walk,screen:x,frame})
    if(rows.length>3&&rows.length<=23){
     const count=rows.length-4,dx=(count%5)*190,dy=Math.floor(count/5)*188
     ctx.drawImage(canvas,x-76,y-75,152,150,dx,dy,190,188)
     ctx.fillStyle='#121819';ctx.fillRect(dx,dy,102,16);ctx.fillStyle='#fff';ctx.font='12px monospace'
     ctx.fillText(count+' '+Math.round(stamp-rows[0].time)+'ms',dx+4,dy+12)
    }
   }
   Tempo.set(1)
   if(job)perform('wood',0)
   else world.explore()
   if(low)window.dispatchEvent(new CustomEvent('yaeithermal',{detail:2}))
   if(!job)document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'a',code:'KeyA',bubbles:true}))
   capture=true
   if(live){
    for(let i=0;i<150&&rows.length<25;i++)await new Promise(requestAnimationFrame)
   }else{
    if(!window.pump)throw Error('Missing world draw callback')
    window.testing=true
    clock=performance.now()+5500 // Active walking after the five-second idle threshold
    for(frame=0;frame<84;frame++){
     clock+=frame===34?117:[16,17,17][frame%3]
     window.pump(clock)
    }
   }
   capture=false
   return {rows,img:sheet.toDataURL('image/jpeg',.93).split(',')[1],job:!!Journey.current,mobile:rig.mobileRender}
  },{low,live,job})
  const label='walk-'+(job?'job':'camp')+(low?'-low':'')+(live?'-live':'')+(before?'-before':'')
  fs.writeFileSync(path.join(__dirname,label+'.jpg'),Buffer.from(result.img,'base64'))
  const rows=result.rows
  const deltas=rows.slice(1).map((r,i)=>({ms:Math.round(r.time-rows[i].time),cm:Math.round(Math.hypot(r.x-rows[i].x,r.z-rows[i].z)*1000)/10}))
  console.log(label,'mobile',result.mobile,'job',result.job,'renders',rows.length,'pose errors',rows.filter(r=>r.err>.0001).length,'max cm',Math.max(...rows.map(r=>r.err))*100)
  console.log('ms',deltas.map(d=>d.ms).join(' '),'\ncm',deltas.map(d=>d.cm).join(' '),'\nwalk',rows.slice(0,8).map(r=>r.walk))
  assert.deepEqual(errors,[])
  assert.ok(rows.length>=10&&deltas.some(d=>d.cm>1))
  if(!before){
   assert.ok(rows.every(r=>r.err<.0001),'stale hips after a shadow update')
   if(!live){
    assert.ok(rows.length>=(low?20:40),'mobile walk lost frames')
    assert.ok(rows.length<=(low?23:44),'thermal frame budget exceeded')
    assert.ok(Math.max(...deltas.slice(4).map(d=>d.cm))<(low?17:9),'isolated stall skipped a stride')
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
