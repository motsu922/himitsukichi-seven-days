'use strict'
// Each species can leave one fresh trail per encounter. Only the small
// record in the normal game save is durable, never a live 3D object.
const PetRules=(()=>{
 const types=['rabbit','deer']
 const names=[['ニホンノウサギ','ニホンカモシカ'],['スナイロワラビー','ヒクイドリ'],
  ['ユキウサギ','トナカイ'],['アグーチ','ブラジルバク']]
 const label=(state,type)=>names[state.map][types.indexOf(type)]
 function meet(state,type,serial){
  if(!types.includes(type)||!state||state.end)return false
  const book=state.petBook??={}
  const entry=book[type]??={seen:0}
  if(entry.friend||serial!=null&&entry.serial===serial)return false
  if(serial!=null)entry.serial=serial
  entry.seen++;entry.ready=true
  return true
 }
 function attempt(state,type){
  const entry=state.petBook?.[type]
  if(!types.includes(type)||!entry?.ready||entry.friend||state.end)return false
  entry.ready=false
  return true
 }
 // Real milliseconds. Each leg crosses the entire track. Keep targets
 // away from the turnarounds so every hit has the same timing tolerance.
 function round(index,rand=Math.random){
  return {center:.19+rand()*.62,width:[.145,.115,.09][index],leg:[1400,1190,1030][index],reverse:rand()<.5}
 }
 function cursor(r,ms){
  const x=1-Math.abs(1-ms/r.leg%2)
  return r.reverse?1-x:x
 }
 const hit=(r,x)=>Math.abs(r.center-x)<=r.width/2
 // Read the last displayed position. On the return pass the early side
 // changes ends. A miss is measured from the nearest edge of the gold band.
 function judge(r,ms){
  const x=cursor(r,ms),d=x-r.center
  if(hit(r,x))return {hit:true,perfect:Math.abs(d)<=r.width/6}
  const movingLeft=r.reverse!==!!(Math.floor(ms/r.leg)%2)
  return {hit:false,early:movingLeft?d>0:d<0,
   gap:Math.max(1,Math.round((Math.abs(d)-r.width/2)*r.leg))}
 }
 function select(state,type){
  const friend=state.petBook?.[type]
  if(!types.includes(type)||!friend?.friend||state.end)return false
  state.pet={type,name:friend.name||''}
  return true
 }
 function play(state){
  const record=state.petBook?.[state.pet?.type]
  if(!record?.friend||state.end||record.played===state.turn)return false
  record.played=state.turn
  record.bond=Math.min(5,(record.bond||1)+1)
  state.stress=(typeof Game!=='undefined'?Game:require('./game.js')).settle(state.stress,-4)
  return true
 }
 return {types,label,meet,attempt,select,round,cursor,hit,judge,play}
})()
if(typeof module!=='undefined')module.exports=PetRules

const CampPets=(()=>{
 const {types,label}=PetRules
 const pending=state=>types.some(type=>state?.petBook?.[type]?.ready)
 let dialog,offer,live,preview,freeze=false,animation=0
 function scene(w,ground){
  const pet=CampPet(w,ground)
  let key,wait,previous,guest,elapsed,angle,point,kind,shown,trail,callUntil=0
  const remove=()=>{guest?.dispose();guest=null;shown=false}
  function frame(state,t,atHome,roaming,stage){
   const delta=Math.min(.3,Math.max(0,t-(previous??t)))
   previous=t
   const game=stage?.result||state
   const active=!!(game&&!game.end&&s===game)
   if(!active&&key===null)return
   if(!active||game.eventSeed!==key){
    // Count quiet time in camp or on a walk, not time in menus.
    key=active?game.eventSeed:null;wait=(4+Math.random()*4)*60
    remove();callUntil=0;trail=null;hide()
   }
   const atBase=atHome||stage?.inWorld&&!stage.canHike&&!stage.throughEyes&&
    Math.hypot(w.actor.root.position.x,w.actor.root.position.z)<7
   pet.frame(active?state:null,t,!!(active&&atBase))
   if(!active)return
   const wild=stage?.sighting
   if(wild){
    const serial=game.incidentSerial
    if(trail!==stage){
     trail=stage
     if(PetRules.meet(game,wild,serial))save()
    }
    if(game.petBook?.[wild]?.ready&&!dialog?.open)prompt(game,wild)
   }
   if(!stage)trail=null
   if(stage||!atHome&&!roaming||!state.site||state.site.cave||Skills.raining(state)){
    remove()
    if(!wild)hide()
    return
   }
   if(dialog?.open||document.querySelector('dialog[open],#field,#craft,#lifeCard,#campShelf,#tempoPanel:not([hidden])')||
      document.body.matches('.quiet,.editing,.visiting,.fireside,.mapping')||FirstCamp.active(state)){
    hide()
    return
   }
   const pos=w.actor.root.position
   if(!guest){
    wait-=delta
    if(wait>0)return
    wait=(10+8*Math.random())*60
    // Favour species the camper has yet to meet. A missed attempt needs
    // a new sighting. No re-rolls while a visitor lingers in the scene.
    const available=types.filter(k=>!game.petBook?.[k]?.friend)
    if(!available.length)return
    const priority=available.filter(k=>!game.petBook?.[k]?.ready)
    const candidates=priority.length?priority:available
    kind=candidates[Math.floor(Math.random()*candidates.length)]
    guest=Encounter(w,state,kind,ground)
    elapsed=0;point=[pos.x,pos.z]
    angle=roaming?w.actor.root.rotation.y:Math.atan2(w.cam.position.x-pos.x,w.cam.position.z-pos.z)
   }
   elapsed+=delta
   if(elapsed>=16||game.petBook?.[kind]?.friend||Math.hypot(pos.x-point[0],pos.z-point[1])>11){
    remove();hide();return
   }
   const face=guest.frame(...point,angle,elapsed/16)
   if(face!=null&&elapsed>.7){
    if(!shown){
     shown=true
     if(PetRules.meet(game,kind))save()
    }
    if(game.petBook?.[kind]?.ready)prompt(game,kind)
   }
  }
  function call(){
   pet.call()
   callUntil=CampTime.now()/1000+8
  }
  function gaze(t,x,z){
   if(t>callUntil||!pet.root?.visible)return
   const v=pet.root.position
   const dx=v.x-x,dz=v.z-z,near=Math.hypot(dx,dz)<1.85
   const a=Math.min(1,(callUntil-t)*2,(t+8-callUntil)*2)
   const yaw=Math.atan2(dx,dz)
   const dip=near&&s.pet?.type==='rabbit'?.32:.13
   return {turn:Math.atan2(Math.sin(yaw-.22),Math.cos(yaw-.22))*a,
    pose:{look:0,focus:(.18+dip)*a,bendDown:dip*a,lean:(.13+dip*.65)*a,
     rightHand:[-.24,.98-dip,.44+.055*Math.sin(t*5),a],rightPalm:[-1.14,-.2,-.5]}}
  }
  preview=(state,type)=>portrait(w.renderer,state,type)
  live={frame,call,gaze,get root(){return pet.root}}
  return live
 }
 // Render an actual species model once to an off-screen target. No extra
 // WebGL contexts, third-party images or permanent duplicate scene meshes.
 function portrait(renderer,state,type){
  const T=THREE,width=360,height=264,scene=new T.Scene()
  const light=new T.DirectionalLight(0xffe8cc,2.1)
  light.position.set(-2,4,4)
  scene.add(light,new T.HemisphereLight(0xfff7e0,0xb8c7bb,1.6))
  const animal=Encounter({scene},state,type,()=>0)
  const target=new T.WebGLRenderTarget(width,height)
  target.texture.colorSpace=T.SRGBColorSpace
  const prev=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  try{
   const root=animal.root
   root.visible=true;root.rotation.y=-.92;animal.pose(1.4,0,0,.49)
   const bounds=new T.Box3().setFromObject(root,true)
   const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
   const aspect=width/height,h=Math.max(size.x/aspect,size.y)*.59
   const camera=new T.OrthographicCamera(-h*aspect,h*aspect,h,-h,.01,14)
   camera.position.copy(center);camera.position.z+=5;camera.position.y+=.72;camera.lookAt(center)
   renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear()
   renderer.render(scene,camera)
   const pixels=new Uint8Array(width*height*4)
   renderer.readRenderTargetPixels(target,0,0,width,height,pixels)
   const canvas=document.createElement('canvas')
   canvas.width=width;canvas.height=height
   canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),width,height),0,0)
   return canvas
  }finally{
   renderer.setRenderTarget(prev);renderer.setClearColor(clear,alpha)
   target.dispose();animal.dispose()
  }
 }
 function hide(){offer?.remove();offer=null}
 function prompt(state,type){
  if(dialog?.open||offer?.dataset.species===type)return
  hide()
  const button=document.createElement('button')
  button.id='petMeet';button.dataset.species=type
  button.innerHTML=icon('paw',25)+'<span>'+label(state,type)+'</span><b>手懐ける</b>'
  button.onclick=()=>{
   if(s!==state||!state.petBook?.[type]?.ready)return hide()
   open(type)
  }
  document.body.append(button);offer=button
 }
 function close(){
  if(!dialog)return
  cancelAnimationFrame(animation)
  const d=dialog
  dialog=null
  d.close();d.remove()
  if(freeze){CampTime.observe(false);freeze=false}
  Autonomy.reset()
 }
 const head=title=>'<div class="petTop"><strong>'+icon('paw',22)+title+'</strong><button type="button" data-pet-close aria-label="閉じる">'+icon('x',18)+'</button></div>'
 const button=(op,text,style='')=>'<button type="button" data-pet="'+op+'" class="'+style+'">'+text+'</button>'
 function card(type,main){
  const name=label(s,type)
  const shell=document.createElement('div')
  shell.className=main?'petPortrait':'petThumb'
  if(preview)shell.append(preview(s,type))
  else shell.innerHTML=icon('paw',46)
  shell.setAttribute('role','img')
  shell.setAttribute('aria-label',name)
  return shell
 }
 function open(type){
  if(!s||s.end||dialog)return
  hide();CampNav.close();Life.close()
  const d=dialog=document.createElement('dialog')
  d.id='petCard';d.setAttribute('aria-label','ペット')
  d.oncancel=e=>{e.preventDefault();close()}
  d.onkeydown=e=>e.stopPropagation()
  d.addEventListener('click',e=>{
   if(e.target.closest('[data-pet-close]'))close()
  })
  document.body.append(d)
  if(type&&s.petBook?.[type]?.ready)prepare(type)
  else book()
  d.showModal()
 }
 function book(){
  const d=dialog
  d.innerHTML=head('ペット')+'<div class="petRows"></div>'
  const rows=d.querySelector('.petRows')
  const order=types.slice().sort((a,b)=>Number(s.pet?.type===b)-Number(s.pet?.type===a))
  for(const type of order){
   const r=s.petBook?.[type],active=s.pet?.type===type
   const row=document.createElement('section')
   row.dataset.kind=type
   rows.append(row)
   if(!r?.seen){
    row.className='petUnknown'
    row.innerHTML=icon('paw',34)+'<span>まだ出会っていません</span>'
    continue
   }
   const content=document.createElement('div')
   content.innerHTML='<small>'+(r.friend?active?'いま一緒にいるペット':'森でひと休み':'森の動物')+'</small><b>'+label(s,type)+'</b>'
   row.append(card(type,false),content)
   if(!r.friend){
    if(r.ready){
     content.insertAdjacentHTML('beforeend',button('try','手懐ける','petGold'))
     content.querySelector('button').onclick=()=>prepare(type)
    }else content.insertAdjacentHTML('beforeend','<p>また会いに来てね</p>')
    continue
   }
   if(r.name){
    const b=content.querySelector('b')
    b.setAttribute('translate','no')
    b.textContent=r.name
    content.querySelector('small').textContent=label(s,type)
   }
   const bond=r.bond||1
   const empty=CampIcons.svg('<path fill="#31554e" stroke="#98bca7" d="M12 21 3.9 13C-2.6 5.6 6.9-.9 12 6.5 17-.9 26.6 5.6 20.1 13Z"/><path stroke="#c4dac7" d="M5.7 9q.1-2.6 2.4-2.4"/>',18,'emptyHeart')
   const hearts=Array.from({length:5},(_,i)=>i<bond?'<i class="filled">'+icon('heart',18)+'</i>':'<i>'+empty+'</i>').join('')
   content.insertAdjacentHTML('beforeend','<div class="petHearts" role="img" aria-label="なかよし度 '+bond+' / 5">'+hearts+'</div>'+
    '<div class="petActions">'+button('call',active?'呼ぶ':'基地に呼ぶ','petGold')+
    button('name',r.name?'名前を変更':'名前をつける')+'</div>')
   content.querySelector('[data-pet=name]').onclick=()=>naming(type,false)
   content.querySelector('[data-pet=call]').onclick=()=>{
    if(!PetRules.select(s,type))return
    save();close();live?.call()
   }
   if(active){
    const bar=document.createElement('div')
    bar.className='petActions petPlay'
    bar.innerHTML=button('play','<span>一緒に遊ぶ</span>'+icon('mood5',16)+'<small>＋</small>')+button('rest','森で休ませる')
    const play=bar.querySelector('[data-pet=play]')
    play.disabled=r.played===s.turn
    play.onclick=()=>{
     if(!PetRules.play(s))return
     save();close();hud();live?.call()
    }
    bar.querySelector('[data-pet=rest]').onclick=()=>{delete s.pet;save();book()}
    row.append(bar)
   }
  }
  const hint=s.pet?'ふれあいは朝・昼・夕・夜に各1回。':'基地の近くや散策中に、動物を見つけよう。'
  rows.insertAdjacentHTML('afterend','<p class="petHint">'+hint+'</p>')
 }
 function naming(type,adopted,portrait){
  const d=dialog,r=s.petBook[type]
  d.innerHTML=head(adopted?'仲間になりました':'名前を変更')+'<section class="petFront"><h3>'+label(s,type)+'</h3>'+
   '<form><label><span>名前をつける</span><input type="text" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="'+label(s,type)+'"><small></small></label>'+
   '<button type="submit" class="petGold">保存</button></form>'+(adopted&&Journey.current?'<p>基地に戻ると会えます。</p>':'')+'</section>'
  if(adopted&&r.bond===2)d.querySelector('h3').insertAdjacentHTML('afterend',
   '<div class="petBonus"><strong>ど真ん中！</strong><span>なかよし度</span>'+icon('heart',16)+'＋1</div>')
  d.querySelector('.petFront').prepend(portrait||card(type,true))
  const field=d.querySelector('input')
  PlayerName.bind(field,r.name)
  d.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   r.name=PlayerName.clean(field.value)
   if(s.pet?.type===type)s.pet.name=r.name
   save()
   if(adopted){close();live?.call()}else book()
  }
 }
 function prepare(type){
  if(!s.petBook?.[type]?.ready)return
  const d=dialog
  if(!freeze){CampTime.observe(true);freeze=true}
  d.innerHTML=head('手懐ける')+'<section class="petFront"><h3>'+label(s,type)+'</h3>'+
   '<div class="petTrial"><strong>金色の範囲でタップ</strong><div class="petMeter sample"><i></i><b></b></div>'+
   '<p>3回連続で成功すると仲間になります。挑戦は出会うたびに1回。</p>'+
   '<p class="petTip">中央に1回でも当てると、仲間になったときに <span aria-label="なかよし度 ＋1">'+icon('heart',15)+'＋1</span></p>'+button('start','挑戦する','petGold')+'</div></section>'
  const image=card(type,true)
  d.querySelector('.petFront').prepend(image)
  d.querySelector('[data-pet=start]').onclick=()=>challenge(type,d,image)
 }
 function chime(){
  if(muted||document.hidden||forestContext?.state!=='running')return
  const ctx=forestContext
  for(const [frequency,delay] of [[880,0],[1318.5,.064]]){
   const tone=ctx.createOscillator(),level=ctx.createGain(),at=ctx.currentTime+delay
   tone.frequency.value=frequency
   level.gain.setValueAtTime(0,at)
   level.gain.linearRampToValueAtTime(.028,at+.008)
   level.gain.exponentialRampToValueAtTime(.0001,at+.21)
   tone.connect(level).connect(CampBGM.output(ctx))
   tone.onended=()=>{tone.disconnect();level.disconnect()}
   tone.start(at);tone.stop(at+.22)
  }
 }
 function challenge(type,d,image){
  const state=s
  if(d!==dialog||!PetRules.attempt(state,type))return
  // Spend the chance before the first beat, even if the player cancels.
  save()
  const panel=d.querySelector('.petTrial')
  panel.innerHTML='<div class="petRounds"><strong>金色の範囲でタップ</strong><span><i></i><i></i><i></i></span></div>'+
   '<div class="petMeter"><i></i><b></b></div>'+button('hit','タップ！','petGold')
  const meter=panel.querySelector('.petMeter'),needle=meter.querySelector('b')
  const dots=panel.querySelectorAll('span i'),target=meter.querySelector('i'),tap=panel.querySelector('button')
  let round=0,r,age,last,locked,ended=false,bonus=false,paused=false
  function setup(now){
   r=PetRules.round(round)
   age=0;last=now;locked=false;tap.disabled=false
   tap.textContent='タップ！'
   panel.classList.remove('hit','perfect')
   target.style.left=((r.center-r.width/2)*100)+'%'
   target.style.width=r.width*100+'%'
   move()
  }
  function move(){
   needle.style.left=PetRules.cursor(r,age)*100+'%'
  }
  const stopped=()=>Tempo.paused||document.hidden||window.yaeiInactive===true
  function frame(now){
   if(dialog!==d||ended)return
   // Score the last painted position, even on a slow phone. No hidden
   // tab time, game speed multiplier or simulated hours enter this clock.
   if(paused!==stopped()){
    paused=!paused;last=now
    tap.disabled=locked||paused
    if(!locked)tap.textContent=paused?'一時停止中':'タップ！'
   }
   if(paused){animation=requestAnimationFrame(frame);return}
   age+=Math.min(64,Math.max(0,now-last))
   last=now
   if(locked&&age>=540){
    if(round===3){naming(type,true,image);return}
    setup(now)
   }else if(!locked){
    if(age>r.leg*3){result();return}
    move()
   }
   animation=requestAnimationFrame(frame)
  }
  function result(miss){
   ended=true
   cancelAnimationFrame(animation)
   panel.classList.add(miss?'miss':'timeout')
   const title=!miss?'時間切れ':miss.early?'早すぎました':'遅すぎました'
   const header=panel.querySelector('.petRounds')
   header.setAttribute('role','status')
   header.innerHTML='<strong>'+title+'</strong>'+(miss?'<b>'+miss.gap+' ms</b>':'')+
    '<span><small>成功回数</small>'+round+' / 3</span>'
   if(miss){
    const x=PetRules.cursor(r,age),edge=r.center+Math.sign(x-r.center)*r.width/2
    const gap=document.createElement('em')
    gap.style.left=Math.min(x,edge)*100+'%'
    gap.style.width=Math.abs(x-edge)*100+'%'
    meter.append(gap)
   }
   tap.remove()
   panel.insertAdjacentHTML('beforeend','<strong>森に帰っていきました</strong><p>次に出会ったら、もう一度挑戦できます。</p>'+button('leave','閉じる'))
   panel.querySelector('button').onclick=close
  }
  function strike(){
   if(locked||ended||dialog!==d||paused||stopped()||s!==state)return
   const score=PetRules.judge(r,age)
   if(!score.hit){result(score);return}
   const dot=dots[round++]
   dot.classList.add('won')
   locked=true;age=0;tap.disabled=true;tap.textContent=score.perfect?'ど真ん中！':'成功！'
   panel.classList.add('hit')
   if(score.perfect){
    bonus=true;dot.classList.add('perfect');panel.classList.add('perfect')
    chime()
   }
   if(round===3){
    const entry=state.petBook[type]
    entry.friend=true;entry.bond=bonus?2:1;entry.name=''
    PetRules.select(state,type)
    save()
   }
  }
  tap.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return
   e.preventDefault()
   buttonSound();strike()
  }
  tap.onclick=e=>{if(e.detail===0)strike()}
  d.onkeydown=e=>{
   e.stopPropagation()
   if(!ended&&tap.isConnected&&['Space','Enter'].includes(e.code)&&!e.target.closest('#tempoRoot,[data-pet-close]')){
    e.preventDefault()
    if(!e.repeat)strike()
   }
  }
  setup(performance.now())
  tap.focus({preventScroll:true})
  animation=requestAnimationFrame(frame)
 }
 return {scene,open,pending}
})()
