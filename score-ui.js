'use strict'
const ScoreUI=(()=>{
 const score=CampScore
 const title=(state,k)=>TrailDiary.scene(k,state.map)[1]
 const pct=state=>score.rate(state)
 const estimate=(state,id)=>score.points(score.reward(id),pct(state))
 const range=score.minReward+'〜'+score.maxReward+' YP'
 const num=n=>Number.isInteger(n)?String(n):n.toFixed(1)
 const meter=(pic,name,v)=>'<span>'+icon(pic,17)+'<span>'+name+'</span><b>'+v+'%</b></span>'
 const date=(state,row)=>Game.dateLabel({map:state.map,turn:4*row.d})
 function rateHint(state){
  const h=Math.round(state.full),m=Math.round(100-state.stress)
  return h<50&&h<=m?'先に食事をしよう':m<50?'ひと休みしよう':'行動前の状態で決まります'
 }
 function link(state,paid,id){
  const offer=paid?icon('check',16)+'<span>今日は獲得済み</span>':score.reward(id)?'<span>今なら</span> ＋'+estimate(state,id)+' YP':range
  return '<button class="joyLink" data-a="scoreBook">'+icon('moon',20)+'<span>今日のYP</span><b>'+score.today(state).score+'</b><span class="joyOffer">'+
   offer+'</span>'+icon('right',16)+'</button>'
 }
 // Night scene drawn in the same frame as the numbers. No network images.
 function scene(){
  const pine=(x,y,v,c)=>'<path transform="translate('+x+' '+y+') scale('+v+')" fill="'+c+'" d="M0 0 -9 20 -5 19 -14 32 -7 31 -18 46 -3 44 -3 51 3 51 3 44 17 46 7 30 14 32 5 18 9 20Z"/>'
  return '<svg class="joyArt" viewBox="0 0 215 136" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">'+
   '<circle cx="149" cy="38" r="36" fill="#ffd67f" opacity=".07"/><circle cx="149" cy="38" r="25" fill="#ffd67f" opacity=".09"/>'+
   '<path fill="#ffe299" d="M156 21a18 18 0 1 0 10 26 17 17 0 0 1-10-26Z"/>'+
   [[60,17],[77,43],[95,25],[116,49],[190,34],[38,37],[122,15],[186,12],[101,62]].map(([x,y],i)=>'<path fill="#ffebb9" transform="translate('+x+' '+y+') scale('+(i%3?.49:1)+')" d="m0-5 1.2 3.8L5 0 1.2 1.2 0 5-1.2 1.2-5 0-1.2-1.2Z"/>').join('')+
   '<path fill="#537f86" d="M0 122 46 91 63 94 108 62 129 76 169 54 215 82V136H0Z"/><path fill="#adcbc0" d="m93 73 15-11 11 7-10-2-4 5-3-2ZM146 67l23-13 18 11-17-5-6 6-3-4Z"/>'+
   '<path fill="#295965" d="m0 121 58-38 38 17 63-20 56-19v75H0Z"/>'+
   [37,62,80,98,156,182,211].map((x,i)=>pine(x,69+i%3*8,.92-i%2*.1,'#1b484c')).join('')+
   '<path fill="#112f35" d="M0 127Q38 111 105 108T215 98V136H0Z"/>'+
   pine(196,45,1.46,'#112f35')+pine(180,76,.98,'#112f35')+pine(65,71,1.05,'#112f35')+
   '<ellipse cx="124" cy="117" rx="53" ry="8" fill="#071c24" opacity=".55"/><path fill="#ca713d" d="m88 115 27-36 30 5 25 32-40 4Z"/><path fill="#f2a64a" d="m115 79 15 41 40-4-25-32Z"/>'+
   '<path fill="#ffe8a2" d="m88 115 27-36 15 41Z"/><path fill="#87503a" d="m99 116 15-29 5 32Z"/><path fill="#ffce66" d="m99 116 15-29-4 31Z"/>'+
   '<circle cx="82" cy="113" r="22" fill="#ffa144" opacity=".17"/><ellipse cx="82" cy="122" rx="16" ry="3" fill="#f89954" opacity=".28"/><path fill="#ff8446" d="M82 98q-3 9 5 13l1-4q8 16-6 14-13 0-6-14l1 5Z"/><path fill="#fff39a" d="M82 108q-1 5 3 7 4 6-3 6-7-1 0-13Z"/></svg>'
 }
 function panel(state,row,night=false){
  const little=score.smallPoints(row),big=Math.round((row.score-little)*10)/10
  const record=row.closed&&row.score>row.previous
  const best=row.closed?Math.max(row.previous,row.score):state.joys?.best||0
  const lead=row.dreams.slice().sort((a,b)=>score.value(row,b,true)-score.value(row,a,true))[0]
  const stat=(label,n,value,pic)=>'<div>'+icon(pic,21)+'<span>'+label+'</span><b>×'+n+'</b><strong>'+num(value)+' YP</strong></div>'
  return '<section class="joyPanel" data-score="'+num(row.score)+'">'+
   '<div class="joyDusk">'+scene()+'<div class="joyDay">'+(night?'<span>今日のYP</span> · ':'')+date(state,row)+'</div>'+
   '<div class="joyNumber"><strong>'+num(row.score)+'</strong> YP</div>'+
   '<div class="joyBest'+(record?' joyRecord':'')+'">'+(record?'<span>自己ベスト更新</span>'+(row.previous?' ＋'+num(row.score-row.previous):''):'<span>自己ベスト</span>　'+(best?num(best)+' YP':'—'))+'</div></div>'+
   '<div class="joyStats">'+stat('小さな幸せ',row.small.length,little,'heart')+stat('憧れのひととき',row.dreams.length,big,'ai')+'</div>'+
   (night&&lead?'<div class="joyStar">'+icon('ai',17)+'<span>'+title(state,lead)+'</span> ＋'+score.value(row,lead,true)+' YP</div>':'')+'</section>'
 }
 function strip(state,rows,shown){
  const top=Math.max(1,...rows.map(r=>r.score))
  return '<div class="joyWeek">'+rows.map((r,i)=>'<button data-a="scoreBook" data-day="'+r.d+'" aria-pressed="'+(shown===r)+'" aria-label="'+date(state,r)+' '+r.score+' YP"><b>'+num(r.score)+'</b><i style="height:'+Math.max(3,Math.round(r.score*24/top))+'px"></i><span>'+(i===rows.length-1?'今日':Game.dateOf({turn:r.d*4}).day+'日')+'</span></button>').join('')+'</div>'
 }
 function ratePanel(state){
  const id=CampDreams.current(state)
  const preview=id&&!score.earned(state,id)?'<span>'+title(state,id)+'　＋'+estimate(state,id)+' / '+score.reward(id)+' YP</span>':''
  return '<div class="joyRate">'+meter('food','満腹度',Math.round(state.full))+' × '+meter('cup','満足度',Math.round(100-state.stress))+
   '<strong>＝ '+pct(state)+'%</strong></div><div class="joyTip"><span>'+rateHint(state)+'</span>'+preview+'</div>'
 }
 function line(label,hint,gained,base,rate){
  const won=gained!=null
  return '<div class="joyLine'+(won?' got':'')+'"><i>'+(won?icon('check',16):'')+'</i><span><b>'+label+'</b><small>'+hint+'</small></span><span>'+
   (won&&rate<100?'<small>'+base+' × '+rate+'%</small>':'')+'<b>＋'+(won?gained:base)+' YP</b></span></div>'
 }
 const guideKey='yaei.yp.guide.v1'
 let seen=false,prompted=false
 try{seen=localStorage.getItem(guideKey)==='done'}catch{}
 function finishGuide(){
  seen=true
  try{localStorage.setItem(guideKey,'done')}catch{}
 }
 function guide(state,step){
  const button=(i,label,back=false)=>'<button class="'+(back?'joyBack':'joyNext')+'" data-a="ypGuide" data-i="'+i+'">'+label+'</button>'
  const slider=(id,pic,label,value)=>'<label>'+icon(pic,21)+'<span>'+label+'</span><output>'+value+'%</output><input type="range" min="0" max="100" value="'+value+'" data-yp="'+id+'" aria-label="'+label+'"></label>'
  const ex=(pic,label,value)=>'<div class="joyExample">'+icon(pic,26)+'<span>'+label+'</span><b>＋'+value+' YP</b></div>'
  const example=id=>ex(TrailDiary.scene(id,state.map)[0],title(state,id),score.reward(id))
  const pick='<select aria-label="憧れのひととき">'+['overcast','morning','filmNight','sauna'].map(id=>
   '<option value="'+id+'"'+(id==='morning'?' selected':'')+'>'+title(state,id)+'</option>').join('')+'</select>'
  const pages=[
   ['一日の幸せを集めよう','小さな幸せは50種類。憧れのひとときは、準備に手間がかかるほど、条件が難しいほど基礎YPが高くなります。',
    ex('drop','手を洗う',1)+example('overcast')+example('morning')+example('filmNight')+example('sauna')],
   ['食べて、休んで、楽しもう','行動を始める前の満腹度と満足度を掛けます。試しに動かしてみよう。',
    '<div class="joyPractice">'+pick+slider('full','food','満腹度',Math.round(state.full))+slider('mood','cup','満足度',Math.round(100-state.stress))+
     '<div class="joyTry"><strong></strong><small></small></div></div><small>練習では体調も得点も変わりません</small>'],
   ['おやすみ前の発表','同じ幸せは一日一回。朝6時からまた挑戦できます。就寝時に今日のYPと自己ベストを振り返りましょう。',
    panel(state,score.today(state),true)+'<p>貯めたYPでギヤを交換できます。</p>']
  ]
  const [heading,copy,content]=pages[step]
  return '<section class="joyGuide" data-step="'+step+'"><div class="joyGuideHead"><span>YPの遊び方</span> · '+(step+1)+' / 3</div><h3>'+heading+'</h3><p>'+copy+'</p>'+content+
   '<div class="joyActions">'+(step?button(step-1,'戻る',true):button(3,'スキップ',true))+button(step+1,step===2?'今日のYPを見る':'次へ')+'</div></section>'
 }
 function mount(root){
  const demo=root.querySelector('.joyPractice')
  if(!demo)return
  const [a,b]=demo.querySelectorAll('input')
  function paint(){
   const rate=score.rate({full:+a.value,stress:100-b.value})
   for(const el of [a,b])el.previousElementSibling.textContent=el.value+'%'
   const base=score.reward(demo.querySelector('select').value)
   demo.querySelector('.joyTry strong').textContent='＋'+score.points(base,rate)+' YP'
   demo.querySelector('.joyTry small').textContent=base+' YP × '+a.value+'% × '+b.value+'%'
  }
  demo.addEventListener('input',paint)
  paint()
 }
 function book(state,target){
  if(target?.step!=null){
   if(target.step<3)return guide(state,target.step)
   finishGuide()
  }
  if(!seen&&target==null)return guide(state,0)
  const current=score.today(state)
  const rows=[...(state.joys?.days||[]).filter(r=>r.d<current.d).slice(-6),current]
  const shown=rows.find(r=>r.d===target)||current
  const here=shown===current
  const dreams=shown.dreams.map(k=>line(title(state,k),'',score.value(shown,k,true),score.base(shown,k),shown.rates?.['d:'+k]??100)).join('')
  let body='<section class="joyBook">'+panel(state,shown)+GearShop.link(state)+(rows.length>1?strip(state,rows,shown):'')
  if(here)body+=ratePanel(state)
  body+='<button class="joyHelp" data-a="ypGuide" data-i="0">'+icon('help',18)+' YPの遊び方</button>'
  body+='<button data-a="dreamBook" class="joyDream">'+icon('ai',21)+'<span>憧れのひととき</span><b>'+range+'</b>'+icon('right',17)+'</button>'+dreams
  body+='<div class="joyTitle">'+icon('heart',19)+'<span>小さな幸せ</span><b>'+shown.small.length+' / '+score.list.length+'</b></div>'
  body+='<p class="joyRule">各種類、一日一回。朝6時にリセット</p>'
  const categories=score.groups.map((_,j)=>score.list.filter(x=>x.group===j))
  const has=x=>shown.small.includes(x.key)
  const group=Math.max(0,categories.findIndex(items=>items.some(has)))
  body+=categories.map((items,j)=>{
   const [pic,heading]=score.groups[j]
   const n=items.filter(has).length
   return '<details class="joyGroup"'+(j===group?' open':'')+'><summary>'+icon(pic,22)+'<span>'+heading+'</span><b>'+n+' / '+items.length+'</b>'+icon('down',16)+'</summary>'+
    items.sort((a,b)=>Number(has(b))-Number(has(a))).map(x=>line(x.title,x.hint,has(x)?score.value(shown,x.key):null,x.points,shown.rates?.['s:'+x.key]??100)).join('')+'</details>'
  }).join('')
  return body+'<p class="joyRule">基礎YP × 満腹度 × 満足度</p></section>'
 }
 function bedtime(before,state){
  const row=score.find(state,Game.calendarDay(before))
  if(!row?.closed||document.hidden||state.end)return
  document.getElementById('joyNight')?.remove()
  if(state===s&&Journey.current)LifeBar.update(state,row)
  const n=document.createElement('aside')
  n.id='joyNight';n.setAttribute('role','status')
  n.innerHTML=panel(state,row,true)+'<button type="button" aria-label="閉じる">'+icon('x',16)+'</button>'
  n.querySelector('button').onclick=()=>n.remove()
  document.body.append(n)
  celebrate(before,state,Journey.current?.stage,null,n)
  const count=n.querySelector('.joyNumber strong')
  if(row.score>0&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const at=performance.now()
   function tick(t){
    if(!count.isConnected)return
    const progress=Math.min(1,Math.max(0,(t-at)/1050))
    count.textContent=progress===1?num(row.score):String(Math.floor(row.score*(1-(1-progress)**3)))
    if(progress<1)requestAnimationFrame(tick)
   }
   requestAnimationFrame(tick)
  }
  setTimeout(()=>n.remove(),8650)
 }
 // A pair of enamel pins, drawn at HUD size so they stay crisp on phones.
 function pin(dream,period){
  const scene={
   morning:['#ffad67','#cc8b6a','#9e6657','#573c3a',
    '<circle cx="30" cy="21" r="10" fill="#fff6ad"/><path d="M30 4v4m10-1-3 4M18 9l3 3M8 17h7m27 0h4" fill="none" stroke="#fff9d3" stroke-width="2" stroke-linecap="round"/>'],
   day:['#78cbe0','#4d9b7e','#287563','#103e35',
    '<circle cx="31" cy="12" r="7" fill="#ffec90"/><path fill="#fff" d="M3 15q0-4 5-4 3-8 9-1 6 0 7 5Z"/>'],
   evening:['#e67b63','#b2534c','#783d50','#47253f',
    '<circle cx="34" cy="20" r="9" fill="#ffdf84"/><path d="M3 12h15m-8-4h12m11 9h11" stroke="#ffe19f" stroke-width="2" stroke-linecap="round"/>'],
   night:['#101d41','#7786b1','#415c89','#142746',
    '<circle cx="32" cy="12" r="6" fill="#ffdb76"/><circle cx="29.5" cy="9.5" r="5" fill="#101d41"/><circle cx="22" cy="9" r="1" fill="#fff8bc"/><circle cx="38" cy="21" r=".9" fill="#fff3bd"/><path fill="#fffcee" d="m14 7 1.3 3.4L19 12l-3.7 1.4L14 17l-1.4-3.6L9 12l3.6-1.6Z"/>']
  }
  const [sky,far,near,trees,light]=scene[period]
  const camp=light+'<path fill="'+far+'" d="M1 34 14 18 23 27 32 21 48 34V48H0Z"/><path fill="'+near+'" d="M0 36 23 14 47 37V48H0Z"/><path fill="#fff1bc" d="m15 22 8-8 8 8-6-2-2 3-3-3Z"/><path fill="'+trees+'" d="m4 34 6-13 6 13h-4l4 6H4l4-6Zm28 3 6-12 7 12h-4l5 6H30l6-6Z"/><path fill="#ffca68" d="m14 40 10-13 10 13Z"/><path fill="#ed874b" d="m24 27 10 13h-6Z"/><path fill="#58382a" d="m20 40 4-7 2 7Z"/>'
  const heart='<path fill="#ffad80" d="M24 34C22 31 11 25 11 17a7 7 0 0 1 13-3 7 7 0 0 1 13 3c0 8-10 14-13 17Z"/><path fill="none" stroke="#fff0cf" stroke-width="2.2" stroke-linecap="round" d="M15 18q0-4 4-4"/><path d="M24 39Q10 38 8 27q13 1 16 12m1 0q3-10 15-12-2 11-15 12" fill="#bce394"/>'
  return '<svg class="ypPin" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="'+(dream?sky:'var(--sprout)')+'"/>'+(dream?camp:heart)+'</svg>'
 }
 // One brief burst for the actual credit (after the condition multiplier).
 function party(source,tier,period){
  if(!source.offsetWidth||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const layer=document.createElement('div')
  layer.className='ypBurst';layer.setAttribute('aria-hidden','true')
  layer.dataset.tier=tier
  const rect=source.getBoundingClientRect()
  const palette={
   morning:['#ff9065','#fff7da','#ffce53','#ef725b','#ffefac'],
   day:['#ffe783','#94ec96','#fffbe4','#8aefbe','#8bd4f4'],
   evening:['#ffba64','#ff9f95','#ffe699','#ff8560','#fff3cf'],
   night:['#ffd354','#fff9dd','#91beff','#ffe091','#ffaf40']
  }[period]
  const count=[9,16,27,42,62][tier]
  const size=Math.min(1,innerWidth/380,innerHeight/445)
  for(let j=0;j<count;j++){
   const piece=document.createElement('i'),side=j%2?1:-1
   const spark=j%5===0,delay=Math.random()*68+(j>=42?160:0)
   const speed=(.55+Math.random()*.65)*size
   const dx=(Math.random()-.16)*(108+tier*34)*side*speed,dy=(57+tier*25)*speed
   const turn=side*(160+Math.random()*530)
   const x=rect.left+rect.width/2+Math.min(135,rect.width*.44)*side
   piece.style.left=x+'px';piece.style.top=rect.top+rect.height*.58+'px'
   piece.style.background=palette[j%palette.length]
   if(spark)piece.className='spark'
   layer.append(piece)
   const key=(u,opacity)=>({offset:u,opacity,transform:'translate('+dx*u+'px,'+(dy*(4.9*u*u-4*u))+'px) rotate('+(turn*u)+'deg) scaleX('+(spark?1:Math.cos(u*7))+')'})
   piece.animate([key(0,0),key(.08,1),key(.24,1),key(.4,1),key(.58,1),key(.76,.95),key(1,0)],{duration:670+tier*92+Math.random()*205,delay,fill:'both'})
  }
  document.body.append(layer)
  setTimeout(()=>layer.remove(),1550)
 }
 function celebrate(before,state,stage,photo,night){
  if(!state||state.end||!before||document.hidden||state!==s||stage?.celebrated)return
  const d=Game.calendarDay(before),row=score.find(state,d)
  if(!row)return
  const prev=score.find(before,d),keys=row.small.filter(k=>!prev?.small.includes(k))
  const dreams=row.dreams.filter(k=>!prev?.dreams.includes(k))
  if(!keys.length&&!dreams.length)return
  const amount=Math.round(10*(keys.reduce((n,k)=>n+score.value(row,k),0)+dreams.reduce((n,k)=>n+score.value(row,k,true),0)))/10
  const tier=amount>=50?4:amount>=30?3:amount>=10?2:amount>=3?1:0
  if(stage)stage.celebrated=true
  document.getElementById('joyPop')?.remove()
  const labels=[...dreams.map(k=>title(state,k)),...keys.map(k=>score.byKey.get(k).title)]
  const period=photo?.dataset.period||CampClock.periodAt(CampClock.visible(state,Journey.current))
  let token=photo||night,source
  if(token){
   source=token.querySelector(photo?'[data-points]':'.joyNumber')
   // Keep the original photograph and its individual YP caption.
   if(night||labels.length>1){
    const bonus=document.createElement('span')
    bonus.className='ypBonus'
    bonus.textContent=labels.slice(photo?1:0).join('・')+' ＋'+num(night?amount:Math.round(10*(amount-score.value(row,dreams[0],true)))/10)+' YP'
    if(night)source.after(bonus)
    else photo.querySelector('.dreamCaption strong').after(bonus)
    if(night)source=bonus
   }
  }else{
   token=document.createElement('aside')
   token.id='joyPop';token.setAttribute('role','status')
   if(dreams.length)token.dataset.dream=dreams[0]
   token.dataset.period=period
   token.innerHTML=pin(dreams.length,period)+'<span><small>'+(dreams.length?'憧れのひととき':'小さな幸せ')+'</small><span></span></span><b>＋'+num(amount)+' <em>YP</em></b>'
   token.querySelector('span>span').textContent=labels.join('・')
   source=token.querySelector('b')
   const intro=!seen&&!prompted&&!FirstCamp.active(state)&&!document.querySelector('dialog[open],#lifeCard,#campShelf')
   if(intro){
    prompted=true
    const help=document.createElement('button')
    help.dataset.a='scoreBook';help.textContent='YPの遊び方'
    help.onclick=()=>token.remove()
    token.append(help)
    token.classList.add('joyHelpPop')
   }
   document.body.append(token)
   setTimeout(()=>token.remove(),intro?5500:2800)
  }
  token.dataset.tier=tier
  if(!source||!source.offsetWidth||document.body.matches('.photoMode,.menu,.editing,.quiet'))return
  CampAudio.celebrate(tier)
  party(photo||night?source:token,tier,period)
  if(Game.calendarDay(state)===d||night&&Journey.current)LifeBar.award(state,row,amount,source,tier)
 }
 function after(before,state,action,stage){
  if(action==='sleep'){
   if(!stage?.nightShown)bedtime(before,state)
  }else celebrate(before,state,stage)
 }
 return {link,panel,book,bedtime,after,celebrate,mount}
})()
