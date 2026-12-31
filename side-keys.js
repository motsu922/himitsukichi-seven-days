'use strict'
// Buttons that stay on the play screen (user's ask, Dec 31): the camper's own
// eyes, the speed, pause and やまびこ stand in a column on the right, faint
// until one of them is switched on. The shortcuts (shortcuts-ui.js) stand on
// the left. Both columns find the free height between the other panels.
const SideKeys=(()=>{
 // The faint line at the foot of the screen with the job in hand. Without it
 // the column carries the way into the plan instead.
 const line=()=>!document.body.classList.contains('noWatchLine')
 let bar,resume=1,queued=0,seen
 const key=(id,cls='')=>{
  const b=document.createElement('button')
  b.type='button';b.id=id;b.className='sideKey '+cls
  return b
 }
 const free='.play:not(.menu,.quiet,.editing,.mapping,.roaming,.visiting,.fireside,.grilling,.fallen)'
 const usable=()=>!!s&&!s.end&&document.body.matches(free)
 const job=()=>Journey.current
 const still=()=>!!job()?.paused||Tempo.paused
 function init(){
  if(bar)return
  bar=document.createElement('nav');bar.id='sideKeys';bar.setAttribute('aria-label','画面の操作')
  const list=[
   ['pauseWatch',()=>{
    if(Tempo.paused)Tempo.set(resume)
    else if(job())job().hold()
    else{resume=Tempo.rate;Tempo.set(0)}
   }],
   ['speedWatch',()=>Tempo.set(Tempo.rate>=3||!Tempo.rate?1:Tempo.rate+1)],
   ['hikeView',look],
   ['echoWatch',()=>Echoes.open()],
   ['planWatch',()=>Planner.open(s.queue?.length?{pick:0}:{})],
   ['mealView',()=>job()?.lookAtMeal()],
   ['getUp',()=>job()?.getUp()]
  ]
  for(const [id,act] of list){const b=key(id);b.onclick=()=>{act();refresh()};bar.append(b)}
  document.body.append(bar)
  bar.querySelector('#echoWatch').innerHTML=icon('shout',21)
  bar.querySelector('#hikeView').innerHTML=icon('eye',22)
  bar.querySelector('#mealView').innerHTML=icon('food',21)
  bar.querySelector('#getUp').innerHTML=icon('check',20)+'<span>切り上げる</span>'
  for(const [id,name] of [['echoWatch','やまびこ'],['getUp','切り上げる。休んだ分の満足度は残ります']]){
   const b=bar.querySelector('#'+id);b.title=name;b.setAttribute('aria-label',name)
  }
  window.addEventListener('tempochange',refresh)
  window.addEventListener('tempoplace',()=>{refresh();place()})
  window.addEventListener('resize',settle);window.addEventListener('yaeiviewport',settle)
  window.addEventListener('keydown',e=>{
   if(e.repeat||e.code!=='KeyV'||!usable()||document.querySelector('dialog[open],#field,#craft')||e.target.closest?.('input,select,textarea'))return
   look()
  })
 }
 function look(){
  if(!world||!usable())return
  world.eyes=!world.eyes
  refresh()
 }
 function put(b,attribute,value){if(b.getAttribute(attribute)!==String(value))b.setAttribute(attribute,value)}
 function refresh(){
  if(!bar)return
  const on=usable()
  if(document.body.classList.contains('sideOn')!==on)document.body.classList.toggle('sideOn',on)
  if(!on){const tree=document.getElementById('trailTree');if(tree?.style.top)tree.style.top=tree.style.right='';return}
  const get=id=>bar.querySelector('#'+id),pause=get('pauseWatch'),speed=get('speedWatch'),eye=get('hikeView'),plan=get('planWatch'),meal=get('mealView'),rise=get('getUp')
  const stopped=still(),mark=stopped?'play':'pause'
  if(pause.dataset.mark!==mark){pause.dataset.mark=mark;pause.innerHTML=icon(mark,20)}
  pause.title=stopped?'再生':job()?'演出を一時停止':'一時停止'
  put(pause,'aria-label',pause.title);put(pause,'aria-pressed',stopped)
  const rate=Tempo.rate+'倍'
  if(speed.textContent!==rate)speed.textContent=rate
  speed.title='ゲーム速度';put(speed,'aria-label','ゲーム速度 '+rate);put(speed,'aria-pressed',Tempo.rate>1)
  const own=!!world?.eyes
  eye.hidden=!world
  eye.title=own?'一人称 ・ 元の視点に戻す（V）':'本人の目線にする（V）'
  put(eye,'aria-label',own?'元の視点に戻す':'本人の目線にする');put(eye,'aria-pressed',own)
  const n=s.queue?.length||0
  plan.hidden=line()||!job()
  if(!plan.hidden&&(queued!==n||!plan.innerHTML)){
   queued=n;plan.innerHTML=icon('calendar',20)+(n?'<em>'+n+'</em>':'')
   plan.title=n?'予約を確認・編集':'次の行動を予約';put(plan,'aria-label',plan.title+(n?' '+n:''))
  }
  const dish=job()?.meal
  meal.hidden=!dish||dish.hidden
  if(!meal.hidden){
   put(meal,'aria-pressed',dish.close);meal.title=dish.close?'元の視点に戻す':'料理を近くで見る';put(meal,'aria-label',meal.title)
  }
  rise.hidden=!job()?.canRise
  const out=job()?.soaking?'出る':'切り上げる'
  if(rise.lastChild.textContent!==out){rise.lastChild.textContent=out;rise.title=out;put(rise,'aria-label',job()?.soaking?out:'切り上げる。休んだ分の満足度は残ります')}
  const shape=[...bar.children].map(b=>+b.hidden).join('')+!!job()
  if(shape!==seen){seen=shape;settle()}
 }
 // ---- Free height for the two columns.
 const panels=['#lifeBar','#campSky','#ui .status>.foldLine','#camperWindow','#tools>*','#tempoRoot .tempoButtons','#autoPanel','.watchDeck',
  '#ui .actions>*:not(.log)','#social','#petMeet','#dishTap'].join(',')
 const edge=side=>parseFloat(getComputedStyle(document.body).getPropertyValue('--safe-'+side))||0
 function room(left,right,boxes,safe){
  let top=safe.top+8,floor=innerHeight-safe.bottom-10
  for(const r of boxes){
   if(r.right<=left||r.left>=right)continue
   if((r.top+r.bottom)/2<innerHeight*.5&&r.top<innerHeight*.42)top=Math.max(top,r.bottom+7)
   else floor=Math.min(floor,r.top-7)
  }
  return {top,size:floor-top}
 }
 function place(){
  if(!bar||!document.body.classList.contains('sideOn'))return
  const cuts=document.getElementById('cutBar')
  const boxes=[...document.querySelectorAll(panels)].filter(el=>!bar.contains(el)&&!cuts?.contains(el)).map(el=>({el,...el.getBoundingClientRect().toJSON()})).filter(r=>r.width>1&&r.height>1)
  const safe={top:edge('top'),bottom:edge('bottom'),left:edge('left'),right:edge('right')},W=innerWidth
  // Right: under the clock, as wide as one key.
  const wide=48,a=room(W-safe.right-9-wide,W-safe.right-9,boxes,safe)
  bar.style.top=Math.round(a.top)+'px';bar.style.maxHeight=Math.max(48,Math.round(a.size))+'px'
  // The gathering button beside the camp: under the column, or next to it.
  const tree=document.getElementById('trailTree')
  if(tree&&!tree.hidden){
   const keysNow=bar.getBoundingClientRect(),t=keysNow.bottom+8,low=room(W-safe.right-9-88,W-safe.right-9,boxes,safe),under=t+46<=low.top+low.size
   tree.style.right=safe.right+(under?9:62)+'px';tree.style.top=Math.round(under?t:keysNow.top+46)+'px'
   if(!under)boxes.push({el:tree,...tree.getBoundingClientRect().toJSON()})
  }
  if(!cuts)return
  // Left: under the camper's panel, or beside it where the screen is too low.
  const keys=cuts.children.length,need=keys*39+(keys-1)*4,x=safe.left+9
  let at=x,b=room(x,x+50,boxes,safe),slim=false
  const panel=boxes.find(r=>r.el.id==='camperWindow')
  if(panel&&b.size<need){
   const side=panel.right+7,c=room(side,side+44,boxes.filter(r=>r.el!==panel.el),safe)
   if(side+44<W-safe.right-9-wide&&c.size>b.size){
    at=side;b=c
    // No width for a second column here, and the day's note passes below.
    const note=document.querySelector('#ui .actions>.log')?.getBoundingClientRect()
    if(side+92>W-safe.right-9-wide){
     if(note?.width&&note.left<side+44)b.size=Math.min(b.size,note.top-6-b.top)
     slim=b.size<need
    }
   }
  }
  cuts.classList.toggle('tight',at!==x||b.size<keys*50)
  cuts.classList.toggle('slim',slim)
  cuts.style.left=Math.round(at)+'px';cuts.style.top=Math.round(b.top)+'px';cuts.style.maxHeight=Math.max(40,Math.round(b.size))+'px'
 }
 let timers=[]
 // Panels slide open and shut, so look again once they have come to rest.
 function settle(){
  timers.forEach(clearTimeout)
  timers=[0,180,420].map(ms=>setTimeout(place,ms))
 }
 function render(){init();refresh();settle()}
 return {render,refresh,place:settle,look}
})()
YaeiLocale.rows({
 '画面の操作':['Screen controls','画面操作','화면 조작','ปุ่มบนหน้าจอ','Controlos do ecrã'],
 '本人の目線にする':['See through the camper\'s eyes','切换为第一人称','1인칭 시점으로','มุมมองบุคคลที่หนึ่ง','Ver pelos olhos do campista'],
 '本人の目線にする（V）':['See through the camper\'s eyes (V)','切换为第一人称（V）','1인칭 시점으로 (V)','มุมมองบุคคลที่หนึ่ง (V)','Ver pelos olhos do campista (V)'],
 '元の視点に戻す':['Back to the usual view','恢复视角','원래 시점으로','กลับมุมมองเดิม','Voltar à vista normal'],
 '一人称 ・ 元の視点に戻す（V）':['First person · back to the usual view (V)','第一人称 · 恢复视角（V）','1인칭 · 원래 시점으로 (V)','บุคคลที่หนึ่ง · กลับมุมมองเดิม (V)','Primeira pessoa · voltar (V)'],
 'ショートカットをしまう':['Put the shortcuts away','收起快捷按钮','바로 가기 접기','เก็บปุ่มลัด','Guardar atalhos'],
 'ショートカットを出す':['Show the shortcuts','展开快捷按钮','바로 가기 펼치기','แสดงปุ่มลัด','Mostrar atalhos']
})
