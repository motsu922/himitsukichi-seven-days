'use strict'
// The question 「あなたの趣味に設定しますか？」, the 趣味 page and the small mark
// beside the player's name. The rules are in hobby.js; nothing here sets a
// hobby without the player pressing a button.
const HobbyUI=(()=>{
 const pic=(k,n=24)=>CampIcons.icon(Hobby.defs[k].icon,n)
 const medal=(k,size,n)=>'<i class="hobbyMedal '+size+'">'+pic(k,n)+'</i>'
 const symbol=state=>Hobby.of(state)?Hobby.defs[Hobby.of(state)].icon:'star'
 // A row of small marks: how much of this the player has done lately.
 function pips(k,state=s){
  const n=Math.min(Hobby.defs[k].need,Hobby.count(state,k))
  return '<span class="hobbyPips" role="img" aria-label="'+n+' / '+Hobby.defs[k].need+'">'+Array.from({length:Hobby.defs[k].need},(_,j)=>'<i'+(j<n?' class="on"':'')+'></i>').join('')+'</span>'
 }
 const effects=k=>'<dl class="hobbyEffects"><div><dt>'+CampIcons.icon('person',20)+'自分から</dt><dd>'+Hobby.defs[k].self+'</dd></div>'+
  '<div><dt>'+CampIcons.icon('ai',20)+'得意</dt><dd>'+Hobby.defs[k].gift+'</dd></div>'+
  '<div><dt>'+CampIcons.icon('mood5',20)+'楽しむと</dt><dd>1日1回、満足度 最大＋8</dd></div></dl>'

 // ---- The mark beside the name on the camp screen.
 function row(name){
  const line=document.createElement('div'),k=Hobby.of(s)
  line.className='nameRow';line.append(name)
  if(k){
   const b=document.createElement('button')
   b.id='hobbyMark';b.type='button';b.dataset.a='hobbyMenu'
   b.title='趣味 ・ '+Hobby.defs[k].name
   b.setAttribute('aria-label',b.title)
   b.innerHTML=pic(k,19)
   line.append(b)
  }
  return line
 }

 // ---- The question. One at a time, only while the camp is at rest.
 let asking=null,calm=0
 function resting(){
  return !!s&&!s.end&&!FirstCamp.active(s)&&!s.queue?.length&&!Planner.running&&!Journey.current&&!document.hidden&&
   document.body.matches('.play:not(.autoPlay,.roaming,.editing,.visiting,.watching,.quiet,.fireside,.mapping,.grilling)')&&
   !document.querySelector('dialog[open],#craft,#field,#campShelf,#lifeCard,#watchBar,#walkGuide:not([hidden]),#tempoPanel:not([hidden]),#toast.on')
 }
 function tick(){
  if(asking||!resting()){calm=0;return}
  // Let the result of the last action be read first.
  if(++calm<3)return
  calm=0
  const q=Hobby.question(s)
  if(q)question(q)
 }
 function question(q){
  const camp=s,{title,body}=Hobby.ask(q)
  const d=asking=document.createElement('dialog')
  d.id='hobbyAsk';d.setAttribute('aria-labelledby','hobbyAskTitle')
  d.innerHTML='<div class="hobbyHero">'+(q.change?medal(q.change,'small',30)+CampIcons.icon('next',20):'')+medal(q.k,'big',72)+'</div>'+
   pips(q.k)+'<h2 id="hobbyAskTitle">'+(document.documentElement.lang==='ja'?title.replace(/^(あなた|最近)は/,'$&<br>'):title)+'</h2><p class="hobbyBody">'+body+'</p>'+effects(q.k)+
   '<div class="hobbyChoice"><button type="button" data-hobby="no">今はしない</button><button type="button" class="yes" data-hobby="yes">設定する</button></div>'
  function answer(yes){
   if(s===camp&&!s.end){
    Hobby.answer(s,q.k,yes);save();hud()
    if(yes)notice('趣味を「'+Hobby.defs[q.k].name+'」に設定しました')
   }
   d.close()
  }
  for(const b of d.querySelectorAll('[data-hobby]'))b.onclick=()=>answer(b.dataset.hobby==='yes')
  // Escape is "not now", like the button beside it.
  d.oncancel=e=>{e.preventDefault();answer(false)}
  d.onclose=()=>{d.remove();asking=null}
  document.body.append(d);d.showModal()
  d.querySelector('.yes').focus({preventScroll:true})
  if(typeof CampAudio!=='undefined'&&!muted)CampAudio.discovery?.()
 }

 // ---- The 趣味 page.
 function open(){
  if(!s||s.end||Planner.running||document.querySelector('#hobbyPage,#hobbyAsk'))return
  const d=document.createElement('dialog')
  d.id='hobbyPage';d.setAttribute('aria-label','趣味')
  function draw(){
   const k=Hobby.of(s),own=k&&Hobby.defs[k]
   const progress=()=>{
    const [n,all,label]=own.progress?.(s)||[...Hobby.collected(s,k),'ノート']
    return '<div class="hobbyProgress"><span>'+label+'</span><b>'+n+(all?' / '+all:'')+'</b>'+(all?'<u><i style="width:'+Math.round(n/all*100)+'%"></i></u>':'')+'</div>'
   }
   const rows=Hobby.keys.filter(x=>x!==k).map(x=>{
    const ready=Hobby.ready(s,x)
    return '<details class="hobbyRow"><summary>'+medal(x,'tiny',26)+'<b>'+Hobby.defs[x].name+'</b>'+pips(x)+'</summary>'+effects(x)+
     (ready?'<button type="button" class="yes" data-set="'+x+'">趣味に設定する</button>':'<p class="hobbyHint">'+CampIcons.icon('info',16)+'続けると、趣味にするか聞かれます。</p>')+'</details>'
   }).join('')
   d.innerHTML='<header><b>'+CampIcons.icon(symbol(s),24)+'趣味</b><button type="button" class="circle" aria-label="閉じる">'+CampIcons.icon('x',19)+'</button></header>'+
    (k?'<section class="hobbyNow"><div class="hobbyHero">'+medal(k,'big',64)+'<h2>'+own.name+'</h2></div>'+effects(k)+progress()+
      '<button type="button" class="hobbyLeave">趣味をやめる</button></section>':
     '<p class="hobbyNone">よく遊ぶことから、趣味が見つかります。</p>')+
    '<h3>'+(k?'ほかの好み':'最近の好み')+'<small>10日間</small></h3><div class="hobbyList">'+rows+'</div>'
   d.querySelector('header .circle').onclick=()=>d.close()
   const leave=d.querySelector('.hobbyLeave')
   if(leave)leave.onclick=()=>{
    // One more press, in place: leaving is never a slip of the thumb.
    if(!leave.dataset.sure){leave.dataset.sure='1';leave.textContent='本当にやめる';return}
    Hobby.clear(s);save();hud();draw()
   }
   for(const b of d.querySelectorAll('[data-set]'))b.onclick=()=>{
    Hobby.answer(s,b.dataset.set,true);save();hud();draw();d.scrollTop=0
    notice('趣味を「'+Hobby.defs[b.dataset.set].name+'」に設定しました')
   }
  }
  draw()
  d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
  d.onclose=()=>d.remove()
  document.body.append(d);d.showModal()
 }
 // A picture for the album (field-notes.js). Pictures of a friend's camp do
 // not count.
 function photo(id,past){
  if(!s||s.end||document.body.matches('.visiting'))return
  if(Hobby.pictured(s,id,past))save()
 }
 const init=()=>setInterval(tick,900)
 return {row,open,photo,init,symbol,question,get asking(){return !!asking}}
})()
globalThis.hobbyPhoto=HobbyUI.photo
