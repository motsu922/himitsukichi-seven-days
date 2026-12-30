// The terminal belongs to the shelter. It never creates an inventory item.
const Tablet=(()=>{
 const tips={4:'家具や建築に使う木材を各Lvで3%節約。最大27%。',
  5:'採集で＋10 XP。資材とエサはLv.2・5・8で各＋1。野生の食材はLv.5で主な1種が＋1。',
  6:'料理・BBQで＋20 XP、携行食作りで＋10 XP。上達すると作れる料理が増えます。'}
 const device='<svg width="25" height="25" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="1.5" y="4" width="23" height="18" rx="3"/><path d="M5 8h5q3 0 3 2 0-2 3-2h5v8h-5q-3 0-3 2 0-2-3-2H5Zm8 2v7"/></svg>'
 function button(s){
  const rain=Skills.raining(s),title='学習タブレット'
  return `<button class="layoutLink tabletLink ${rain?'rainy':''}" data-a="tablet" aria-label="${title}" title="${title}">${device} ${title}${rain?icon('rain',20):''}</button>`
 }
 function pose(i,u,t,staySeated=false){
  const ease=x=>x*x*(3-2*x)
  const seated=staySeated?1:ease(Math.min(1,u*6,(1-u)*6)),move=ease(Math.min(1,u*8,(1-u)*8))
  const angle=.81+.039*Math.sin(t*2.2),grip=.909-.786*seated+.283+.007*Math.sin(t*3)
  // Screen coordinates follow the rotating tablet, including the thickness of
  // the glass and the offset from the tapping index finger to the palm.
  const phase=u*5%1,swipe=ease(Math.max(0,Math.min(1,(phase-.22)*2.8)))
  const sx=.095-.116*swipe,sy=.041+.023*Math.sin(phase*6.283)
  const lift=.023+.053*Math.max(0,Math.cos(phase*6.283))
  return {seated,lesson:i,tool:move>.68?'tablet':'',angle,
   lean:.136*seated,focus:(.64+.028*Math.sin(t*4))*move,look:sx*.85*move,
   rightHand:[-.143,grip,.228,move],
   leftHand:[sx+.052,grip+sy*Math.cos(angle)+lift*Math.sin(angle)+.054,.228+sy*Math.sin(angle)-lift*Math.cos(angle)-.055,move]}
 }
 function illustration(i){
  const lake=i===2
  const sky={2:'#a9dae0',3:'#efd394',4:'#ffdaa5',5:'#b6dbba',6:'#f4b47f'}[i]
  const sketch=i===6?
   '<path fill="#455f4f" d="M-16 43Q19 32 54 42T112 39V60H-16Z"/><ellipse cx="48" cy="53" rx="34" ry="4" fill="#294740"/>'+
   '<path stroke="#864326" stroke-width="5" d="m29 55 37-5m-36 0 36 5"/><path fill="#f0742d" d="M34 50q-2-9 4-13l7 5 8-6 6 7 5-2-2 10Z"/><path fill="#ffdb55" d="m40 51 3-8 4 5 5-8 5 11Z"/>'+
   '<path fill="none" stroke="#293844" stroke-width="3" d="M29 28H17q1 7 12 7m38-7h12q-1 7-12 7"/><path fill="#a4422e" d="M24 24h48l-3 15q-2 7-21 7t-21-7Z"/><path fill="#e46940" d="M27 26h36l-2 13q-2 5-13 5t-17-4Z"/>'+
   '<ellipse fill="#26383d" cx="48" cy="24" rx="25" ry="6"/><ellipse fill="#f5bd50" cx="48" cy="25" rx="21" ry="3.5"/><path stroke="#855238" stroke-width="3.5" d="m58 25 13-17"/>'+
   '<path stroke="#4b8a4e" stroke-width="3" d="m38 24-2-1m12 2 3-3"/><path stroke="#bd3b24" stroke-width="4" d="M42 26h1"/><path fill="none" stroke="#fff4d1" stroke-width="2.4" d="M36 15q-6-3 0-8m11 10q4-4 0-7t0-6m8 11q-3-3 1-6"/>':
   i===4?
   '<path fill="#99532e" d="M-16 49H112V60H-16Z"/><path fill="#d78d4d" d="M-16 43H112V54H-16Z"/><path stroke="#935839" stroke-width="1.4" d="M-6 49H22m48-2h32M38 46h12"/>'+
   '<g transform="rotate(-34 47 32)"><rect x="43" y="13" width="9" height="41" rx="3" fill="#864726"/><path stroke="#ecb467" stroke-width="2" d="M49 17v31"/><path fill="#344c50" d="M29 7h10v3h13q11 0 16 13l-10-5H39v2H29Z"/><path fill="#9bb2aa" d="M29 7h4v13h-4Zm10 3h12l6 4H39Z"/></g>'+
   '<path stroke="#314c50" stroke-width="3" d="M25 33v13m-4-13h8"/><path stroke="#ffebae" d="M22 32h6"/><path stroke="#885633" stroke-width="2" d="m14 29-5-2m12-4-2-5"/>':
   i===5?
   '<path fill="#5a8158" d="M-16 33q20-11 37-3t38 7 53-6v29H-16Z"/><path fill="none" stroke="#905230" stroke-width="4" d="M29 32Q47-12 68 32"/>'+
   '<g fill="#245b47"><path d="M42 34Q27 27 27 10Q41 14 42 34M55 34Q54 13 76 10Q69 27 55 34M66 33Q76 18 87 25Q82 34 66 33"/></g>'+
   '<g fill="#ce4943" stroke="#ffb373"><circle cx="47" cy="23" r="5"/><circle cx="40" cy="29" r="5"/><circle cx="55" cy="29" r="6"/><circle cx="63" cy="26" r="4"/></g>'+
   '<path fill="#ab643a" d="M21 31h54l-7 21H28Z"/><path stroke="#eeb768" stroke-width="3" d="M21 32h54M26 39h44M28 46h40M34 33l4 17m10-17v17m14-17-4 17"/>':
   lake?
   '<path fill="#498697" d="M0 35q16-6 34 0t34 0 34 0v28H0Z"/><path stroke="#a7ebf0" d="M4 46h18m46 4h19M13 54h25M58 58h12"/><path fill="#fff3cc" d="M23 28Q40 8 65 25l12-9-3 12 3 11-13-8Q41 47 23 28Z"/><path fill="#368273" d="M23 28Q39 8 65 25l-34 3Z"/><circle cx="34" cy="25" r="2" fill="#122e35"/><path d="m40 30 9 5-4-6m15-6-12-9-5 5" fill="#ea924c"/>':
   '<path fill="#32564d" d="m0 47 13-32 12 29 11-21 10 25 29-38 15 35 8-23v40H0Z"/><path stroke="#75512e" stroke-width="3" d="M43 29 33 15 30 5m5 13-9-6M39 21l1-12m13 20 10-14 3-10m-5 13 9-6M57 21 56 9"/><path fill="#d5894b" d="M39 32q-12 1-13-10 8-1 14 5h16q7-6 14-5-1 10-13 10L53 48q-5 8-10 0Z"/><path d="M44 50 41 60h16l-5-10" fill="#ba6935"/><path fill="#ffe1a7" d="M42 42q6-5 12 0l-2 8h-8Z"/><path stroke="#34261f" stroke-width="3" d="M41 35h1m12 0h1m-9 10h4"/>'
  return `<svg viewBox="-16 0 128 60" preserveAspectRatio="xMidYMid slice" stroke-linecap="round" aria-hidden="true"><path fill="${sky}" d="M-16 0H112V60H-16Z"/><circle cx="77" cy="16" r="11" fill="#fff1bb"/><path fill="#6e9a83" d="M-16 18 0 19l10-7 30 23 8-6 15 3 23-16 10 6 16-9V60H-16Z"/>${sketch}</svg>`
 }
 function open(){
  if(!s||s.end||Planner.running||document.getElementById('tablet'))return
  closeMenu()
  const d=document.createElement('dialog'),forecast=s.queue?.length?Planner.simulate():{p:s,blocked:false}
  d.id='tablet';d.setAttribute('aria-label','学習タブレット')
  const lesson=i=>{
   const level=Skills.level(s,i),max=level>=Skills.maxLevel,xp=Skills.xp(s,i)
   const effect=Skills.units(i,Skills.effect(s,i))
   const label=Skills.label(i)+' レベル'+level+' '+Skills.effectName(i)+effect
   return `<button data-lesson="${i}" aria-label="${label}">${illustration(i)}
    <span><b>${Skills.label(i)}</b><small>Lv.${level}</small></span>
    <span>${Skills.effectName(i)} <strong>${effect}</strong></span>
    <progress max="100" value="${max?100:xp}" aria-label="経験値"></progress>
    <small>${max?'MAX':'XP　'+xp+' / 100'}</small></button>`
  }
  d.innerHTML=`<div class="studyHead">${device}<b>学習タブレット</b><button class="circle" data-close aria-label="閉じる" title="閉じる" data-tip="閉じる">${icon('x',18)}</button></div>
   <div class="studyBody">
    <div class="studyWeather">${icon(Skills.raining(s)?'rain':'book',20)} 雨・嵐の間は基地で学習 <b>＋${Skills.studyXP} XP</b></div>
    <div class="lessons">${Skills.lessons.map(lesson).join('')}</div>
    <div class="studyStatus" role="status"><b></b><div></div></div>
    <div class="studyActions"><div><button data-study-queue>${icon('calendar',18)} 予約する</button><div></div></div>
     <div><button data-study-now>${icon('play',18)} 今すぐ</button><div></div></div></div>
    <p></p>
   </div>`
  const now=d.querySelector('[data-study-now]'),queue=d.querySelector('[data-study-queue]')
  let selected
  function choose(i){
   selected=i
   for(const b of d.querySelectorAll('[data-lesson]'))b.setAttribute('aria-pressed',+b.dataset.lesson===i)
   now.disabled=!Skills.canStudy(s,i)
   queue.disabled=forecast.blocked||!Skills.canStudy(forecast.p,i)
   const immediate=now.disabled?'':actionEstimate(s,'study',i)
   const reserved=queue.disabled?'':forecast.p===s?immediate:actionEstimate(forecast.p,'study',i)
   const shared=reserved===immediate?immediate:''
   now.nextElementSibling.innerHTML=shared?'':immediate
   queue.nextElementSibling.innerHTML=shared?'':reserved
   const canQueue=now.disabled&&!queue.disabled
   const message=Skills.level(s,i)>=Skills.maxLevel?'最高レベルに到達':
    canQueue?'予約のあとに学習できます':!Skills.raining(s)?'雨か嵐のときに学べます':
    now.disabled?'この時間帯は学習済みです':'この時間帯に1回学べます'
   const next=Skills.preview(canQueue?forecast.p:s,i)
   const summary=next.gain?'学習後　Lv.'+next.level+'　'+next.text:''
   d.querySelector('.studyStatus b').textContent=Skills.label(i)+' ・ '+message
   d.querySelector('.studyStatus div').textContent=summary
   if(shared)d.querySelector('.studyStatus div').insertAdjacentHTML('beforeend',shared)
   d.querySelector('.studyWeather b').textContent=next.gain?'＋'+next.gain+' XP':'MAX'
   d.querySelector('p').textContent=tips[i]||'失敗しても＋'+Skills.failureXP+' XP。成功率は最大95%。'
   now.title=now.disabled?message:Skills.label(i)+'を学ぶ'
   queue.title=queue.disabled?'予約後の天気とレベルを確認してください':Skills.label(i)+'の学習を予約 ・ '+Skills.preview(forecast.p,i).text
  }
  d.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>choose(+b.dataset.lesson))
  d.querySelector('[data-close]').onclick=()=>d.close()
  now.onclick=()=>{d.close();perform('study',selected)}
  queue.onclick=()=>{d.close();s.queue??=[];Planner.change([['study',selected]]);notice(Skills.label(selected)+'の学習を予約しました')}
  d.onclose=()=>d.remove()
  choose(Skills.lessons.find(i=>Skills.level(s,i)<Skills.maxLevel)??2)
  document.body.append(d);d.showModal()
 }
 return {open,button,pose}
})()
