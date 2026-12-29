// Show gains as well as costs. Words in the accessible label make the signs
// unambiguous when the player cannot distinguish the colours.
function actionImpact({time,hp,stress,slots=0,unavailable=false}){
 const clock='<svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.1" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>'
 const unit=(type,n)=>'<span class="'+(!n?'':(type==='heart'?n>0:n<0)?'benefit':'cost')+'">'+icon(type,14)+(n?Game.sign(n):'0')+'</span>'
 const title=(unavailable?'基本値':'予測')+'　所要時間 '+time+(slots?'　時間帯＋1枠':'')+'　体力 '+Game.sign(hp)+'　ストレス '+Game.sign(stress)
 return '<span class="actionImpact" data-slots="'+slots+'" role="img" title="'+title+'" aria-label="'+title+'"><span>'+clock+time+'</span>'+unit('heart',hp)+unit('stress',stress)+'</span>'
}
function actionEstimate(state,op,i,local=false){
 return actionImpact(Game.estimate(state,op,i,local))
}
function quickPanel(state,food){
 const ids=food?[4,5,6]:[0,1,2,3]
 const reason=Game.quickReason(state,0)
 if(['雨天休止','夜間休止','今日は実行済み','体力不足'].includes(reason))return '<div class="quickDone">ひと仕事　'+reason+'</div>'
 return '<section class="shortJobs"><div class="shortHead"><b>'+icon('sun',16)+'ひと仕事</b><small>1日1回 ・ 追加枠</small></div><div>'+ids.map(id=>{
  const blocked=Game.quickReason(state,id),name=Game.shortName(state,id)
  const [a,i]=Game.shortJobs[id],art=Pictos.action(a,i)
  const effect=Game.estimate(state,'quick',id)
  return '<button data-a="quick" data-i="'+id+'" aria-label="ひと仕事 '+name+' '+(blocked||effect.time+' 体力'+Game.sign(effect.hp)+' ストレス'+Game.sign(effect.stress))+'" '+(blocked?'disabled':'')+'>'+
   Pictos.art(art,23)+'<b>'+name+'</b>'+(blocked?'<small>'+blocked+'</small>':actionImpact(effect))+'</button>'
 }).join('')+'</div></section>'
}
