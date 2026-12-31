'use strict'
const CarePanel=(()=>{
 const broken=s=>s.brokenFurniture?.length||0
 const mold=s=>s.layout?.filter(WoodCare.mold).length||0
 const available=s=>broken(s)||s.layout?.some(WoodCare.eligible)
 // Moldy pieces, and the ones used every day that are due for care (neglect.js).
 const waiting=s=>(s.layout||[]).filter(p=>WoodCare.mold(p)||Neglect.dailyUse(p)&&WoodCare.needsCare(p)).length
 const count=s=>broken(s)+waiting(s)
 const caption=s=>'手入れ'+(count(s)?' '+count(s):'')
 function link(s){
  return available(s)?'<button type="button" class="careLink" data-a="furnitureCare">'+icon('hammer',17)+
   '家具の手入れ'+(waiting(s)>mold(s)?' ・ 手入れ待ち '+waiting(s):mold(s)?' ・ カビ '+mold(s):'')+(broken(s)?' ・ 破損 '+broken(s):'')+' '+icon('next',16)+'</button>':''
 }
 function open(onCommit){
  const modal=document.createElement('dialog')
  modal.id='furnitureCare'
  modal.setAttribute('aria-label','木製家具の手入れ')
  const pieces=[]
  for(const [index,p] of (s.brokenFurniture||[]).entries())pieces.push({index,p,mode:'rebuild'})
  for(const [index,p] of (s.layout||[]).entries())if(WoodCare.eligible(p))pieces.push({index,p,mode:'care'})
  pieces.sort((a,b)=>(b.p.wear||0)-(a.p.wear||0))
  modal.innerHTML='<header><b>'+icon('hammer',21)+'家具の手入れ</b><button class="circle" type="button" aria-label="閉じる">'+icon('x',19)+'</button></header>'+
   '<div class="careStock">'+Pictos.amount('lumber',s.lumber||0)+Pictos.amount('drop',s.water+'L')+
   '<span>生活レベル '+Game.comfort(s).score+'</span></div>'+
   '<details><summary>毎朝少しずつ傷みます</summary><p>耐久は屋外で毎日6、雨の降った日は11減ります。屋根で全体を覆うと3に抑えられます。</p>'+
   '<p>耐久70以下で傷みが出て生活レベルが1点につき2、耐久40以下でカビが生えて6下がります（合計40まで）。手入れは何度でもでき、耐久を90まで戻せます。</p>'+
   '<p>「毎日使う」の印がある家具（机、椅子、寝台、キッチン、洗面台）は、耐久70以下のままにしておくと満足度と清潔が毎日少しずつ下がります（合計で1日'+Neglect.dustMax+'まで）。手入れすれば止まります。</p>'+
   '<p>耐久0で破損します。板材やロープを用意して元の場所に作り直せます。組み込んだ自然石は再利用します。</p></details>'+
   '<div class="careRows"></div><p role="status"></p>'
  const area=modal.querySelector('.careRows')
  function launch(mode,index){
   const {error,next,piece,minutes}=Maintenance.run(s,mode,index)
   if(error){modal.querySelector('[role=status]').textContent=error;return}
   modal.close()
   onCommit?.()
   if(mode==='scrap'){
    s=next;save();hud();notice('壊れた家具を片付けました')
   }else commitAction('maintain',index,next,false,{piece,mode,minutes:[minutes]})
  }
  for(const {index,p,mode} of pieces){
   const lost=mode==='rebuild',covered=WoodCare.covered(s,p),moldy=WoodCare.mold(p)
   const value=100-(p.wear||0)
   const status=lost?'破損':moldy?'カビ':WoodCare.worn(p)?'傷みあり':'良好'
   const {cost,missing,minutes,error}=Maintenance.quote(s,mode,index)
   const row=document.createElement('section')
   row.className='careItem'+(lost?' broken':moldy?' mold':'')
   const bill=Object.entries(cost).map(([k,n])=>Pictos.amount(k==='water'?'drop':k,n+(k==='water'?'L':''),missing.includes(k))).join('')
   const action=lost?'作り直す':moldy?'カビを落とす':'手入れする'
   const showAction=lost||WoodCare.needsCare(p)
   row.innerHTML='<div><b></b><strong>'+status+'</strong></div>'+
    '<div class="careLevel"><span><i style="width:'+value+'%"></i></span>耐久 '+value+'</div>'+
    '<small>'+icon(covered?'tent':'sun',16)+(covered?'屋根の下':'屋外')+'　'+p.x+' m / '+p.z+' m'+
    '</small>'+
    (showAction?'<div class="careCost">'+bill+'<span>'+Game.durationText(minutes)+'</span><button data-care="'+mode+'" '+(error?'disabled':'')+'>'+action+'</button></div>':'')+
    (error&&showAction?'<small class="careError"></small>':'')+
    (lost?'<button data-care="scrap">残材を片付ける</button>':'')
   row.querySelector('b').textContent=Layout.label(p)
   if(!lost&&Neglect.dailyUse(p))row.querySelector('b').insertAdjacentHTML('afterend','<i class="daily">毎日使う</i>')
   if(showAction){
    row.querySelector('[data-care="'+mode+'"]').onclick=()=>launch(mode,index)
    if(error)row.querySelector('.careError').textContent=error
   }
   if(lost){
    const scrap=row.querySelector('[data-care=scrap]')
    scrap.onclick=()=>{
     const ask=document.createElement('div')
     ask.className='careCost'
     ask.innerHTML='<small>元の配置を破棄し、自然石だけを回収します。</small><button>戻る</button><button>片付ける</button>'
     ask.querySelector('button').onclick=()=>ask.replaceWith(scrap)
     ask.lastElementChild.onclick=()=>launch('scrap',index)
     scrap.replaceWith(ask)
    }
   }
   area.append(row)
  }
  modal.querySelector('header button').onclick=()=>modal.close()
  modal.onclose=()=>modal.remove()
  document.body.append(modal)
  modal.showModal()
 }
 return {open,available,count,caption,link}
})()
