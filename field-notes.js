// Discovery hints share the photo album's scope across camps and reloads.
function RareHints(){
 const key='himitsukichi-rare-hints-v1',seen=new Set()
 let last=-Infinity,current,until=0
 function load(){
  try{
   const saved=JSON.parse(localStorage.getItem(key))
   if(!Array.isArray(saved?.ids)||!Number.isFinite(saved.time))return
   for(const id of saved.ids)seen.add(id)
   last=Math.max(last,Math.min(saved.time,Date.now()))
  }catch{} // Storage may be unavailable in private sessions.
 }
 load()
 function eligible(item,now){
  if(!item.rare||item.id.startsWith('myth-'))return false
  if(current&&current.id===item.id&&current.object===item.object&&current.instance===item.instance&&now<until)return true
  return !seen.has(item.id)&&now-last>=5*60*1000
 }
 function show(item,now){
  if(!item||!eligible(item,now)){current=null;return false}
  if(current&&now<until)return true
  load() // Another tab may already have shown this discovery.
  if(!eligible(item,now))return false
  seen.add(item.id)
  current=item;until=now+2600;last=now
  try{localStorage.setItem(key,JSON.stringify({ids:[...seen],time:last}))}catch{}
  return true
 }
 return {eligible,show}
}

// The same individual is selected, framed and photographed in the live scene.
// Keep photos out of the small survival save and out of invitation snapshots.
function FieldNotes(w,outdoors,getState,enabled){
 const {scene,cam,canvas,actor,ground,renderer,sun,sky}=w,T=THREE
 const {min,max,abs,hypot,sin,cos,atan2}=Math
 const plants=Botany({...w,onRoad:(x,z)=>w.onRoad(x,z)}),insects=Insects(w)
 const fungi=Fungi({...w,onRoad:(x,z)=>w.onRoad(x,z)})
 const mysteries=Mysteries(w),hints=RareHints()
 const forage=new Map()
 for(const foodId of [2,...Field.harvests.flat(2)]){
  if(forage.has(foodId))continue
  const name=foodId===2?'湿った林床':Game.foods[foodId]
  const habitat=foodId===2?'地域や季節によって、採れる食材が変わります。':Field.habitatNames[foodId]
  forage.set(foodId,{id:'forage-'+foodId,name,habitat})
 }
 // The two mushroom generators share a single matsutake photo in the album.
 forage.delete(15)
 const catalog=[...plants.catalog,...fungi.catalog,...WildFruit.catalog,...forage.values(),...ForestTrees.catalog,...insects.catalog,...mysteries.catalog]
 forage.set(15,fungi.catalog.find(f=>f.foodId===15))
 const archived=Object.entries({'flora-snowstar':'ウスユキソウ','flora-hearts':'コマクサ','flora-sky':'ワスレナグサ','flora-bindweed':'ハマヒルガオ','flora-hibiscus':'ハイビスカス','flora-crinum':'ハマユウ','tree-pine':'マツ','tree-palm':'ヤシ','tree-birch':'シラカバ'}).map(([id,name])=>({id,name,description:'以前のフィールドで撮影した写真です。'}))
 // Older photos did not record species. Keep the original image and title.
 archived.push({id:'forage-0',name:'木の実の茂み',description:'以前のフィールドで撮影した写真です。'})
 const info=new Map([...catalog,...archived].map(e=>[e.id,e]))
 const photoDB='himitsukichi-field-photos',book=new Map()
 let db,loading,dialog,down,hover,anim,active=false
 const pin=document.createElement('div')
 pin.id='flowerFocus';pin.hidden=true;pin.setAttribute('aria-hidden','true')
 const basket=document.createElement('button')
 basket.id='trailFood';basket.hidden=true;basket.innerHTML=icon('bag',18)
 const axe=document.createElement('button')
 axe.id='trailTree';axe.hidden=true;axe.innerHTML=icon('axe',22)+'伐採'
 axe.title='近くの木を選んで伐採'
 axe.setAttribute('aria-label',axe.title)
 axe.setAttribute('aria-haspopup','dialog')
 let edible,focusLabel
 function inspectFood(){
  if(!edible||!available()||!w.journey()?.canDetour)return
  const row=visible().find(r=>r.item.key===edible)
  if(row)observe(row)
 }
 function canLookForTrees(stage){
  return (!stage||stage.canDetour)&&!document.body.classList.contains('visiting')&&outdoors.treePlan&&outdoors.nearbyTrees
 }
 function inspectTree(){
  if(!available()||!canLookForTrees(w.journey()))return
  // Only pathfind on demand. A nearer trunk may be across the river.
  let first
  for(const item of outdoors.nearbyTrees()){
   const plan=outdoors.treePlan(item)
   const row={item,point:subjectPoint(item),tree:true,plan}
   if(plan.pick)return observe(row)
   first??=row
  }
  if(first)observe(first)
 }
 // Touch immediately, before a fast-moving camera passes the specimen.
 for(const [button,inspect] of [[basket,inspectFood],[axe,inspectTree]]){
  button.onpointerdown=e=>{if(e.isPrimary&&!e.button){e.preventDefault();inspect()}}
  button.onclick=e=>{if(!e.detail)inspect()}
 }
 document.body.append(pin,basket,axe)
 function readPhotos(){
  if(loading)return loading
  return loading=new Promise(resolve=>{
   const req=indexedDB.open(photoDB,1)
   req.onupgradeneeded=()=>req.result.createObjectStore('pictures',{keyPath:'id'})
   req.onerror=req.onblocked=()=>resolve(false)
   req.onsuccess=()=>{
    db=req.result
    db.onversionchange=()=>{db.close();db=null}
    const read=db.transaction('pictures').objectStore('pictures').getAll()
    read.onsuccess=()=>{
     for(const p of read.result)if(info.has(p.id)&&typeof p.image==='string'&&p.image.startsWith('data:image/jpeg;base64,'))book.set(p.id,p)
     resolve(true)
    }
    read.onerror=()=>resolve(false)
   }
  }).catch(()=>false)
 }
 async function savePhoto(p){
  await readPhotos()
  const previous=book.get(p.id)
  const ok=db&&await new Promise(resolve=>{
   const tx=db.transaction('pictures','readwrite')
   tx.oncomplete=()=>resolve(true)
   tx.onabort=tx.onerror=()=>resolve(false)
   tx.objectStore('pictures').put(p)
  }).catch(()=>false)
  // Keep the existing entry intact on a failed replacement. A first photo
  // can still be viewed and exported during a private session without IDB.
  if(ok||!previous)book.set(p.id,p)
  return !!ok
 }
 function reset(){
  plants.reset();fungi.reset();insects.reset();mysteries.reset(true);pin.hidden=basket.hidden=axe.hidden=true;down=hover=edible=null;active=false
 }
 function available(){
  return active&&!dialog&&!document.body.classList.contains('photoMode')&&enabled()&&outdoors.canStudy()&&
   !document.querySelector('dialog[open],#field,#craft,#campShelf,#lifeCard,#tempoPanel:not([hidden]),#walkGuide:not([hidden])')
 }
 const subjectPoint=item=>item.point?.clone()||item.object.getWorldPosition(new T.Vector3()).addScaledVector(up,item.offset||0)
 const up=new T.Vector3(0,1,0)
 function visible(){
  const rows=[],p=new T.Vector3(),eye=cam.position
  const a=actor.root.position,k=innerHeight/(2*Math.tan(cam.fov*Math.PI/360))
  const foods=outdoors.foodSubjects().filter(f=>f.object.visible).map(f=>({...f,...(WildFruit.catalog[f.fruitIndex]||forage.get(f.foodId))}))
  for(const item of [...mysteries.subjects(),...insects.subjects(),...plants.subjects(),...fungi.subjects().filter(f=>f.object.visible),...foods,...outdoors.treeSubjects()]){
   const point=subjectPoint(item),tree=item.instance!=null&&!item.k
   if(hypot(point.x-a.x,point.z-a.z)>(item.id==='myth-ufo'?36:tree?17:12))continue
   const d=eye.distanceTo(point)
   if(d<.04)continue
   p.copy(point).project(cam)
   if(p.z>1||p.z<0||!tree&&(abs(p.x)>1.1||abs(p.y)>1.35))continue
   if(tree){
    const dx=eye.x-w.focus.value.x,dz=eye.z-w.focus.value.y
    const x=point.x-w.focus.value.x,z=point.z-w.focus.value.y
    const along=(x*dx+z*dz)/max(.001,dx*dx+dz*dz)
    if(along>0&&along<1.22&&hypot(x-dx*along,z-dz*along)<.58+1.14*min(1,along))continue
   }
   rows.push({item,point,d,tree,x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2,size:item.radius*k/d})
  }
  return rows
 }
 function pick(x,y){
  const candidates=visible(),ray=new T.Raycaster()
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam)
  let match,best=Infinity
  for(const entry of candidates){
   const {item,tree,size,d}=entry
   const dx=x-entry.x,dy=y-entry.y
   if(tree)continue
   const tolerance=max(item.id.startsWith('bug-')?20:14,min(85,size*.86))
   const dist=hypot(dx,dy)
   if(dist>tolerance)continue
   const score=dist/(tolerance+6)+d*.009
   if(score<best){best=score;match=entry}
  }
  if(match)return match
  // Only consider real instances along this ray. Empty sky between trunks
  // remains available for ground commands, even in a dense stand.
  const trees=candidates.filter(t=>t.tree&&abs(x-t.x)<t.size*.83&&abs(y-t.y)<t.size*1.4)
  if(!trees.length)return
  const hits=ray.intersectObjects([...new Set(trees.map(t=>t.item.object))],false)
  for(const h of hits){
   const hit=trees.find(t=>t.item.object===h.object&&t.item.instance===h.instanceId)
   if(hit)return hit
  }
 }
 let focusTime=0
 function frame(data){
  active=data.visible
  plants.frame(data);fungi.frame(data);insects.frame(data);mysteries.frame({...data,visible:data.visible&&enabled()})
  for(const f of fungi.subjects())if(outdoors.lifted(f.key))f.object.visible=false
  if(!active||!available()){
   // Avoid making the controls observer measure the HUD again every frame.
   pin.toggleAttribute('hidden',true);basket.toggleAttribute('hidden',true);axe.toggleAttribute('hidden',true)
   hints.show(null);return
  }
  const now=performance.now()
  if(now-focusTime<110)return
  focusTime=now
  const time=Date.now(),walking=outdoors.active||document.body.classList.contains('watching')
  const stage=w.journey(),at=actor.root.position
  axe.toggleAttribute('hidden',!canLookForTrees(stage)||!outdoors.nearbyTrees().length)
  let near,score=Infinity,food,best=9
  for(const row of visible()){
   if(row.tree)continue
   if(stage?.canDetour&&row.item.foodId!=null&&row.item.key&&
    row.x>38&&row.x<innerWidth-38&&row.y>125&&row.y<innerHeight-110){
    const d=hypot(row.point.x-at.x,row.point.z-at.z)-(edible===row.item.key?1.5:0)
    if(d<best){food=row;best=d}
   }
   const dist=hover?hypot(row.x-hover.x,row.y-hover.y):Infinity
   const aim=dist<max(17,row.size)
   const mystery=row.item.id.startsWith('myth-')
   if(!aim&&!mystery&&!(walking&&hints.eligible(row.item,time)))continue
   if(row.x<40||row.x>innerWidth-40||row.y<70||row.y>innerHeight-65)continue
   const value=aim?dist:mystery?45+row.d:100+row.d
   if(value<score){near=row;score=value}
  }
  const rare=hints.show(near?.item,time)
  pin.toggleAttribute('hidden',!near||!!food&&hypot(near.x-food.x,near.y-food.y)<60)
  if(near){
   pin.style.left=near.x+'px';pin.style.top=near.y-min(48,near.size)-9+'px'
   const label=near.item.id.startsWith('myth-')?'未知の気配':rare?'珍しい！':'観察'
   if(label!==focusLabel){
    focusLabel=label
    pin.innerHTML=(label==='観察'?'':icon('star',14)+' ')+label
   }
  }
  edible=food?.item.key
  basket.toggleAttribute('hidden',!food)
  if(food){
   let x=food.x
   const y=food.y-min(42,food.size)-6
   if(!axe.hidden&&x>innerWidth-180){
    const box=axe.getBoundingClientRect()
    if(x>box.left-22&&y>box.top-4&&y<box.bottom+40)x=box.left-25
   }
   basket.style.left=x+'px';basket.style.top=y+'px'
   basket.title=food.item.name+'を調べる'
   basket.setAttribute('aria-label',basket.title)
  }
 }
 function open(){
  outdoors.standStill();hover=null;pin.hidden=basket.hidden=axe.hidden=true
  const d=dialog=document.createElement('dialog')
  d.id='observation';d.setAttribute('aria-label','自然観察')
  d.addEventListener('keydown',e=>e.stopPropagation())
  d.onclose=()=>{
   if(dialog!==d)return
   cancelAnimationFrame(anim);d.remove();dialog=null;CampTime.observe(false);Autonomy.reset()
   const stage=w.journey()
   if(stage)stage.dirty=true
  }
  d.addEventListener('click',e=>{if(e.target.closest('[data-notes-close]'))d.close()})
  document.body.append(d)
  CampTime.observe(true);d.showModal()
  return d
 }
 function replace(d,html){
  let sheet=d.querySelector('.notesPage')
  if(!sheet){sheet=document.createElement('section');sheet.className='notesPage';d.prepend(sheet)}
  sheet.innerHTML=html
  d.scrollTop=0
  return sheet
 }
 const exit=()=>'<button class="circle" aria-label="閉じる" data-notes-close>'+icon('x',19)+'</button>'
 function title(item){
  const badge=item.id.startsWith('myth-')?'超レア':item.rare?'希少':''
  return '<header><b>'+(badge?'<em>'+icon('star',15)+' '+badge+'</em>':'')+item.name+'</b>'+exit()+'</header>'
 }
 const group=id=>id.startsWith('myth-')?'不思議な出会い':id.startsWith('bug-')?'虫':id.startsWith('tree-')?'樹木':id.startsWith('slime-')?'変形菌':id.startsWith('fungus-')?'きのこ':id.startsWith('forage-nut-')?'木の実':id.startsWith('forage-')?'山菜・果実':'草花'
 const download=(image,item)=>{const a=document.createElement('a');a.download='Y△EI-'+item.name+'.jpg';a.href=image;a.click()}
 function caption(state,point){
  const x=Math.round((state.site?.x||0)+point.x),z=Math.round((state.site?.z||0)+point.z)
  return [Game.maps[state.map][0],(1+Math.floor(state.turn/4))+'日目 '+Game.periods[state.turn%4],x+' / '+z+' m'].join(' ・ ')
 }
 // A close lens resolves the individual sharply against the same, defocused
 // landscape. Use the real wing pose and wind-deformed plant on this frame.
 function macro(item,lens,ctx){
  const {width,height}=ctx.canvas,obj=item.object
  obj.visible=false
  try{
   const land=SceneExposure(renderer,scene,lens,width/2,height/2)
   ctx.save();ctx.filter=item.id.startsWith('bug-')?'blur(12px)':'blur(7px)'
   ctx.drawImage(land,-20,-13,width+40,height+26);ctx.restore()
  }finally{obj.visible=true}
  const detail=new T.Scene(),specimen=item.instance==null?obj.clone(true):new T.Mesh(obj.geometry,obj.material)
  obj.updateWorldMatrix(true,false)
  const transform=new T.Matrix4()
  if(item.instance!=null)obj.getMatrixAt(item.instance,transform)
  transform.premultiply(obj.matrixWorld).decompose(specimen.position,specimen.quaternion,specimen.scale)
  const key=new T.DirectionalLight(sun.color,sun.intensity)
  key.position.subVectors(sun.position,sun.target.position).normalize()
  const fill=new T.HemisphereLight(sky.color,0xc1af8b,sky.intensity*1.14+.55)
  detail.add(key,fill,specimen)
  const alpha=renderer.getClearAlpha()
  try{
   renderer.setClearAlpha(0)
   ctx.drawImage(SceneExposure(renderer,detail,lens,width,height),0,0)
  }finally{renderer.setClearAlpha(alpha)}
  const shade=ctx.createRadialGradient(width*.5,height*.5,height*.29,width*.5,height*.5,width*.61)
  shade.addColorStop(0,'rgba(0,15,9,0)');shade.addColorStop(1,'rgba(0,15,9,.23)')
  ctx.fillStyle=shade;ctx.fillRect(0,0,width,height)
 }
 const describe=item=>[item.latin?'〈'+item.latin+'〉':'',item.habitat||'',item.description].filter(Boolean).join('　')
 function treeChoice(d,sheet,item,plan){
  const note=document.createElement('aside')
  note.className='notesPicking notesTree'
  note.dataset.key=item.key
  note.setAttribute('aria-live','polite')
  const blocked=reason=>{
   const label=document.createElement('strong')
   label.textContent=reason||'今は伐採できません'
   note.replaceChildren(label)
  }
  if(!plan.pick)blocked(plan.reason)
  else{
   const summary=document.createElement('div')
   summary.innerHTML='<div class="notesYield">'+Pictos.art('wood',22)+'木材 ＋'+plan.amount+'本'+
    (plan.along?'<span>寄り道</span>':'')+'</div>'+actionImpact(plan.impact)
   const button=document.createElement('button')
   button.dataset.lens='chop'
   button.innerHTML=icon('axe',20)+'伐採する'
   button.onclick=()=>{
    button.disabled=true
    if(plan.pick())d.close()
    else blocked(outdoors.treePlan(item).reason)
   }
   note.append(summary,button)
  }
  sheet.querySelector('.finder').before(note)
 }
 function observe({item,point,tree,plan},choices=[],index=0,d=open()){
  cancelAnimationFrame(anim)
  const state=getState(),tag=caption(state,point)
  const stepper=choices.length>1?'<button data-step="-1" aria-label="前の被写体">'+icon('left',22)+'</button><button data-step="1" aria-label="次の被写体">'+icon('right',22)+'</button><small>'+(index+1)+' / '+choices.length+'</small>':''
  const sheet=replace(d,title(item)+'<div class="finder"><canvas id="natureLens" width="1080" height="720" aria-label="ドラッグで見回す"></canvas>'+stepper+'<span>ドラッグで回転</span></div>'+
   '<p class="notesPlace"></p><p class="notesDetail">'+describe(item)+'</p>'+
   '<div class="notesButtons"><button data-lens="zoom">1×</button><button class="shutter" data-lens="take">'+icon('camera',21)+'撮影</button><button data-lens="album" aria-label="写真図鑑">'+icon('book',22)+'</button></div>'+
   '<p class="notesResult" role="status"></p>')
  for(const b of sheet.querySelectorAll('[data-step]'))b.onclick=()=>{
   const next=(index+Number(b.dataset.step)+choices.length)%choices.length
   observe(choices[next],choices,next,d)
  }
  sheet.querySelector('.notesPlace').textContent=tag
  if(tree&&item.key!=null&&outdoors.treePlan)treeChoice(d,sheet,item,plan||outdoors.treePlan(item))
  const mushroom=item.id.startsWith('fungus-')
  if(mushroom||item.k){
   const plan=outdoors.foodPlan(item)
   const note=document.createElement('aside')
   note.className='notesPicking'
   const summary=document.createElement('div')
   note.append(summary)
   if(plan.pick){
    summary.textContent=Object.entries(plan.harvest).map(([id,n])=>Game.foods[id]+' ＋'+n).join('、')+(plan.along?'　・ 寄り道':'')
    const index=['berry','roots'].indexOf(item.k)
    let impact=plan.impact
    if(!plan.along){
     const op=index<0?'forage':'get',i=index<0?item.foodId:index
     impact={...Game.estimate(state,op,i,true),...Game.timing(state,op,i,true,plan.path)}
     if(impact.minutes>=CampClock.remaining(state)){
      const preview=structuredClone(state)
      if(Game.act(preview,op,i,true,'hearth',item.fruitIndex,undefined,plan.path)){
       impact.hp=preview.hp-state.hp
       impact.stress=preview.stress-state.stress
       impact.hygiene=Game.hygiene(preview)-Game.hygiene(state)
      }
     }
    }
    summary.insertAdjacentHTML('beforeend',actionImpact(impact))
    const button=document.createElement('button')
    button.dataset.lens='pick'
    button.innerHTML=icon('bag',19)+(plan.along?'収穫予約':'採集')
    button.onclick=()=>{
     button.disabled=true
     if(plan.pick())d.close()
     else button.textContent='今は採れません'
    }
    note.append(button)
   }else{
    const label=document.createElement('strong')
    label.textContent=plan.reason
    summary.append(label)
   }
   if(mushroom){
    const caution=document.createElement('small')
    caution.textContent='ゲーム内の分類です。実物の食用判断には使えません。'
    summary.append(caution)
   }
   sheet.querySelector('.notesButtons').before(note)
  }
  const output=sheet.querySelector('canvas'),ctx=output.getContext('2d')
  const lens=new T.PerspectiveCamera(37,1.5,.006,140)
  const take=sheet.querySelector('.shutter'),result=sheet.querySelector('.notesResult')
  let angle=atan2(cam.position.x-point.x,cam.position.z-point.z),pitch=tree?.08:item.id==='myth-ufo'?-.13:item.id.startsWith('bug-')?.68:.46
  let zoom=1,drag,revision=0,rendered=false
  function paint(){
   if(dialog!==d||!output.isConnected)return
   const length=item.radius*3.22/zoom
   lens.position.set(sin(angle)*cos(pitch),sin(pitch),cos(angle)*cos(pitch)).multiplyScalar(length).add(point)
   lens.position.y=max(ground(lens.position.x,lens.position.z)+.05,lens.position.y)
   lens.lookAt(point)
   // Keep close blades or a passing shoulder from covering the subject.
   lens.near=max(.004,lens.position.distanceTo(point)-item.radius*(tree?1.35:1.06))
   lens.updateProjectionMatrix()
   const shown=actor.root.visible,oldFocus=w.focus.value.clone()
   try{
    actor.root.visible=false
    if(tree||item.id==='myth-ufo'){
     w.focus.value.set(point.x,point.z)
     ctx.drawImage(SceneExposure(renderer,scene,lens,output.width,output.height),0,0)
    }
    else macro(item,lens,ctx)
    rendered=true;take.disabled=false
   }catch(error){console.error(error);result.textContent='撮影画面を表示できませんでした。';take.disabled=true}
   finally{
    actor.root.visible=shown;w.focus.value.copy(oldFocus)
    // WebKit can discard the default buffer after an offscreen exposure.
    // Restore the paused walking view once, without restarting its clock.
    if(!drag)renderer.render(scene,cam)
   }
  }
  function redraw(){
   revision++;take.disabled=true;rendered=false;result.textContent=''
   result.classList.remove('compare')
   cancelAnimationFrame(anim);anim=requestAnimationFrame(paint)
  }
  output.onpointerdown=e=>{drag=[e.clientX,e.clientY,angle,pitch];output.setPointerCapture(e.pointerId)}
  output.onpointermove=e=>{
   if(!drag)return
   angle=drag[2]-(e.clientX-drag[0])*.011
   pitch=max(-.24,min(1.48,drag[3]+(e.clientY-drag[1])*.009))
   redraw()
  }
  output.onlostpointercapture=()=>{drag=null;if(rendered&&output.isConnected)renderer.render(scene,cam)}
  sheet.querySelector('[data-lens=zoom]').onclick=e=>{zoom=zoom===1?1.6:zoom===1.6?.72:1;e.currentTarget.textContent=zoom+'×';redraw()}
  sheet.querySelector('[data-lens=album]').onclick=()=>album(d)
  take.onclick=async()=>{
   if(!rendered||take.disabled)return
   const last=revision,image=output.toDataURL('image/jpeg',.9),time=Date.now()
   take.disabled=true
   await readPhotos()
   const prior=book.get(item.id)
   const active=()=>revision===last&&output.isConnected
   function report(text,chosen=image){
    if(!active())return
    take.disabled=false
    result.classList.remove('compare')
    result.innerHTML='<strong>'+text+'</strong><button>画像を保存</button>'
    result.querySelector('button').onclick=()=>download(chosen,item)
   }
   async function record(){
    const ok=await savePhoto({...prior,id:item.id,tag,image,time})
    if(ok&&!prior&&active())CampAudio.discovery()
    // Ten pictures of a kind from before count as a long record (hobby.js).
    const kind=Hobby.photo(item.id)
    if(kind)globalThis.hobbyPhoto?.(item.id,[...book.keys()].filter(id=>id!==item.id&&Hobby.photo(id)===kind).length>=10)
    report(ok?(prior?'写真を更新しました':'図鑑に記録しました'):prior?'この端末に保存できませんでした':'一時保存のみ')
   }
   if(!prior)return record()
   if(!active())return
   // Capturing a second angle never silently replaces the selected photo.
   result.classList.add('compare')
   result.innerHTML='<strong>図鑑の写真を選ぶ</strong><button><img alt="">前の写真を残す</button><button><img alt="">新しい写真にする</button>'
   const [keep,update]=result.querySelectorAll('button')
   keep.querySelector('img').src=prior.image;update.querySelector('img').src=image
   keep.onclick=()=>report('写真を残しました',prior.image)
   update.onclick=()=>{keep.disabled=update.disabled=true;record()}
   result.scrollIntoView({block:'nearest'})
  }
  readPhotos().then(()=>{if(output.isConnected&&book.has(item.id)&&!result.textContent)result.textContent='撮影済み'})
  redraw()
 }
 async function album(d=open()){
  cancelAnimationFrame(anim)
  await readPhotos()
  if(dialog!==d||!d.open)return
  FieldAlbum(d,{catalog,archived,book,group,replace,exit,title,describe,download,savePhoto})
 }
 // Freeze a single, screen-space list so a tiny insect can be framed on a
 // phone. Browsing never records a discovery until the shutter is pressed.
 function camera(){
  if(!available())return false
  const p=new T.Vector3()
  const near=visible().filter(o=>{
   if(o.x>=0&&o.x<=innerWidth&&o.y>=0&&o.y<=innerHeight)return true
   // The canopy can be above the screen while the trunk is right ahead.
   // Only check trunk heights on camera open, never on every frame.
   if(!o.tree)return false
   for(const t of [.72,.42,.14]){
    p.copy(o.point)
    p.y=o.item.baseY+(p.y-o.item.baseY)*t
    p.project(cam)
    if(p.z>=0&&p.z<=1&&abs(p.x)<=1&&abs(p.y)<=1)return true
   }
   return false
  })
  const score=o=>hypot(o.x-innerWidth*.5,o.y-innerHeight*.5)+o.d*2
  const unique=new Map()
  for(const o of near.sort((a,b)=>score(a)-score(b)))if(!unique.has(o.item.id))unique.set(o.item.id,o)
  const choices=[...unique.values()]
  if(!choices.length)return false
  observe(choices[0],choices)
  return true
 }
 canvas.addEventListener('pointerdown',e=>{
  down=e.button===0&&e.isPrimary&&!Life.dismissed&&available()?{id:e.pointerId,x:e.clientX,y:e.clientY}:null
 })
 canvas.addEventListener('pointermove',e=>{
  hover=e.buttons||e.pointerType==='touch'?null:{x:e.clientX,y:e.clientY}
  if(down&&hypot(e.clientX-down.x,e.clientY-down.y)>5)down=null
 })
 canvas.addEventListener('pointerleave',()=>hover=null)
 canvas.addEventListener('pointercancel',()=>down=null)
 window.addEventListener('pointerup',e=>{
  const start=down;down=null
  if(!start||e.pointerId!==start.id||!available()||hypot(e.clientX-start.x,e.clientY-start.y)>5)return
  const found=pick(e.clientX,e.clientY)
  if(!found)return
  // Things in the camp answer a tap first, at work as well (life.js).
  if(!outdoors.active&&world.buildView.pick(e.clientX,e.clientY,true)!==-1)return
  e.stopImmediatePropagation()
  observe(found)
 },true)
 document.addEventListener('keydown',e=>{
  if(e.code!=='KeyC'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||!available())return
  if(camera())e.preventDefault()
 })
 function pickNearby(id){
  const [x,z]=w.spawn()
  const distance=item=>Math.hypot(item.object.position.x-x,item.object.position.z-z)
  const matches=fungi.subjects().filter(f=>f.foodId===id&&f.object.visible)
  for(const item of matches.sort((a,b)=>distance(a)-distance(b))){
   const plan=outdoors.foodPlan(item)
   if(plan.pick?.())return true
  }
  return false
 }
 // The model of one species, for the watching moments (expedition.js).
 const specimen=id=>insects.specimen(id)||plants.specimen(id)||fungi.specimen(id)
 return {pickNearby,specimen,frame,reset,album,camera,visible,catalog,get busy(){return !!dialog}}
}
