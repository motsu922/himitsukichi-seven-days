(()=>{
 'use strict'
 const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
 const tr=ZLang.t, language=$('#language')
 const icons={
  bullets:'M3 18V8L5 4L7 8V18M10 18V6L12 2L14 6V18M17 18V8L19 4L21 8V18M2 18H22V22H2ZM3 12H7M10 10H14M17 12H21',
  check:'M4 12 10 18 21 5',
  tune:'M3 6H8M12 6H21M3 18H12M16 18H21M3 12H15M19 12H21M8 4H12V8H8ZM15 10H19V14H15ZM12 16H16V20H12Z',
  tent:'M10 3 21 20H3L14 3M1 20H23M8 20 12 13 16 20',
  visit:'M5 19 19 5M6 5H19V18',
  exitScreen:'M9 3V9H3M15 3V9H21M3 15H9V21M21 15H15V21',
  mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM5 10H19M12 2V10',
  grenade:'M9 8V5h6v3M10 4h6l4 6M10 5a2 2 0 1 1 0-3M6 9q6-3 12 0l2 6-2 5q-6 4-12 0l-2-5 2-6Zm0 3h12M5 17h14M10 8l-1 7 1 6m4-13 1 7-1 6',
  radar:'M19 5a10 10 0 1 0 2.5 4M12 12l8-8M12 7a5 5 0 1 0 5 5M12 12v.3',
  lantern:'M9 6V4a3 3 0 0 1 6 0v2M5 8V6H19V8ZM7 8l-1 10h12L17 8M5 18h14v4H5ZM12 11q-4 6 0 6t0-6Z',
  flashbang:'M7 11h10v10H7zM9 11V8h6v3M12 1v4M3 4l3 3m15-3-3 3M1 12h3m19 0h-3M13 13l-3 3h4l-3 3',
  oil:'M5 8L10 3H19V21H4V8ZM4 8 2 6 5 3 7 5M10 7H16M8 11 15 18M15 11 8 18',
  wall:'M3 4H21V20H3ZM3 9H21M3 15H21M8 4V9M16 4V9M12 9V15M8 15V20M16 15V20',
  vial:'M8 3H16V6H8ZM9 6V9L6.5 12V20Q6.5 22 9 22H15Q17.5 22 17.5 20V12L15 9V6M7 13H17M10 17H14M12 15V19',
  hazard:'M10 10a3 3 0 1 0 4 0M10 2a6 6 0 0 0-2 10M14 2a6 6 0 0 1 2 10M21 11a6 6 0 0 0-8 4M18 21a6 6 0 0 1-6-6M3 11a6 6 0 0 1 8 4M6 21a6 6 0 0 0 6-6M7 8a6 6 0 0 1 10 0M6 10a6 6 0 0 0 4 7M18 10a6 6 0 0 1-4 7',
  full:'M3 9V3H9M15 3H21V9M3 15V21H9M15 21H21V15',pause:'M8 5V19M16 5V19',play:'M6 3 20 12 6 21Z',
  audio:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
  mute:'M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15',
  book:'M12 6Q8 3 2 5V19Q8 17 12 20 16 17 22 19V5Q16 3 12 6V20',
  pin:'M12 22Q4 14 4 10A8 8 0 1 1 20 10Q20 14 12 22ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10Z',
  heart:'M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z',
  drop:'M12 2C10 7 5 10 5 15A7 7 0 0 0 19 15C19 10 14 7 12 2Z',
  bolt:'M14 2 4 14H11L10 22 20 10H13Z',meal:'M6 3V21M3 3V9Q6 12 9 9V3M18 21V3Q13 5 14 14H18',
  wood:'M2 16 16 3Q21 2 22 8L9 21M9 18A3.5 3.5 0 1 0 2 18A3.5 3.5 0 1 0 9 18ZM10 14 19 6M6 10 2 6Q1 2 7 2L11 6',
  food:'M12 8Q12 3 17 3M12 8C1 2 0 17 9 21L12 20 15 21C24 17 23 2 12 8Z',
  kills:'M7 21V17C1 15 1 3 12 3S23 15 17 17V21ZM10 18V21M14 18V21M10 11A1.5 1.5 0 1 1 7 11 1.5 1.5 0 1 1 10 11M17 11A1.5 1.5 0 1 1 14 11 1.5 1.5 0 1 1 17 11',
  moon:'M20 15A9 9 0 0 1 9 3 9.3 9.3 0 1 0 20 15Z',fire:'M12 22C1 21 3 11 7 7L9 11Q14 8 12 2C24 11 22 21 12 22ZM12 22Q7 20 12 14Q17 20 12 22Z',
  axe:'M3 21 17 3M5 22 19 4M12 6 16 2 23 9Q21 14 16 15L14 10Z',
  pistol:'M2 6H22V11H13L11 15H8L7 20H2L5 11H2ZM5 11H15M17 6V9M20 6V9',
  roll:'M6 5C13-2 24 6 20 15M22 10 20 15 15 12M17 19C10 26-1 18 4 9M2 14 4 9 9 12',
  kit:'M8 7V4H16V7M3 7H21V20H3ZM9 13.5H15M12 10.5V16.5',
  trap:'M2 19H22M4 17V10L6 6 8 10V17M10 17V7L12 3 14 7V17M16 17V10L18 6 20 10V17M2 13H22',
  barricade:'M5 6V3H8V6M16 6V3H19V6M5 17V21H8V17M16 17V21H19V17M2 6H22V10H2ZM2 13H22V17H2ZM6 10L10 6M14 10L18 6M6 17L10 13M14 17L18 13',
  pan:'M2 11H17Q17 19 10 19H8Q2 19 2 11ZM16 13 22 9M6 8Q4 6 6 4M11 8Q9 6 11 4',
  hand:'M7 12V6Q9 3 11 6V11M11 7V4Q13 2 14 5V11M14 7Q16 4 17 7V12M17 9Q20 6 20 10V15Q20 22 13 22 8 22 4 15 2 10 7 13V11'
 }
 function icon(el,id){
  if(el.dataset.icon===id&&el.firstChild)return
  el.dataset.icon=id
  el.innerHTML='<svg viewBox="0 0 24 24" fill="'+(['bolt','heart','play','drop'].includes(id)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(id==='pause'?4:1.85)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[id]+'"/></svg>'
 }
 for(const el of all('[data-icon]'))icon(el,el.dataset.icon)
 $('#word').innerHTML=campWordmark()
 const board=$('#world'),panel=$('#panel'),start=$('#start'),stick=$('#stick')
 const profile=ZInherit.load()
 // All participants need the same forest and camp, independent of YAEI saves.
 const invited=()=>/^#squad=[0-9a-f]{32}$/i.test(location.hash)
 const standard=!!profile.plan&&(invited()||new URLSearchParams(location.search).has('squad'))
 if(standard)profile.plan=null
 let squad,dropAllowed=false,soloSeed
 function resumeDrop(){
  if(dropAllowed&&!g.squad&&!g.practice&&mode==='play')squad.listen(g,soloSeed)
 }
 function stopDrop(){
  dropAllowed=false
  squad?.suspend()
 }
 function solo(allow){
  if(allow&&profile.plan){location.href=location.pathname+'?squad=allow';return}
  dropAllowed=!!allow
  begin()
 }
 // Never delay offline play for a missing or slow discovery service.
 async function trySolo(){
  if(!ready||mode!=='intro'||start.disabled||document.querySelector('dialog[open]'))return
  if(!squad)return begin()
  start.disabled=true
  start.setAttribute('aria-busy','true')
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),1400)
  // Opening another menu during discovery cancels this start, even if the
  // player closes that menu before a response arrives.
  let cancelled=false
  const cancel=()=>{cancelled=true;controller.abort()}
  document.addEventListener('click',cancel,true)
  document.addEventListener('keydown',cancel,true)
  window.addEventListener('hashchange',cancel)
  const code=await ZCoopNet.discover({signal:controller.signal})
  document.removeEventListener('click',cancel,true)
  document.removeEventListener('keydown',cancel,true)
  window.removeEventListener('hashchange',cancel)
  clearTimeout(timer);start.disabled=false;start.removeAttribute('aria-busy')
  if(cancelled||mode!=='intro'||document.querySelector('dialog[open]'))return
  if(code||ZSquadUI.allow())ZSquadUI.offer(code)
  else solo(false)
 }
 // Stay on the same origin as the existing camp and wardrobe. A normal
 // link also works from a standalone phone window with no popup support.
 for(const link of all('.toYaei')){
  if(location.hostname==='motsu922.github.io')link.href='/himitsukichi-seven-days/'
  if(['yaei-wild-camp-922.web.app','yaei-wild-camp-922.firebaseapp.com'].includes(location.hostname))link.href='/'
 }
 addEventListener('pageshow',e=>{
  if(e.persisted&&['intro','lose'].includes(mode)){
   const next=ZInherit.load()
   if(JSON.stringify(profile.save)!==JSON.stringify(next.save))location.reload()
  }
 })
 let refresh=false
 addEventListener('storage',e=>{if(ZInherit.related(e.key))refresh=true})
 addEventListener('focus',()=>{if(refresh&&mode==='intro')location.reload()})
 const inherit=()=>set('#inherit',profile.plan?tr('inherited',profile.name||'YAEI'):tr('site'))
 const read=k=>{try{return localStorage.getItem('yaeiwithz.v1.'+k)}catch{}}
 const write=(k,v)=>{try{localStorage.setItem('yaeiwithz.v1.'+k,v)}catch{}}
 // Save preferences relative to the automatic fit, so rotating the device
 // keeps the player's choices without scaling the world or pointer coordinates.
 const overlay=$('#hud'),infoSize=$('#infoSize'),controlSize=$('#controlSize')
 const objective=$('#objective'),objectiveToggle=$('#objectiveToggle')
 objective.hidden=read('objectiveFolded')==='1'
 function syncObjective(){
  objectiveToggle.setAttribute('aria-expanded',String(!objective.hidden))
  objectiveToggle.setAttribute('aria-label',objectiveToggle.title=tr(objective.hidden?'expandObjective':'foldObjective'))
 }
 objectiveToggle.onclick=e=>{
  objective.hidden=!objective.hidden
  write('objectiveFolded',objective.hidden?'1':'0')
  syncObjective()
  // Return Space to dodge after a pointer click. Keep focus for keyboard users.
  if(e.detail)objectiveToggle.blur()
 }
 let meterSize=1
 function fitHUD(){
  const w=innerWidth,h=innerHeight,small=Math.min(w,h),tall=h>w&&w<=620
  const infoBase=Math.min(1,Math.max(.86,small/425))
  const keyBase=Math.min(1,Math.max(.90,small/390))
  const info=infoBase*infoSize.valueAsNumber/100
  let buttons=keyBase*controlSize.valueAsNumber/100
  const mobile=matchMedia('(pointer:coarse),(max-width:880px)').matches
  // Leave the centre of the view free and keep the last roster row above
  // the movement stick, even when the browser's toolbars are visible.
  if(tall)buttons=Math.min(buttons,(w-35)/(w<=360?265:290),h/492)
  else if(mobile)buttons=Math.min(buttons,w/560,h/350)
  else buttons=Math.min(buttons,(w*(w<=1020?.65:.5)-26)/503)
  buttons=Math.max(mobile&&w<=360?.87:mobile?.77:.75,buttons)
  overlay.style.setProperty('--buttons',buttons)
  let readout=Math.min(info,tall?(w/2-14)/164:small<=360?1.04:1.25)
  if(mobile&&document.body.classList.contains('squadLive')&&(tall||h<=540)){
   // Only measure at layout changes. Allow for all four rows even if
   // folded or waiting for a guest, so the gauges never jump on joining.
   // The movement stick follows a held finger. Use the fixed action
   // cluster's bottom edge for its resting position on rotation/resize.
   const limit=tall?tools.getBoundingClientRect().top:
    $('#fight').getBoundingClientRect().bottom-stick.getBoundingClientRect().height
   const top=$('#readouts').getBoundingClientRect().top
   const fullHeight=tall?(h<=710?259:300):(h<=370?231:261)
   const reserve=tall?56:6  // the give button sits underneath in portrait
   if(limit>top)readout=Math.min(readout,Math.max(.7,(limit-top-reserve)/fullHeight))
  }
  meterSize=Math.max(.8,Math.min(info,small<370?1:1.15))
  overlay.style.setProperty('--info',readout)
  overlay.style.setProperty('--radar-size',Math.min(info,h<=360||tall&&h<=710?1:1.15))
  for(const range of [infoSize,controlSize])range.nextElementSibling.value=range.value+'%'
  if(mode==='pause'&&view)placeMeters()
 }
 for(const range of [infoSize,controlSize]){
  const saved=Number(read(range.id))
  if(Number.isInteger(saved)&&saved>=75&&saved<=125)range.value=saved
  range.oninput=fitHUD
  range.onchange=()=>write(range.id,range.value)
 }
 function tuneHUD(active){
  panel.classList.toggle('tuning',active)
  if(!active)for(const range of [infoSize,controlSize])write(range.id,range.value)
  panel.scrollTop=0
  ;(active?infoSize:$('#tuneHud')).focus({preventScroll:true})
 }
 $('#tuneHud').onclick=()=>tuneHUD(true)
 $('#sizeDone').onclick=()=>tuneHUD(false)
 $('#sizeAuto').onclick=()=>{
  for(const range of [infoSize,controlSize]){range.value=100;write(range.id,'100')}
  fitHUD()
 }
 let best=+read('kills')||0,wins=+read('wins')||0,muted=read('mute')==='1'
 // Keep the existing full-run record separate from the visible night tally.
 let nights=+read('nights')||wins
 let mode='intro',g,t=0,last=0,acc=0,view,aim=null,stickId=null,dx=0,dz=0,running=false,origin=null,press=null,until=0,ready=false,wonAt=0
 const keys=new Set(),set=(q,s)=>{const e=$(q);if(e.textContent!==String(s))e.textContent=s}
 const bomb=$('[data-act=flashbang]')
 const bombChoice=$('#bombChoice'),bombCards=all('#bombChoice [data-payload]')
 let payload='grenade',lastFlash=0,bombPress=null
 function closeBombs(){
  clearTimeout(bombPress?.timer);bombPress=null
  bombChoice.hidden=true;bomb.classList.remove('pressed');bomb.setAttribute('aria-expanded','false')
 }
 function bombHUD(p){
  if(p.flashbang&&!lastFlash)payload='flashbang'
  lastFlash=p.flashbang
  if(!p[payload])payload=p.flashbang?'flashbang':'grenade'
  const stock=p[payload]
  showHUD(bomb,stock)
  if(!stock)return
  if(bomb.dataset.payload!==payload||bomb.lang!==ZLang.code){
   bomb.dataset.payload=payload;bomb.lang=ZLang.code
   icon(bomb.querySelector('i'),payload)
   set('#fight [data-act=flashbang] span',tr(payload==='grenade'?'grenadeShort':'flashShort'))
   const label=tr(payload)+' · '+tr('holdLabel')+' / '+tr('bombSelect')
   bomb.title=label;bomb.setAttribute('aria-label',label)
  }
  set('#bombs',stock)
  bomb.classList.toggle('idle',p.flashCd>0)
 }
 // The press owns its payload. A long hold, lost finger or cancelled
 // selection must never turn into a throw when the pointer comes up.
 function pressBomb(id){
  if(bombPress||g.holding)return
  if(!bombChoice.hidden)return closeBombs()
  if(!g.p[payload]){note(tr('needs',tr(payload)));return}
  ZArmory.close()
  bomb.classList.add('pressed')
  bombPress={id,payload,timer:setTimeout(()=>{
   if(mode!=='play'||g.holding)return closeBombs()
   for(const card of bombCards){
    const kind=card.dataset.payload
    card.disabled=!g.p[kind]
    card.setAttribute('aria-pressed',String(kind===payload))
    card.querySelector('strong').textContent='×'+g.p[kind]
   }
   bombChoice.hidden=false;bomb.setAttribute('aria-expanded','true')
   if(id==='KeyG')bombChoice.querySelector('[aria-pressed=true]').focus({preventScroll:true})
  },360)}
 }
 function releaseBomb(id,commit){
  if(bombPress?.id!==id)return
  const press=bombPress
  clearTimeout(press.timer);bombPress=null;bomb.classList.remove('pressed')
  if(!commit)return closeBombs()
  if(bombChoice.hidden&&mode==='play')act(press.payload)
 }
 bombChoice.querySelector('header button').onclick=closeBombs
 for(const card of bombCards)card.onclick=()=>{
  if(mode!=='play'||bombChoice.hidden||!g.p[card.dataset.payload])return
  payload=card.dataset.payload
  closeBombs();bombHUD(g.p)
 }
 const tools=$('#tools'),holdHint=$('#holdHint'),building=$('#building')
 const toolButtons=all('#tools button'),meter=$('#building div')
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const lens=createBloodLens($('#bloodLens')),waveTitle=createWaveTitle($('#waveTitle'))
 let toolPress=null,hintTimer,cursor=null
 const contacts=new Map()
 function hideHint(){
  clearTimeout(hintTimer)
  holdHint.hidden=true
 }
 function toolName(b,bleeding=false){
  const key=b.dataset.act
  const name=tr(key==='trap'?'craft':key)+(bleeding?' · '+tr('bleeding'):'')
  const label=name+' · '+tr('holdLabel')+' '+tr('seconds',ZGame.holdSeconds[key])+(key==='barricade'?' · '+tr('barricadeHold'):'')
  b.setAttribute('aria-label',label)
  b.title=label
 }
 function cancelTool(hint=false){
  if(!toolPress)return
  const {button,job}=toolPress
  if(g.holding===job){
   g.cancelHold()
   if(hint&&!job.reinforcing){
    holdHint.hidden=false
    hintTimer=setTimeout(hideHint,1600)
   }
  }
  button.classList.remove('pressed','holding')
  button.style.removeProperty('--charge')
  if(job.progress===1&&!reduced.matches){
   button.animate([{filter:'brightness(1.9)'},{filter:'none'}],300)
  }
  toolPress=null
  $('#hud').classList.remove('busy')
  building.hidden=true
  if(job.key==='barricade')set('#building small',tr('craftRisk'))
 }
 function beginTool(button,id,mouse=false){
  if(toolPress||g.holding)return
  hideHint()
  const key=button.dataset.act
  g.action(key)
  if(!g.holding){
   if(g.p.work||g.p.cool||g.p.roll||g.p.stumble||g.p.dropFrom!=null)note(tr('busy'))
   return
  }
  toolPress={id,button,job:g.holding,startRect:button.getBoundingClientRect(),margin:mouse?6:16}
  button.classList.add('pressed','holding')
  $('#hud').classList.add('busy')
  $('#interact').hidden=true
  building.hidden=false
  const name=key==='trap'||key==='barricade'?tr(key==='trap'?'stake':key)+' · '+tr('log')+' ×1':tr(key)
  set('#building b',name)
  meter.setAttribute('aria-label',name)
  if(key==='barricade')set('#building small',tr('barricadeHold'))
  toolHUD()
 }
 function toolHUD(){
  if(!toolPress)return
  const {job,button}=toolPress
  if(g.holding!==job){cancelTool();return}
  if(job.reinforcing){
   const fence=g.traps.find(o=>o.id===job.id)
   const label=tr('barricadeReinforce',ZGame.REINFORCE_HP)
   set('#building b',label)
   if(meter.getAttribute('aria-label')!==label)meter.setAttribute('aria-label',label)
   const hp=fence?.max?'HP '+Math.ceil(fence.hp)+'/'+fence.max+' · ':''
   set('#building small',hp+tr('barricadeCost',g.p.wood))
  }
  const remaining=Math.ceil((job.duration-job.elapsed)*10)/10
  set('#building span',tr('seconds',remaining.toFixed(1)))
  meter.setAttribute('aria-valuenow',Math.floor(job.progress*100))
  $('#building i').style.transform='scaleX('+job.progress+')'
  button.style.setProperty('--charge',job.progress)
 }
 function audio(){
  if(muted&&g?.omen)warningHeard=false
  ZSound.mute(muted);icon($('#sound'),muted?'mute':'audio')
  const button=$('#sound')
  button.title=tr(muted?'unmute':'mute')
  button.setAttribute('aria-label',button.title)
 }
 const records=()=>tr('wins')+' '+nights+'　/　'+tr('best')+' '+best
 function showBest(){set('#best',best||nights?records():'')}
 function translate(){
  inherit();showBest();audio();syncObjective()
  for(const b of toolButtons)toolName(b)
  set('#start span',tr(ready?'start':'loading'))
 }
 addEventListener('zlanguagechange',translate)
 function fail(err){
  $('#error').hidden=false;$('#error').textContent=tr('noGL')+' '+err.message;console.error(err)
 }
 const elites={
  howler:{color:'#ffb732',seconds:ZGame.HOWL_SECONDS},
  charger:{color:'#ff5347',seconds:ZGame.CHARGE_SECONDS},
  spitter:{color:'#a9f342',seconds:ZGame.SPIT_SECONDS},
  guard:{color:'#64cbff'},hound:{color:'#fa57ad'}
 }
 let priorityUntil=0,arrivalAt=-1,arrivalKind='',fireLossUntil=0
 function note(text,warn=false,duration=2.6){
  if(!warn&&t<priorityUntil)return
  set('#guide',text);$('#guide').classList.toggle('warn',warn);until=t+duration;$('#guide').style.opacity='1'
 }
 // Solo holds the simulation on death. Co-op only freezes a local camera shot.
 let lossTime=0,delivery,fall=null
 const reel=ZHighlight.recorder(),highlight=$('#highlight')
 const gameOver=$('#gameOver'),stamp=$('#finalStamp')
 let playback=null,leadIn=null
 // Hold the monochrome last frame while the ink and match score appear.
 // Move the original stamp so a pending solo rank can still update it.
 function showGameOver(clip,result){
  leadIn={clip,result,remaining:1.9}
  const team=mode==='squadEnd'
  gameOver.classList.toggle('team',team)
  if(team){
   set('#teamTotal strong',result.querySelector('.waveMetrics b').textContent)
   set('#teamTotal span','WAVE '+g.waves.number+'  ·  '+tr('kills')+' '+g.waves.kills)
  }
  gameOver.prepend(stamp)
  gameOver.showModal()
  document.body.classList.add('showingLoss')
 }
 function closeGameOver(){
  leadIn=null
  gameOver.close()
  panel.prepend(stamp)
  document.body.classList.remove('showingLoss')
 }
 gameOver.oncancel=e=>{e.preventDefault();closeGameOver()}
 function advanceGameOver(dt){
  leadIn.remaining-=dt
  if(leadIn.remaining>0)return
  const {clip,result}=leadIn
  closeGameOver()
  if(!result.hidden&&result.closest('dialog[open]')&&!reduced.matches&&!$('dialog[open]:not(#panel,#squadLobby)'))playHighlight(clip)
 }
 function endReplay(restore=true){
  if(!playback)return
  playback=null
  highlight.close()
  document.body.classList.remove('replaying')
  if(restore){
   if(mode==='lose')view.draw(g,t,false,1,lossTime)
   else if(mode==='squadEnd')view.draw(g,t,false,1)
  }
 }
 function resetReplay(){
  if(leadIn)closeGameOver()
  endReplay(false)
  panel.classList.remove('reviewed')
  $('.playHighlight')?.remove()
 }
 function drawReplay(dt){
  try{
   t+=playback.step(dt,view.fx)
   view.draw(playback.world,t,false,1)
   const progress=playback.world.replay.progress
   $('.highlightTime i').style.transform='scaleX('+progress+')'
   if(progress>=1)endReplay()
  }catch(err){
   console.warn('Highlight unavailable',err)
   endReplay()
  }
 }
 // Generate the grain once, then move the same small tile over the film.
 // No reads from the 3D canvas or full-screen per-frame pixel work.
 function filmStock(){
  const grain=$('.filmGrain')
  if(grain.style.backgroundImage)return
  const tile=document.createElement('canvas')
  tile.width=tile.height=192
  const ctx=tile.getContext('2d')
  if(!ctx)return
  const frame=ctx.createImageData(tile.width,tile.height),bytes=frame.data
  for(let i=0;i<bytes.length;i+=4){
   bytes[i]=bytes[i+1]=bytes[i+2]=Math.random()*255
   bytes[i+3]=255
  }
  ctx.putImageData(frame,0,0)
  grain.style.backgroundImage='url('+tile.toDataURL()+')'
 }
 function playHighlight(clip){
  if(playback||!['lose','squadEnd'].includes(mode))return
  const labels={rescue:'clipRescue',counter:'clipDodge',combo:'clipCombo',kill:'clipKill',boss:'eliteKill',grenade:'grenade'}
  set('#highlightStage',clip.wave?'WAVE '+clip.wave:'DAY '+String(clip.day).padStart(2,'0'))
  set('#highlightPlayer',clip.name)
  set('#highlightPoints',clip.points+' PT')
  const bonuses=[]
  if(clip.bossPoints)bonuses.push(tr('clipBossBonus')+' +'+clip.bossPoints)
  if(clip.savePoints)bonuses.push(tr('clipSaveBonus')+' +'+clip.savePoints)
  set('#highlightAction',bonuses.join('  ·  ')||tr(labels[clip.kind]))
  set('#highlightStreak strong',clip.count)
  filmStock()
  playback=ZHighlight.player(clip)
  if(mode==='lose')panel.classList.add('reviewed')
  highlight.showModal()
  document.body.classList.add('replaying')
  drawReplay(0)
 }
 function offerReplay(){
  const clip=reel.finish()
  const result=mode==='lose'?$('#report'):$('#squadLobby[open] :is(#waveResult,#squadResult):not([hidden])')
  if(!clip||!result)return
  const button=document.createElement('button'),mark=document.createElement('i')
  button.type='button';button.className='playHighlight'
  icon(mark,'play')
  button.append(mark,tr('clipReplay'))
  button.onclick=()=>playHighlight(clip)
  if(mode==='lose')result.append(button)
  else result.querySelector('.waveMetrics').after(button)
  if(!reduced.matches&&!$('dialog[open]:not(#panel,#squadLobby)'))showGameOver(clip,result)
 }
 $('#highlightSkip').onclick=()=>endReplay()
 highlight.oncancel=e=>{e.preventDefault();endReplay()}
 function emit(e){
  if(!suspended)reel.event(e)
  if(e.type==='fireHit'){
   fireLossUntil=t+1.2
   const damage='−'+Math.ceil(e.damage)+'%'
   fireMeter.el.dataset.loss=damage
   $('#fuel').dataset.loss=damage
   ZSound.play('fireHit',0,e,g.p);view.fx(e)
   return
  }
  if(e.type==='surge'){ZSound.play('surge');return}
  if(e.type==='chargerRush'||e.type==='spitterBurst'){
   if(e.type==='spitterBurst')view.fx(e)
   ZSound.play(e.type,0,e,g.p)
   return
  }
  if(e.type==='eliteKill'||/^(howler|charger|spitter|guard|hound)/.test(e.type)){
   const charge=e.type==='howlerCharge',cast=e.type.endsWith('Cast'),call=e.type==='howlerCall'
   const duration=charge?ZGame.HOWL_SECONDS:cast?elites[e.type.slice(0,-4)].seconds:2.6
   const key=charge&&(!g.squad||g.squad.filter(m=>m.hp>0).length<2)?'howlerSolo':e.type
   // A simultaneous flashbang or grenade notice must not bury an interrupt.
   priorityUntil=0
   let message=tr(key)
   if(e.type.endsWith('Arrive')){
    const kind=e.type.slice(0,-6)
    // Paired arrivals can share a single snapshot. Keep both names on
    // screen, and signal the flashbang counter for armoured encounters.
    if(t-arrivalAt<.45&&arrivalKind&&arrivalKind!==kind){
     const icons=kind==='guard'||arrivalKind==='guard'?'  ⚡':''
     message='◆ '+tr(arrivalKind+'Name')+' ＋ '+tr(kind+'Name')+icons
    }
    arrivalAt=t;arrivalKind=kind
   }
   note(message,!e.type.endsWith('Kill')&&e.type!=='howlerStop',duration)
   if(!cast)priorityUntil=t+(charge?duration:1.6)
   if(charge||call||cast||e.type==='guardBlock'||e.type.endsWith('Arrive'))ZSound.play(e.type,0,e,g.p)
   return
  }
  if(e.type==='restock'){note(tr('squadRestock'),false,1.9);return}
  if(e.type==='friendly'){
   const down=e.fatal||!e.damage // Legacy hosts only reported lethal hits.
   note(tr(down?'friendly':'friendlyHit',e.slot+1,e.victim+1,e.damage),true,down?3:1.5)
   return
  }
  if(e.type==='lose'||(e.type==='hurt'&&g?.biter))return
  if(e.type==='hurt'&&e.damage>=30)lens.splash()
  if(e.type==='note'){note(ZLang.notice(e.text),e.warn);return}
  if(e.type==='pickup'&&e.supply){
   const sender=g.squad.find(m=>m.slot===e.slot)
   const receiver=g.squad.find(m=>m.slot===e.recipient)
   const from=(sender?.cpu?'CPU':'P')+(e.slot+1),to=(receiver?.cpu?'CPU':'P')+(e.recipient+1)
   // A crate is handed over one unit at a time. Count a run of rounds
   // as one receipt instead of playing a pickup chime for each bullet.
   const repeat=sender?.cpu&&delivery?.from===from&&delivery.to===to&&delivery.key===e.supply&&t-delivery.time<.55
   delivery={from,to,key:e.supply,time:t,count:repeat?delivery.count+1:1}
   note(from+' → '+to+' · '+tr(ZGame.gifts[e.supply])+' ×'+delivery.count,false,1.8)
   if(repeat)return
  }
  if(e.type==='flashLoot'){
   note((e.vaccine?tr('vaccine')+' +1 · ':'')+tr('flashbang')+' +'+e.added)
   return
  }
  if(e.type==='noFlashbang'){note(tr('needs',tr('flashbang')));return}
  if(e.type==='noGrenade'){note(tr('needs',tr('grenade')));return}
  if(e.type==='grenade')note(tr(e.kills?'grenadeKills':e.count?'grenadeHits':'grenadeMiss',e.kills||e.count),false,1.9)
  if(e.type==='flashbang')note(e.count?tr('blinded',e.count):tr('missedFlash'),false,1.9)
  if(e.type==='heal'&&e.gain)note(tr(e.stopped?'bandaged':'heal')+' · HP +'+e.gain)
  if(e.type==='oil'){note(e.added?tr('lightOil')+' +'+tr('seconds',Math.ceil(e.added)):tr('oilFull'));return}
  if(!e.silent&&e.type!=='drip')ZSound.play(e.type==='counter'?'pickup':e.type,0,e,g?.p)
  view.fx(e)
 }
 function reset(){
  cancelTool();hideHint();ZArmory.close();closeBombs()
  contacts.clear();keys.clear();press=stickId=aim=cursor=origin=null;dx=dz=0;running=false
  stick.removeAttribute('style');stick.firstElementChild.removeAttribute('style');all('.pressed').forEach(el=>el.classList.remove('pressed'))
 }
 function intro(){
  resetReplay();reel.reset()
  endOmen()
  clearFall()
  priorityUntil=0
  stopDrop()
  clearSignals()
  if(squad)ZSquadUI.reset()
  waveTitle(null)
  lens.reset()
  if(suspended)clearTutorial()
  language.hidden=false
  ZRank.reset()
  if(refresh){location.reload();return}
  $('#victory').hidden=true
  reset();mode=document.body.dataset.mode='intro';panel.close();ZSound.suspend()
  g=ZGame.start(view.obstacles,502,undefined,null,view.terrain)
  Object.assign(g.p,{x:.48,z:3.65,a:-1.77})
  for(const [k,x,z] of [['walker',-4.45,.23],['walker',-5.24,-2.9],['runner',2.55,-.67],['walker',2,-4.6],['brute',-2.55,-4.14]]){
   g.spawn(k,x,z)
  }
  $('#pain').style.opacity='0';showBest()
 }
 function begin(advance=false){
  if(!ready)return
  clearFall()
  const teach=mode==='intro'&&!learned
  lens.reset()
  language.hidden=true
  $('#victory').hidden=true
  reset();panel.close();acc=0;last=performance.now()
  mode=document.body.dataset.mode='play'
  if(!teach){ZSound.start();ZSound.resume();ZSound.play('click')}
  fitHUD()
  soloSeed=(Math.random()*4294967296)>>>0
  g=ZGame.start(view.obstacles,soloSeed,e=>e.slot==null?emit(e):squad.event(e),profile.plan,view.terrain,advance===true?g:null)
  g.prepare();fireLossUntil=0
  resetReplay();reel.begin(g,advance===true,profile.name||ZSquadUI.playerName())
  nextAlert=nextRadar=0;woundState='';payload='grenade';lastFlash=0
  ZRank.begin(g)
  note(tr('warning'),false,4.6);hud()
  if(teach)openTutorial(false)
  else resumeDrop()
 }
 // The live session stays untouched, even when the guide is opened mid-bite.
 // Use the normal play inputs, but keep the DOM in tutorial mode so global
 // armory and lantern shortcuts cannot reach the suspended player.
 const tutorial=$('#tutorial')
 let learned=read('tutorial')==='1',suspended=null
 const cues={
  Move:['wood','#stick,#motion'],Loot:['wood','#interact'],Fire:['fire','#interact'],
  Energy:['meal','[data-act=cook]'],Trap:['trap','[data-act=trap]'],Dark:['lantern','#lamp'],
  Attack:['axe','[data-act=attack]'],Fight:['roll','[data-act=dodge]'],
  Bomb:['grenade','[data-act=flashbang]'],Done:['check','']
 }
 function openTutorial(replay){
  if(suspended)return
  panel.close();reset()
  suspended={game:g,replay,payload,lastFlash,acc,nextAlert,notice:$('#guide').textContent,
   warn:$('#guide').classList.contains('warn'),remaining:Math.max(0,until-t)}
  mode='play';document.body.dataset.mode='tutorial'
  g=ZGame.start(view.obstacles,502,emit,null,view.terrain,null,true)
  payload='grenade';lastFlash=nextRadar=acc=phase=0;woundState=''
  tutorial.hidden=false
  ZSound.start();ZSound.resume()
  fitHUD();hud();view.draw(g,t);placeMeters()
  last=performance.now()
 }
 function renderTutorial(){
  const {topic,index,total,passed}=g.lesson
  const done=topic==='Done',success=!!passed||done
  if(tutorial.dataset.topic===topic&&tutorial.classList.contains('passed')===success)return
  tutorial.dataset.topic=topic
  tutorial.classList.toggle('passed',success)
  const [symbol,targets]=cues[topic]
  icon($('#tutorial h2 i'),success?'check':symbol)
  const title=topic==='Energy'?'guideSatiety':done||topic==='Move'&&!suspended.replay?'tutorialGoal':'tutorial'+topic
  const body=topic==='Bomb'?'trainingBlast':'tutorial'+topic
  set('#tutorialTitle',tr(title))
  set('#tutorialText',done?tr('tutorialGoalText'):tr(body+(phone?'Touch':'PC')))
  set('#tutorialTag',tr(done?'tutorialDone':'tutorialSafe'))
  set('#tutorialStep',Math.min(index+1,total)+' / '+total)
  $('#tutorialTrack div').style.width=(index+(passed?1:0))/total*100+'%'
  $('#tutorialEnergy').hidden=topic!=='Energy'
  $('#tutorialReturn').hidden=!(done&&suspended.replay)
  $('#tutorialSkip').hidden=done
  $('#tutorialNext').hidden=!done
  set('#tutorialNext span',tr(suspended.replay?'resume':'tutorialStart'))
  for(const el of all('.teaching'))el.classList.remove('teaching')
  if(targets)for(const el of all(targets))el.classList.add('teaching')
  if(passed)ZSound.play('pickup')
 }
 function clearTutorial(){
  tutorial.hidden=true
  delete tutorial.dataset.topic
  for(const el of all('.teaching'))el.classList.remove('teaching')
  suspended=null
 }
 function finishTutorial(){
  if(!suspended||mode!=='play')return
  reset()
  const saved=suspended
  clearTutorial()
  learned=true;write('tutorial','1')
  g=saved.game;payload=saved.payload;lastFlash=saved.lastFlash;nextAlert=saved.nextAlert;acc=saved.acc
  nextRadar=phase=0;woundState=''
  document.body.dataset.mode='play'
  if(saved.remaining)note(saved.notice,saved.warn,saved.remaining)
  else{$('#guide').style.opacity='0';until=t}
  hud();view.draw(g,t);placeMeters()
  last=performance.now()
  ZSound.play('click')
  resumeDrop()
 }
 $('#tutorialNext').onclick=$('#tutorialSkip').onclick=finishTutorial
 $('#tutorialReplay').onclick=()=>openTutorial(true)
 function advice({key,value}){
  const symbols={tipMeal:'meal',tipDodge:'roll',tipRest:'bolt',tipBite:'roll',tipWork:'radar',
   tipGrenade:'grenade',tipFlash:'flashbang',tipTrap:'trap',tipTrip:'lantern',tipFall:'pin'}
  const line=document.createElement('span'),symbol=document.createElement('i')
  line.id='lossTip'
  icon(symbol,symbols[key])
  line.append(symbol,tr(key,value))
  return line
 }
 function show(which){
  reset()
  if(which==='pause'){warningHeard=false;squad?.suspend();mode=document.body.dataset.mode='pause';ZSound.suspend()}
  const final=which==='lose'
  panel.dataset.kind=which
  set('#subhead',({help:'FIELD GUIDE',pause:'PAUSED',lose:'GAME OVER'})[which])
  set('#panelTitle',tr(which==='help'?'guide':which==='pause'?'paused':g.reason==='bite'?'bitten':g.reason==='fall'?'cliff':'lost'))
  $('#manual').hidden=final;$('#report').hidden=!final;$('#back').hidden=which==='help'
  if(final){
   const secs=Math.floor(g.t)
   const time=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')
   const header=document.createElement('strong')
   header.textContent='DAY '+String(g.day).padStart(2,'0')+' · '+tr('survived')+' '+time+'　'+tr('kills')+' '+g.kills
   $('#report').replaceChildren(header,tr('supplies')+' '+g.looted+'　'+tr('traps')+' '+g.made+'　'+tr('meals')+' '+g.meals,document.createElement('br'),records())
   if(g.tip)$('#report').append(advice(g.tip))
  }
  set('#go',tr(which==='help'?'back':final?'retry':'resume'))
  panel.showModal();panel.scrollTop=0
  requestAnimationFrame(()=>{panel.scrollTop=0})
 }
 function close(){
  if(!panel.open)return
  if(panel.classList.contains('tuning'))return tuneHUD(false)
  if(panel.dataset.kind==='pause'){
   mode='play';document.body.dataset.mode=suspended?'tutorial':'play';ZSound.resume();panel.close();last=performance.now();resumeDrop()
  }else if(panel.dataset.kind==='help')panel.close()
  else intro()
 }
 function pause(){
  if(mode!=='play')return
  if(g.squad){reset();return}
  show('pause')
 }
 function beginSquad(game,joined){
  clearSignals()
  clearFall()
  delivery=null;dropAllowed=false
  resetReplay();reel.begin(game)
  if(joined){fitHUD();hud();return}
  reset();panel.close();language.hidden=true
  lens.reset();priorityUntil=until=0
  waveTitle(null)
  g=game;g.prepare();fireLossUntil=0;acc=0;last=performance.now()
  mode=document.body.dataset.mode='play'
  ZSound.start();ZSound.resume()
  nextAlert=nextRadar=0;woundState='';payload='grenade';lastFlash=0
  ZRank.begin(g)
  fitHUD();hud()
 }
 function initSquad(){
  if(location.protocol==='file:'||window.ZAssets)return
  if(profile.plan&&invited()){location.reload();return}
  function standardize({mode,code}){
   if(!profile.plan)return false
   location.href=location.pathname+'?squad'+(mode==='join'?'#squad='+code:'')
   return true
  }
  function standby(){
   resetReplay();reel.reset()
   clearFall();reset();waveTitle(null)
   mode=document.body.dataset.mode='squadEnd'
   ZSound.suspend()
  }
  squad=ZSquad.init({view,emit,onSignal,begin:beginSquad,home:intro,solo,stopDrop,standardize,standby,
   notify:(key,n)=>note(tr(key,n),key==='squadDown')})
  // Keep the two game modes together. Join permission and help are options.
  const options=document.createElement('div')
  options.className='playOptions'
  start.parentNode.after(options)
  options.append($('#squadAllow'),$('#help'))
  if(profile.plan){
   // Rebuild the scene only on devices with a custom solo camp.
   $('#squadOpen').onclick=()=>{location.href=location.pathname+'?squad'}
   addEventListener('hashchange',()=>{if(invited()&&mode==='intro')location.reload()})
  }
  if(standard){
   if(new URLSearchParams(location.search).get('squad')==='allow'){
    $('#squadAllow').click()
    ZSquadUI.offer(null)
   }else if(!invited())$('#squadOpen').click()
   $('#squadLobby').addEventListener('close',()=>{
    if(mode==='intro'&&!$('#squadLobby').open)location.replace(location.pathname)
   })
   start.onclick=()=>location.replace(location.pathname)
  }
 }
 function finish(){
  squad?.suspend()
  ZRank.finish(g)
  reset()
  mode=document.body.dataset.mode=g.result
  best=Math.max(best,g.kills);if(mode==='win'&&g.day===50)wins++
  if(mode==='win')write('nights',++nights)
  write('wins',wins);write('kills',best)
  if(mode==='win'){
   wonAt=performance.now()
   const final=g.day===50
   view.celebrate(0,final)
   set('#victory > b','DAY '+String(g.day).padStart(2,'0')+'  ·  05:00')
   set('#victory h2',tr(final?'win':'nightClear'))
   set('#victory p',tr('kills')+' '+g.kills+'　'+tr('traps')+' '+g.made+'　'+tr('meals')+' '+g.meals)
   set('#again',final?tr('retry'):'DAY '+String(g.day+1).padStart(2,'0')+' ▶')
   $('#victory').hidden=false
   return
  }
  lossTime=0
  mode=document.body.dataset.mode='dying'
  lens.reset()
  if(g.biter)ZSound.play('snarl',0,{kind:g.biter.kind,elite:g.biter.elite})
  lastMoment(0)
 }
 const shotLength=2.04
 // Only the presentation clock pauses on a death shot. The authoritative
 // game and the connected player's input acknowledgements continue to tick.
 function drawLoss(world,previous,seconds){
  if(world.biter&&previous<.83&&seconds>=.83){
   ZSound.play('bite')
   lens.splash()
   lens.update(world.p,world.t)
  }
  if(previous<1.34&&seconds>=1.34)ZSound.play('lose')
  const fade=Math.max(0,Math.min(1,(seconds-1.31)/.46))
  document.body.style.setProperty('--ash',String(fade))
  view.draw(world,t,false,1,seconds)
 }
 function clearFall(){
  if(!fall)return
  fall=null
  document.body.classList.remove('squadLoss','squadShot')
  document.body.style.removeProperty('--ash')
  reset();lens.reset()
 }
 function squadMoment(dt){
  const me=squad.localPlayer()
  if(!me||me.hp>0){clearFall();return false}
  if(!fall){
   reset();lens.reset()
   // The simulation switches g.p to a survivor immediately. Pin the actual
   // victim and attacker without ever selecting or steering that survivor.
   const enemy=me.biterId!=null&&g.enemies.find(e=>e.id===me.biterId)
   const biter=enemy?{...enemy,dead:0,speed:0}:null
   const p={...me,holding:null}
   const world={...g,p,biter,holding:null,enemies:biter?g.enemies.map(e=>e===enemy?biter:e):g.enemies.slice()}
   endOmen()
   fall={world,time:0}
   document.body.classList.add('squadLoss')
   document.body.style.setProperty('--ash',fall.time?'1':'0')
   if(!fall.time){
    document.body.classList.add('squadShot')
    if(biter)ZSound.play('snarl',0,{kind:biter.kind,elite:biter.elite})
   }
  }
  if(fall.time<shotLength){
   const previous=fall.time
   fall.time=Math.min(shotLength,previous+dt)
   drawLoss(fall.world,previous,fall.time)
   return true
  }
  if(fall.world){
   fall.world=null
   lens.reset()
   document.body.classList.remove('squadShot')
  }
  return false
 }
 function lastMoment(dt){
  const previous=lossTime
  lossTime=Math.min(shotLength,lossTime+dt)
  t+=lossTime-previous
  drawLoss(g,previous,lossTime)
  if(lossTime>=shotLength){
   mode=document.body.dataset.mode='lose'
   show('lose');offerReplay()
   const lost=g
   setTimeout(()=>{if(mode==='lose'&&lost===g)ZSound.suspend()},1850)
  }
 }
 $('#again').onclick=()=>begin(g.day<50);$('#home').onclick=intro
 start.onclick=trySolo
 $('#help').onclick=()=>show('help');$('#pause').onclick=pause
 $('#go').onclick=()=>mode==='lose'?begin():close()
 $('#back').onclick=intro;panel.oncancel=e=>{e.preventDefault();close()}
 $('#sound').onclick=()=>{muted=!muted;audio();write('mute',muted?'1':'0');if(!muted&&mode==='play')ZSound.start()}
 const full=$('#fullscreen'),root=document.documentElement,screenGuide=$('#screenGuide')
 const appleMobile=/iPhone|iPod|iPad/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
 const standalone=matchMedia('(display-mode: standalone)')
 const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement)
 function fullscreenState(){
  const active=isFull()
  full.hidden=!active&&(navigator.standalone===true||standalone.matches)
  full.setAttribute('aria-pressed',String(active))
  full.title=tr(active?'exitScreen':'screen')
  full.setAttribute('aria-label',full.title)
  icon(full,active?'exitScreen':'full')
 }
 fullscreenState()
 addEventListener('zlanguagechange',fullscreenState)
 for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,fullscreenState)
 standalone.addEventListener?.('change',fullscreenState)
 let pausedForGuide=false
 function explainFullscreen(){
  if(screenGuide.open||panel.open||document.querySelector('#ranking[open]'))return
  if(mode==='play'&&g.squad){note(tr(appleMobile?'safariBars':'unavailable'),false,5);return}
  pausedForGuide=mode==='play'
  if(pausedForGuide){warningHeard=false;squad?.suspend();reset();mode=document.body.dataset.mode='pause';ZSound.suspend()}
  set('#screenSteps',tr(appleMobile?'safariBars':'unavailable'))
  $('#screenInstall').hidden=!appleMobile
  set('#screenClose',tr(pausedForGuide?'resume':'close'))
  screenGuide.showModal()
 }
 $('#screenClose').onclick=()=>screenGuide.close()
 screenGuide.onclose=()=>{
  if(pausedForGuide&&mode==='pause'){
   mode='play';document.body.dataset.mode=suspended?'tutorial':'play';last=performance.now();ZSound.resume();resumeDrop()
  }
  pausedForGuide=false
 }
 full.onclick=async()=>{
  try{
   if(isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
   else if(document.fullscreenEnabled&&root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'})
   else if(document.webkitFullscreenEnabled&&root.webkitRequestFullscreen)await root.webkitRequestFullscreen()
   else explainFullscreen()
  }catch{explainFullscreen()}
  fullscreenState()
 }
 document.addEventListener('webkitfullscreenerror',explainFullscreen)
 const map={KeyQ:'heal',KeyR:'swap',KeyE:'use',KeyF:'cook',KeyB:'trap',KeyV:'barricade',Space:'dodge',KeyK:'dodge'}
 const held=(k,k2)=>(keys.has(k)||keys.has(k2))?1:0
 function axes(){return {x:dx+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),z:dz+held('KeyS','ArrowDown')-held('KeyW','ArrowUp')}}
 function act(key){
  const {x,z}=axes()
  if(mode!=='play'||g.holding)return
  g.action(key,key==='dodge'&&Math.hypot(x,z)>.1?Math.atan2(x,z):null,{x,z})
 }
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||panel.open||$('#squadLobby')?.open||screenGuide.open||e.isComposing||e.target.matches?.('input,textarea,select,[contenteditable]'))return
  if(mode==='intro'&&e.code==='Enter'&&e.target===document.body){start.click();return}
  if(mode!=='play'||fall)return
  if(g.practice){
   if(e.code==='Escape'){e.preventDefault();finishTutorial();return}
   if(e.code==='KeyL'){if(!e.repeat)act('lantern');return}
   if(e.code==='Enter'&&g.lesson.topic==='Done'){e.preventDefault();finishTutorial();return}
   if(e.code==='KeyG'&&g.lesson.key!=='grenade')return
  }
  if((e.target===objectiveToggle||supply.contains(e.target))&&(e.code==='Enter'||e.code==='Space'))return
  if(e.code==='KeyG'){
   e.preventDefault()
   if(!e.repeat)pressBomb(e.code)
   return
  }
  if(!bombChoice.hidden){
   if(e.code==='Escape'){e.preventDefault();closeBombs();return}
   if(e.code==='Space'&&bombChoice.contains(e.target))return
   if(e.code==='KeyR'||map[e.code])closeBombs()
  }
  const key=(e.code==='Space'||e.code==='Enter')&&toolButtons.includes(e.target)?e.target.dataset.act:map[e.code]
  if(Object.hasOwn(ZGame.holdSeconds,key)){
   e.preventDefault()
   if(!e.repeat)beginTool($('[data-act='+key+']'),e.code)
   return
  }
  if(e.code==='Escape'||e.code==='KeyP'){
   // Escape would otherwise also dismiss the newly opened native dialog.
   e.preventDefault();pause();return
  }
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
  if(!e.repeat){
   if(map[e.code])act(map[e.code])
   if(e.code==='KeyJ'){cursor=null;act('attack')}
  }
  keys.add(e.code)
 })
 addEventListener('keyup',e=>{
  keys.delete(e.code)
  if(e.code==='KeyG')releaseBomb(e.code,true)
  if(toolPress?.id===e.code)cancelTool(true)
 })
 // Only a direct press can start a job. Once held, allow thumb drift across
 // the button and its rim. Browser bars may move the button under a still finger.
 function onTool({clientX:x,clientY:y}){
  const {startRect,button,margin}=toolPress
  const inside=r=>x>=r.left-margin&&x<=r.right+margin&&y>=r.top-margin&&y<=r.bottom+margin
  return inside(startRect)||inside(button.getBoundingClientRect())
 }
 const swap=$('[data-act=swap]'),attackButton=$('[data-act=attack]')
 const control=target=>target===board?board:target?.closest?.('button[data-act]')
 function down(b,id,e,mouse=false){
  if(contacts.has(id))release(id)
  if(g.practice){
   if(b===board&&g.lesson.topic!=='Move')return
   if(b!==board&&!b.classList.contains('teaching'))return
  }
  const steering=!mouse&&b===board&&e.clientX<innerWidth*.5
  if(!bombChoice.hidden&&!steering){
   closeBombs()
   if(b===board||b===bomb)return
  }
  // A thumb landing on the edge of the round attack control must not
  // aim toward the bottom right. Never take over another button.
  if(b===board&&!mouse&&e.clientX>=innerWidth*.5){
   const r=attackButton.getBoundingClientRect()
   if(r.width&&Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)<=r.width/2+9)b=attackButton
  }
  contacts.set(id,b)
  if(b===board){
   cursor=null
   if(steering){
    // A second contact on the movement side must never start an attack.
    if(stickId!==null)return
    const w=stick.clientWidth,h=stick.clientHeight
    origin={x:e.clientX,y:e.clientY,radius:w*.36||45};stickId=id
    stick.style.left=e.clientX-w/2+'px';stick.style.top=e.clientY-h/2+'px'
   }else if(e.button===2)act('dodge')
   else{press=id;drag(id,e,mouse);g.action('attack',aim)}
   return
  }
  if(b===swap){ZArmory.start(id);return}
  if(b.parentElement===tools){beginTool(b,id,mouse);return}
  if(b===bomb){pressBomb(id);return}
  b.classList.add('pressed')
  if(b.dataset.act==='attack'){cursor=aim=null;press=id}
  act(b.dataset.act)
 }
 function drag(id,e,mouse=false){
  if(toolPress?.id===id){if(!onTool(e))cancelTool();return}
  if(mouse&&mode==='play'){
   if(contacts.has(id)&&contacts.get(id)!==board)return
   cursor={x:e.clientX,y:e.clientY,at:g.t}
   if(press===id)aim=view.heading(cursor.x,cursor.y,g.p)
   return
  }
  if(id===stickId){
   const x=e.clientX-origin.x,z=e.clientY-origin.y,d=Math.hypot(x,z),r=origin.radius
   const f=Math.min(1,r/(d||1));dx=x*f/r;dz=z*f/r;running=d>r*(running?1.31:1.48)
   stick.firstElementChild.style.transform='translate('+x*f+'px,'+z*f+'px)'
  }else if(press===id&&contacts.get(id)===board)aim=view.heading(e.clientX,e.clientY,g.p)
 }
 // Only an actual up event may commit a throw or weapon selection.
 function release(id,up=null){
  const b=contacts.get(id)
  if(!b)return
  contacts.delete(id)
  if(b===objectiveToggle){
   if(up&&b.contains(document.elementFromPoint(up.clientX,up.clientY)))b.click()
   return
  }
  if(b===swap){ZArmory.release(id,up);return}
  if(id===toolPress?.id)cancelTool(up&&onTool(up))
  if(b===bomb){releaseBomb(id,up&&(!bombChoice.hidden||b.contains(document.elementFromPoint(up.clientX,up.clientY))));return}
  if(b!==toolPress?.button)b.classList.remove('pressed')
  if(id===stickId){
   stickId=origin=null;dx=dz=0;running=false
   stick.removeAttribute('style');stick.firstElementChild.removeAttribute('style')
  }
  if(id===press)press=aim=null
 }
 board.oncontextmenu=tools.oncontextmenu=e=>e.preventDefault()
 board.onpointerleave=e=>{if(e.pointerType==='mouse'&&press===null)cursor=null}
 for(const b of all('[data-act]')){
  if(b!==swap&&b.parentElement!==tools)b.onclick=e=>{if(!e.detail&&!e.pointerType)act(b===bomb?payload:b.dataset.act)}
 }
 // Safari can lose a pointer's release during system gestures. Native
 // TouchLists also tell us which fingers are STILL down. Reconcile them
 // before a new action, without cancelling a second finger that's aiming.
 const nativeTouch='ontouchstart' in window||navigator.maxTouchPoints>0&&'TouchEvent' in window
 const touchId=t=>'touch:'+t.identifier
 function fingerDown(touches,id){
  for(const t of touches)if(touchId(t)===id)return true
  return false
 }
 function touchInput(e){
  if(mode!=='play')return
  const start=e.type==='touchstart',move=e.type==='touchmove'
  if(!start&&!move)for(const t of e.changedTouches)release(touchId(t),e.type==='touchend'?t:null)
  for(const id of contacts.keys()){
   if(typeof id==='string'&&!fingerDown(e.touches,id))release(id)
  }
  if(!start&&!move)return
  for(const t of e.changedTouches){
   const id=touchId(t),target=t.target||e.target
   // A second finger may not generate click while steering. Commit on
   // release inside the tab, never on a cancelled touch or a drag off it.
   if(start&&e.touches.length>1&&objectiveToggle.contains(target)){
    if(e.cancelable)e.preventDefault()
    contacts.set(id,objectiveToggle)
    continue
   }
   const b=start?control(target):contacts.get(id)
   if(!b||b.disabled)continue
   if(e.cancelable)e.preventDefault()
   if(start)down(b,id,t)
   else drag(id,t)
  }
 }
 if(nativeTouch)for(const type of ['touchstart','touchmove','touchend','touchcancel'])
  addEventListener(type,touchInput,{capture:true,passive:false})
 // Keep mouse, stylus and pointer-only platforms on a single separate path.
 addEventListener('pointerdown',e=>{
  if(mode!=='play'||nativeTouch&&e.pointerType==='touch')return
  const b=control(e.target)
  if(!b||b.disabled||e.button!==0&&!(b===board&&e.button===2))return
  e.preventDefault()
  try{b.setPointerCapture(e.pointerId)}catch{} // window listeners still track it
  down(b,e.pointerId,e,e.pointerType==='mouse')
 })
 addEventListener('pointermove',e=>{
  if(mode!=='play'||nativeTouch&&e.pointerType==='touch')return
  if(contacts.has(e.pointerId)||e.target===board)drag(e.pointerId,e,e.pointerType==='mouse')
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])addEventListener(type,e=>{
  if(!nativeTouch||e.pointerType!=='touch')release(e.pointerId,type==='pointerup'?e:null)
 })
 addEventListener('blur',pause)
 addEventListener('pagehide',pause)
 let viewportWidth=innerWidth
 function onViewportResize(){
  // Collapsing browser bars change only the height. Keep active fingers
  // attached until the user lifts them. Rotation starts a fresh gesture.
  if(innerWidth!==viewportWidth||!nativeTouch)reset()
  viewportWidth=innerWidth
  fitHUD()
  if(playback)return
  if(mode==='lose'||mode==='dying')view.draw(g,t,false,1,lossTime)
  if(mode==='squadEnd'&&g.result)view.draw(g,t,false,1)
  if(mode==='pause'){view.draw(g,t);placeMeters()}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){warningHeard=false;pause()}})
 const seatColors=['#ffcf67','#58e9d3','#79beff','#ef98f3']
 const signals=new Map()
 function clearSignals(){
  for(const {pin} of signals.values())pin.remove()
  signals.clear()
 }
 function onSignal(slot,kind){
  if(mode!=='play'||!g?.squad)return
  ZSquadUI.showSignal(slot,kind)
  if(slot<0||slot===squad.localPlayer()?.slot)return
  let entry=signals.get(slot)
  if(!entry){
   const pin=document.createElement('span')
   pin.className='overhead signalPin';pin.hidden=true
   pin.setAttribute('aria-hidden','true');pin.style.color=seatColors[slot]
   pin.textContent=(g.squad.find(m=>m.slot===slot)?.cpu?'CPU':'P')+(slot+1)
   $('#hud').append(pin)
   entry={pin};signals.set(slot,entry)
  }
  entry.until=performance.now()+3000
  nextRadar=0
 }
 function placeSignals(w,h){
  const now=performance.now()
  for(const [slot,{pin,until}] of signals){
   if(now>=until||!g.squad?.some(m=>m.slot===slot)){
    pin.remove();signals.delete(slot);continue
   }
   const pt=view.mateAnchor(slot)
   showHUD(pin,!!pt)
   if(pt)pin.style.transform='translate3d('+Math.round(w*(1+pt.x)/2)+'px,'+Math.round(h*(1-pt.y)/2-17)+'px,0) translate(-50%,-100%)'
  }
 }
 const radar=$('#radar').getContext('2d')
 // Keep numbers at the rim: distant openings can all project onto the
 // same few pixels, and a crowd should never cover the remaining HP.
 const gateHP=$('#gateHP')
 const gateRows=Array.from('ABC',letter=>{
  const row=document.createElement('div')
  row.hidden=true
  row.setAttribute('role','meter')
  row.setAttribute('aria-label',letter)
  row.setAttribute('aria-valuemin','0')
  row.innerHTML='<b>'+letter+'</b><span></span><i></i>'
  gateHP.append(row)
  return {row,value:row.querySelector('span'),fill:row.querySelector('i'),hp:0,max:0}
 })
 function gateStatus(i,panel,bright){
  const entry=gateRows[i],{row,value,fill}=entry
  if(!panel){
   if(!row.hidden)row.hidden=true
   return
  }
  const {hp,max}=panel
  if(entry.hp!==hp||entry.max!==max){
   entry.hp=hp;entry.max=max
   value.textContent=hp
   row.setAttribute('aria-valuemax',max)
   row.setAttribute('aria-valuenow',hp)
   entry.fraction=hp/max
   entry.critical=entry.fraction<=.3
   entry.color=entry.critical?'#ff8176':entry.fraction<=.5?'#ffbf5e':'#72f3c7'
   fill.style.width=100*entry.fraction+'%'
   row.style.setProperty('--hp',entry.color)
   row.classList.toggle('critical',entry.critical)
  }
  if(row.hidden)row.hidden=false
  row.classList.toggle('flash',entry.critical&&bright)
  return entry
 }
 function mapDraw(){
  const b=radar;b.clearRect(0,0,300,300);b.save();b.translate(150,150)
  const circle=(x,z,r,c,fill=true)=>{b.beginPath();b.arc(x,z,r,0,Math.PI*2);if(fill){b.fillStyle=c;b.fill()}else{b.lineWidth=2;b.strokeStyle=c;b.stroke()}}
  circle(0,0,146,'#091918d6');circle(0,0,145,'#fcfff65e',false);circle(0,0,76,'#fcfff625',false)
  b.save()
  for(let tick=0;tick<48;tick++){
   b.rotate(Math.PI/24)
   b.fillStyle=tick%12===11?'#ffce73':'#fffa'
   b.fillRect(-1.4,-144,2.8,tick%4===3?11:5)
  }
  b.rotate(-g.p.a)
  const cone=b.createRadialGradient(0,0,2,0,0,94)
  cone.addColorStop(0,'#fff9dc66');cone.addColorStop(1,'#fff9dc00')
  b.fillStyle=cone;b.beginPath();b.moveTo(0,0);b.arc(0,0,94,1.05,2.09);b.fill()
  b.restore()
  if(g.danger>0){
   const phase=g.pulse%1
   const beat=reduced.matches?.55:Math.max(Math.exp(-phase*6),phase>.26?.6*Math.exp(-10*(phase-.26)):0)
   const intensity=(.16+.84*g.danger)*(.5+.5*beat)
   b.save()
   b.shadowColor='#ff3022';b.shadowBlur=8+intensity*22
   b.lineWidth=3+intensity*11;b.strokeStyle='rgba(255,56,46,'+Math.min(1,.43+intensity)+')'
   b.beginPath();b.arc(0,0,139,0,Math.PI*2);b.stroke()
   b.restore()
   const grad=b.createRadialGradient(0,0,66,0,0,145)
   grad.addColorStop(0,'rgba(255,22,9,0)');grad.addColorStop(1,'rgba(255,28,15,'+intensity*.72+')')
   circle(0,0,145,grad)
   b.canvas.style.boxShadow='0 0 '+(6+22*intensity)+'px rgba(255,43,26,'+intensity+')'
  }else b.canvas.style.boxShadow='none'
  b.strokeStyle='#fcfff623';b.beginPath();b.moveTo(-142,0);b.lineTo(142,0);b.moveTo(0,-142);b.lineTo(0,142);b.stroke()
  b.fillStyle='#faf6da';b.font='bold 20px Arial';b.fillText('N',-7,-118)
  function dot(i,c,r,out=false){
   const x=i.x-g.p.x,z=i.z-g.p.z,d=Math.hypot(x,z)
   if(!out&&d>21)return
   const k=Math.min(6.18,131/(d||1));circle(x*k,z*k,r,c)
  }
  b.save()
  b.beginPath();b.arc(0,0,133,0,Math.PI*2);b.clip()
  for(const wall of g.barriers||[]){
   if(wall.hp<=0)continue
   const x=(wall.x-g.p.x)*6.18,z=(wall.z-g.p.z)*6.18
   const w=Math.max(2.25,wall.hx*6.18),h=Math.max(2.25,wall.hz*6.18)
   b.fillStyle=wall.flash>0?'#ff3526':'#d3e1df'
   b.fillRect(x-w,z-h,2*w,2*h)
  }
  b.restore()
  for(const i of g.items)if(g.sight(i)>.2)dot(i,'#ffe3a0',i.kind==='cache'?6:3.4)
  for(const i of g.traps)dot(i,i.kind==='barricade'?'#d3e1df':'#a4cf88',5)
  // The badge and its reading share a single game clock. Pause freezes
  // the alert, and reduced motion uses a steady red warning.
  const count=g.blackout?0:g.gates?.length||0
  const bright=reduced.matches||t%.8<.4
  let guarded=false
  if(count){
   b.save();b.textAlign='center';b.textBaseline='middle';b.font='900 27px Arial'
   const planning=g.prepLeft>0||g.waves?.quiet
   for(const [i,gate] of g.gates.entries()){
    const dx=gate.x-g.p.x,dz=gate.z-g.p.z,d=Math.hypot(dx,dz)
    const state=gateStatus(i,g.gateFence(gate),bright)
    if(state)guarded=true
    const scale=Math.min(6.18,118/(d||1)),x=dx*scale,z=dz*scale
    const alert=state?.critical
    b.save();b.translate(x,z)
    const scaleUp=planning||alert
    b.globalAlpha=scaleUp?1:.84
    b.scale(scaleUp?1:.76,scaleUp?1:.76)
    b.lineWidth=alert?5:4;b.strokeStyle=state?.color||'#ff655d'
    b.fillStyle=alert&&bright?'#dc231c':'#1c1116'
    b.beginPath();b.moveTo(-15,-16);b.lineTo(15,-16);b.lineTo(15,10);b.lineTo(0,18);b.lineTo(-15,10);b.closePath()
    b.fill();b.stroke()
    b.fillStyle=alert||!state?'#fff5e6':state.color;b.fillText('ABC'[i],0,-1)
    if(state){
     b.fillStyle='#091519';b.fillRect(-19,18,38,9)
     b.fillStyle=state.color;b.fillRect(-17,20,Math.max(2,34*state.fraction),5)
    }
    b.restore()
   }
   b.restore()
  }
  for(let i=count;i<gateRows.length;i++)gateStatus(i,null,false)
  showHUD(gateHP,guarded)
  dot(g.fireplace,g.fire?'#ff822c':'#887560',10,true)
  if(g.squad)for(const m of g.squad){
   if(m===g.p||(!m.hp&&!m.down))continue
   if(m.down)dot(m,'#ff4455',12,true)
   const color=seatColors[m.slot]
   if(signals.has(m.slot)){
    const d=ZGame.dist(m,g.p),k=Math.min(6.18,131/(d||1))
    circle((m.x-g.p.x)*k,(m.z-g.p.z)*k,reduced.matches?15:15+3*Math.sin(t*9),color,false)
   }
   dot(m,color,7,true)
  }
  for(const i of g.enemies)if(!i.dead&&!i.elite&&!i.howler&&g.sight(i)>.2){
   const radius=i.kind==='brute'?10:6
   if(i.tracking&&!i.blind)dot(i,'#ffd2bd',radius+3)
   dot(i,i.blind?'#a6eeff':'#ff5446',radius)
  }
  // Attack tells remain visible in darkness, with the same footprint as the hit test.
  for(const e of g.enemies){
   const kind=e.howler?'howler':e.elite,remaining=e.howl||e.cast
   if(!kind||e.dead||(!remaining&&!e.dash&&g.sight(e)<=.2))continue
   const x=e.x-g.p.x,z=e.z-g.p.z,d=Math.hypot(x,z)
   if(d>21)continue
   const {color,seconds}=elites[kind]
   if((e.cast||e.dash)&&Number.isFinite(e.aimX)&&Number.isFinite(e.aimZ)){
    const tx=(e.aimX-g.p.x)*6.18,tz=(e.aimZ-g.p.z)*6.18
    b.save()
    b.beginPath();b.arc(0,0,133,0,Math.PI*2);b.clip()
    if(kind==='charger'){
     b.lineWidth=2*ZGame.CHARGE_RADIUS*6.18;b.strokeStyle=color
     b.beginPath();b.moveTo(x*6.18,z*6.18);b.lineTo(tx,tz);b.stroke()
    }else{
     circle(tx,tz,ZGame.SPIT_RADIUS*6.18,color+'77')
     circle(tx,tz,ZGame.SPIT_RADIUS*6.18,color,false)
    }
    b.restore()
   }
   const k=Math.min(6.18,119/(d||1))
   b.save();b.translate(x*k,z*k)
   b.beginPath();b.moveTo(0,-18);b.lineTo(15,0);b.lineTo(0,18);b.lineTo(-15,0);b.closePath()
   b.lineWidth=5;b.strokeStyle='#2d1606';b.stroke()
   b.fillStyle=e.blind?'#a6eeff':color;b.fill()
   circle(0,0,5,'#2d1606')
   if(remaining>0){
    b.beginPath();b.arc(0,0,22,-Math.PI/2,Math.PI*(1.5-2*remaining/seconds))
    b.strokeStyle='#fff2bf';b.stroke()
   }else if(kind==='guard'&&!e.blind){
    circle(0,0,21,color,false)
   }
   b.restore()
  }
  // Draw rescue markers above enemy dots, even for an ally off the map.
  if(g.squad)for(const m of g.squad){
   if(m===g.p||!m.down)continue
   const k=Math.min(6.18,129/(ZGame.dist(m,g.p)||1))
   const x=(m.x-g.p.x)*k,z=(m.z-g.p.z)*k
   circle(x,z,19,'#160913')
   circle(x,z,16,m.rescue?'#116a59':'#be2338')
   b.fillStyle='#fff';b.fillRect(x-11,z-3.5,22,7);b.fillRect(x-3.5,z-11,7,22)
  }
  b.rotate(-g.p.a);b.beginPath();b.moveTo(0,15);b.lineTo(-10,-11);b.lineTo(0,-6);b.lineTo(10,-11);b.closePath();b.fillStyle='white';b.fill()
  b.restore()
 }
 const bars=all('.stat'),use=$('#interact'),vaccine=$('#vaccine'),boost=$('#fireBoost')
 function showHUD(el,visible){
  const hidden=!visible
  if(el.hidden!==hidden)el.hidden=hidden
 }
 function gauge(id,capacity,warning){
  const el=$(id),fill=el.querySelector('span')
  el.setAttribute('aria-valuemax',capacity)
  let previous=-1
  function update(amount,lit){
   const value=Math.ceil(amount)
   if(previous!==value){
    previous=value
    el.setAttribute('aria-valuenow',value)
    if(warning){
     el.setAttribute('aria-valuetext',tr('seconds',value))
     el.classList.toggle('low',value>0&&value<=warning)
     el.classList.toggle('empty',!value)
    }
   }
   if(warning)el.classList.toggle('lit',lit)
   fill.style.transform='scaleX('+Math.min(1,amount/capacity).toFixed(3)+')'
  }
  function place(x,y){
   el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) scale('+meterSize+') translate(-50%,-100%)'
  }
  return {el,update,place}
 }
 const staminaMeter=gauge('#staminaMeter',100)
 const lampMeter=gauge('#lampMeter',ZGame.oilCapacity,12)
 const fireMeter=gauge('#fireMeter',ZGame.fireCapacity,14)
 function placeMeters(){
  const {player,fire}=view.meterAnchors,w=innerWidth,h=innerHeight
  if(signals.size)placeSignals(w,h)
  const compact=h<=540,gap=compact?5:8
  const px=w*(1+player.x)/2,py=h*(1-player.y)/2-gap
  if(!staminaMeter.el.hidden)staminaMeter.place(px,py)
  const visible=Math.max(Math.abs(fire.x),Math.abs(fire.y),Math.abs(fire.z))<1
  showHUD(fireMeter.el,visible)
  if(!visible)return
  const fx=Math.max(36*meterSize,Math.min(w-36*meterSize,w*(1+fire.x)/2))
  let fy=h*(1-fire.y)/2-gap
  // Keep stamina closest to the player when the two markers meet.
  const spacing=compact?20:24
  if(!staminaMeter.el.hidden&&Math.abs(px-fx)<(compact?62:75)*meterSize&&Math.abs(fy-py)<spacing*meterSize)fy=py-spacing*meterSize
  fireMeter.place(fx,Math.max(23*meterSize,fy))
 }
 let nextRadar=0,nextAlert=0,woundState=''
 const hpIcon=$('.stat.hp i'),heal=$('[data-act=heal]')
 function wounds(p){
  const state=p.bleeding?'bleeding':p.bandaged&&p.hp<100?'bandaged':'hp'
  if(state!==woundState){
   woundState=state
   icon(hpIcon,p.bleeding?'drop':'heart')
   const label=state==='hp'?tr('hp'):tr('hp')+' · '+tr(state)
   bars[0].setAttribute('aria-label',label);bars[0].title=label
   heal.classList.toggle('bleeding',p.bleeding)
   toolName(heal,p.bleeding)
  }
  if(t>=until&&g.t>=nextAlert&&g.enemies.some(e=>e.tracking&&!e.dead&&!e.blind&&ZGame.dist(e,p)<14)){
   note(tr('tracking'),true,2.2)
   nextAlert=g.t+12
  }
 }
 // A single tiny tile of broken scan lines. Only the three instrument
 // panels receive static, and their actual content and hitboxes stay put.
 let interference,warningKey='',warningHeard=false,warningStep=-1
 function makeStatic(){
  const tile=document.createElement('canvas')
  tile.width=148;tile.height=68
  const c=tile.getContext('2d')
  for(let y=0;y<tile.height;y++){
   const streak=Math.random()<.1
   c.globalAlpha=streak?.96:Math.random()*.44
   for(let x=0;x<tile.width;){
    const n=1+Math.floor(Math.random()*(streak?25:5))
    c.fillStyle=Math.random()<.54?'#030913':Math.random()<.8?'#d9edee':'#fff'
    c.fillRect(x,y,n,1)
    x+=n+Math.floor(Math.random()*3)
   }
  }
  return 'url('+tile.toDataURL()+')'
 }
 function clearPulse(){
  board.classList.remove('bossPulse')
  delete overlay.dataset.signal
  delete board.dataset.signal
 }
 function endOmen(){
  if(!warningKey)return
  clearPulse()
  ZSound.stopOmen()
  delete board.dataset.omen
  delete overlay.dataset.omen
  warningKey='';warningStep=-1;warningHeard=false
 }
 function bossWarning(){
  const omen=g.omen
  if(!omen||g.result||fall||mode!=='play'){endOmen();return}
  const {elite,heading,flashes,left}=omen
  const key=elite+':'+heading
  if(key!==warningKey){
   endOmen()
   warningKey=key
   overlay.dataset.omen=board.dataset.omen=elite
  }
  if(!warningHeard&&!muted&&left>.15){
   warningHeard=ZSound.play('omen',.86*Math.sin(heading),{elite,remaining:left,partner:omen.partner})
  }
  if(reduced.matches||document.hidden){
   if(board.classList.contains('bossPulse'))clearPulse()
   return
  }
  // Ignore expired cues after late join or resume. CSS ends the animation
  // even when snapshots stop arriving. Never replay a missed sequence.
  for(let i=flashes.length-1;i>=0;i--){
   if(left>flashes[i])continue
   if(flashes[i]-left>.26){
    if(board.classList.contains('bossPulse'))clearPulse()
   }else if(i>warningStep){
    warningStep=i
    const signal=i===0?'trace':i===flashes.length-1?'near':'rising'
    if(!interference){
     interference=makeStatic()
     overlay.style.setProperty('--static',interference)
    }
    overlay.dataset.signal=board.dataset.signal=signal
    board.classList.add('bossPulse')
   }
   break
  }
 }
 // Each seat takes a single pack. Show teammates' confirmed choices until then.
 const supply=document.createElement('aside')
 supply.id='waveSupply';supply.hidden=true
 supply.innerHTML='<button type="button" id="supplyToggle" aria-controls="supplyItems"><b></b><span></span><time></time></button><div id="supplyItems"></div><div id="supplyRoster" aria-live="polite"></div>'
 overlay.append(supply)
 const supplyToggle=$('#supplyToggle'),supplyItems=$('#supplyItems'),supplyRoster=$('#supplyRoster')
 let supplyGame,supplyRound=0,supplyFolded=false,supplyStamp='',supplyReceived=false
 function supplyIcon(kind){
  const el=document.createElement('i')
  el.dataset.kind=kind
  const gun=$('#armory [data-equip="'+kind+'"] svg')
  if(gun)el.append(gun.cloneNode(true))
  else icon(el,kind==='ammo'?'bullets':kind)
  return el
 }
 function supplyName(kind){
  if(kind==='rifle'||kind==='shotgun')return ZArmory.name(kind)
  return tr(kind==='wood'?'log':kind==='flashbang'?'supplyFlash':kind)
 }
 function supplyAmount(kind){
  const n=ZGame.supplyPacks[kind],ammo=ZGame.supplyAmmo
  return kind==='rifle'?n+'×3':kind==='ammo'?[ammo.ammo,ammo.shells,ammo.rounds].join('/'):'×'+n
 }
 function supplyLabel(kind){
  if(kind!=='ammo')return supplyName(kind)+' '+supplyAmount(kind)
  return [tr('ammo'),...['pistol','shotgun','rifle'].map(id=>ZArmory.name(id)+' ×'+ZGame.supplyAmmo[ZGame.guns[id].ammo])].join(' · ')
 }
 for(const kind of Object.keys(ZGame.supplyPacks||{})){
  const button=document.createElement('button')
  button.type='button';button.dataset.pick=kind
  button.append(supplyIcon(kind),document.createElement('span'),document.createElement('b'))
  button.onclick=()=>{
   if(mode!=='play'||supply.hidden||supplyGame!==g||supplyItems.hidden||supplyRound!==ZGame.supplyWave(g))return
   g.action('supply',{wave:supplyRound,kind})
   waveSupplies()
  }
  supplyItems.append(button)
 }
 supplyToggle.onclick=()=>{supplyFolded=!supplyFolded;supplyStamp='';waveSupplies()}
 function waveSupplies(){
  const wave=g.squad&&!g.noSupply&&ZGame.supplyWave?.(g),me=wave&&squad.localPlayer()
  if(!wave||!me||mode!=='play'||g.result){
   if(!supply.hidden)supply.hidden=true
   if(supplyGame!==g||g.result)supplyGame=null
   return
  }
  if(supplyGame!==g||wave!==supplyRound){
   supplyRound=wave;supplyGame=g;supplyFolded=false;supplyStamp='';supplyReceived=false
  }
  if(me.supplyWave===wave||g.pendingSupply?.wave===wave){
   if(!supply.hidden)supply.hidden=true
   if(me.supplyWave===wave&&!supplyReceived){
    supplyReceived=true
    ZSound.play('pickup')
   }
   return
  }
  const w=g.waves
  const left=(g.prepLeft||w.breakLeft||0)+(g.prepLeft||w.breakLeft?ZGame.WAVE_CALM:w.calm)
  set('#supplyToggle time',Math.max(1,Math.ceil(left-1e-6))+'s')
  const picks=m=>m.supplyWave===wave?m.supplyPicks:[]
  const team=g.squad.slice().sort((a,b)=>a.slot-b.slot)
  const stamp=[ZLang.code,me.slot,!!me.hp,supplyFolded,...team.map(m=>m.slot+':'+(m.cpu?'CPU:':m.nickname||'')+':'+picks(m).join(','))].join('|')
  if(supply.hidden)supply.hidden=false
  if(stamp===supplyStamp)return
  supplyStamp=stamp
  supply.classList.toggle('folded',supplyFolded)
  supplyItems.hidden=supplyFolded
  supplyToggle.setAttribute('aria-expanded',String(!supplyFolded))
  set('#supplyToggle b','WAVE '+wave)
  set('#supplyToggle span',tr('supplyPick'))
  for(const b of supplyItems.children){
   const kind=b.dataset.pick
   b.querySelector('span').textContent=supplyName(kind)
   b.querySelector('b').textContent=supplyAmount(kind)
   b.disabled=!me.hp
   b.setAttribute('aria-label',b.title=supplyLabel(kind))
  }
  supplyRoster.replaceChildren()
  for(const m of team){
   const el=document.createElement('div'),name=(m.cpu?'CPU':'P')+(m.slot+1),chosen=picks(m)
   el.dataset.picker=m.slot
   el.classList.toggle('own',m===me)
   const tag=document.createElement('span')
   tag.textContent=name+(!m.cpu&&m.nickname?' '+m.nickname:'')
   el.append(tag)
   el.append(chosen.length?supplyIcon(chosen[0]):document.createElement('i'))
   el.setAttribute('aria-label',el.title=[tag.textContent,...chosen.map(supplyName)].join(' · '))
   supplyRoster.append(el)
  }
 }
 function hud(){
  const p=g.p
  if(!fall?.world)lens.update(p,g.t)
  wounds(p)
  showHUD(boost,g.byFire)
  // Use the real cost, before rounding, so red agrees with the dodge button.
  const dodge=ZGame.staminaCost(p,'dodge')
  showHUD(staminaMeter.el,p.stamina<100)
  if(!staminaMeter.el.hidden){
   const level=p.stamina<dodge?'low':p.stamina<2*dodge?'one':'ready'
   if(staminaMeter.el.dataset.level!==level)staminaMeter.el.dataset.level=level
   staminaMeter.update(p.stamina)
  }
  lampMeter.update(p.oil,p.lantern)
  fireMeter.update(g.fire,g.fire>0)
  ;[p.hp,p.stamina,p.food].forEach((v,i)=>{
   bars[i].querySelector('span').style.transform='scaleX('+v/100+')'
   const value=bars[i].querySelector('b'),next=String(Math.ceil(v))
   if(value.textContent!==next)value.textContent=next
  })
  const end=ZGame.DAY
  const two=n=>String(n).padStart(2,'0'),left=Math.max(0,Math.ceil(end-g.t))
  const w=g.waves
  const preparing=g.prepLeft>0
  waveTitle(preparing?null:w)
  bossWarning()
  const resting=!!w?.breakLeft
  const leftAlive=w?.overtime?g.enemies.reduce((n,e)=>n+Number(!e.dead),0):0
  const surge=!!w&&!resting&&(!w.overtime||leftAlive>0)&&w.remaining<=ZGame.WAVE_SECONDS-ZGame.SURGE_AT
  const clock=objective
  clock.classList.toggle('waveClock',!!w||preparing)
  clock.classList.toggle('surge',surge)
  if(resting&&!clock.classList.contains('intermission')&&w.breakLeft===ZGame.WAVE_BREAK){
   const tip=w.number===2?'defendCamp':w.number===4?'doubleBoss':w.number>2?'forestRestock':'squadRestock'
   note('✓ WAVE '+w.number+'   +500 PT · '+tr(tip),false,w.number===2||w.number===4?4:2.3)
  }
  clock.classList.toggle('intermission',resting||preparing)
  $('#shade').classList.toggle('surge',surge)
  if(preparing){
   set('#clock',tr('preparation'))
   set('#timer','0:'+two(Math.ceil(g.prepLeft-1e-7)))
  }else if(w){
   set('#clock',resting?tr('waveRest'):'WAVE '+w.number)
   set('#timer',w.overtime?(leftAlive?tr('waveLeft',leftAlive):tr('waveAid')):'0:'+two(w.breakLeft||w.remaining))
  }else{
   const mins=Math.floor(1080+Math.min(g.t/end,1)*660)
   set('#clock',two(Math.floor(mins/60)%24)+':'+two(mins%60))
   set('#timer',tr('dawn')+(left?' '+Math.floor(left/60)+':'+two(left%60):''))
  }
  const elapsed=w?g.t-w.origin-(w.number-1)*ZGame.WAVE_CYCLE:g.t
  const progress=preparing?g.prepLeft/ZGame.PREP_SECONDS:!w?elapsed/end:resting?(ZGame.WAVE_CYCLE-elapsed)/ZGame.WAVE_BREAK:elapsed/ZGame.WAVE_SECONDS
  $('#track span').style.transform='scaleX('+Math.min(1,Math.max(0,progress))+')'
  let calling=null,pending=0,fireDanger=false
  for(const e of g.enemies){
   if(e.dead)continue
   if(e.windup&&e.fireTarget)fireDanger=true
   if(!(e.howl>0||e.cast>0))continue
   pending++
   if(!calling||(e.howl||e.cast)<(calling.howl||calling.cast))calling=e
  }
  $('#goal').classList.toggle('howling',!!calling)
  if(preparing)set('#goal',g.gates?.length?tr('gateHint','ABC'.slice(0,g.gates.length).split('').join('/')):tr('prepHint'))
  else if(calling){
   const kind=calling.howler?'howler':calling.elite
   const n=calling.howl?Math.ceil(calling.howl):(Math.ceil(calling.cast*10)/10).toFixed(1)
   set('#goal',tr(kind+'Timer',n)+(pending>1?' +'+(pending-1):''))
  }
  else if(w)set('#goal',w.score.toLocaleString(ZLang.code)+' PT')
  else set('#goal',tr(!g.fire?p.wood?'relight':'needFuel':!g.squad&&!left?'return':g.fire<14?'refuel':p.food<20?'hungry':'goal'))
  for(const el of [fireMeter.el,$('#fuel')]){
   el.classList.toggle('underAttack',fireDanger)
   el.classList.toggle('fuelLost',t<fireLossUntil)
  }
  $('#fuel').classList.toggle('warn',g.fire<14)
  set('#fuel b',g.fire?tr('seconds',Math.ceil(g.fire)):tr('out'))
  set('#wood',p.wood);set('#food',p.meal);set('#kits',p.kit);set('#kills',w?w.kills:g.kills)
  showHUD(vaccine,p.vaccine)
  bombHUD(p)
  set('#vaccine b','×'+p.vaccine)
  toolHUD()
  $('[data-act=attack]').classList.toggle('counter',p.counter>0)
  for(const [key,idle] of [['dodge',p.stamina<dodge||p.rollCd>0],['attack',!p.gun&&p.stamina<ZGame.staminaCost(p,'axe')],['trap',!p.wood],['barricade',!p.wood],['cook',!p.meal||!g.fire||ZGame.dist(p,g.fireplace)>2.9],['heal',!p.kit||p.hp>=100]]){
   $('[data-act='+key+']').classList.toggle('idle',!!idle)
  }
  showHUD(use,g.near&&!g.holding)
  if(g.near){
   const kind=g.near.kind
   set('#interact span',g.near===g.fireplace?tr(g.fire?'fire':'light'):kind==='cache'?g.near.dropped&&g.near.weapon?ZArmory.name(g.near.weapon):tr('cache'):tr('take',tr(kind)))
   icon($('#interact i'),g.near===g.fireplace?'fire':({log:'wood',food:'food',kit:'kit',ammo:'bullets',oil:'oil'})[kind]||'hand')
  }
  if(until<t)$('#guide').style.opacity='0'
  $('#pain').style.opacity=Math.max(p.hurt*1.92,p.hp<26?.28:0)
  if(t>=nextRadar){mapDraw();nextRadar=t+(g.danger>0?.039:.083)}
  ZSound.update({player:p,enemies:g.enemies,calm:!preparing&&!!w?.calm,danger:resting?0:g.danger,pulse:g.pulse,hp:p.hp/100,fire:Math.max(0,1-ZGame.dist(p,g.fireplace)/7)*Math.min(1,g.fire/8)})
  ZRank.tick(g);ZArmory.hud(g)
  waveSupplies()
  if(g.squad)squad.hud()
  else if(dropAllowed&&g.t>=ZGame.DAY)squad.suspend()
  if(g.practice)renderTutorial()
 }
 const phone=matchMedia('(pointer:coarse)').matches
 let period=0,phase=0
 let failedFrames=0
 function frame(now){
  try{
   if(updateFrame(now))failedFrames=0
  }catch(err){
   if(mode!=='play'||!g?.squad)throw err
   // A transient mobile rendering/audio failure must not permanently
   // stop input, drawing and the co-op timeout on this device.
   console.warn('Co-op frame interrupted',err?.name)
   acc=0;last=now
   if(++failedFrames>=3){failedFrames=0;squad.renderFailed()}
  }
  requestAnimationFrame(frame)
 }
 function updateFrame(now){
  // Budget frames independently of the fixed 60 Hz physics and network
  // ticks below. A moving thumb no longer doubles GPU work on a phone.
  const fps=phone?(mode==='intro'?12:30):mode==='play'?60:30
  // Carry the display's timing error across frames. Testing only the last
  // interval discards short frames (e.g. 13/20 ms pairs) and halves the rate.
  // Limit the carry so a stall cannot trigger a burst of catch-up renders.
  const step=1000/fps
  if(period!==step){period=step;phase=0}
  const error=now-last+phase-step
  if(!document.hidden&&(!last||error>=-step*.36)){
   phase=last?Math.max(-step*.3,Math.min(step*.3,error)):0
   const dt=last?Math.min(.2,(now-last)/1000):0;last=now
   if(leadIn){advanceGameOver(dt);return true}
   if(playback){drawReplay(dt);return true}
   if(mode==='dying')lastMoment(dt)
   if(mode==='win')view.celebrate((now-wonAt)/1000,g.day===50)
   if(mode==='play'||mode==='intro'){
    t+=dt
    if(mode==='play'){
     // Re-project the pointer as the camera catches up with a strafing player.
     const motion=axes()
     // A stationary desktop cursor should not override hands-off aiming
     // forever. Keep its direction during a drag or deliberate strafe.
     if(cursor&&g.p.gun&&press===null&&!motion.x&&!motion.z&&g.t-cursor.at>.4)cursor=null
     const look=cursor&&!keys.has('KeyJ')?view.heading(cursor.x,cursor.y,g.p):null
     acc+=dt;const input={...motion,attack:press!==null||keys.has('KeyJ'),look,aim:look??aim,onScreen:view.onScreen,sprint:running||keys.has('ShiftLeft')||keys.has('ShiftRight')}
     while(acc>=1/60&&!g.result){
      if(g.squad)squad.tick(1/60,input)
      else g.tick(1/60,input)
      acc-=1/60
     }
     if(!suspended)reel.sample(g,dt,g.squad?squad.localPlayer()?.slot:0)
     hud()
    }
    if(mode==='play'&&g.squad&&squadMoment(dt))return true
    if(g.result!=='lose'){
     view.draw(g,t,mode==='intro',g.result?1:Math.min(1,acc*60))
     if(mode==='play')placeMeters()
    }
    if(g.result&&g.squad){
     clearSignals();reset();waveTitle(null)
     mode=document.body.dataset.mode='squadEnd';ZSound.suspend();squad.finish()
     if(g.result==='lose')offerReplay()
    }else if(g.result)finish()
   }
   return true
  }
 }
 try{
  translate()
  view=createView(board,profile,(type,event,player)=>{
   if(mode==='play')ZSound.play(type,0,event,player)
  })
  // Resizing the drawing buffer clears WebGL. Redraw frozen screens only
  // after the renderer has applied its new aspect ratio and canvas size.
  addEventListener('resize',onViewportResize)
  intro()
  view.ready.then(()=>{
   try{
    view.draw(g,0,true)
    start.disabled=false;ready=true;set('#start span',tr('start'))
    initSquad()
    requestAnimationFrame(frame)
   }catch(e){fail(e)}
  })
 }catch(e){fail(e)}
})()
