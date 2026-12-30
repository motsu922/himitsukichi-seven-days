const ComfortUI=(()=>{
 const mark='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="m2 11 10-9 10 9M5 9v12h14V9"/><path d="M12 18c-1-1-4-3-4-5 0-2 2-3 4-1 2-2 4-1 4 1 0 2-3 4-4 5Z" fill="currentColor" stroke="none"/></svg>'
 // Always in view: the score, this year's quota and the days left to it.
 function gauge(s){
  const {score,bonus}=Game.comfort(s)
  const count=CarePanel.count(s),q=Game.quotaInfo?.(s)
  const need=q&&!q.grace?q.need:0,short=need&&score<need,soon=q&&q.left<=5
  const hint='居心地 '+score+(need?' / ノルマ '+need:'')+(q?' ・ 冬の終わりの判定まであと'+q.left+'日':'')+(q?.grace?'（今年はノルマなし）':'')+(bonus?' ・ ストレス回復 ＋'+bonus:'')+(count?' ・ 要手入れ '+count+'点':'')
  const width=need?Math.min(100,100*score/need):Math.min(100,score)
  return '<button type="button" id="comfortGauge" class="'+[count?'needsCare':'',short?'short':'',short&&soon?'soon':''].join(' ').trim()+'" data-a="vitals" data-score="'+score+'" title="'+hint+'" aria-label="'+hint+' ・ 内訳を見る">'+
   mark+'<span><i style="width:'+width+'%"></i></span><b>'+score+(need?'<small>/'+need+'</small>':'')+'</b>'+(q?'<em>'+(q.grace?'ノルマなし・':'')+'あと'+q.left+'日</em>':'')+'</button>'
 }
 // The winter-end quota, shown where the score is.
 function quota(s,score){
  const q=Game.quotaInfo?.(s)
  if(!q)return ''
  if(q.grace)return '<p class="quotaLine">'+icon('snow',17)+'ノルマは来年の冬の終わりから（あと'+q.left+'日で今年の冬が終わる）</p>'
  const short=score<q.need
  return '<p class="quotaLine'+(short?' short':'')+'">'+icon('snow',17)+(q.n>Game.clearYears?'エンドレス ':'')+q.n+'年目の冬の終わりのノルマ <b>'+q.need+'</b>（いま'+score+'・あと'+q.left+'日）</p>'
 }
 // One ring for the whole score, so players can see where each point comes from.
 // Names and numbers sit beside every slice; colour is never the only cue.
 const slices=[['camp','基地','#5fb49a'],['days','日々の充実','#f08f6a'],['gems','宝石・砂金','#b07ce0'],['finds','発見品','#e6bf52'],['crafted','オリジナル家具','#a9825d'],['built','建物','#7f9bb8']]
 // A part's own lines (each find, each gem kind, each design), after its summary.
 const items=p=>!p?[]:[['合計','＋'+p[1],p[2]],...(p[3]||[]).map(([a,n,note])=>[a,'＋'+n,note])]
 function parts(s){
  const {score,factors}=Game.comfort(s)
  const base=factors.filter(f=>f.max&&!f.days),days=factors.find(f=>f.days),assets=factors.find(f=>f.display)
  const minus=factors.filter(f=>!f.max&&!f.display&&f.points<0)
  const [g,f,c,b]=assets?.parts||[]
  const value={camp:base.reduce((n,f)=>n+f.points,0),days:days?.points||0,gems:g?.[1]||0,finds:f?.[1]||0,crafted:c?.[1]||0,built:b?.[1]||0}
  const rows={
   camp:base.map(x=>[x.label,x.points+' / '+x.max,x.tip]),
   days:days?(fu=>[['作業の種類',fu.variety+' / 40','直近7日で'+fu.kinds+'種 ・ 1種4点'],['料理',fu.meals+' / 30','違う料理'+fu.dishes+'品 ・ 1品5点'],['ひと息',fu.leisure+' / 30','ひと息ついた日'+fu.calm+'日 ・ 1日5点']])(Game.fulfilment(s)):[],
   gems:items(g),finds:items(f),crafted:items(c),built:items(b)
  }
  return {score,value,rows,minus}
 }
 function ring(value,score,center){
  const total=slices.reduce((n,[k])=>n+value[k],0),R=46,C=2*Math.PI*R
  let at=0,arcs=''
  if(!total)arcs='<circle cx="60" cy="60" r="'+R+'" fill="none" stroke="#ffffff33" stroke-width="16"/>'
  else for(const [k,,color] of slices){
   const v=value[k];if(v<=0)continue
   const len=C*v/total
   arcs+='<circle cx="60" cy="60" r="'+R+'" fill="none" stroke="'+color+'" stroke-width="16" stroke-dasharray="'+len.toFixed(2)+' '+(C-len).toFixed(2)+'" stroke-dashoffset="'+(-at).toFixed(2)+'" transform="rotate(-90 60 60)"/>'
   at+=len
  }
  return '<svg class="comfortRing" viewBox="0 0 120 120" role="img" aria-label="居心地 '+score+'点の内訳">'+arcs+
   '<text x="60" y="58" text-anchor="middle" class="ringScore">'+score+'</text><text x="60" y="76" text-anchor="middle" class="ringSub">'+center+'</text></svg>'
 }
 // The ring, its legend (each name opens what makes up its points) and any deductions.
 function chart(s,{open=false,need}={}){
  const {score,value,rows,minus}=parts(s)
  const q=need==null?Game.quotaInfo?.(s):{need}
  const target=q&&!q.grace&&q.need?q.need:0
  const center=target?(score>=target?'ノルマ '+target+' 達成':'ノルマ '+target+' まで'+(target-score)):'点'
  const total=slices.reduce((n,[k])=>n+value[k],0)
  const legend=slices.map(([k,name,color])=>{
   const pct=total?Math.round(100*value[k]/total):0
   const inner=rows[k].map(([a,b,c])=>'<div class="ringRow"><b>'+a+'</b><small>'+c+'</small><span>'+b+'</span></div>').join('')
   return '<details class="ringItem"'+(open?' open':'')+'><summary><i style="background:'+color+'"></i><b>'+name+'</b><span>'+value[k]+'点'+(total?'・'+pct+'%':'')+'</span></summary>'+(inner||'<div class="ringRow"><small>まだありません</small></div>')+'</details>'
  }).join('')
  const off=minus.length?'<p class="ringMinus">'+minus.map(f=>f.label+' '+f.points+'点（'+f.tip+'）').join('・')+'</p>':''
  return '<div class="comfortChart">'+ring(value,score,center)+'<div class="ringLegend">'+legend+'</div></div>'+off
 }
 function detail(s){
  const {score,bonus,camp=score}=Game.comfort(s)
  const info=bonus?'休憩・食事でストレスがさらに'+bonus+'減ります。':'基地の設備であと'+(70-camp)+'点で、休憩・食事のストレス回復が増えます。'
  return '<section id="comfortDetails" data-score="'+score+'"><div>'+mark+'居心地<b>'+score+'</b></div>'+
   quota(s,score)+chart(s)+'<p>'+info+'</p>'+CarePanel.link(s)+'</section>'
 }
 return {gauge,detail,chart}
})()
