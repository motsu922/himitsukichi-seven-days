// Frame the live WebGL view, so a device screenshot needs no second render,
// camera jump, image permissions or upload. Only the logo preference persists.
const PhotoMode=(()=>{
 const key='yaei.photoLogo'
 const positions=[['off','ロゴなし'],['tl','左上'],['tr','右上'],['bl','左下'],['br','右下']]
 let position='off',panel,mark,hold=false,down=null,suppressClick=false,restore
 const body=document.body
 try{
  const saved=localStorage.getItem(key)
  if(positions.some(([id])=>id===saved))position=saved
 }catch{}
 function available(){
  return !!world&&body.matches('.play:not(.editing,.mapping,.fallen,.menu)')&&
   !document.querySelector('dialog[open],#field,#craft,#walkGuide:not([hidden])')&&
   (!Journey.current||Journey.current.stage.inWorld)
 }
 function select(value){
  position=value
  mark.dataset.corner=value
  mark.hidden=value==='off'
  for(const b of panel.querySelectorAll('[data-corner]'))b.setAttribute('aria-pressed',String(b.dataset.corner===value))
  try{localStorage.setItem(key,value)}catch{}
 }
 function motion(pause){
  hold=pause;Tempo.hold(hold)
  const toggle=panel.querySelector('[data-motion]')
  toggle.innerHTML=icon(hold?'play':'pause',18)+(hold?'動きを再開':'動きを止める')
  if(Journey.current)Journey.current.stage.dirty=true
 }
 function hide(){
  panel.hidden=true
  body.classList.add('photoReady')
  document.activeElement?.blur()
 }
 function close(){
  if(!panel)return
  observer.disconnect()
  body.classList.remove('photoMode','photoReady')
  mark.remove();panel.remove();panel=mark=down=null
  Tempo.hold(false);Autonomy.reset()
  if(Journey.current)Journey.current.stage.dirty=true
  if(restore?.isConnected)restore.focus({preventScroll:true})
  restore=null
 }
 // A new modal (e.g. at the end of a moving shot) must never be hidden
 // behind the camera controls or leave a modal backdrop over the scene.
 const observer=new MutationObserver(()=>{if(!available())close()})
 function open(direct=false){
  if(panel||!available())return
  restore=document.activeElement
  CampNav.close();Tempo.collapse()
  const fixed=Tempo.paused||Journey.current?.paused
  mark=document.createElement('div')
  mark.id='photoLogo';mark.setAttribute('aria-hidden','true')
  mark.innerHTML=campWordmark()
  panel=document.createElement('section')
  panel.id='photoTools';panel.setAttribute('aria-label','スクショ')
  panel.innerHTML='<header>'+icon('camera',23)+'<b>スクショ</b>'+
   '<button type="button" data-motion'+(fixed?' hidden':'')+'></button>'+
   '<button type="button" data-exit aria-label="閉じる">'+icon('x',19)+'</button></header>'+
   '<div role="group" aria-label="ロゴの位置">'+positions.map(([id,name])=>
    '<button type="button" data-corner="'+id+'" aria-label="'+name+'" title="'+name+'">'+
     (id==='off'?icon('off',18):'<i aria-hidden="true"></i>')+'<small>'+name+'</small></button>'
   ).join('')+'</div>'+
   '<button type="button" data-hide>'+icon('viewfinder',21)+' 表示を消す</button>'+
   '<p>端末でスクショを撮ったら、画面をタップで戻る</p>'
  panel.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.corner)select(b.dataset.corner)
   else if(b.hasAttribute('data-motion'))motion(!hold)
   else if(b.hasAttribute('data-hide'))hide()
   else close()
  }
  body.append(mark,panel);body.classList.add('photoMode')
  select(position);motion(true)
  if(direct)hide()
  else panel.querySelector('[data-hide]').focus({preventScroll:true})
  observer.observe(body,{attributes:true,attributeFilter:['class','open'],subtree:true,childList:true})
 }
 // Keep the game's orbit, pan and pinch handlers. Only a single still
 // pointer can dismiss the overlay. Never pass that tap to an object.
 window.addEventListener('pointerdown',e=>{
  suppressClick=false
  if(!panel)return
  down=e.isPrimary&&!e.button&&e.target.id==='scene'?{x:e.clientX,y:e.clientY,id:e.pointerId}:null
 },true)
 window.addEventListener('pointermove',e=>{
  if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)down=null
 },true)
 window.addEventListener('pointercancel',()=>{down=null},true)
 // WebKit can omit click on a touch-controlled canvas. Handle release
 // after the camera has released its pointer and suppress any later click.
 window.addEventListener('pointerup',e=>{
  const tap=down&&down.id===e.pointerId&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<=7
  down=null
  if(tap&&panel){
   suppressClick=true
   if(panel.hidden)close()
   else hide()
  }
 })
 window.addEventListener('click',e=>{
  if(suppressClick&&e.detail){
   suppressClick=false;e.preventDefault();e.stopImmediatePropagation();return
  }
  if(!panel||panel.contains(e.target))return
  e.preventDefault();e.stopImmediatePropagation()
 },true)
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
  if(!panel&&(e.code!=='KeyP'||!available()||e.target.closest?.('input,textarea,select,[contenteditable]')))return
  if(panel?.contains(e.target)&&['Tab','Enter','Space'].includes(e.code))return
  e.stopImmediatePropagation()
  if(!['KeyP','Escape','Enter','Space','KeyH'].includes(e.code))return
  e.preventDefault()
  if(e.repeat)return
  if(!panel)open(true)
  else if(e.key==='Escape'||panel.hidden)close()
  else hide()
 },true)
 return {open,available}
})()
YaeiLocale.rows({
 'スクショ':['Screenshot','截图','스크린샷','ภาพหน้าจอ','Captura de ecrã'],
 'ロゴの位置':['Logo position','徽标位置','로고 위치','ตำแหน่งโลโก้','Posição do logótipo'],
 'ロゴなし':['No logo','无徽标','로고 끄기','ไม่มีโลโก้','Sem logo'],
 '左上':['Top left','左上','왼쪽 위','บนซ้าย','Topo esq.'],
 '右上':['Top right','右上','오른쪽 위','บนขวา','Topo dir.'],
 '左下':['Bottom left','左下','왼쪽 아래','ล่างซ้าย','Base esq.'],
 '右下':['Bottom right','右下','오른쪽 아래','ล่างขวา','Base dir.'],
 '動きを再開':['Play','播放','재생','เล่น','Reproduzir'],
 '動きを止める':['Pause','暂停','일시 정지','หยุดชั่วคราว','Pausar'],
 '表示を消す':['Hide controls','隐藏界面','화면 표시 숨기기','ซ่อนปุ่มควบคุม','Ocultar controlos'],
 '端末でスクショを撮ったら、画面をタップで戻る':['Take a screenshot on your device. Tap to return.','用设备截屏后，轻触屏幕返回。','기기로 화면을 캡처한 후 화면을 탭해 돌아가세요.','ใช้เครื่องถ่ายภาพหน้าจอ แล้วแตะเพื่อกลับ','Faça uma captura no dispositivo. Toque para voltar.']
})
