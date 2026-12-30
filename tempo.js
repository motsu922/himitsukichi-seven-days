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
 const svg=(d,n=19)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" width="'+n+'" height="'+n+'"><path d="'+d+'"/></svg>'
 const gauge=svg('M4 19a10 10 0 1 1 16 0H4Zm8-5 5-5M6 12h1m5-6v1M7 8l1 1')
 const pause=svg('M8 5v14M16 5v14')
 const walker=svg('M15 4a1.6 1.6 0 1 1-3.2 0A1.6 1.6 0 0 1 15 4ZM5 13l2-4 5-2 4 5 4 .5M12 7l-2 7 5 2 1 5M10 14l-2 4-4 3')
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
  toggle.innerHTML='<time id="campClock" aria-label="ゲーム内時刻" hidden></time>'+(rate?gauge:pause)+'<strong>'+(rate?rate+'×':'停止')+'</strong>'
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
  const top=Math.max(8,parseFloat(css.getPropertyValue('--tempo-top'))||0)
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
    if(root.contains(el))continue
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
  if(!panel.hidden){
   const h=panel.offsetHeight,d=panel.offsetWidth
   const anchor=controls.getBoundingClientRect()
   panel.style.left=clamp(anchor.left+(b-d)/2,left,W-d-(W-b-right))+'px'
   panel.style.top=clamp(anchor.bottom+8+h<=bottom+t?anchor.bottom+8:anchor.top-h-8,top,bottom+t-h)+'px'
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
   '<div class="tempoHead">'+gauge+'ゲーム速度<button data-tempo-close aria-label="閉じる" title="閉じる">'+svg('M6 6l12 12M6 18 18 6',17)+'</button></div>'+
   '<div class="tempoRates" role="group" aria-label="ゲーム速度">'+rates.map(n=>{
    const label=n?n+'倍速':'一時停止'
    return '<button data-tempo-rate="'+n+'" title="'+label+'" aria-label="'+label+'">'+(n?n+'×':pause)+'</button>'
   }).join('')+'</div>'+
   '<button role="switch" data-tempo-auto aria-describedby="tempoHint">'+walker+'自律行動<i aria-hidden="true"></i></button>'+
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
 return {init,set,toggleAuto,get rate(){return rate},get auto(){return auto},get paused(){return rate===0}}
})()
