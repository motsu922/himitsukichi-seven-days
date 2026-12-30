const CleanUI=(()=>{
 // The same soap and bubbles mark the field gauge and its treatment options.
 const soap='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="5" r="2.3"/><circle cx="15" cy="6.3" r="1.6"/><path d="M20 1v4m-2-2h4"/><rect x="2" y="10" width="20" height="11" rx="5"/><path d="M5.5 15q0-2 2.5-2h5"/></svg>'
 const condition=s=>s.bruisedUntil>s.turn?s.unwell?'ケガ・病気':'ケガ':s.unwell?'病気':''
 function gauge(s){
  const n=Game.hygiene(s),ill=condition(s),status=ill||(n<=20?'要注意':'')
  const title='清潔 '+n+' / 100'+(status?' ・ '+status:'')
  return '<button type="button" class="cleanGauge'+(ill?' sick':n<=20?' warning':'')+'" data-a="vitals" title="'+title+'" aria-label="'+title+'。体調と天気を開く">'+
   soap+'<span><i style="width:'+n+'%"></i></span>'+(status?'<small>'+status+'</small>':'')+'<b>'+n+'</b></button>'
 }
 function detail(s){
  const n=Game.hygiene(s),ill=condition(s),hurt=s.bruisedUntil>s.turn
  const bath=s.layout?.some(p=>p.type==='coldBath'||p.type==='goemon')
  const left=Math.max(1,3-(s.dirtyTurns||0))
  let text='',care=''
  if(ill){
   text='建設・伐採・狩猟・釣りなどは休止中。'
   text+='休憩・睡眠か救急箱で回復。'
   if(s.unwell)text+='病気を休憩・睡眠で治すには清潔50以上が必要です。'
   const night=s.turn%4===3,op=night?'sleep':'rest'
   if(hurt||n>=50)care+='<button type="button" data-a="'+op+'" data-i="0">'+(night?'睡眠':'休憩')+' ・ '+Game.timeLabel(s,op,0)+'</button>'
   if(s.meds>0)care+='<button type="button" data-a="med" data-i="0">救急箱 ・ 残り'+s.meds+'回</button>'
  }
  if(!s.unwell&&n<=20)text+='清潔20以下があと'+left+'回、時間帯をまたぐと病気になります。'
  else if(!ill&&n<50)text='清潔20以下が3つの時間帯にわたって続くと病気になります。'
  return '<section class="cleanDetail'+(ill||n<=20?' warning':'')+'">'+
   '<div>'+soap+'清潔'+(ill?'<strong>'+ill+'</strong>':'')+'<b>'+n+' / 100</b></div>'+
   (s.unwell?'<small>時間帯が変わるたびに体力−4 ・ ストレス＋4</small>':'')+
   (text?'<p>'+text+'</p>':'')+
   (care?'<div class="cleanActions">'+care+'</div>':'')+
   '<div class="cleanActions"><button type="button" data-a="waterMenu">手洗い ＋30 ・ 水浴び ＋70 <span aria-hidden="true">›</span></button>'+
   (bath?'<button type="button" data-a="spaMenu">入浴で100 <span aria-hidden="true">›</span></button>':'')+
   '</div></section>'
 }
 return {gauge,detail}
})()
