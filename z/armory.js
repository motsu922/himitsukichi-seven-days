// Keep the same shortcuts regardless of which crate the player opens first.
window.ZArmory=(()=>{
 const ids=['axe','pistol','shotgun','rifle']
 const labels={
  ja:['斧','ピストル','ショットガン','ライフル','武器を入手','長押しで選択'],
  en:['Axe','Pistol','Shotgun','Rifle','Weapon found','Hold to choose'],
  zh:['斧','手枪','霰弹枪','步枪','获得武器','长按选择'],
  ko:['도끼','권총','산탄총','소총','무기 획득','길게 눌러 선택'],
  th:['ขวาน','ปืนพก','ปืนลูกซอง','ไรเฟิล','พบอาวุธ','กดค้างเพื่อเลือก'],
  pt:['Machado','Pistola','Escopeta','Rifle','Arma encontrada','Segure para escolher'],
  es:['Hacha','Pistola','Escopeta','Rifle','Arma encontrada','Mantén para elegir']
 }
 const paths={
  axe:'M8 26 21 9l-2-2 3-4 4 3 2-2 4 3-2 3 7 4c-1 4-5 8-10 9l-3-9-12 15Z',
  pistol:'M4 6h3V4h3v2h24V4h3v2h2v7h-9l-4 3h-2c0 4-1 6-5 6h-5l-2 6H3l5-15H4Zm12 10-1 4h4q3 0 3-4h-2l-1 3-1-3Z',
  shotgun:'M1 19 10 13h3V10h8v1h18V9h2v5H31v1h7v2h-7v2H20v-3h-5l-2 3h-3l-8 6Zm13-2h2v2h-2Z',
  rifle:'M1 18 9 13h5v-2h2V9h-4V5h4v1h4V4h2v2h2V5h4v4h-3v2h3v2h11v-1h2v4h-2v-1H28v2h-6l2 5-5 1-1-6h-2l-2 6-3-1 1-5-10 7Zm17-9v2h5V9Z'
 }
 const svg=id=>'<svg viewBox="0 0 42 32" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+paths[id]+'"/></svg>'
 const hudRoot=document.querySelector('#hud')
 const swap=document.querySelector('#fight [data-act=swap]'), attack=document.querySelector('#fight [data-act=attack]')
 const panel=document.createElement('section'), notice=document.createElement('div')
 panel.id='armory';panel.hidden=true;panel.className='glass'
 panel.innerHTML='<header><strong></strong><button type="button">×</button></header><div>'+ids.map((id,i)=>
  '<button type="button" data-equip="'+id+'"><kbd>'+(i+1)+'</kbd>'+svg(id)+'<span></span><small></small><b></b></button>').join('')+'</div>'
 for(const card of panel.querySelectorAll('[data-equip]')){
  const gun=ZGame.guns[card.dataset.equip]
  card.querySelector('small').textContent=gun?gun.reach+'m'+(gun.burst?' · ×'+gun.burst:''):'—'
 }
 notice.id='weaponFound';notice.hidden=true;notice.setAttribute('role','status')
 hudRoot.append(panel,notice)
 const buttons=Array.from(panel.querySelectorAll('[data-equip]'))
 swap.setAttribute('aria-controls',panel.id)
 swap.setAttribute('aria-expanded','false')
 let game,held=null,timer,previous=[],until=0,signature=''
 const ready=()=>game&&!game.holding&&!game.result&&document.body.dataset.mode==='play'
 const wording=()=>labels[ZLang.code]||labels.en
 function count(p,id){return id==='axe'?'∞':'×'+p[ZGame.guns[id].ammo]}
 function toggle(open){
  panel.hidden=!open
  swap.setAttribute('aria-expanded',String(open))
  hudRoot.classList.toggle('selectingWeapon',open)
 }
 function cancel(){
  clearTimeout(timer)
  held=null
  swap.classList.remove('pressed')
 }
 function close(){cancel();toggle(false)}
 function select(id){
  close()
  if(ready()&&game.p.arsenal.includes(id))game.action('swap',id)
 }
 function start(key){
  if(held!==null||!ready())return
  if(!panel.hidden){close();return}
  held=key
  swap.classList.add('pressed')
  timer=setTimeout(()=>{if(ready())toggle(true)},360)
 }
 function finish(key,e){
  if(held!==key)return
  cancel()
  if(!ready())return
  if(panel.hidden){game.action('swap');return}
  if(e){
   // A hold can end on a weapon card even if it started on the swap button.
   const card=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-equip]')
   if(card&&!card.disabled)select(card.dataset.equip)
  }
 }
 panel.querySelector('header button').onclick=close
 buttons.forEach(b=>{b.onclick=()=>select(b.dataset.equip)})
 // Movement, attack and swap share the same touch cancellation path.
 function release(id,event){
  if(held!==id)return
  if(event)finish(id,event)
  else close()
 }
 swap.addEventListener('contextmenu',e=>e.preventDefault())
 swap.addEventListener('click',e=>{
  e.stopImmediatePropagation()
  if(!e.detail&&!e.pointerType&&ready()){
   if(panel.hidden)game.action('swap')
   else close()
  }
 },true)
 addEventListener('pointerdown',e=>{
  if(!panel.hidden&&!panel.contains(e.target)&&!swap.contains(e.target))close()
 },true)
 addEventListener('blur',close)
 addEventListener('keydown',e=>{
  if(!ready()||e.ctrlKey||e.metaKey||e.altKey||e.target.matches?.('input,textarea,select,[contenteditable]'))return
  if(e.code==='KeyR'){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)start('R')
  }else if(!panel.hidden&&e.code==='Escape'){
   e.preventDefault();e.stopImmediatePropagation();close()
  }else if(/^(Digit|Numpad)[1-4]$/.test(e.code)){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)select(ids[Number(e.code.at(-1))-1])
  }else if(['KeyP','KeyB','KeyV','KeyF','KeyQ'].includes(e.code))close()
 },true)
 addEventListener('keyup',e=>{if(e.code==='KeyR')finish('R')},true)
 function button(el,id,p,text,title){
  const icon=el.querySelector('i')
  icon.dataset.icon=id
  icon.innerHTML=svg(id)
  const caption=el.querySelector('span')
  caption.classList.toggle('ammoCount',id!=='axe')
  caption.textContent=text
  el.title=title
  el.setAttribute('aria-label',title)
  el.classList.toggle('empty',id!=='axe'&&p[ZGame.guns[id].ammo]===0)
 }
 function hud(g){
  const p=g.p,a=p.arsenal
  if(game!==g){
   close();game=g;previous=a.slice();signature='';until=0
  }
  if((held!==null||!panel.hidden)&&(!ready()))close()
  const key=[ZLang.code,p.weapon,p.ammo,p.shells,p.rounds,...a].join('/')
  if(signature!==key){
   const l=wording(),name=id=>l[ids.indexOf(id)]
   const found=a.find(id=>!previous.includes(id))
   if(found){
    notice.innerHTML=svg(found)+'<div><small>'+l[4]+'</small><strong>'+name(found)+' '+count(p,found)+'</strong></div>'
    until=g.t+3.7
   }
   previous=a.slice();signature=key
   panel.querySelector('strong').textContent=ZLang.t('swap')
   panel.querySelector('header button').setAttribute('aria-label',ZLang.t('close'))
   const caption=id=>id==='axe'?name(id):String(p[ZGame.guns[id].ammo])
   buttons.forEach((b,i)=>{
    const id=ids[i]
    b.disabled=!a.includes(id)
    b.classList.toggle('empty',!b.disabled&&id!=='axe'&&!p[ZGame.guns[id].ammo])
    b.setAttribute('aria-pressed',String(p.weapon===id))
    b.querySelector('span').textContent=l[i]
    const stock=b.querySelector('b')
    stock.classList.toggle('ammoCount',!b.disabled&&id!=='axe')
    stock.textContent=b.disabled?'—':id==='axe'?'∞':caption(id)
   })
   const id=p.weapon,next=a[(a.indexOf(id)+1)%a.length]
   button(swap,next,p,caption(next),ZLang.t('swap')+' · '+name(next)+' '+count(p,next)+' · '+l[5])
   button(attack,id,p,id==='axe'?ZLang.t('attack'):caption(id),ZLang.t('attack')+' · '+name(id)+' '+count(p,id))
  }
  const hide=g.t>=until||!panel.hidden||!!g.holding
  if(notice.hidden!==hide)notice.hidden=hide
 }
 return {hud,start,release,close,name:id=>wording()[ids.indexOf(id)]}
})()
