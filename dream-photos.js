'use strict'
// Only take a picture on a real, rendered first experience. A simulation,
// a forecast and an offline action do not have a camera frame to photograph.
const DreamPhotos=(()=>{
 const pending=new Map(),images=new WeakMap(),fresh=new Set()
 let database
 function identity(state,entry){
  return JSON.stringify([state.eventSeed,state.site?.seed||0,entry.map,entry.spot,entry.turn,entry.at,entry.key])
 }
 function db(){
  return database??=new Promise(resolve=>{
   const request=indexedDB.open('yaei-moment-photos',1)
   request.onupgradeneeded=()=>request.result.createObjectStore('photos')
   request.onerror=request.onblocked=()=>resolve(null)
   request.onsuccess=()=>{
    request.result.onversionchange=()=>{request.result.close();database=null}
    resolve(request.result)
   }
  }).catch(()=>null)
 }
 async function store(key,bytes){
  const conn=await db()
  if(!conn)return false
  return new Promise(resolve=>{
   const tx=conn.transaction('photos','readwrite')
   tx.oncomplete=()=>resolve(true)
   tx.onabort=tx.onerror=()=>resolve(false)
   tx.objectStore('photos').add(bytes,key)
  }).catch(()=>false)
 }
 async function read(key){
  if(pending.has(key))return pending.get(key)
  const conn=await db()
  if(!conn)return
  return new Promise(resolve=>{
   const get=conn.transaction('photos').objectStore('photos').get(key)
   get.onsuccess=()=>resolve(get.result instanceof ArrayBuffer?new Blob([get.result],{type:'image/jpeg'}):null)
   get.onerror=()=>resolve(null)
  }).catch(()=>null)
 }
 function save(key,canvas){
  const writing=new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9)).catch(()=>null)
  pending.set(key,writing)
  writing.then(async blob=>{
   // WebKit in private contexts cannot persist Blobs in IndexedDB. A
   // structured-cloned ArrayBuffer also works in that store.
   const saved=blob&&await blob.arrayBuffer().then(bytes=>store(key,bytes)).catch(()=>false)
   if(saved)pending.delete(key)
   else if(!document.hidden)notice(blob?'写真は今回のプレイ中だけ見られます':'写真を保存できませんでした')
  })
 }
 function attach(img,blob){
  const url=URL.createObjectURL(blob)
  img.onload=img.onerror=()=>URL.revokeObjectURL(url)
  img.src=url
 }
 function animate(paper,name,points,period){
  const toast=document.createElement('aside')
  toast.id='dreamPrint';toast.dataset.period=period;toast.setAttribute('role','status')
  toast.innerHTML='<div class="dreamCaption"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14"/><path d="m9 16 5 5 9-11"/></svg><div><small>憧れが叶いました</small><strong></strong></div></div>'
  toast.querySelector('small').dataset.points='＋'+points+' YP'
  toast.querySelector('strong').textContent=name
  toast.prepend(paper)
  document.getElementById('dreamPrint')?.remove()
  document.body.append(toast)
  // Measure the settled card, not the smaller, translated entry frame.
  const controls=document.querySelector('#tempoRoot .tempoButtons')?.getBoundingClientRect()
  const print={top:toast.offsetTop-8,left:toast.offsetLeft-8,right:toast.offsetLeft+toast.offsetWidth+8,height:toast.offsetHeight}
  if(controls&&controls.top<print.top+print.height&&controls.bottom>print.top&&controls.right>print.left&&controls.left<print.right){
   if(controls.bottom+print.height+24<innerHeight*.76)toast.style.top=(controls.bottom+12)+'px'
   else{
    toast.style.left='max(4vw,env(safe-area-inset-left,0px))'
    toast.style.right='auto'
   }
  }
  setTimeout(()=>toast.remove(),5200)
 }
 // Called in the same draw as the final lens pass, while the WebGL buffer
 // still contains the scene. No DOM, HUD or separate camera render is needed.
 function print(source,state,entry,subject){
  const key=identity(state,entry)
  const size=Math.min(1,1440/Math.max(source.width,source.height))
  const photo=document.createElement('canvas')
  photo.width=Math.max(1,Math.round(source.width*size))
  photo.height=Math.max(1,Math.round(source.height*size))
  const ctx=photo.getContext('2d',{alpha:false})
  ctx.drawImage(source,0,0,photo.width,photo.height)
  const name=TrailDiary.scene(entry.key,entry.map)[1]
  const w=photo.width,h=photo.height,pad=Math.max(6,Math.round(Math.min(w,h)*.053))
  // Keep the whole landscape on disk. Frame the small print around the
  // camper without moving the player's camera or the first-person view.
  const thumb=document.createElement('canvas')
  thumb.width=480;thumb.height=340
  const sw=Math.min(w,h*480/340)*(subject?.wide ? .64 : 1),sh=sw*340/480
  const x=Math.max(0,Math.min(w-sw,(subject?.x??.5)*w-sw/2))
  const y=Math.max(0,Math.min(h-sh,(subject?.y??.5)*h-sh/2))
  thumb.getContext('2d').drawImage(photo,x,y,sw,sh,0,0,480,340)
  const gradient=ctx.createLinearGradient(0,h-4.8*pad,0,h)
  gradient.addColorStop(0,'rgba(10,30,24,0)')
  gradient.addColorStop(1,'rgba(4,21,19,.85)')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#ffe29a';ctx.font='bold '+Math.round(pad*.57)+'px system-ui,sans-serif'
  const when=CampClock.visible(state,Journey.current),taken=CampClock.format(when)
  ctx.fillText('Y △ E I    /    '+taken,pad,h-pad*2.25,w-2*pad)
  ctx.fillStyle='#fffced';ctx.font='bold '+Math.round(pad*1.13)+'px Round,system-ui,sans-serif'
  ctx.fillText(YaeiLocale.translate(name),pad,h-pad*.78,w-2*pad)
  save(key,photo)
  fresh.add(key)
  const row=CampScore.find(state,Game.calendarDay(entry))
  animate(thumb,name,CampScore.value(row||{},entry.key,true),CampClock.periodAt(when))
 }
 function arm(stage,state,entry){
  stage.takePhoto=(source,cam,actor)=>{
   if(document.hidden||!source?.width||!source.height)return
   stage.takePhoto=null
   try{
    let subject
    if(!stage.throughEyes&&!stage.mealView&&actor.root.visible){
     const middle=actor.root.position.clone()
     middle.y+=.85
     const wide=cam.position.distanceTo(middle)>5
     middle.project(cam)
     if(Math.abs(middle.x)<1&&Math.abs(middle.y)<1)subject={x:(1+middle.x)/2,y:(1-middle.y)/2,wide}
    }
    print(source,state,entry,subject);stage.printed=true
   }
   catch{notice('憧れが叶いました　'+TrailDiary.scene(entry.key,entry.map)[1])}
   if(stage.printed)ScoreUI.celebrate(Journey.current?.before,state,stage,document.getElementById('dreamPrint'))
  }
 }
 function checkmarks(root,state){
  for(const button of root.querySelectorAll('[data-a="dreamView"]')){
   const entry=state.firstMoments?.[button.dataset.dream]
   if(entry&&fresh.delete(identity(state,entry)))button.classList.add('dreamJustEarned')
  }
 }
 async function mount(root,state){
  checkmarks(root,state)
  const b=root.querySelector('.dreamPhoto')
  if(!b)return
  const entry=state.firstMoments[b.dataset.dream]
  const blob=await read(identity(state,entry))
  if(!b.isConnected||!(blob instanceof Blob)||blob.type!=='image/jpeg')return
  images.set(b,blob)
  const img=b.querySelector('img')
  img.alt=TrailDiary.scene(entry.key,entry.map)[1]
  attach(img,blob)
  b.hidden=false
  const drawing=root.querySelector('.dreamDrawing')
  if(drawing)drawing.open=false
 }
 function open(state,b){
  const blob=images.get(b)
  if(!blob)return
  const view=document.createElement('dialog'),img=document.createElement('img')
  view.id='dreamViewer'
  img.alt=b.querySelector('img').alt
  view.setAttribute('aria-label',img.alt)
  view.innerHTML='<button class="circle" aria-label="閉じる">'+icon('x',20)+'</button>'
  view.prepend(img);attach(img,blob)
  view.onclick=e=>{if(!e.target.closest('#tempoRoot'))view.close()}
  view.onclose=()=>view.remove()
  document.body.append(view);view.showModal()
 }
 return {arm,mount,open,checkmarks}
})()
