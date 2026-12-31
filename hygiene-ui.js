const CleanUI=(()=>{
 // The same soap and bubbles mark the field gauge and its treatment options.
 const soap=()=>CampIcons.icon('clean',18)
 const flies=s=>Game.flies(s)?'<span class="flyNote">🪰 コバエ ・ 満足度↓ 清潔↓</span> ':''
 const condition=s=>s.bruisedUntil>s.turn?s.unwell?'ケガ・病気':'ケガ':s.unwell?'病気':''
 function gauge(s){
  const n=Game.hygiene(s),ill=condition(s),status=ill||(n<=30?'要注意':Game.flies(s)?'🪰':'')
  const title='清潔 '+n+' / 100'+(status?' ・ '+status:'')
  return '<button type="button" class="cleanGauge'+(ill?' sick':n<=30?' warning':'')+'" data-a="vitals" title="'+title+'" aria-label="'+title+'。体調と天気を開く">'+
   soap()+'<span><i style="width:'+n+'%"></i></span>'+(status?'<small>'+status+'</small>':'')+'<b>'+n+'</b></button>'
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
  if(!s.unwell&&n<=30)text+='清潔30以下があと'+left+'回、時間帯をまたぐと病気になります。'
  else if(!ill&&n<50)text='清潔30以下が3つの時間帯にわたって続くと病気になります。'
  if(Game.flies(s))care+='<button type="button" data-a="cookMenu">'+flies(s)+' '+CampIcons.icon('right',14)+'</button>'
  return '<section class="cleanDetail'+(ill||n<=30?' warning':'')+'">'+
   '<div>'+soap()+'清潔'+(ill?'<strong>'+ill+'</strong>':'')+'<b>'+n+' / 100</b></div>'+
   (s.unwell?'<small>時間帯が変わるたびに体力−4 ・ 満足度−4</small>':'')+
   (text?'<p>'+text+'</p>':'')+
   (care?'<div class="cleanActions">'+care+'</div>':'')+
   '<div class="cleanActions"><button type="button" data-a="waterMenu">手洗い ＋30 ・ 水浴び ＋70 '+CampIcons.icon('right',14)+'</button>'+
   (bath?'<button type="button" data-a="spaMenu">入浴で100 '+CampIcons.icon('right',14)+'</button>':'')+
   '</div></section>'
 }
 return {gauge,detail,flies}
})()
