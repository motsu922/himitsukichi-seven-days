// The journal spans playthroughs, while the stock and placement badges describe
// this camp. Only the optional full guide reveals unidentified objects.
function collectionView(){
 if(document.getElementById('collectionDialog'))return
 const state=s||saved||{}
 const entries=Salvage.types.map((type,id)=>{
  const held=state.salvage?.[type]||0
  const placed=(state.layout||[]).filter(p=>p.type===type).length
  const count=Math.max(held+placed,state.collection?.[type]||0)
  const kind=Salvage.sprays[type]?'塗料':RareFurniture.catalog[type]?'家具':'家電'
  return {id,type,count,held,placed,kind}
 })
 const found=entries.filter(e=>e.count)
 const filters=[['すべて',entries],...['家電','家具','塗料'].map(kind=>[kind,entries.filter(e=>e.kind===kind)]),['発見済み',found]]
 const num=e=>String(e.id+1).padStart(2,'0')
 const total=entries.length
 const progress=Math.round(100*found.length/total)
 const star='<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path fill="#fbd279" d="m12 1 3 7 8 1-6 6 2 8-7-4-7 4 2-8-6-6 8-1Z"/></svg>'
 const ribbon='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>'
 const modal=document.createElement('dialog')
 modal.id='collectionDialog';modal.setAttribute('aria-labelledby','bookHeading')
 modal.innerHTML=`
  <div class="discoveryBook">
   <header><b id="bookHeading">${icon('book',24)}発見図鑑</b>
    <div class="bookMeter"><span>${found.length}<small> / ${total}</small></span>
     <div role="progressbar" aria-label="発見率" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"><i style="width:${progress}%"></i></div>
    </div>
    <button class="circle" data-book="close" aria-label="閉じる">${icon('x',19)}</button>
   </header>
   <section class="bookExhibit">
    <div class="bookFeature" aria-live="polite"></div>
    <div class="bookDownload">
     <button data-book="actions">${icon('book',18)}全${total}種の行動一覧</button>
     <button data-book="download" ${found.length?'':'disabled'}>${ribbon}カードを保存</button>
     <small role="status">${found.length?'発見回数の少ない順に最大6種 ・ PNG':'見つけた品をカードにできます'}</small>
    </div>
   </section>
   <section class="bookCatalog">
    <nav aria-label="分類">${filters.map(([name,rows],i)=>'<button data-filter="'+i+'" '+(!rows.length?'disabled':'')+'>'+name+'</button>').join('')}</nav>
    <div class="bookGrid"></div>
   </section>
  </div>`
 document.body.append(modal)
 modal.querySelector('[data-book=actions]').onclick=()=>FindGuide()
 const grid=modal.querySelector('.bookGrid'),feature=modal.querySelector('.bookFeature')
 const saveCard=modal.querySelector('[data-book=download]')
 const images=new Map(),pending=new Set()
 let current=found[0]||entries[0],rows,frame=0
 function imageOf(entry){
  if(!images.has(entry.id)){
   let src=''
   try{src=world?.thumbnail(entry.type)||''}catch{}
   if(src){
    const img=new Image()
    img.alt='';img.src=src
    images.set(entry.id,img)
   }else images.set(entry.id,null)
  }
  return images.get(entry.id)
 }
 function display(node){
  const img=imageOf(entries[Number(node.dataset.slot)])
  if(img)node.replaceChildren(img.cloneNode())
  else node.innerHTML=icon('pack',26)
 }
 function renderNext(){
  frame=0
  const node=pending.values().next().value
  if(!node)return
  pending.delete(node)
  if(node.isConnected)display(node)
  if(pending.size)frame=requestAnimationFrame(renderNext)
 }
 const observer=new IntersectionObserver(records=>{
  for(const {target,isIntersecting} of records){
   if(!isIntersecting){pending.delete(target);continue}
   observer.unobserve(target)
   pending.add(target)
  }
  if(!frame&&pending.size)frame=requestAnimationFrame(renderNext)
 },{root:grid,rootMargin:'0px 0px 24px'})
 function select(entry){
  current=entry
  for(const button of grid.children)button.setAttribute('aria-pressed',Number(button.dataset.item)===entry.id)
  const {type,id,count,held,placed,kind}=entry
  const known=count>0
  const stats=kind==='塗料'?'<span class="paintUnlock">家具の着色<strong>'+Salvage.sprays[type]+' 解禁済み</strong></span>':
   '<span>手持ち <strong>'+held+'</strong></span><span>配置 <strong>'+placed+'</strong></span>'
  feature.classList.toggle('unfound',!known)
  feature.innerHTML=`
   <div class="bookPortrait"><i>${known?'':'?'}</i></div>
   <div class="bookCaption">
    <div class="bookNumber">${known?star:''}No. ${num(entry)} ・ ${kind}</div>
    <b>${known?Salvage.names[type]:'未発見'}</b>
    ${known?'<div class="bookStats"><span>発見 <strong>'+count+'</strong></span>'+stats+'</div>':'<p>採集に出かけて探そう</p>'}
   </div>`
  if(known){
   const photo=feature.querySelector('i')
   photo.dataset.slot=id;display(photo)
  }
 }
 function category(i){
  rows=filters[i][1]
  for(const tab of modal.querySelectorAll('[data-filter]'))tab.setAttribute('aria-pressed',Number(tab.dataset.filter)===i)
  observer.disconnect();pending.clear()
  grid.innerHTML=rows.map(e=>{
   const label=e.count?Salvage.names[e.type]:'未発見'
   return '<button data-item="'+e.id+'" title="No. '+num(e)+'　'+label+'" aria-label="No. '+num(e)+' '+label+'" class="'+(e.count?'collected':'unknown')+'"><small>'+num(e)+'</small>'+
    (e.count?'<i data-slot="'+e.id+'"></i><span>'+label+'</span>':'<i>?</i>')+'</button>'
  }).join('')
  grid.scrollTop=0
  for(const node of grid.querySelectorAll('[data-slot]'))observer.observe(node)
  select(rows.find(e=>e.count)||rows[0])
 }
 function close(){
  observer.disconnect();pending.clear();cancelAnimationFrame(frame)
  modal.close();modal.remove()
 }
 modal.oncancel=e=>{e.preventDefault();close()}
 modal.onkeydown=e=>{
  e.stopPropagation()
  if(!e.target.hasAttribute('data-item'))return
  const n=getComputedStyle(grid).gridTemplateColumns.split(' ').length
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-n,ArrowDown:n}[e.key]
  if(!delta)return
  e.preventDefault()
  const idx=rows.indexOf(current)+delta
  if(rows[idx]){select(rows[idx]);grid.children[idx].focus()}
 }
 modal.onclick=e=>{
  const b=e.target.closest('button')
  if(b?.dataset.book==='close')return close()
  if(b?.dataset.item!=null)select(entries[Number(b.dataset.item)])
  if(b?.dataset.filter!=null)category(+b.dataset.filter)
  if(e.target===modal){
   const r=modal.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
  }
 }
 saveCard.onclick=async()=>{
  const note=modal.querySelector('.bookDownload small')
  saveCard.disabled=true
  try{
   const picks=found.slice().sort((a,b)=>a.count-b.count||a.id-b.id).slice(0,6)
   const photos=await Promise.all(picks.map(async item=>{
    const img=imageOf(item)
    if(img)await img.decode()
    return img
   }))
   if(!modal.open)return
   const blob=await drawCard(picks,photos)
   if(!blob||!modal.open)return
   const link=document.createElement('a')
   link.href=URL.createObjectURL(blob);link.download='YAEI-発見図鑑-'+found.length+'.png'
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),15000)
   note.textContent='PNGのダウンロードを開始しました'
  }catch{note.textContent='この端末では保存できませんでした'}
  finally{saveCard.disabled=false}
 }
 modal.showModal()
 category(0)

 // All finds have equal probability. The card highlights the player's least
 // frequently discovered pieces, without exporting camp data or personal details.
 function drawCard(picks,photos){
  const canvas=document.createElement('canvas')
  const w=1080,h=picks.length>3?860:548
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')
  function label(text,x,y,size,color,align='left',limit=w){
   ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle'
   ctx.font='800 '+size+'px Round, "Yu Gothic", sans-serif';ctx.fillText(YaeiLocale.translate(text),x,y,limit)
  }
  function box(x,y,width,height,fill,radius=12){
   ctx.beginPath();ctx.roundRect(x,y,width,height,radius);ctx.fillStyle=fill;ctx.fill()
  }
  function hill(y,shift,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,h)
   for(let x=0;x<=w;x+=6)ctx.lineTo(x,y+54*Math.cos(x*.007+shift)+16*Math.sin(x*.016+shift))
   ctx.lineTo(w,h);ctx.fill()
  }
  const sky=ctx.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,'#174942');sky.addColorStop(1,'#518876')
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#ffdc91';ctx.beginPath();ctx.arc(536,133,53,0,Math.PI*2);ctx.fill()
  hill(164,1.2,'#477e68');hill(185,3.1,'#30665a');hill(224,2,'#184e49')
  for(let i=0;i<34;i++){
   const x=375+i*11,y=184+24*Math.sin(x*.015),size=12+(i*17)%45
   ctx.fillStyle='#16463d';ctx.beginPath()
   ctx.moveTo(x,y-size);ctx.lineTo(x+size*.34,y+4);ctx.lineTo(x-size*.34,y+4);ctx.fill()
  }
  label(document.title,48,52,23,'#ffda8c','left',620)
  label('発見図鑑',45,116,58,'#fff9ea')
  label(found.length+' / '+total,w-48,86,60,'#fff4c8','right')
  box(w-290,142,240,12,'#ffffff47',6)
  box(w-290,142,Math.max(10,240*found.length/total),12,'#f5c468',6)
  picks.forEach((entry,i)=>{
   const x=w/2+(i%3-(Math.min(3,picks.length-3*Math.floor(i/3))-1)/2)*334,y=195+Math.floor(i/3)*312
   box(x-156,y+5,312,290,'#0c362d',23)
   box(x-156,y,312,290,'#fff6df',23)
   label('No. '+num(entry),x-133,y+29,19,'#91653b')
   label(entry.count+' 回',x+133,y+29,19,'#356352','right')
   ctx.fillStyle='#69563623';ctx.beginPath();ctx.ellipse(x,y+207,82,12,0,0,Math.PI*2);ctx.fill()
   const picture=photos[i]
   if(picture)ctx.drawImage(picture,x-88,y+38,176,176)
   else label(num(entry),x,y+126,78,'#427468','center')
   label(Salvage.names[entry.type],x,y+252,25,'#214f40','center',271)
  })
  label('見つけた回数の少ない品から',w/2,h-30,19,'#c1dfca','center')
  return new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 }
}
