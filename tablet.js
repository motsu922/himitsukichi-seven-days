// The terminal belongs to the shelter. It never creates an inventory item.
const Tablet=(()=>{
 const names={2:'釣り',3:'狩猟'}
 const device='<svg width="25" height="25" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="1.5" y="4" width="23" height="18" rx="3"/><path d="M5 8h5q3 0 3 2 0-2 3-2h5v8h-5q-3 0-3 2 0-2-3-2H5Zm8 2v7"/></svg>'
 function button(s){
  const rain=Skills.raining(s),title='学習タブレット'
  return `<button class="layoutLink tabletLink ${rain?'rainy':''}" data-a="tablet" aria-label="${title}" title="${title}">${device} ${title}${rain?icon('rain',20):''}</button>`
 }
 function pose(i,u,t){
  const ease=x=>x*x*(3-2*x)
  const seated=ease(Math.min(1,u*6,(1-u)*6)),move=ease(Math.min(1,u*8,(1-u)*8))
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
  const sketch=lake?
   '<path fill="#498697" d="M0 35q16-6 34 0t34 0 34 0v28H0Z"/><path stroke="#a7ebf0" d="M4 46h18m46 4h19M13 54h25M58 58h12"/><path fill="#fff3cc" d="M23 28Q40 8 65 25l12-9-3 12 3 11-13-8Q41 47 23 28Z"/><path fill="#368273" d="M23 28Q39 8 65 25l-34 3Z"/><circle cx="34" cy="25" r="2" fill="#122e35"/><path d="m40 30 9 5-4-6m15-6-12-9-5 5" fill="#ea924c"/>':
   '<path fill="#32564d" d="m0 47 13-32 12 29 11-21 10 25 29-38 15 35 8-23v40H0Z"/><path stroke="#75512e" stroke-width="3" d="M43 29 33 15 30 5m5 13-9-6M39 21l1-12m13 20 10-14 3-10m-5 13 9-6M57 21 56 9"/><path fill="#d5894b" d="M39 32q-12 1-13-10 8-1 14 5h16q7-6 14-5-1 10-13 10L53 48q-5 8-10 0Z"/><path d="M44 50 41 60h16l-5-10" fill="#ba6935"/><path fill="#ffe1a7" d="M42 42q6-5 12 0l-2 8h-8Z"/><path stroke="#34261f" stroke-width="3" d="M41 35h1m12 0h1m-9 10h4"/>'
  return `<svg viewBox="0 0 96 60" stroke-linecap="round" aria-hidden="true"><path fill="${lake?'#a9dae0':'#efd394'}" d="M0 0H96V60H0Z"/><circle cx="73" cy="16" r="11" fill="#fff1bb"/><path fill="#6e9a83" d="M0 43V19l10-7 30 23 8-6 15 3 23-16 10 6v28Z"/>${sketch}</svg>`
 }
 function open(){
  if(!s||s.end||Planner.running||document.getElementById('tablet'))return
  closeMenu()
  const d=document.createElement('dialog'),forecast=s.queue?.length?Planner.simulate():{p:s,blocked:false}
  d.id='tablet';d.setAttribute('aria-label','学習タブレット')
  const lesson=i=>{
   const level=Skills.level(s,i),max=level>=Skills.maxLevel,xp=Skills.xp(s,i),chance=Skills.chance(s,i)
   const label=names[i]+' レベル'+level+' 成功率'+chance+'%'
   return `<button data-lesson="${i}" aria-label="${label}">${illustration(i)}
    <span><b>${names[i]}</b><small>Lv.${level}</small></span>
    <span>成功率 <strong>${chance}%</strong></span>
    <progress max="100" value="${max?100:xp}" aria-label="経験値"></progress>
    <small>${max?'MAX':'XP　'+xp+' / 100'}</small></button>`
  }
  d.innerHTML=`<div class="studyHead">${device}<b>学習タブレット</b><button class="circle" data-close aria-label="閉じる" title="閉じる" data-tip="閉じる">${icon('x',18)}</button></div>
   <div class="studyBody">
    <div class="studyWeather">${icon(Skills.raining(s)?'rain':'book',20)} 雨・嵐の間は基地で学習 <b>＋${Skills.studyXP} XP</b></div>
    <div class="lessons">${lesson(2)+lesson(3)}</div>
    <div class="studyStatus" role="status"></div>
    <div class="studyActions"><button data-study-queue>${icon('calendar',18)} 予約する</button><button data-study-now>${icon('play',18)} 今すぐ</button></div>
    <p>実践で失敗しても＋${Skills.failureXP} XP ・ 成功率は最大95%</p>
   </div>`
  const now=d.querySelector('[data-study-now]'),queue=d.querySelector('[data-study-queue]')
  let selected
  function choose(i){
   selected=i
   for(const b of d.querySelectorAll('[data-lesson]'))b.setAttribute('aria-pressed',+b.dataset.lesson===i)
   now.disabled=!Skills.canStudy(s,i)
   queue.disabled=forecast.blocked||!Skills.canStudy(forecast.p,i)
   const canQueue=now.disabled&&!queue.disabled
   const message=Skills.level(s,i)>=Skills.maxLevel?'最高レベルに到達':
    canQueue?'予約のあとに学習できます':!Skills.raining(s)?'雨か嵐のときに学べます':
    now.disabled?'この時間帯は学習済みです':'この時間帯に1回学べます'
   d.querySelector('.studyStatus').textContent=names[i]+' ・ '+message
   now.title=now.disabled?message:names[i]+'を学ぶ'
   queue.title=queue.disabled?'予約後の天気とレベルを確認してください':names[i]+'の学習を予約'
  }
  d.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>choose(+b.dataset.lesson))
  d.querySelector('[data-close]').onclick=()=>d.close()
  now.onclick=()=>{d.close();perform('study',selected)}
  queue.onclick=()=>{d.close();s.queue??=[];Planner.change([['study',selected]]);notice(names[selected]+'の学習を予約しました')}
  d.onclose=()=>d.remove()
  choose(Skills.level(s,2)>=Skills.maxLevel?3:2)
  document.body.append(d);d.showModal()
 }
 return {open,button,pose}
})()
