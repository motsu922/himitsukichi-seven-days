'use strict'
// How neglected washing-up and furniture show on screen. The rules are in
// neglect.js; the flies themselves are in fly-swarm.js.
const NeglectUI=(()=>{
 const fly=n=>CampIcons.icon('fly',n)
 const loss=r=>(r.every==='day'?'1日に ':'時間帯ごとに ')+'満足度−'+r.loss+' ・ 清潔−'+r.loss
 const button=r=>r.key==='flies'?
  '<button type="button" data-a="tidy" data-i="0"'+(Game.tidyReason(s)?' disabled':'')+'>食器を洗う</button>':
  '<button type="button" data-a="furnitureCare">手入れする</button>'
 // In the needs sheet: what is pulling the two gauges down, and the way out.
 function detail(p){
  const list=Neglect.reasons(p)
  if(!list.length)return ''
  return '<section class="neglectDetail"><b>満足度と清潔が下がっている原因</b>'+list.map(r=>
   '<div>'+(r.key==='flies'?fly(24):icon('hammer',22))+'<span><strong>'+(r.key==='flies'?'小バエ（洗い物'+r.count+'点）':'手入れ待ちの家具 '+r.count+'点')+'</strong>'+
   '<small>'+loss(r)+'</small></span>'+button(r)+'</div>'+
   (r.key==='flies'&&Game.tidyReason(p)?'<p>'+Game.tidyReason(p)+'</p>':'')).join('')+'</section>'
 }
 // The mark in the top-left panel reads Neglect.level(s) itself (0 none, 1 to 4).
 function guide(p){
  const at=Neglect.level(p),n=Neglect.losses[at]||Neglect.losses[1],why=Game.tidyReason(p)
  return '<div class="yearCard guideCard flyGuide">'+fly(58)+'<p>食器を洗わずに置いていたら、小バエが集まってきました。</p>'+
   '<p>小バエがいる間は、満足度と清潔がどんどん下がります（いまは時間帯ごとに−'+n+'ずつ）。長く放っておくほど、ひどくなります。</p>'+
   '<p class="guideHint">食器を洗えば、すぐにいなくなります。1日に1回洗っておけば湧きません。</p>'+
   (why?'<p class="guideHint">'+why+'</p><button class="go" data-a="close">分かった</button>':'<button class="go" data-a="tidy" data-i="0">食器を洗う</button><button data-a="close">あとで</button>')+'</div>'
 }
 // Called with every refresh of the panel: the first flies of a camp are
 // explained once, later ones and tired furniture get a line of their own.
 let owner=null,flies=0,dusty=0
 function check(p){
  const at=Neglect.level(p),d=Neglect.dust(p).list.length
  if(owner!==p.eventSeed){owner=p.eventSeed;flies=at;dusty=d;if(at&&!p.fliesSeen&&!FirstCamp.active?.(p)){p.fliesSeen=true;show('fliesGuide')}return}
  if(at&&!flies){
   if(!p.fliesSeen&&!FirstCamp.active?.(p)&&!Planner.running){p.fliesSeen=true;show('fliesGuide')}
   else notice('洗い物に小バエが湧いた。食器を洗おう')
  }else if(d>dusty)notice('手入れ待ちの家具がある。放っておくと満足度と清潔が少しずつ下がる')
  flies=at;dusty=d
 }
 // ---- Markers in the camp over furniture that is due for care. A tap opens a
 // small choice, like the one over the washing-up.
 const marks=[],most=4
 let menu=null,open=-1
 function choice(index){
  const piece=s.layout[index],{cost,minutes,error,missing}=Maintenance.quote(s,'care',index)
  menu.innerHTML='<b></b><p>'+(WoodCare.mold(piece)?'カビ':'傷みあり')+' ・ 放っておくと満足度と清潔が少しずつ下がる</p>'+
   '<p class="careBill">'+Object.entries(cost).filter(([,n])=>n).map(([k,n])=>Pictos.amount(k==='water'?'drop':k,n+(k==='water'?'L':''),missing.includes(k))).join('')+' '+icon('clock',14)+Game.durationText(minutes)+'</p>'+
   (error?'<p>'+error+'</p>':'')+'<button type="button" class="go" data-a="care" data-i="'+(index+1)+'"'+(error?' disabled':'')+'>手入れする</button>'
  menu.querySelector('b').textContent=Layout.label(piece)
 }
 function close(){if(menu&&!menu.hidden)menu.hidden=true;open=-1}
 function make(){
  menu=document.createElement('div');menu.id='careMenu';menu.hidden=true
  menu.addEventListener('click',e=>{if(e.target.closest('[data-a]'))close()})
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest('#careMenu,.careTap'))close()},true)
  for(let k=0;k<most;k++){
   const b=document.createElement('button')
   b.type='button';b.className='careTap';b.hidden=true;b.innerHTML=icon('hammer',19)
   b.onclick=()=>{const i=+b.dataset.index;if(open===i)return close();choice(i);open=i;menu.hidden=false}
   marks.push(b);document.body.append(b)
  }
  document.body.append(menu)
 }
 let list=[],looked=0
 function find(p){
  return Neglect.dust(p).list.sort((a,b)=>b.wear-a.wear).slice(0,most).map(q=>({index:p.layout.indexOf(q),x:q.x,z:q.z,
   y:Layout.support(p.site,p.layout,q)+(Game.furnitureHeight[q.type]||.7)+.22}))
 }
 function place(p,visible,cam,canvas,point){
  const now=performance.now()
  if(!visible||!p?.layout){list=[];looked=0}
  else if(now-looked>400||looked>now){list=find(p);looked=now}
  if(!list.length&&!marks.length)return
  if(!menu)make()
  const r=list.length?canvas.getBoundingClientRect():null
  marks.forEach((b,k)=>{
   const at=list[k]
   let shown=false
   if(at){
    point.set(at.x,at.y,at.z).project(cam)
    if(point.z<1&&Math.abs(point.x)<.94&&Math.abs(point.y)<.92){
     const x=r.left+(point.x+1)*r.width/2,y=r.top+(1-point.y)*r.height/2
     b.style.transform='translate('+Math.round(x-18)+'px,'+Math.round(y-36)+'px)'
     if(b.dataset.index!==String(at.index)){b.dataset.index=at.index;const name=Layout.label(p.layout[at.index])+'を手入れする';b.title=name;b.setAttribute('aria-label',name)}
     if(open===at.index)menu.style.transform='translate('+Math.round(Math.min(innerWidth-206,Math.max(8,x-98)))+'px,'+Math.round(Math.max(8,Math.min(innerHeight-menu.offsetHeight-8,y-menu.offsetHeight-44)))+'px)'
     shown=true
    }
   }
   if(b.hidden===shown)b.hidden=!shown
   if(!shown&&open>=0&&open===+b.dataset.index)close()
  })
 }
 return {detail,guide,check,place}
})()
