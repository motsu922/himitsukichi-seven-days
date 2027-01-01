(()=>{
 'use strict'
 const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
 const tr=ZLang.t, language=$('#language')
 const icons={
  mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM5 10H19M12 2V10',
  flashbang:'M7 11h10v10H7zM9 11V8h6v3M12 1v4M3 4l3 3m15-3-3 3M1 12h3m19 0h-3M13 13l-3 3h4l-3 3',
  oil:'M5 8L10 3H19V21H4V8ZM4 8 2 6 5 3 7 5M10 7H16M8 11 15 18M15 11 8 18',
  wall:'M3 4H21V20H3ZM3 9H21M3 15H21M8 4V9M16 4V9M12 9V15M8 15V20M16 15V20',
  vial:'M8 3H16V6H8ZM9 6V9L6.5 12V20Q6.5 22 9 22H15Q17.5 22 17.5 20V12L15 9V6M7 13H17M10 17H14M12 15V19',
  vine:'M11 21C4 16 19 10 13 4M11 16C5 16 1 12 2 7Q11 7 11 16M14 12Q23 11 22 3Q13 3 14 12',
  net:'M12 2 22 12 12 22 2 12ZM7 7 17 17M12 2 22 12M7 17 17 7M5 10 14 19M10 5 19 14M5 14 14 5M10 19 19 10',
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
 let refresh=false
 addEventListener('storage',e=>{if(ZInherit.related(e.key))refresh=true})
 addEventListener('focus',()=>{if(refresh&&mode==='intro')location.reload()})
 const inherit=()=>set('#inherit',profile.plan?tr('inherited',profile.name||'YAEI'):tr('site'))
 const read=k=>{try{return localStorage.getItem('yaeiwithz.v1.'+k)}catch{}}
 const write=(k,v)=>{try{localStorage.setItem('yaeiwithz.v1.'+k,v)}catch{}}
 let best=+read('kills')||0,wins=+read('wins')||0,muted=read('mute')==='1'
 let mode='intro',g,t=0,last=0,acc=0,view,aim=null,stickId=null,dx=0,dz=0,running=false,origin=null,press=null,until=0,ready=false,wonAt=0
 const keys=new Set(),set=(q,s)=>{const e=$(q);if(e.textContent!==String(s))e.textContent=s}
 const bomb=$('[data-act=flashbang]')
 let cursor=null
 const menu=$('#craftMenu'),building=$('#building'),recipes=Object.entries(ZGame.recipes)
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 function craftingMenu(open){
  menu.hidden=!open
  $('[data-act=trap]').setAttribute('aria-expanded',String(open))
  if(open)craftHUD()
 }
 function choose(kind){
  if(mode!=='play'||menu.hidden)return
  g.action('trap',null,kind)
  if(g.crafting){craftingMenu(false);until=0}
  else if(g.p.work||g.p.cool||g.p.roll)note(tr('busy'))
 }
 function choices(){
  const box=$('#choices')
  box.replaceChildren()
  for(const [j,[kind,r]] of recipes.entries()){
   const b=document.createElement('button')
   b.dataset.recipe=kind
   b.innerHTML='<i></i><b></b><span class="cost"></span><strong></strong><small></small><kbd></kbd>'
   icon(b.firstChild,r.icon)
   b.querySelector('b').textContent=tr(kind)
   b.querySelector('strong').textContent=tr('seconds',r.time)
   b.querySelector('small').textContent=tr(kind+'Effect')
   b.querySelector('kbd').textContent=j+1
   for(const material of ['wood','vine']){
    if(!r[material])continue
    const el=document.createElement('i'),name=tr(material==='wood'?'log':material)
    el.title=name;el.setAttribute('aria-label',name)
    icon(el,material)
    b.querySelector('.cost').append(el,'×'+r[material]+' ')
   }
   b.onclick=()=>choose(kind)
   box.append(b)
  }
 }
 $('#closeCraft').onclick=()=>craftingMenu(false)
 function craftHUD(){
  const job=g.crafting,p=g.p
  $('#hud').classList.toggle('busy',!!job)
  building.hidden=!job
  if(job){
   set('#building b',tr('building',tr(job.kind)))
   set('#building span',tr('seconds',(job.duration-job.elapsed).toFixed(1)))
   $('#building i').style.transform='scaleX('+job.progress+')'
  }
  if(!menu.hidden){
   set('#haveWood',p.wood);set('#haveVine',p.vine)
   for(const [kind,r] of recipes){
    $('[data-recipe='+kind+']').classList.toggle('short',p.wood<r.wood||p.vine<r.vine)
   }
  }
 }
 function audio(){
  ZSound.mute(muted);icon($('#sound'),muted?'mute':'audio')
  const button=$('#sound')
  button.title=tr(muted?'unmute':'mute')
  button.setAttribute('aria-label',button.title)
 }
 const records=()=>tr('wins')+' '+wins+'　/　'+tr('best')+' '+best
 function showBest(){set('#best',best||wins?records():'')}
 function translate(){
  inherit();choices();showBest();audio()
  set('#start span',tr(ready?'start':'loading'))
 }
 addEventListener('zlanguagechange',translate)
 function fail(err){
  $('#error').hidden=false;$('#error').textContent=tr('noGL')+' '+err.message;console.error(err)
 }
 function note(text,warn=false,duration=2.6){
  set('#guide',text);$('#guide').classList.toggle('warn',warn);until=t+duration;$('#guide').style.opacity='1'
 }
 function emit(e){
  if(e.type==='note'){note(ZLang.notice(e.text),e.warn);return}
  if(e.type==='flashLoot'){
   note((e.vaccine?tr('vaccine')+' +1 · ':'')+tr('flashbang')+' +'+e.added)
   return
  }
  if(e.type==='noFlashbang'){note(tr('needs',tr('flashbang')));return}
  if(e.type==='flashbang')note(e.count?tr('blinded',e.count):tr('missedFlash'),false,1.9)
  if(e.type==='heal'&&e.gain)note(tr(e.stopped?'bandaged':'heal')+' · HP +'+e.gain)
  if(e.type==='oil'){note(e.added?tr('lightOil')+' +'+tr('seconds',Math.ceil(e.added)):tr('oilFull'));return}
  if(!e.silent&&e.type!=='drip')ZSound.play(e.type==='counter'?'pickup':e.type,0,e,g?.p)
  view.fx(e)
 }
 function reset(){
  keys.clear();press=stickId=aim=cursor=null;dx=dz=0;running=false
  stick.removeAttribute('style');stick.firstElementChild.removeAttribute('style');all('.pressed').forEach(el=>el.classList.remove('pressed'))
 }
 function intro(){
  language.hidden=false
  ZRank.reset()
  if(refresh){location.reload();return}
  $('#victory').hidden=true
  craftingMenu(false)
  reset();mode=document.body.dataset.mode='intro';panel.close();ZSound.suspend()
  g=ZGame.start(view.obstacles)
  Object.assign(g.p,{x:.48,z:3.65,a:-1.77})
  for(const [k,x,z] of [['walker',-4.45,.23],['walker',-5.24,-2.9],['runner',2.55,-.67],['walker',2,-4.6],['brute',-2.55,-4.14]]){
   g.spawn(k,x,z)
  }
  $('#pain').style.opacity='0';showBest()
 }
 function begin(advance=false){
  if(!ready)return
  language.hidden=true
  $('#victory').hidden=true
  craftingMenu(false)
  reset();ZSound.start();ZSound.resume();ZSound.play('click')
  mode=document.body.dataset.mode='play';panel.close();acc=0;last=performance.now()
  g=ZGame.start(view.obstacles,(Math.random()*4294967296)>>>0,emit,profile.plan,view.terrain,advance===true?g:null)
  nextAlert=0;woundState=''
  ZRank.begin(g)
  note(tr('warning'),false,4.6);hud()
 }
 function show(which){
  reset()
  if(which==='pause'){mode=document.body.dataset.mode='pause';ZSound.suspend()}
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
  }
  set('#go',tr(which==='help'?'back':final?'retry':'resume'))
  panel.showModal();panel.scrollTop=0
  requestAnimationFrame(()=>{panel.scrollTop=0})
 }
 function close(){
  if(!panel.open)return
  if(panel.dataset.kind==='pause'){
   mode=document.body.dataset.mode='play';ZSound.resume();panel.close();last=performance.now()
  }else if(panel.dataset.kind==='help')panel.close()
  else intro()
 }
 function pause(){if(mode==='play')show('pause')}
 function finish(){
  ZRank.finish(g)
  reset();craftingMenu(false)
  mode=document.body.dataset.mode=g.result
  best=Math.max(best,g.kills);if(mode==='win'&&g.day===50)wins++
  write('wins',wins);write('kills',best)
  if(mode==='win'){
   wonAt=performance.now()
   const final=g.day===50
   view.celebrate(0,final)
   set('#victory > b','DAY '+String(g.day).padStart(2,'0')+' / 50  ·  05:00')
   set('#victory h2',tr(final?'win':'dawn'))
   set('#victory p',tr('kills')+' '+g.kills+'　'+tr('traps')+' '+g.made+'　'+tr('meals')+' '+g.meals)
   set('#again',final?tr('retry'):'DAY '+String(g.day+1).padStart(2,'0')+' ▶')
   $('#victory').hidden=false
   return
  }
  show('lose')
  setTimeout(()=>{if(mode==='lose')ZSound.suspend()},1800)
 }
 $('#again').onclick=()=>begin(g.day<50);$('#home').onclick=intro
 start.onclick=()=>begin()
 $('#help').onclick=()=>show('help');$('#pause').onclick=pause
 $('#go').onclick=()=>mode==='lose'?begin():close()
 $('#back').onclick=intro;panel.oncancel=e=>{e.preventDefault();close()}
 $('#sound').onclick=()=>{muted=!muted;audio();write('mute',muted?'1':'0');if(!muted&&mode==='play')ZSound.start()}
 if(!document.fullscreenEnabled)$('#fullscreen').hidden=true
 $('#fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
 }
 const map={KeyQ:'heal',KeyR:'swap',KeyE:'use',KeyF:'cook',KeyB:'trap',KeyG:'flashbang',Space:'dodge',KeyK:'dodge'}
 const held=(k,k2)=>(keys.has(k)||keys.has(k2))?1:0
 function axes(){return {x:dx+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),z:dz+held('KeyS','ArrowDown')-held('KeyW','ArrowUp')}}
 function act(key){
  const {x,z}=axes()
  if(mode!=='play'||g.crafting)return
  if(key==='trap'){craftingMenu(menu.hidden);return}
  if(!menu.hidden)craftingMenu(false)
  g.action(key,key==='dodge'&&Math.hypot(x,z)>.1?Math.atan2(x,z):null)
 }
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||panel.open||e.isComposing||e.target.matches?.('input,textarea,select,[contenteditable]'))return
  if(mode==='intro'&&e.code==='Enter'&&e.target===document.body){begin();return}
  if(mode!=='play')return
  if(!menu.hidden){
   if(e.code==='Escape'){craftingMenu(false);return}
   if(/^Digit[123]$/.test(e.code)){choose(recipes[Number(e.code.at(-1))-1][0]);return}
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
 addEventListener('keyup',e=>keys.delete(e.code))
 for(const b of all('[data-act]')){
  const utility=b.parentElement.id==='tools'||b===bomb
  b.addEventListener('pointerdown',e=>{
   if(mode!=='play')return
   e.preventDefault();b.setPointerCapture(e.pointerId)
   b.classList.add('pressed')
   if(utility)return
   if(b.dataset.act==='attack'){cursor=aim=null;press=e.pointerId}
   act(b.dataset.act)
  })
  if(utility)b.addEventListener('pointerup',e=>{
   if(b.hasPointerCapture(e.pointerId)&&b.classList.contains('pressed')&&
      b.contains(document.elementFromPoint(e.clientX,e.clientY)))act(b.dataset.act)
  })
  b.onclick=e=>{if(!e.detail)act(b.dataset.act)}
 }
 function drag(e){
  if(e.pointerType==='mouse'&&mode==='play'){
   cursor={x:e.clientX,y:e.clientY}
   if(press===e.pointerId)aim=view.heading(cursor.x,cursor.y,g.p)
   return
  }
  if(e.pointerId===stickId){
   const x=e.clientX-origin.x,z=e.clientY-origin.y,d=Math.hypot(x,z),r=stick.clientWidth*.36||45
   const f=Math.min(1,r/(d||1));dx=x*f/r;dz=z*f/r;running=d>r*(running?1.31:1.48)
   stick.firstElementChild.style.transform='translate('+x*f+'px,'+z*f+'px)'
  }else if(press===e.pointerId&&e.target===board)aim=view.heading(e.clientX,e.clientY,g.p)
 }
 board.onpointerdown=e=>{
  if(mode!=='play'||e.button!==0&&e.button!==2)return
  cursor=null
  e.preventDefault();board.setPointerCapture(e.pointerId)
  if(e.pointerType!=='mouse'&&e.clientX<innerWidth*.5&&stickId===null){
   origin={x:e.clientX,y:e.clientY};stickId=e.pointerId
   stick.style.left=e.clientX-stick.clientWidth/2+'px';stick.style.top=e.clientY-stick.clientHeight/2+'px'
  }else if(e.button===2)act('dodge')
  else{craftingMenu(false);press=e.pointerId;drag(e);g.action('attack',aim)}
 }
 board.oncontextmenu=e=>e.preventDefault()
 board.onpointermove=drag
 board.onpointerleave=e=>{if(e.pointerType==='mouse'&&press===null)cursor=null}
 function release(e){
  e.target.classList?.remove('pressed')
  if(e.pointerId===stickId){stickId=null;dx=dz=0;running=false;stick.removeAttribute('style');stick.firstElementChild.removeAttribute('style')}
  if(e.pointerId===press)press=aim=null
 }
 for(const key of ['pointerup','pointercancel','lostpointercapture'])addEventListener(key,release)
 addEventListener('blur',pause)
 addEventListener('resize',()=>{reset();if(mode==='lose'||mode==='pause')view.draw(g,t)})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 const radar=$('#radar').getContext('2d')
 function mapDraw(){
  const b=radar;b.clearRect(0,0,300,300);b.save();b.translate(150,150)
  const circle=(x,z,r,c,fill=true)=>{b.beginPath();b.arc(x,z,r,0,Math.PI*2);if(fill){b.fillStyle=c;b.fill()}else{b.lineWidth=2;b.strokeStyle=c;b.stroke()}}
  circle(0,0,146,'#091918d6');circle(0,0,145,'#fcfff65e',false);circle(0,0,76,'#fcfff625',false)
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
  for(const i of g.traps)dot(i,'#a4cf88',5)
  dot(g.fireplace,g.fire?'#ff822c':'#887560',10,true)
  for(const i of g.enemies)if(!i.dead&&g.sight(i)>.2){
   const radius=i.kind==='brute'?10:6
   if(i.tracking&&!i.blind)dot(i,'#ffd2bd',radius+3)
   dot(i,i.blind?'#a6eeff':'#ff5446',radius)
  }
  b.rotate(-g.p.a);b.beginPath();b.moveTo(0,15);b.lineTo(-10,-11);b.lineTo(0,-6);b.lineTo(10,-11);b.closePath();b.fillStyle='white';b.fill()
  b.restore()
 }
 const bars=all('.stat'),use=$('#interact')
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
   const action=tr('heal')+(p.bleeding?' · '+tr('bleeding'):'')
   heal.setAttribute('aria-label',action);heal.title=action
  }
  if(t>=until&&g.t>=nextAlert&&g.enemies.some(e=>e.tracking&&!e.dead&&!e.blind&&ZGame.dist(e,p)<14)){
   note(tr('tracking'),true,2.2)
   nextAlert=g.t+12
  }
 }
 function hud(){
  const p=g.p
  wounds(p)
  ;[p.hp,p.stamina,p.food].forEach((v,i)=>{
   bars[i].querySelector('span').style.transform='scaleX('+v/100+')'
   const value=bars[i].querySelector('b'),next=String(Math.ceil(v))
   if(value.textContent!==next)value.textContent=next
  })
  const mins=Math.floor(1080+Math.min(g.t/ZGame.DAY,1)*660),two=n=>String(n).padStart(2,'0')
  set('#clock',two(Math.floor(mins/60)%24)+':'+two(mins%60))
  const left=Math.max(0,Math.ceil(ZGame.DAY-g.t))
  set('#timer',tr('dawn')+(left?' '+Math.floor(left/60)+':'+two(left%60):''))
  $('#track span').style.transform='scaleX('+Math.min(1,g.t/ZGame.DAY)+')'
  set('#goal',tr(!g.fire?p.wood?'relight':'needFuel':!left?'return':g.fire<14?'refuel':p.food<20?'hungry':'goal'))
  $('#fuel').classList.toggle('warn',g.fire<14)
  set('#fuel b',g.fire?tr('seconds',Math.ceil(g.fire)):tr('out'))
  set('#wood',p.wood);set('#vine',p.vine);set('#food',p.meal);set('#kits',p.kit);set('#kills',g.kills)
  $('#vaccine').hidden=!p.vaccine
  bomb.hidden=!p.flashbang
  if(p.flashbang)set('#bombs',p.flashbang)
  set('#vaccine b','×'+p.vaccine)
  craftHUD()
  $('[data-act=attack]').classList.toggle('counter',p.counter>0)
  for(const [key,idle] of [['dodge',p.stamina<24||p.rollCd>0],['cook',!p.meal||!g.fire||ZGame.dist(p,g.fireplace)>2.9],['heal',!p.kit||p.hp>=100]]){
   $('[data-act='+key+']').classList.toggle('idle',!!idle)
  }
  use.hidden=!g.near||!!g.crafting||!menu.hidden
  if(g.near){
   const kind=g.near.kind
   set('#interact span',g.near===g.fireplace?tr(g.fire?'fire':'light'):kind==='cache'?tr('cache'):tr('take',tr(kind)))
   icon($('#interact i'),g.near===g.fireplace?'fire':({log:'wood',vine:'vine',food:'food',kit:'kit',ammo:'pistol',oil:'oil'})[kind]||'hand')
  }
  if(until<t)$('#guide').style.opacity='0'
  $('#pain').style.opacity=Math.max(p.hurt*1.92,p.hp<26?.28:0)
  if(t>=nextRadar){mapDraw();nextRadar=t+(g.danger>0?.039:.083)}
  ZSound.update({player:p,enemies:g.enemies,danger:g.danger,pulse:g.pulse,night:g.night,hp:p.hp/100,fire:Math.max(0,1-ZGame.dist(p,g.fireplace)/7)*Math.min(1,g.fire/8)})
  ZRank.tick(g);ZArmory.hud(g)
 }
 const phone=matchMedia('(pointer:coarse)').matches
 let boostUntil=0
 function frame(now){
  // Let moving phones render at display cadence up to 60 Hz. Keep the
  // lighter idle cadence when the player is stationary or menus are open.
  if(phone&&mode==='play'&&(g.p.speed||g.p.roll||stickId!=null||keys.size))boostUntil=now+260
  const slow=mode!=='play'||phone&&now>=boostUntil
  if(!document.hidden&&(!last||now-last>=(slow?31:14))){
   const dt=last?Math.min(.2,(now-last)/1000):0;last=now
   if(mode==='win')view.celebrate((now-wonAt)/1000,g.day===50)
   if(mode==='play'||mode==='intro'){
    t+=dt
    if(mode==='play'){
     // Re-project the pointer as the camera catches up with a strafing player.
     const look=cursor&&!keys.has('KeyJ')?view.heading(cursor.x,cursor.y,g.p):null
     acc+=dt;const input={...axes(),attack:press!==null||keys.has('KeyJ'),look,aim:look??aim,sprint:running||keys.has('ShiftLeft')||keys.has('ShiftRight')}
     while(acc>=1/60&&!g.result){g.tick(1/60,input);acc-=1/60}
     hud()
    }
    view.draw(g,t,mode==='intro',g.result?1:Math.min(1,acc*60))
    if(g.result)finish()
   }
  }
  requestAnimationFrame(frame)
 }
 try{
  translate();view=createView(board,profile);intro()
  view.ready.then(()=>{
   try{
    view.draw(g,0,true)
    start.disabled=false;ready=true;set('#start span',tr('start'))
    requestAnimationFrame(frame)
   }catch(e){fail(e)}
  })
 }catch(e){fail(e)}
})()
