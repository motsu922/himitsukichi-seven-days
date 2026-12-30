const ComfortUI=(()=>{
 const mark='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="m2 11 10-9 10 9M5 9v12h14V9"/><path d="M12 18c-1-1-4-3-4-5 0-2 2-3 4-1 2-2 4-1 4 1 0 2-3 4-4 5Z" fill="currentColor" stroke="none"/></svg>'
 function gauge(s){
  const {score,bonus}=Game.comfort(s)
  const count=CarePanel.count(s)
  const hint='居心地 '+score+(bonus?' ・ ストレス回復 ＋'+bonus:'')+(count?' ・ 要手入れ '+count+'点':'')
  return '<button type="button" id="comfortGauge" class="'+(count?'needsCare':'')+'" data-a="vitals" data-score="'+score+'" title="'+hint+'" aria-label="'+hint+' ・ 内訳を見る">'+
   mark+'<span><i style="width:'+Math.min(100,score)+'%"></i></span><b>'+score+'</b></button>'
 }
 // The winter-end quota, shown where the score is.
 function quota(s,score){
  const q=Game.quotaInfo?.(s)
  if(!q)return ''
  if(q.grace)return '<p class="quotaLine">'+icon('snow',17)+'ノルマは来年の冬の終わりから（あと'+q.left+'日で今年の冬が終わる）</p>'
  const short=score<q.need
  return '<p class="quotaLine'+(short?' short':'')+'">'+icon('snow',17)+(q.n>Game.clearYears?'エンドレス ':'')+q.n+'年目の冬の終わりのノルマ <b>'+q.need+'</b>（いま'+score+'・あと'+q.left+'日）</p>'
 }
 function detail(s){
  const {score,bonus,factors,camp=score}=Game.comfort(s)
  const info=bonus?'休憩・食事でストレスがさらに'+bonus+'減ります。':'基地の設備であと'+(70-camp)+'点で、休憩・食事のストレス回復が増えます。'
  const rows=factors.map(({label,points,tip,max,parts},i)=>
   '<div class="comfortRow">'+icon(label==='総資産'?'ai':label==='日々の充実'?'heart':label==='カビ・傷み'||label==='傷み'?'hammer':['food','tent','wind','sun','broom','hammer'][i],17)+'<b>'+label+'</b><small>'+tip+'</small><span>'+(max?points+' / '+max:points>=0?'＋'+points:'−'+Math.abs(points))+'</span></div>'+(parts||[]).map(([name,n,note])=>'<div class="comfortRow comfortPart"><b>'+name+'</b><small>'+note+'</small><span>＋'+n+'</span></div>').join('')).join('')
  return '<section id="comfortDetails" data-score="'+score+'"><div>'+mark+'居心地<b>'+score+'</b></div>'+
   quota(s,score)+'<p>'+info+'</p>'+rows+CarePanel.link(s)+'</section>'
 }
 return {gauge,detail}
})()
