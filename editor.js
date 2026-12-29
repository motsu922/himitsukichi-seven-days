function startEditor(openCraft=false){
 if(!world){notice('配置の編集にはWebGLが必要です。');return}
 closeMenu()
 let plan=Layout.initial(s),index=0,tab='placed',flat=true,inside=false,snap=true,drag=null,undo=[],redo=[]
 const {catalog,options,absolute,dimensions,check}=Layout
 const drawIcon=(path,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
 const graphics={
  tank:paths.drop,custom:paths.hammer,
  shelter:'M2 20 14 3M22 20 10 3M4 20h16M8 20l4-7 4 7',
  logs:paths.wood,stump:'M4 7v12q8 4 16 0V7M4 7c0-6 16-6 16 0S4 13 4 7ZM9 14v4m7-5v3',
  fire:paths.fire,stove:paths.cook,bed:'M3 21V5M3 17h18v4m0-4v-5q0-2-3-2h-7v7M5 14h3v-3H5Z',
  deck:'M2 12 12 5l10 7-10 7ZM2 16l10 6 10-6M6 10l9 6M10 7l9 6',
  roof:'M2 10 12 3l10 7H2ZM4 10v11m16-11v11',
  wall:'M3 5h18v14H3ZM3 10h18M3 15h18M7 5v5m9 0v5m-6 0v4',
  table:'M2 7h20v4H2ZM5 11v9m14-9v9M9 11v6m6-6v6',
  bench:'M4 4h16v5H4ZM2 13h20v3H2ZM6 9v4m12-4v4M5 16v4m14-4v4',
  chest:'M3 9V6q0-2 3-2h12q3 0 3 2v3M3 10h18v10H3ZM10 10v4h4v-4',
  plant:'M6 13h12l-2 8H8ZM12 13V8M12 11Q3 11 3 4q8 0 9 7Zm0-2q0-7 9-7 0 7-9 7Z',
  light:'M10 4a2 2 0 014 0M6 8h12l-3-3H9ZM8 8l-2 10h12L16 8M5 21h14M12 12v3',
  trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  copy:'M8 8h13v13H8ZM4 16H3V3h13v1',
  undo:'M3 10h11q7 0 7 8M9 4l-6 6 6 6',
  redo:'M21 10H10q-7 0-7 8M15 4l6 6-6 6',
  flat:'M3 3h18v18H3ZM3 12h18M12 3v18',
  cube:'M12 2 2 7v10l10 5 10-5V7ZM2 7l10 5 10-5m-10 5v10',
  move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
  turn:'M20 5v6h-6M20 11a8 8 0 10-2 7'
 }
 const pict=(k,size)=>drawIcon(graphics[k]||paths[k],size)
 const button=(id,text,img='',title=text)=>`<button data-edit="${id}" aria-label="${title}" title="${title}">${img?pict(img):''}${text}</button>`
 const root=document.createElement('div')
 root.id='designer'
 root.innerHTML=`
 <section id="palette" class="paper">
  <h2>${pict('flat',24)}レイアウト</h2>
  <div class="tabset">${button('placed','配置済み')}${button('add','＋ パーツ追加')}</div>
  <button id="newCraft" data-edit="craft">${icon('hammer')} 家具を作る</button><div id="stocks"></div><div id="pieces"></div>
  <div class="paletteFoot"><p>ドラッグで移動、空いた場所をタップしても配置できます。</p><p>パーツ1つに木材1本。撤去すると材料が戻ります。</p></div>
 </section>
 <section class="drawing">
  <div id="editHead">
   <div class="tabset">${button('plan','平面','flat')}${button('preview','3D確認','cube')}</div>
   <div class="finish">${button('cancel','戻る')}${button('save','配置を保存','check')}</div>
  </div>
  <div id="plotRegion">
   <div id="plot" aria-label="10メートル四方の配置エリア">${s.site?.loft?'<div class="loftTag">岩上ロフト</div>':''}<div id="outline"></div></div>
   <div id="editHint" role="status"></div>
  </div>
  <div id="editBar" class="paper">
   <div id="selection"></div>
   <div class="editRow">${button('edit','編集','hammer')}${button('turn','回転','turn','90度回転（R）')}${button('copy','','copy','複製')}${button('remove','','trash','撤去')}</div>
   <div class="editRow">${button('undo','','undo','元に戻す')}${button('redo','','redo','やり直す')}${button('reset','初期配置')}</div>
  </div>
  <div class="editFlags">${button('inside','屋根を隠す')}${button('snap','25cm刻み')}</div>
 </section>`
 document.body.append(root)
 document.body.classList.add('editing')
 const el=id=>root.querySelector('#'+id),control=id=>root.querySelector('[data-edit="'+id+'"]')
 const plot=el('plot'),hint=el('editHint')
 const events=new AbortController(),listen=(obj,event,cb)=>obj.addEventListener(event,cb,{signal:events.signal})
 const snapshot=()=>({plan:plan.map(p=>({...p})),index})
 function record(before){
  if(JSON.stringify(before.plan)===JSON.stringify(plan))return
  undo.push(before);if(undo.length>60)undo.shift();redo=[]
 }
 let timer
 function feedback(text='',bad=false,stay=false){
  clearTimeout(timer);hint.textContent=text;hint.classList.toggle('bad',bad)
  if(!stay&&text)timer=setTimeout(()=>feedback(),2500)
 }
 function refresh(rebuild=true){
  const p=plan[index]||{},adding=tab==='add'
  const left=Layout.stock(s,plan)
  el('stocks').textContent='木材 '+left.wood+' 本　 石材 '+left.stone+' 個'
  control('turn').disabled=!p.type
  control('edit').hidden=p.type!=='custom'
  if(p.type==='bed'&&flat)inside=true
  if(p.type==='roof')inside=false
  control('add').setAttribute('aria-pressed',adding)
  control('placed').setAttribute('aria-pressed',!adding)
  control('inside').setAttribute('aria-pressed',inside)
  control('snap').setAttribute('aria-pressed',snap)
  control('snap').textContent=snap?'25cm刻み':'5cm刻み'
  control('plan').setAttribute('aria-pressed',flat)
  control('preview').setAttribute('aria-pressed',!flat)
  control('undo').disabled=!undo.length;control('redo').disabled=!redo.length
  control('remove').disabled=!options.includes(p.type);control('copy').disabled=control('remove').disabled||!!p.blocks?.some(c=>c[3])
  control('copy').title=p.blocks?.some(c=>c[3])?'一点ものの自然石は複製できません':'複製'
  root.classList.toggle('preview',!flat)
  const list=el('pieces'),scroll=list.scrollTop
  list.innerHTML=(adding?options.filter(t=>t!=='custom'):plan.map(q=>q.type)).map((type,i)=>{
   const [name,w,d]=type==='custom'?[Craft.safe(plan[i].title),...dimensions(plan[i])]:catalog[type]
   const detail=type==='custom'?Game.roles[plan[i].role][0]+' ・ ':''
   return `<button data-edit="choose" data-i="${i}" aria-pressed="${!adding&&index===i}"><i>${pict(type,22)}</i><span>${name}<small>${detail}${w} × ${d} m</small></span>${adding?'<strong>＋</strong>':i===index?icon('check',18):''}</button>`
  }).join('')
  if(!adding&&!plan.length)list.innerHTML='<p>まだ更地です。「＋ パーツ追加」で最初の床や壁を置けます。</p>'
  list.scrollTop=scroll
  if(flat)world.editView(plan,true,inside,rebuild)
  else world.set(area,s,plan)
  mark()
 }
 function mark(err=''){
  el('outline').hidden=!plan[index]
  if(!plan[index]){el('selection').textContent='更地';return}
  const p=absolute(plan,plan[index]),[w,d]=dimensions(p)
  const box=el('outline')
  box.style.cssText='left:'+((p.x-w/2+5)*10)+'%;top:'+((p.z-d/2+5)*10)+'%;width:'+w*10+'%;height:'+d*10+'%'
  box.classList.toggle('invalid',!!err)
  box.innerHTML=pict('move',18)
  el('selection').innerHTML='<b>'+Craft.safe(Layout.label(p))+'</b><small>'+w+' × '+d+' m　'+p.r*90+'°'+(Layout.base(s.site,p)>=2?' ・ ロフト':'')+'</small>'
 }
 function switchView(next){
  flat=next;refresh()
  if(!flat){world.overview();feedback('ドラッグで見回す ・ ホイールでズーム')}
 }
 function change(fn,rebuild=true){
  const before=snapshot()
  fn()
  const err=plan[index]&&check(plan,plan[index])
  if(err){plan=before.plan;index=before.index;feedback(err,true);return}
  record(before);refresh(rebuild)
 }
 function add(type,rotation=0,data={}){
  const p=Layout.free(plan,type,rotation,data)
  if(!p)return feedback('配置できる空きスペースがありません',true)
  const stock=Layout.stock(s,[...plan,p]);if(stock.wood<0||stock.stone<0)return feedback('材料が足りません。木材を集めましょう',true)
  change(()=>{plan.push(p);index=plan.length-1})
  feedback(Layout.label(p)+'を追加しました')
 }
 function finish(commit){
  if(commit){Object.assign(s,Layout.stock(s,plan));s.layout=plan;save()}
  events.abort();clearTimeout(timer);observer.disconnect()
  root.remove();document.body.classList.remove('editing')
  hud()
  if(s.layout)world.overview()
  else world.reset()
  if(commit)notice('配置を保存しました')
 }
 function command(id,i){
  if(drag||control(id)?.disabled)return
  feedback()
  const p=plan[index]
  switch(id){
   case 'save':finish(true);break
   case 'cancel':finish(false);break
   case 'plan':switchView(true);break
   case 'preview':switchView(false);break
   case 'add':case 'placed':tab=id;refresh(false);el('pieces').scrollTop=0;break
   case 'choose':
    if(tab==='add')add(options[i])
    else {index=i;if(!flat)flat=true;refresh()}
    break
   case 'craft':case 'edit':{
    const old=id==='edit'?p:null,others=plan.filter(t=>t!==old)
    Craft.open(Layout.stock(s,others),old,data=>{
     let item=old?{...old,...data}:null
     if(!item||check(others,item))item=Layout.free(others,'custom',old?.r||0,data)
     if(!item)return '空きがありません。先に配置を調整してください。'
     change(()=>{
      if(old)plan[index]=item
      else {plan.push(item);index=plan.length-1}
      tab='placed';inside=false
     })
     el('pieces').scrollTop=el('pieces').scrollHeight
     feedback(Game.roles[data.role][0]+'として配置。保存すると効果が反映されます。')
    })
    break
   }
   case 'copy':add(p.type,p.r,p);break
   case 'turn':change(()=>p.r=(p.r+1)%4,false);break
   case 'remove':change(()=>{plan.splice(index,1);index=Math.max(0,Math.min(index,plan.length-1))});break
   case 'inside':inside=!inside;if(!inside&&p?.type==='bed'||inside&&p?.type==='roof')index=0;refresh();break
   case 'snap':snap=!snap;refresh(false);break
   case 'undo':case 'redo':{
    const [from,to]=id==='undo'?[undo,redo]:[redo,undo]
    if(from.length){to.push(snapshot());({plan,index}=from.pop());refresh()}
    break
   }
   case 'reset':change(()=>{plan=Layout.initial(s,false);index=0;inside=false});feedback('初期配置に戻しました。元に戻す操作もできます。');break
  }
 }
 listen(root,'click',e=>{
  const b=e.target.closest('[data-edit]');if(b&&!b.disabled)command(b.dataset.edit,+b.dataset.i)
 })
 function point(e){
  const r=plot.getBoundingClientRect()
  return [(e.clientX-r.left)*10/r.width-5,(e.clientY-r.top)*10/r.height-5]
 }
 function move(x,z){
  const item=plan[index],home=plan[0],n=snap?4:20
  if(item.type==='bed'){
   item.detached=home.type!=='shelter'||Math.abs(x-home.x)>2.1||Math.abs(z-home.z)>2.1
   if(!item.detached)[x,z]=Layout.rotate(x-home.x,z-home.z,-home.r)
  }
  item.x=Math.round(x*n)/n;item.z=Math.round(z*n)/n
 }
 listen(plot,'pointerdown',e=>{
  if(!plan.length||drag||e.button!==0)return
  const [x,z]=point(e)
  const hits=plan.map((p,i)=>({p:absolute(plan,p),i})).filter(({p})=>{
    if(inside&&p.type==='roof'||!inside&&p.type==='bed'&&!p.detached)return false
    const [w,d]=dimensions(p)
    return Math.abs(p.x-x)<=w/2+.045&&Math.abs(p.z-z)<=d/2+.045
  })
  const priority=({p,i})=>index===i?4:p.type==='deck'?0:p.type==='roof'?1:2
  hits.sort((a,b)=>priority(b)-priority(a))
  if(hits.length)index=hits[0].i
  const p=absolute(plan,plan[index])
  drag={pointer:e.pointerId,before:snapshot(),x:hits.length?x-p.x:0,z:hits.length?z-p.z:0,sx:e.clientX,sy:e.clientY,empty:!hits.length}
  plot.setPointerCapture(e.pointerId);refresh(false);feedback()
  if(drag.empty)update(e)
 })
 function update(e){
  if(!drag||drag.pointer!==e.pointerId)return
  if(!drag.empty&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<3)return
  const [x,z]=point(e)
  move(x-drag.x,z-drag.z)
  const err=plan[index]&&check(plan,plan[index]);mark(err)
  feedback(err,!!err,true)
  world.editView(plan,true,inside,false)
 }
 listen(plot,'pointermove',update)
 function drop(e){
  if(!drag||drag.pointer!==e.pointerId)return
  const err=plan[index]&&check(plan,plan[index])
  if(e.type!=='pointerup'||err){
   plan=drag.before.plan
   feedback(err,true)
  }else{record(drag.before);feedback()}
  drag=null;refresh(false)
 }
 listen(plot,'pointerup',drop);listen(plot,'pointercancel',drop);listen(plot,'lostpointercapture',drop)
 listen(document,'keydown',e=>{
  if(drag||document.getElementById('craft'))return
  const id=({r:'turn',Delete:'remove',Escape:'cancel',z:'undo',y:'redo'})[e.key]
  if(id&&(!['z','y'].includes(e.key)||e.ctrlKey||e.metaKey)){e.preventDefault();command(id);return}
  const vec=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]})[e.key]
  if(flat&&vec&&plan.length){
   e.preventDefault();const p=absolute(plan,plan[index])
   change(()=>move(p.x+vec[0]*(snap?.25:.05),p.z+vec[1]*(snap?.25:.05)),false)
  }
 })
 const observer=new ResizeObserver(()=>{if(flat)world.resize()})
 observer.observe(plot)
 refresh()
 if(openCraft)command('craft')
}
