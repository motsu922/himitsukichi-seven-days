// Keep one speed preference and one set of controls, including in modal dialogs.
const Tempo=(()=>{
 const rates=[0,1,2,3]
 const capped=value=>Number.isInteger(value)?Math.min(value,3):value
 let rate=1,auto=true,root,controls,soundBtn,toggle,panel,switcher,scheduled=false,reserved
 try{
  const saved=Number(localStorage.getItem('campTempo'))
  auto=localStorage.getItem('campAutonomy')!=='false'
  if(saved>0&&rates.includes(capped(saved))){
   rate=capped(saved)
   if(rate!==saved)localStorage.setItem('campTempo',rate)
  }
 }catch{}
 const gauge=()=>CampIcons.svg(
  '<path fill="#fff3cc" d="M3.5 19a10 10 0 1 1 17 0Z"/>'+
  '<path fill="#56c8ae" stroke="none" d="M4 14a8 8 0 0 1 4-7l2.5 4.3A3 3 0 0 0 9 14Z"/>'+
  '<path fill="#ffbb44" stroke="none" d="M8 7a8 8 0 0 1 8 0l-2.5 4.3a3 3 0 0 0-3 0Z"/>'+
  '<path fill="#f47048" stroke="none" d="M16 7a8 8 0 0 1 4 7h-5a3 3 0 0 0-1.5-2.7Z"/>'+
  '<path d="m12 14 4-5" stroke-width="2.1"/><circle cx="12" cy="14" r="2.1" fill="#f57547"/>',19,'speed')
 const pause=()=>CampIcons.icon('pause',19)
 const walker=()=>CampIcons.svg(
  '<path stroke-width="3.3" d="m11 13-2 5-5 3m7-8 5 3 1 5"/>'+
  '<path fill="#ed8053" d="M5 6h5L8 14H3Z"/>'+
  '<path fill="#54c7ae" d="m9 7 4-1 2 2-2 7-6-2Z"/>'+
  '<path d="m14 8 3 4 4 1" stroke-width="2.5"/>'+
  '<circle cx="13" cy="4" r="3" fill="#ffdaac"/><path fill="#ffba47" d="M10 4c0-4 6-4 6 0h3Z"/>',19,'walker')
 function renderSound(){
  soundBtn.innerHTML=icon(muted?'mute':'sound',19)
  soundBtn.title=muted?'ゲーム音をオン':'ゲーム音をオフ'
  soundBtn.setAttribute('aria-label',soundBtn.title)
  soundBtn.setAttribute('aria-pressed',String(!muted))
 }
 function render(){
  if(!root)return
  const title='ゲーム速度 ・ '+(rate?rate+'倍速':'一時停止中')+' ・ 自律行動'+(auto?'オン':'オフ')
  toggle.title=title
  toggle.setAttribute('aria-label',title)
  toggle.innerHTML='<time id="campClock" aria-label="ゲーム内時刻" hidden></time>'+(rate?gauge():pause())+'<strong>'+(rate?rate+'×':'停止')+'</strong>'
  CampClock.render()
  toggle.classList.toggle('stopped',!rate)
  toggle.classList.toggle('autonomous',auto)
  for(const b of panel.querySelectorAll('[data-tempo-rate]'))b.setAttribute('aria-pressed',+b.dataset.tempoRate===rate)
  switcher.setAttribute('aria-checked',auto)
 }
 function changed(){
  try{localStorage.setItem('campTempo',rate);localStorage.setItem('campAutonomy',auto)}catch{}
  render()
  window.dispatchEvent(new Event('tempochange'))
  schedule()
 }
 function set(value){
  value=capped(value)
  if(!rates.includes(value)||value===rate)return
  rate=value;changed()
 }
 function toggleAuto(){auto=!auto;changed()}
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
 function show(open,restore=false){
  if(open)panel.querySelector('[data-tempo-photo]').hidden=!PhotoMode.available()
  panel.hidden=!open
  toggle.setAttribute('aria-expanded',open)
  if(open){place();panel.querySelector('[aria-pressed=true]').focus({preventScroll:true})}
  else if(restore)toggle.focus({preventScroll:true})
 }
 // A modal makes every control outside it inert. The manual popover stays in
 // the current dialog's subtree, above its scrolling/clipped content.
 const stack=[]
 function attach(){
  for(let i=stack.length-1;i>=0;i--)if(!stack[i].open||!stack[i].isConnected)stack.splice(i,1)
  const target=stack.at(-1)||document.body
  if(root.parentElement!==target){
   reserved?.classList.remove('tempoRoom');reserved=null
   show(false);target.append(root)
  }
  if(root.showPopover&&!root.matches(':popover-open'))root.showPopover()
 }
 const occupied=[
  '#tools','.brand','.pack','.status','.stock','.actions button','.dock','.shortcuts','#social',
  '#immersive','#solarTime','#lifeCard','#lifeRail','#autoPanel','#watchBar header>*','.watchDeck','#catchResult',
  '.roamTop','.roamBottom','#roamButtons','#walkGuide','#stick','#belt','#firesideBar',
  '.buildShelf','.buildTools','.buildBar','#buildItems','#buildSelection','#editHint','.sitePanel','.mapHead',
  '.mapControls','.resourceLabel','.mapTip','#mapPin','#loftZone','#thought','#toast.on',
  'button:not(dialog button)','a[href]:not(dialog a)'
 ].join(',')
 function place(){
  if(!root?.isConnected)return
  const W=innerWidth,H=innerHeight,t=controls.offsetHeight,b=controls.offsetWidth
  const css=getComputedStyle(root)
  const left=Math.max(8,parseFloat(css.getPropertyValue('--tempo-left'))||0)
  // Below the daily YP meter while it shows (life-bar.js).
  const life=root.parentElement===document.body&&document.getElementById('lifeBar')?.getBoundingClientRect()
  const top=Math.max(8,parseFloat(css.getPropertyValue('--tempo-top'))||0,life?.height?life.bottom:0)
  const right=W-b-Math.max(8,parseFloat(css.getPropertyValue('--tempo-right'))||0)
  const bottom=H-t-Math.max(8,parseFloat(css.getPropertyValue('--tempo-bottom'))||0)
  const modal=root.parentElement!==document.body?root.parentElement:null
  const slots=[],blocked=[]
  function offer(x,y){slots.push([clamp(x,left,right),clamp(y,top,bottom)])}
  if(modal){
   const m=modal.getBoundingClientRect()
   // Wide screens leave a gutter at the side. On small screens a tall dialog
   // instead gets a dedicated top margin so the trigger never covers a row.
   const narrow=m.left<left+b+5&&m.right>right-5
   const needed=narrow&&(reserved===modal||m.top<top+t+4&&m.bottom>bottom-4)
   if(needed!==!!reserved){
    modal.classList.toggle('tempoRoom',needed)
    reserved=needed?modal:null
   }
   blocked.push(modal.getBoundingClientRect())
   offer(right,top);offer(left,top)
   offer(right,bottom);offer(left,bottom)
  }else{
   const tools=document.getElementById('tools')?.getBoundingClientRect()
   if(tools?.width)offer(tools.left-b-10,tools.top+(tools.height-t)/2)
   const social=document.getElementById('social')?.getBoundingClientRect()
   if(social?.width)offer(social.right+8,social.top+(social.height-t)/2)
   offer(right,top);offer(left,top);offer((W-b)/2,top)
   offer(left,bottom);offer(right,bottom)
   for(const el of document.querySelectorAll(occupied)){
    // A phone hides the clock while the choices of a thing are open. Keep its
    // place, so it never comes back right under the next tap.
    // A passing thought or a confirmation must not move the clock.
    if((el.id==='thought'||el.id==='toast')&&document.body.classList.contains('watching'))continue
    if(root.contains(el)||el.closest('#campShelf')||W<=720&&el.closest('#lifeCard.touchCard'))continue
    const r=el.getBoundingClientRect()
    if(r.width&&r.height&&r.bottom>0&&r.top<H&&r.left<W&&r.right>0)blocked.push(r)
   }
  }
  for(let y=top;y<=bottom;y+=10){offer(left,y);offer(right,y)}
  for(let x=right;x>=left;x-=12){offer(x,top);offer(x,bottom)}
  let best=Infinity,where=slots[0]
  for(const pos of slots){
   const [x,y]=pos
   let score=0
   for(const r of blocked){
    const dx=Math.min(x+b+4,r.right)-Math.max(x-4,r.left)
    if(dx<=0)continue
    const dy=Math.min(y+t+4,r.bottom)-Math.max(y-4,r.top)
    if(dy>0)score+=dx*dy
   }
   if(score<best){where=pos;best=score}
   if(best===0)break
  }
  const [x,y]=where
  root.style.left=Math.round(x)+'px';root.style.top=Math.round(y)+'px'
  const tray=!modal&&document.getElementById('campShelf')
  if(tray)CampNav.fit(tray,controls.getBoundingClientRect())
  if(!panel.hidden){
   const anchor=controls.getBoundingClientRect(),d=panel.offsetWidth
   const above=anchor.top-8-top,below=bottom+t-anchor.bottom-8
   // Keep the clock and speaker tappable. In landscape use a side gutter
   // when the panel cannot fit vertically. Otherwise scroll on the roomier side.
   const fitsRight=anchor.right+8+d<=right+b
   const beside=panel.scrollHeight>Math.max(above,below)&&(fitsRight||anchor.left-8-d>=left)
   panel.style.maxHeight=(beside?bottom+t-top:Math.max(above,below))+'px'
   const h=panel.getBoundingClientRect().height
   panel.style.left=(beside?(fitsRight?anchor.right+8:anchor.left-d-8):clamp(anchor.left+(b-d)/2,left,right+b-d))+'px'
   panel.style.top=(beside?clamp(anchor.top,top,bottom+t-h):below>=h?anchor.bottom+8:anchor.top-h-8)+'px'
  }
 }
 function schedule(){
  if(scheduled||!root)return
  scheduled=true
  requestAnimationFrame(()=>{scheduled=false;attach();place()})
 }
 window.addEventListener('yaeilanguage',schedule)
 function init(){
  if(root)return
  root=document.createElement('div')
  root.id='tempoRoot'
  if(root.showPopover)root.setAttribute('popover','manual')
  root.innerHTML='<div class="tempoButtons"><button type="button" id="tempoToggle" aria-controls="tempoPanel" aria-expanded="false"></button>'+
   '<button type="button" id="soundToggle" data-a="sound"></button></div>'+
   '<section id="tempoPanel" aria-label="ゲーム速度と自律行動" hidden>'+
   '<div class="tempoHead">'+gauge()+'ゲーム速度<button data-tempo-close aria-label="閉じる" title="閉じる">'+CampIcons.icon('x',17)+'</button></div>'+
   '<div class="tempoRates" role="group" aria-label="ゲーム速度">'+rates.map(n=>{
    const label=n?n+'倍速':'一時停止'
    return '<button data-tempo-rate="'+n+'" title="'+label+'" aria-label="'+label+'">'+(n?n+'×':pause())+'</button>'
   }).join('')+'</div>'+
   '<button type="button" data-tempo-photo hidden>'+CampIcons.icon('camera',21)+' スクショ</button>'+
   '<button role="switch" data-tempo-auto aria-describedby="tempoHint">'+walker()+'自律行動<i aria-hidden="true"></i></button>'+
   '<p id="tempoHint">基地での待ち時間は等速で1秒＝1分。留守中は30分に1回、指示した行動から進めます。自律行動がオンなら、手が空くと食事や採集をします。一時停止中は進みません。</p>'+
   (typeof CampBGM!=='undefined'?CampBGM.panel():'')+YaeiLocale.picker()+'</section>'
  controls=root.querySelector('.tempoButtons')
  soundBtn=root.querySelector('#soundToggle')
  renderSound()
  window.addEventListener('campsoundchange',renderSound)
  toggle=root.querySelector('#tempoToggle');panel=root.querySelector('#tempoPanel')
  switcher=root.querySelector('[data-tempo-auto]')
  if(typeof CampBGM!=='undefined')CampBGM.bind(root)
  root.addEventListener('click',e=>{
   e.stopPropagation()
   const target=e.target.closest('button')
   if(!target)return
   if(target===soundBtn){setCampMuted(!muted);if(!muted)buttonSound()}
   else if(target===toggle)show(panel.hidden)
   else if(target.hasAttribute('data-tempo-photo')){show(false);PhotoMode.open()}
   else if(target===switcher)toggleAuto()
   else if(target.dataset.bgm)CampBGM.press(target)
   else if(target.hasAttribute('data-tempo-close'))show(false,true)
   else set(Number(target.dataset.tempoRate))
  })
  document.addEventListener('pointerdown',e=>{
   if(!panel.hidden&&!root.contains(e.target))show(false)
  },true)
  window.addEventListener('keydown',e=>{
   if(!panel.hidden&&e.key==='Escape'){
    e.preventDefault();e.stopImmediatePropagation();show(false,true)
   }else if(root.contains(e.target)&&e.target.closest('button')&&['Enter',' '].includes(e.key)){
    e.preventDefault();e.stopImmediatePropagation()
    if(!e.repeat)e.target.closest('button')?.click()
   }
  },true)
  stack.push(...document.querySelectorAll('dialog[open]'))
  render();attach();place()
  new MutationObserver(records=>{
   for(const r of records){
    if(root.contains(r.target))continue
    if(r.attributeName==='open'&&r.target.tagName==='DIALOG'){
     const i=stack.indexOf(r.target)
     if(i>=0)stack.splice(i,1)
     if(r.target.open)stack.push(r.target)
    }
    if(r.type==='childList'){
     if(root.isConnected&&![...r.addedNodes,...r.removedNodes].some(el=>el.nodeType===1&&el!==root))continue
     for(const el of r.addedNodes)if(el.matches?.('dialog[open]')&&!stack.includes(el))stack.push(el)
    }
    schedule()
   }
  }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','open','hidden']})
  window.addEventListener('resize',schedule)
  window.addEventListener('yaeiviewport',schedule)
  document.fonts?.ready.then(schedule)
 }
 // A shutter hold must not save a new speed or unpause a paused journey.
 let held=false
 function hold(value){
  if(held===value)return
  held=value;CampTime.sync();CampClock.reset()
  // A playing journey owns its reservation until it finishes. Only a
  // planner waiting between jobs needs waking here.
  if(!held&&!Journey.current&&Planner.running)Planner.schedule()
 }
 return {init,set,toggleAuto,hold,collapse:()=>show(false),get rate(){return held?0:rate},get auto(){return auto},get paused(){return held||rate===0}}
})()
