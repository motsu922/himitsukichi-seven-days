'use strict'
// How flies on the washing-up and furniture due for care are explained on
// screen. The rules are in game.js (flies) and neglect.js (furniture).
const NeglectUI=(()=>{
 // In the needs sheet, under 清潔: what the furniture costs and the way out.
 // The flies have a line of their own there (hygiene-ui.js).
 function detail(p){
  const {list,loss}=Neglect.dust(p)
  return list.length?'<section class="neglectDetail">'+icon('hammer',22)+'<span><strong>手入れ待ちの家具 '+list.length+'点</strong>'+
   '<small>満足度と清潔が1日に'+loss+'ずつ下がる</small></span><button type="button" data-a="furnitureCare">手入れする</button></section>':''
 }
 function guide(p){
  const old=Game.stale(p).length?1:0,why=Game.tidyReason(p,old)
  return '<div class="yearCard guideCard flyGuide">'+CampIcons.icon('fly',58)+'<p>'+(Game.dirty(p)?'食器を洗わずに置いていたら':'作った料理を長く置いていたら')+'、小バエが集まってきました。</p>'+
   '<p>小バエがいる間は、満足度と清潔がどんどん下がります。長く放っておくほど、ひどくなります。</p>'+
   '<p class="guideHint">'+(old?'片付ければ':'食器を洗えば')+'、すぐにいなくなります。</p>'+
   (why?'<p class="guideHint">'+why+'</p><button class="go" data-a="close">分かった</button>':'<button class="go" data-a="tidy" data-i="'+old+'">'+(old?'片付ける':'食器を洗う')+'</button><button data-a="close">あとで</button>')+'</div>'
 }
 // Called with every refresh of the panel: the first flies of a camp are
 // explained once, and furniture that has just come due gets one line.
 let owner=null,dusty=0
 function check(p){
  const d=Neglect.dust(p).list.length
  if(owner!==p.eventSeed){owner=p.eventSeed;dusty=d}
  if(Game.flies(p)&&!p.fliesSeen&&!FirstCamp.active?.(p)&&!Planner.running){p.fliesSeen=true;show('fliesGuide')}
  else if(d>dusty)notice('手入れ待ちの家具がある。放っておくと満足度と清潔が少しずつ下がる')
  dusty=d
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
