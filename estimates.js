// Show gains as well as costs. Words in the accessible label make the signs
// unambiguous when the player cannot distinguish the colours.
function actionImpact({time,work,travel,meters,hp,stress,hygiene,injuryRisk=0,unavailable=false,walkHp=0,rhythm,restMinutes=0,workBreaks=0,trailBreaks=0},compact=false){
 const clock='<svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.1" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>'
 const unit=(type,n)=>'<span class="'+(!n?'':(type==='stress'?n<0:n>0)?'benefit':'cost')+'">'+icon(type,14)+(n?Game.sign(n):'0')+'</span>'
 const detail=[]
 if(travel>0||restMinutes){
  if(work>0)detail.push('作業'+Game.durationText(work-workBreaks*5))
  if(travel>0)detail.push('徒歩'+Game.durationText(travel-trailBreaks*5))
  if(meters>0)detail.push((work>0?'往復':'片道')+Math.round(meters)+'m')
  if(restMinutes)detail.push('小休憩'+Game.durationText(restMinutes))
 }
 const route=compact&&meters?[detail.find(t=>t.endsWith('m'))+(walkHp?' '+icon('heart',13)+'−'+walkHp:''),...(restMinutes?['小休憩 '+Game.durationText(restMinutes)]:[]),...(rhythm?.saved?['連続作業 −'+Game.durationText(rhythm.saved)]:[])]:detail
 const breakdown=route.length?'<span class="routeTiming"><i>'+route.join('</i> <i>')+'</i></span>':''
 const title=(unavailable?'基本値':'予測')+'　所要時間 '+time+(detail.length?'　'+detail.join('　'):'')+'　体力 '+Game.sign(hp)+'　ストレス '+Game.sign(stress)+(hygiene==null?'':'　清潔 '+Game.sign(hygiene))+(injuryRisk?'　作業中のケガ '+injuryRisk+'%':'')
 return '<span class="actionImpact" role="img" title="'+title+'" aria-label="'+title+'"><span>'+clock+time+'</span>'+unit('heart',hp)+unit('stress',stress)+(hygiene==null?'':unit('clean',hygiene))+(injuryRisk?'<span class="cost injuryRisk">ケガ '+injuryRisk+'%</span>':'')+breakdown+'</span>'+(compact?'':effortDetail({walkHp,rhythm}))
}
function effortDetail({walkHp,rhythm}){
 const path=walkHp?'<span class="cost">徒歩の消耗 '+icon('heart',13)+'−'+walkHp+'</span>':''
 const bonus=rhythm?.saved?'<span class="benefit">連続作業 −'+Game.durationText(rhythm.saved)+'</span>':''
 return path||bonus?'<span class="actionTrade">'+path+bonus+'</span>':''
}
function smallHaul(state,i){
 const found=Game.quickYield(state,i)
 return Object.entries(found.food||found).map(([key,n])=>Pictos.amount(found.food?Pictos.foods[key]:key==='worms'?'worm':key,'+'+n)).join('')
}
function actionEstimate(state,op,i,local=false){
 return actionImpact(Game.estimate(state,op,i,local))
}
function quickPanel(state,food){
 const ids=food?[4,5,6]:[0,1,2,3]
 const reason=Game.quickReason(state,0)
 if(['雨天休止','吹雪で外出不可','夜間休止','今日は実行済み'].includes(reason)||reason==='体力不足'&&state.hp<=2)return '<div class="quickDone">ひと仕事　'+reason+'</div>'
 return '<section class="shortJobs"><div class="shortHead"><b>'+icon('sun',16)+'ひと仕事</b><small>1日1回</small></div><div>'+ids.map(id=>{
  const blocked=Game.quickReason(state,id),name=Game.shortName(state,id)
  const [a,i]=Game.shortJobs[id],art=Pictos.action(a,i)
  const effect=Game.estimate(state,'quick',id)
  return '<button data-a="quick" data-i="'+id+'" aria-label="ひと仕事 '+name+' '+(blocked||effect.time+' 体力'+Game.sign(effect.hp)+' ストレス'+Game.sign(effect.stress))+'" '+(blocked?'disabled':'')+'>'+
   Pictos.art(art,23)+'<b>'+name+'</b>'+(blocked?'<small>'+blocked+'</small>':smallHaul(state,id)+actionImpact(effect))+'</button>'
 }).join('')+'</div></section>'
}
