// Route identifiers are shared by trip history, the planner and the 3D terrain.
const Roads=(()=>{
 const resources=['wood','stone','bamboo','drift','worms'],gather=['berry','roots','fish','hunt']
 const routes=resources.map(op=>[op])
 for(const [op,lo,hi] of [['get',0,3],['fetch',0,1],['forage',7,18]])
  for(let i=lo;i<=hi;i++)routes.push([op,i])
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const spot=(op,i)=>op==='get'?i+2:op==='stone'?1:op==='wood'||op==='bamboo'?0:-1
 function key(s,op,i){
  const id=s?.site?.picks?.[spot(op,i)]
  const suffix=id?'@'+id:''
  if(resources.includes(op))return op+suffix
  if(!Number.isInteger(i))return ''
  return (op==='get'&&i>=0&&i<4||op==='fetch'&&i>=0&&i<2||op==='forage'&&i>=7&&i<=18)?op+i+suffix:''
 }
 function level(s,op,i){
  const k=key(s,op,i),n=k&&s?.roads?.[k]?.level
  return n===1||n===2?n:0
 }
 // Two trips reveal animal tracks on long, unpaved routes on this bank.
 // Reuse per-camp, per-pin traffic so an old save needs no migration.
 function track(s,op,i){
  if((op!=='wood'&&op!=='stone')||!s.site||level(s,op,i))return null
  const k=spot(op,i)
  if(!(s.site.dist?.[k]>180))return null
  const field=typeof Field!=='undefined'?Field:typeof require==='function'?require('./field.js'):null
  if(!field?.crosses||field.crosses(s.map,s.site,k))return null
  const visits=s.traffic?.[key(s,op,i)]||0
  return {visits,pace:visits>=2?1.18:1}
 }
 function length(s,op,i){
  if(!s.site)return Infinity
  if(op==='fetch')return game().waterDist(s,i)
  if(op==='worms')return game().baitSpot(s)?.distance??Infinity
  if(op==='drift')return s.site.water?.[0]??Infinity
  if(op==='forage')return game().patch(s,i)?.distance??Infinity
  return s.site.dist?.[op==='get'?i+2:op==='stone'?1:0]??Infinity
 }
 // Provisional: a path needs 3 trips to the place first, and stones as well as
 // wood (1 stone per 100 m, at least 1). Handrails stay wood only.
 const visits=5
 // The user asked for paths to cost about 5 times more (Dec 30).
 const pathScale=5
 const stones=(m,to)=>to===1&&Number.isFinite(m)&&m>=0?pathScale*Math.max(1,Math.ceil(m/100)):0
 const visitsLeft=(s,op,i)=>Math.max(0,visits-Math.floor(s.traffic?.[key(s,op,i)]||0))
 function cost(m,to){
  if(!Number.isFinite(m)||m<0)return Infinity
  return to===1?pathScale*(1+Math.ceil(m/80)):to===2?Math.max(1,Math.ceil(m/4)):Infinity
 }
 function build(s,op,i,to){
  const k=key(s,op,i)
  if(!k||s.end||game().healthReason(s,'road',0)||!(s.traffic?.[k]>0)||to!==level(s,op,i)+1)return false
  const m=length(s,op,i),n=cost(m,to),rock=stones(m,to)
  if(!Number.isFinite(n)||!(s.wood>=n))return false
  if(to===1&&(visitsLeft(s,op,i)||!((s.stone||0)>=rock)))return false
  s.wood-=n
  if(rock){s.stones=s.stones||[];s.stones.splice(0,rock);s.stone=s.stones.length}
  s.roads??={}
  s.roads[k]={level:to}
  game().siteWork(s,'road')
  return true
 }
 const empty=[],cache=new WeakMap()
 function segments(s){
  if(!s?.site||!s.roads||!Object.keys(s.roads).length)return empty
  const signature=JSON.stringify([s.map,s.site,s.layout,s.pieces,s.built,s.roads])
  const last=cache.get(s)
  if(last?.signature===signature)return last.lines
  const lines=[],{map,site}=s
  const field=typeof Field!=='undefined'?Field:require('./field.js')
  const trail=typeof Trail!=='undefined'?Trail:require('./route.js')
  if(!trail.idle)return empty
  const origin=trail.idle(s)
  const bank=([x,z])=>x+site.x-field.channel(map,z+site.z)
  // Do not bridge boat legs. Sample same-bank edges too, since they can skim a pond or inlet.
  const dry=([x,z])=>field.shore(map,x+site.x,z+site.z)>.28
  // Building a new path never moves an existing one when destinations change.
  function *built(){
   for(const [op,i] of routes){
    const k=spot(op,i)
    if(k<0){yield [s,op,i];continue}
    for(let id=0;id<3;id++){
     const other={...site,picks:{...site.picks,[k]:id}}
     if(level({site:other,roads:s.roads},op,i))yield [{...s,site:other},op,i]
    }
   }
  }
  for(const [state,op,i] of built()){
   const n=level(state,op,i)
   if(!n||!Number.isFinite(length(s,op,i)))continue
   const path=trail.plan(state,op==='get'?gather[i]:op,i,origin).stops[0]?.path
   if(!path?.length)continue
   let points=[]
   function finish(){
    if(points.length>1)lines.push({level:n,points})
    points=[]
   }
   for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j]
    if(bank(a)*bank(b)<=0){finish();continue}
    const dx=b[0]-a[0],dz=b[1]-a[1],steps=Math.ceil(Math.hypot(dx,dz)/.6)
    // Keep straight dry stretches as single edges for the geometry builder.
    let start=points.length?null:dry(a)?a:null,prev=a
    for(let k=1;k<=steps;k++){
     const p=k===steps?b:[a[0]+dx*k/steps,a[1]+dz*k/steps]
     if(!dry(p)){
      if(start)points.push(start)
      if(points.length&&prev!==points[points.length-1])points.push(prev)
      finish();start=null
     }else if(!points.length&&!start)start=p
     prev=p
    }
    if(start)points.push(start)
    if(points.length&&b!==points[points.length-1])points.push(b)
   }
   finish()
  }
  cache.set(s,{signature,lines})
  return lines
 }
 function open(){
  if(!s||s.end||Planner.running||document.querySelector('dialog[open],#watchBar,#field,#craft,.editing,.visiting'))return
  const panel=document.createElement('dialog')
  panel.id='roads';panel.setAttribute('aria-labelledby','roadsTitle')
  const mark=d=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true"><path d="'+d+'"/></svg>'
  const symbols=['',mark('M3 21 9 3m6 0 6 18m-9-17v2m0 4v3m0 4v4'),mark('M4 21V8m8 10V5m8 10V2M2 11l20-7M2 17l20-7')]
  const labels=['','道','手すり']
  const known=routes.filter(([op,i])=>s.traffic?.[key(s,op,i)]>0&&Number.isFinite(length(s,op,i)))
  known.sort((a,b)=>s.traffic[key(s,...b)]-s.traffic[key(s,...a)]||length(s,...a)-length(s,...b))
  const name=(op,i)=>op==='get'?Game.maps[s.map][4][i]:op==='forage'?Game.foods[i]:op==='fetch'?['川の水','池の水'][i]:['木材','石材',Game.countries[s.map].grove,'流木','ミミズ'][resources.indexOf(op)]
  const image=(op,i)=>op==='get'?['berry','root','fish','meat'][i]:op==='forage'?Pictos.foods[i]:op==='fetch'?'raw':op==='drift'?'wood':op==='worms'?'worm':op
  panel.innerHTML='<header><b id="roadsTitle">'+symbols[1]+'道と手すり</b><span></span><button class="circle" aria-label="閉じる" title="閉じる" data-tip="閉じる">'+icon('x')+'</button></header>'+
   '<div class="roadLegend"><span>'+symbols[1]+'道で歩行 ×1.5</span><span>'+symbols[2]+'手すりで疲れにくく</span></div>'+
   '<p class="roadRule">道は'+visits+'回通った場所に作れます。80 mごとに木材5本（＋5本）、100 mごとに自然石5個。手すりは4 mごとに木材1本。</p>'+
   '<p role="status"></p><ul></ul>'
  const list=panel.querySelector('ul'),close=panel.querySelector('.circle')
  close.onclick=()=>panel.close()
  panel.onclose=()=>panel.remove()
  function refresh(message){
   panel.querySelector('header span').innerHTML=Pictos.art('wood',22)+' '+s.wood
   const blocked=Game.healthReason(s,'road',0),risk=Game.injuryRisk(s,'road',0)
   panel.querySelector('p').textContent=blocked||message+(risk?' ・ ケガ '+risk+'%':'')
   list.innerHTML=known.map(([op,i],id)=>{
    const k=key(s,op,i),m=length(s,op,i),lv=level(s,op,i),place=name(op,i)
    const control=to=>{
     const done=lv>=to,locked=lv+1<to,price=cost(m,to),rock=stones(m,to),left=to===1?visitsLeft(s,op,i):0
     const short=price>s.wood||rock>(s.stone||0)
     const label=place+'の'+labels[to]+(done?'・完成':locked?'・先に道を整備':left?'・あと'+left+'回通うと作れる':'・木材'+price+'本'+(rock?'と自然石'+rock+'個':'')+(short?'・材料不足':'で作る'))
     return '<button data-place="'+id+'" data-level="'+to+'" aria-label="'+label+'" title="'+label+'" data-tip="'+label+'" '+
      (done?'class="roadDone" ':'')+(done||locked||blocked||left||short?'disabled':'')+'><span>'+symbols[to]+labels[to]+'</span><small>'+
      (done?icon('check',16)+'完成':left?'あと'+left+'回':Pictos.art('wood',17)+price+(rock?Pictos.art('stone',17)+rock:''))+'</small></button>'
    }
    const need='<small class="roadNeed">'+Math.round(m)+' mの道：木材'+cost(m,1)+'本・自然石'+stones(m,1)+'個 ／ 手すり：木材'+cost(m,2)+'本</small>'
    return '<li>'+Pictos.art(image(op,i),31)+'<div>'+place+'<small>'+Math.round(m)+' m ・ 通った回数 '+Math.floor(s.traffic[k])+' 回</small>'+need+'</div>'+control(1)+control(2)+'</li>'
   }).join('')
  }
  list.onclick=e=>{
   const btn=e.target.closest('button')
   if(!btn||btn.disabled)return
   const {place,level:to}=btn.dataset,[op,i]=known[place]
   if(!build(s,op,i,+to))return
   save();hud()
   refresh(name(op,i)+'への'+labels[to]+'が完成しました')
   const next=list.children[place].querySelector('button:enabled')
   ;(next||close).focus({preventScroll:true})
  }
  refresh(known.length?visits+'回通った場所に、木材と自然石で道を作れます':'採集や水くみで同じ場所に'+visits+'回通うと、道を作れます')
  document.body.append(panel);panel.showModal()
 }
 return {key,level,track,open,segments,cost,build,stones,visits}
})()
if(typeof module!=='undefined')module.exports=Roads
