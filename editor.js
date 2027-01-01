// Compute the end state once. Each piece joins the camp when its own
// assembly ends, so a half-built item cannot mildew at dawn or supply a bed.
function advanceAssembly(state,work){
 if(!work.total)return
 const order=state.layout
 const pending=new Set(work.pieces)
 state.layout=order.filter(p=>!pending.has(p))
 state.lastSnack=null
 state.lastFind=null
 for(const [i,p] of work.pieces.entries()){
  if(!Layout.workOn(state,p))throw Error('作業済みの家具')
  if(!p.joinery&&typeof CampScore!=='undefined')CampScore.record(state,state.turn,'assembly')
  CampClock.advance(state,work.minutes[i])
  state.layout.push(p)
  // Start counting wet periods as soon as the pail is in place.
  if(p.type==='bucket')RainBucket.collect(state)
 }
 const complete=new Set(state.layout)
 state.layout=order.filter(p=>complete.has(p))
 const open=work.pieces.filter(p=>p.joinery),first=open[0]
 const msg=first?Layout.label(first)+'　'+first.joinery.done+'/'+first.joinery.days+(open.length>1?' ほか'+(open.length-1)+'点':'')+' ・ 続きは明日':work.pieces.length===1?Layout.label(work.pieces[0])+'が完成':'家具を'+work.pieces.length+'点組み立てた'
 state.log.unshift(msg+' ・ '+Game.durationText(work.total))
 state.log.length=Math.min(60,state.log.length)
}

function resumeFurniture(index){
 if(!s||s.end||Journey.current||Planner.running)return
 const state=structuredClone(s),piece=state.layout?.[index]
 if(!piece?.joinery)return
 const work=Layout.projectInfo(state,piece)
 if(!work.available)return notice('今日は作業済み。続きは明日')
 const error=Game.healthReason(state,'layout',0)
 if(error)return notice(error)
 const minutes=[work.minutes],pieces=[piece]
 Game.siteWork(state,'layout')
 advanceAssembly(state,{pieces,minutes,total:work.minutes})
 FirstCamp.note(state,'layout')
 BuildGoal.built(state,s.layout)
 const target={piece,pieces,minutes,mode:'assemble',step:work.stage}
 // Show that day's result at the last hammer stroke. The saved "before"
 // snapshot then reconstructs the same model when a journey is re-opened.
 s={...s,layout:structuredClone(s.layout)}
 s.layout[index]=structuredClone(piece)
 hud()
 commitAction('maintain',0,state,false,target)
}

// An upgrade confirmed together with a layout starts after the last piece.
// The saved journey contains only the confirmed operation, never a second bill.
function finishAssemblyUpgrade([op,i]){
 if(s.end||!['build','ladder','toggleTent'].includes(op))return
 const next=structuredClone(s)
 if(op==='toggleTent'){
  const error=Layout.toggleTent(next)
  if(error)return notice(error)
  const previous=Game.hasTent(s)?s:null
  s=next;commitTentWork(previous)
 }else if(Game.act(next,op,i))commitAction(op,i,next)
 else notice(Game.healthReason(s,op,i)||'補強に必要な資材と時間帯を確認しよう')
}
// Two ways in, one plan underneath. 作る arrives with an item from the maker and
// only shows how to place it. 並べ替え shows what already stands in the camp.
// setup: item (a type, 'kit:…', 'craft' or 'lesson') or index (a placed piece).
// at: where that piece should go first, when the caller already knows a good spot.
function startEditor(setup={}){
 if(!world){notice('配置の編集にはWebGLが必要です。');return}
 closeMenu()
 const {item:firstItem='',index:selectedIndex=-1,at:firstSpot=null}=setup
 const making=!!firstItem,{pict,thumbnail}=BuildArt
 const restoreCamera=world.rememberCamera()
 let plan=Layout.initial(s),index=plan[selectedIndex]?selectedIndex:-1,flat=true,inside=false,snap=true,drag=null,undo=[],redo=[]
 let lastItem='',leaving=false
 const initialPlan=JSON.stringify(plan)
 const diningLesson=firstItem==='lesson'
 const workRisk=Game.injuryRisk(s,'layout',0),restriction=Game.healthReason(s,'layout',0)
 const {catalog,options,absolute,dimensions,radius,size}=Layout
 const check=(a,p)=>Layout.check(a,p,s.site)
 const spa=Layout.spa,spaUse=MakeMenu.uses
 const shortName={hammock:'ハンモック',vineChair:'蔦編みチェア'}
 const goal=type=>type==='sauna'||type==='coldBath'
 const supply=(k,...args)=>Pictos.amount(k==='wood'?'lumber':k,...args)
 const materials=['wood','stone',...Layout.components]
 function costMarks(type,wood,left){
  const spec={...spa[type],wood}
  return materials.filter(k=>spec[k]).map(k=>supply(k,spec[k],left&&left[k]<spec[k])).join('')
 }
 const canopy=type=>type==='roof'||type==='tarp'||type==='cottage'
 const facing=r=>['↓','←','↑','→'][r]
 const seats=['bench','stool','campChair','armchair'],furniture=MakeMenu.furniture
 const footprint=(type,w,d)=>type==='roundTable'||type==='stool'?'直径 '+w+' m':w+' × '+d+' m'
 function heightLabel(type){
  const h=Game.furnitureHeight?.[type]
  return h?(seats.includes(type)?'座面':'高さ')+Math.round(h*100)+' cm':''
 }
 const devices=Layout.recovered||['tv','microwave','radio']
 const finds=devices.filter(t=>options.includes(t)&&(s.salvage?.[t]>0||plan.some(p=>p.type===t)))
 function stockError(left){
  const missing=materials.filter(k=>left[k]<0)
  if(missing.length)return Object.fromEntries(missing.map(k=>[k+'Needed',-left[k]]))
  return devices.some(t=>left.salvage?.[t]<0)?'手持ちの数まで配置できます':''
 }
 const button=(id,text,img='',title=text)=>`<button data-edit="${id}" aria-label="${title}" title="${title}">${img?pict(img):''}${text}</button>`
 const paints=[
  ['paintOriginal','','元の色に戻す',true],
  ['paintBlack','black','黒',s.collection?.sprayBlack>0],
  ['paintWhite','white','白',s.collection?.sprayWhite>0]
 ]
 const root=document.createElement('div')
 root.id='designer';root.className='workshop'
 root.classList.add(making?'making':'arranging')
 const tool=(id,text,img,title)=>button(id,'<span>'+text+'</span>',img,title)
 root.innerHTML=`
 <aside class="buildShelf">
  <div class="buildBrand"><b>${making?'置く場所を選ぶ':'並べ替え'}</b><div id="stocks"></div></div>
  <div id="buildSelection"></div>
  <div id="paintOptions" role="group" aria-label="家具の色" hidden>${paints.map(([id,color,name,owned])=>
   button(id,'',!owned?'lock':color?'check':'undo',!owned?'スプレー'+name+'の発見で解放':color?name+'く塗る':name)
  ).join('')}</div>
  <div class="buildActions">
   ${tool('turn','回す','turn','90度回転（R）')}${tool('copy','もう1つ置く','copy','同じ物をもう1つ置く（C）')}${tool('endBrush','置いた物を動かす','move','置くのをやめて、置いた物を選ぶ（Esc）')}${tool('edit','形を直す','custom','家具を編集')}${tool('remove','片付ける','pack','撤去して材料を回収（Delete）')}
  </div>
  <div id="buildItems"></div>
  ${making?'':'<div id="pileToggles" role="group" aria-label="在庫の山"><small>在庫の山</small><button type="button" data-pile="wood">木材</button><button type="button" data-pile="stones">石</button></div>'}
  <div class="buildFinish">
   ${making?tool('more','別の物も作る','hammer','置いた物を残したまま、作る物の一覧を開く'):''}
   ${button('save','<span><b></b><small></small></span>',making?'hammer':'check','配置を保存')}
  </div>
  <div id="leaveAsk" role="alertdialog" aria-label="変更を取り消す" hidden>
   <b>${making?'作らずに戻りますか？':'元の配置に戻しますか？'}</b><p>${making?'置いた物は消えます。材料と時間は使いません。':'動かした物は元の場所に戻ります。材料と時間は使いません。'}</p>
   <div>${button('stay','続ける')}${button('leave',making?'作らずに戻る':'元に戻して閉じる')}</div>
  </div>
 </aside>
 <section class="buildCanvas">
  <div class="buildHeader">
   <div class="buildTools">${tool('cancel','やめる','x','やめて戻る')}</div>
   <div class="buildTools">${button('plan','平面')}${button('preview','3D')}</div>
  </div>
  <div class="buildStage">
   <div id="plot" aria-label="${size}メートル四方の配置エリア" style="--metre:${100/size}%">${s.site?.loft?'<div class="loftTag">岩上ロフト</div>':''}<div id="buildMarks"></div><span>${size} m</span></div>
   <div id="editHint" role="status"></div>
  </div>
  <div class="buildSub">
   <div class="buildTools">${tool('undo','戻す','undo','元に戻す（Ctrl + Z）')}${tool('redo','やり直す','redo','やり直す（Ctrl + Y）')}</div>
   <div class="buildTools">${!making&&CarePanel.available(s)?tool('care',CarePanel.caption(s),'hammer','木製家具の手入れ・作り直し'):''}${making?'':tool('reset','最初の形','reset','家具と床や壁をすべて片付け、最初の配置に戻す')}${tool('inside','屋根','off','屋根を隠す')}${tool('snap','25 cm','flat','グリッド間隔を切り替え')}</div>
  </div>
 </section>`
 document.body.append(root)
 // Show or hide the camp's stock piles. Takes effect at once and keeps the
 // stock; it is not part of the layout being edited (Dec 31, user's ask).
 for(const b of root.querySelectorAll('#pileToggles [data-pile]')){
  const kind=b.dataset.pile,mark=()=>b.setAttribute('aria-pressed',String(!s.hidePiles?.[kind]))
  mark()
  b.title=(kind==='wood'?'木材':'石')+'の山を見せる・見えなくする'
  b.onclick=e=>{
   e.stopPropagation()
   const hidden=!s.hidePiles?.[kind]
   s.hidePiles={...s.hidePiles,[kind]:hidden}
   mark();save();hud();world?.piles?.()
  }
 }
 document.body.classList.add('editing')
 const el=id=>root.querySelector('#'+id),control=id=>root.querySelector('[data-edit="'+id+'"]')
 const plot=el('plot'),hint=el('editHint'),list=el('buildItems'),view=world.buildView
 // Draw the actual mesh once when its card enters the shelf. The SVG stays
 // visible until then, or if this browser cannot render the miniature.
 const images=new Map()
 function reveal(node){
  if(!node.isConnected)return
  const type=node.dataset.find||node.dataset.furniture
  if(!images.has(type)){
   try{images.set(type,world.thumbnail?.(type))}catch{images.set(type,null)}
  }
  const src=images.get(type)
  if(!src)return
  const img=new Image();img.alt='';img.className='model';img.draggable=false;img.src=src
  node.replaceChildren(img)
 }
 const galleryObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   galleryObserver.unobserve(entry.target)
   reveal(entry.target)
  }
 },{root:list,rootMargin:'24px'}):null
 const events=new AbortController(),listen=(obj,event,cb,capture=false)=>obj.addEventListener(event,cb,{signal:events.signal,capture})
 const snapshot=()=>({plan:plan.map(p=>({...p})),index})
 const tileBrush=type=>type==='deck'||type==='wall'||type==='roof'
 const safe=Craft.safe
 const price=items=>items.reduce((sum,p)=>sum+Layout.woodFor(p,s),0)
 const kits=Object.fromEntries(['room','cottage',...RoomKits.catalog.map(k=>k.id)].map(id=>{
  const parts=MakeMenu.parts('kit:'+id),known=RoomKits.catalog.find(k=>k.id===id)
  return [id,{id,name:MakeMenu.title('kit:'+id),description:known?.description||'4〜14 mでドラッグ。回転で玄関の向きを変更',cost:price(parts),minutes:parts.reduce((sum,p)=>sum+Layout.assemblyMinutes(p),0)}]
 }))
 kits.room.description='なぞった広さで部屋ができます'
 const kitParts=(p,at=[0,0],end=at)=>p.kit==='room'?RoomKits.rectangle(at,end,p.r,p.cottage):RoomKits.build(p.kit,round(end[0]),round(end[1]),p.r)
 const slot=p=>kits[p.cottage?'cottage':p.kit]
 let kitCenter=null
 let brush=null,pending=null,timer,rendered=null,cardDrag=null
 const selectedPart=()=>plan[index]&&absolute(plan,plan[index])
 const pocket=matchMedia('(max-width:760px), (max-height:580px) and (max-width:1050px), (pointer:coarse) and (max-width:1049px)').matches
 const touch=pocket?PlanTouch({root,plot,size,button,listen,flat:()=>flat,selected:selectedPart,
  align:()=>world.alignPlan(),resetDrag(){if(drag||pending){drag=null;refresh();feedback()}}}):null
 let coarse=!!touch
 const directions={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}
 function record(before){
  if(JSON.stringify(before.plan)===JSON.stringify(plan))return
  undo.push(before);if(undo.length>60)undo.shift();redo=[]
 }
 function feedback(text='',bad=false,stay=false){
  clearTimeout(timer)
  if(text&&typeof text==='object')hint.innerHTML='あと '+materials.map(k=>text[k+'Needed']>0?supply(k,text[k+'Needed']):'').join('')+' 必要です'
  else hint.textContent=text
  hint.classList.toggle('bad',bad)
  if(!stay&&text)timer=setTimeout(()=>feedback(),2450)
 }
 function showStock(left,type){
  const timberInfo='丸太1本を板材1束に。加工ロス35% ・ DIYで'+Skills.saving(s)+'%節約'
  el('stocks').innerHTML=materials.filter(k=>k==='wood'||k==='stone'||spa[type]?.[k]||k==='iron'&&left.iron<0).map(k=>
   `<span ${k==='wood'?'title="'+timberInfo+'"':''} class="${left[k]<0?'short':''}">${supply(k,left[k])}</span>`
  ).join('')
 }
 // Not built yet: taking it away again costs nothing and returns nothing.
 const fresh=p=>Layout.assembly(s,plan).pieces.includes(p)
 function updateScene(rebuild=false){
  const parts=pending?.parts||plan
  const indices=pending?.ids||(brush||!plan[index]?[]:[index])
  const err=pending?.error
  const left=Layout.stock(s,parts)
  const schedule=Layout.assembly(s,parts)
  const saveButton=control('save'),altered=JSON.stringify(plan)!==initialPlan
  const days=Math.max(1,...schedule.pieces.map(p=>Layout.assemblyDays(p,s)))
  const elapsed=(days>1?'初日 ':'')+Game.durationText(schedule.total),risk=workRisk?' ・ ケガ '+workRisk+'%':''
  saveButton.querySelector('b').textContent=making||schedule.total?schedule.pieces.length>1?'まとめて作る':'ここに作る':'この配置に決める'
  saveButton.querySelector('small').textContent=schedule.total?elapsed+risk:altered&&risk?risk.slice(3):''
  saveButton.disabled=making&&!altered
  saveButton.title=saveButton.querySelector('b').textContent+(schedule.total?' ・ '+elapsed+risk:'')
  root.classList.toggle('holding',!!plan[index]&&!brush)
  saveButton.setAttribute('aria-label',saveButton.title)
  showStock(left,indices.length?parts[indices.at(-1)].type:brush?.type)
  const selected=indices.length?absolute(parts,parts[indices.at(-1)]):brush
  let label=making?'置いた物をタップして選ぶ':'物をタップして選び、指で動かす',detail=flat?'':'空き地をドラッグで回転'
  if(touch&&flat&&!selected&&!brush)detail='空き地で移動 ・ 2本指で拡大'
  if(brush?.kit){
   const kit=slot(brush),isRoom=brush.kit==='room'
   const proposed=pending?indices.map(i=>parts[i]):[]
   const wood=proposed.length?price(proposed):kit.cost
   const roomSize=pending?.size||(brush.cottage?'4〜14 m':'')
   label=kit.name+(roomSize?'　'+roomSize:'')+' <em>'+brush.r*90+'°</em>'
   detail=supply('wood',wood)+(isRoom?(proposed.length?'':'〜　広さをなぞる')+(brush.cottage?'　玄関 ':'　入口 ')+facing(brush.r):'　'+(proposed.length||kitParts(brush).length)+' 点　地図をタップ')
  }else if(selected){
   const [w,d]=dimensions(selected),count=indices.length||1
   label=safe(Layout.label(selected))
   const onRock=indices.length&&Layout.base(s.site,selected)>=2
   const sizeText=footprint(selected.type,w,d),height=heightLabel(selected.type)
   if(height)label+=' <em>'+height+'</em>'
   if(selected.type==='fire')label+=' <em>'+(Layout.sheltered(parts,selected,s.pieces)||s.site?.cave?'雨の日も使える':'雨の日は使えない')+'</em>'
   detail=`${sizeText}　${selected.r*90}°${onRock?' ・ ロフト':''}`
   if(spa[selected.type]){
    label=(shortName[selected.type]||label)+' <em>'+spaUse[selected.type]+' '+facing(selected.r)+'</em>'
    detail=costMarks(selected.type,Layout.refund(selected,s))+'　'+sizeText
   }else if(selected.type==='cottage'){
    label+=' <em>玄関 '+facing(selected.r)+'</em>'
    const cost=selected.woodPaid??Layout.woodFor(selected,s)
    detail=sizeText+'　'+supply('wood',cost)
   }else if(devices.includes(selected.type)){
    const available=left.salvage[selected.type]
    const usable=typeof Appliances!=='undefined'&&Appliances.has(selected.type)
    detail=brush?'手持ち '+Math.max(0,available)+' 個　地図をタップ':usable?'基地でタップして使う':'片付けると手持ちに戻る'
   }else if(brush){
    const mode=tileBrush(brush.type)?'なぞると続けて置ける':'地図をタップ'
    const cost=Layout.woodFor(brush,s)*count
    const furnishing=furniture.includes(brush.type)
    if(!furnishing)label+=` <em>× ${count}</em>`
    detail=supply('wood',cost)+(furnishing||canopy(brush.type)?'　'+sizeText:'')+'　'+mode
   }else if(selected.folding){
    detail='片付けると、別の拠点に持ち運べます'
   }else if(selected.type==='farm'){
    detail=selected.crop?Farm.cropName(selected.crop)+' ・ 収穫後に撤去できます':'耕した畑 ・ 位置を変更できます'
   }else if(options.includes(selected.type)){
    const rocks=selected.blocks?.filter(c=>c[3]===1).length||0
    if(fresh(selected))detail=supply('wood',Layout.woodFor(selected,s))+(rocks?Pictos.amount('stone',rocks):'')+(Layout.ironIn(selected)?Pictos.amount('iron',Layout.ironIn(selected)):'')+'　'+sizeText
   }
  }
  if(!brush&&selected&&WoodCare.eligible(selected)){
   label=(WoodCare.mold(selected)?'カビ ・ ':'')+safe(Layout.label(selected))+' <em>耐久 '+(100-(selected.wear||0))+'</em>'
   if(WoodCare.covered({layout:parts,site:s.site},selected))label+=' <em>屋根の下</em>'
  }
  const itemTime=brush?.kit?slot(brush).minutes:selected&&Layout.assemblyMinutes(selected)
  if(itemTime&&(brush||schedule.pieces.includes(selected)))label+=' <em>組立 '+Game.durationText(itemTime)+'</em>'
  if(selected&&!brush&&!err){
   const theme=MakeMenu.seriesOf(selected.type)
   if(theme){
    const set=Game.furnitureSet(s,theme,parts)
    detail=set.name+' '+set.count+'/3　'+(set.value?set.label+'＋'+set.value:'ほかの種類を2m以内に')
   }else if(!fresh(selected))detail=Game.furnitureText(selected)||detail
  }
  if(selected?.joinery){
   const w=Layout.projectInfo(s,selected)
   label=safe(Layout.label(selected))+' <em>組立 '+w.done+'/'+w.days+'</em>'
   detail=w.available?'基地でタップして続きを組み立てる':'今日の作業は完了 ・ 続きは明日'
  }else if(selected&&itemTime&&(brush||schedule.pieces.includes(selected))&&Layout.assemblyDays(selected,s)>1){
   label+=' <em>× '+Layout.assemblyDays(selected,s)+'日</em>'
  }
  if(!selected&&schedule.total)detail='置いた物 '+schedule.pieces.length+'点'
  el('buildSelection').innerHTML=`<b>${label}</b><small>${detail}</small>`
  el('buildSelection').classList.toggle('short',!!err)
  const changed=!rendered||rendered.length!==parts.length||parts.some((p,i)=>{
   const q=rendered[i]
   return p.type!==q.type||p.blocks!==q.blocks||p.cw!==q.cw||p.cd!==q.cd||p.paint!==q.paint
  })
  world.editView(parts,flat,inside,rebuild||changed)
  rendered=parts.slice()
  if(flat){
   el('buildMarks').innerHTML=indices.map(i=>{
    const p=absolute(parts,parts[i]),[w,d]=dimensions(p)
    const entrance=p.type==='cottage'?`<b class="entrance" data-face="${p.r}">玄関 ${facing(p.r)}</b>`:''
    return `<div class="footprint ${err?'invalid':''}" style="left:${(p.x-w/2+radius)*100/size}%;top:${(p.z-d/2+radius)*100/size}%;width:${w*100/size}%;height:${d*100/size}%">${indices.length===1?pict(err?'x':brush?'check':'move',16):''}${entrance}</div>`
   }).join('')
  }else view.mark(parts,indices,!err)
  if(pending)feedback(err||'',!!err,true)
 }
 function guideDining(left){
  const roles=new Set(plan.map(Game.furnitureRole))
  control('save').classList.toggle('lessonReady',roles.has('chair')&&roles.has('desk')&&!stockError(left))
 }
 function refresh(rebuild=false){
  pending=null
  const item=plan[index],p=brush||item
  root.classList.toggle('perspective',!flat)
  root.classList.toggle('placing',!!brush)
  const paintable=!brush&&Layout.paintable(item)
  el('paintOptions').hidden=!paintable||(making||touch)&&!paints.some(([,color,,owned])=>color&&owned)
  for(const [id,color,,owned] of paints){
   const swatch=control(id)
   swatch.disabled=!paintable||!owned
   swatch.setAttribute('aria-pressed',paintable&&(item.paint||'')===color)
  }
  const uniqueStone=item?.blocks?.some(c=>c[3]===1),single=spa[item?.type]?.unique,device=devices.includes(item?.type)
  const removable=item?.folding||options.includes(item?.type)&&!(item?.type==='farm'&&item.crop)
  const added=!!item&&!brush&&fresh(item),repeat=!brush&&!item&&lastItem&&!(spa[lastItem]?.unique&&plan.some(q=>q.type===lastItem))
  control('turn').hidden=!p
  control('edit').hidden=!!brush||p?.type!=='custom'
  // Walls, floors and roofs keep going until the player wants to move one.
  control('endBrush').hidden=!brush||making&&!undo.length
  control('endBrush').querySelector('span').textContent=making?'置いた物を動かす':'置くのをやめる'
  control('copy').hidden=!!brush||!item&&!repeat||!!item&&(!!item.folding||item.type==='farm'||!removable||!!uniqueStone||!!single||device)
  control('copy').querySelector('span').textContent=!item&&repeat&&(tileBrush(lastItem)||lastItem.startsWith('kit:'))?'続けて置く':'もう1つ置く'
  control('remove').hidden=!!brush||!item||!removable&&!(item.type==='farm'&&item.crop)
  control('remove').disabled=!removable
  const refund=!item||added||device||item.folding?null:Layout.refund(item,s)
  control('remove').querySelector('span').innerHTML=(added?'これを取り消す':'片付ける')+(refund?'<small>'+supply('wood','+'+refund)+'</small>':'')
  control('remove').title=added?'まだ作っていないので、材料は減りません（Delete）':item?.folding?'撤去してテントを収納（Delete）':device?'撤去して手持ちに戻す（Delete）':'撤去して材料を回収（Delete）'
  control('remove').setAttribute('aria-label',control('remove').title)
  root.querySelector('.buildActions').hidden=![...root.querySelectorAll('.buildActions button')].some(b=>!b.hidden)
  control('undo').disabled=!undo.length;control('redo').disabled=!redo.length
  const eye=control('inside')
  eye.title=inside?'屋根を表示':'屋根を隠す'
  eye.setAttribute('aria-label',eye.title)
  for(const [id,active] of Object.entries({plan:flat,preview:!flat,inside}))control(id).setAttribute('aria-pressed',active)
  control('snap').querySelector('span').textContent=coarse?'50 cm':snap?'25 cm':'5 cm'
  const scroll=[list.scrollLeft,list.scrollTop],left=Layout.stock(s,plan)
  // 並べ替え lists finds waiting in the bag first, then everything in the camp.
  if(!making){
   const card=(i,type,name,meta,on,found)=>`<button data-edit="choose" data-i="${i}" data-kind="${type}"${found?' data-stowed':''} title="${name}" aria-pressed="${on}"><i${devices.includes(type)?' data-find="'+type+'"':furniture.includes(type)?' data-furniture="'+type+'"':''}>${thumbnail(type)}</i><b>${name}</b><small>${meta}</small></button>`
   const stowed=devices.filter(type=>options.includes(type)&&left.salvage[type]>0)
   list.innerHTML=(stowed.length?'<span class="stripName">しまってある物</span>':'')+
    stowed.map(type=>card(options.indexOf(type),type,catalog[type][0],'<em>置く</em> × '+left.salvage[type],brush?.type===type,true)).join('')+
    (plan.length?'<span class="stripName">置いてある物</span>':'')+
    plan.map((p,i)=>{
     if(inStove(p))return ''
     const name=p.type==='custom'?safe(p.title):p.folding?'テント':catalog[p.type]?.[0]||safe(Layout.label(p))
     return card(i,p.type,name,p.type==='custom'?Game.roles[p.role][0]:footprint(p.type,...dimensions(p).map(n=>Math.round(n*10)/10)),index===i,false)
    }).join('')
  }
  if(!making&&!list.childElementCount)list.innerHTML='<div class="buildEmpty">まだ何も置いていません</div>'
  if(diningLesson)guideDining(left)
  list.scrollTo(...scroll)
  galleryObserver?.disconnect()
  for(const card of list.querySelectorAll('[data-find],[data-furniture]')){
   if(!galleryObserver||images.has(card.dataset.find||card.dataset.furniture))reveal(card)
   else galleryObserver.observe(card)
  }
  updateScene(rebuild)
 }
 // The fire inside the covered stove is moved with it, never on its own.
 const inStove=p=>p?.type==='fire'&&Layout.stoveHere(plan)
 function select(i){
  if(inStove(plan[i]))i=plan.findIndex(p=>p.type==='fireStove')
  index=i;brush=null
  const p=plan[i]
  if(canopy(p?.type))inside=false
  else if(p&&(p.type==='bed'||Layout.cabinAt(plan,p.x,p.z)))inside=true
 }
 function armKit(id,r=0){
  const kit=kits[id],asCottage=id==='cottage'
  kitCenter=null
  touch?.lens('fit')
  index=-1;brush={kit:asCottage?'room':id,r,cottage:asCottage};lastItem='kit:'+id
  inside=!asCottage&&id!=='tarpDining';refresh()
  const shortage=kit.cost-Layout.stock(s,plan).wood
  if(shortage>0)feedback({woodNeeded:shortage},true)
  else feedback(id==='room'||asCottage?'広さを指でなぞる':'地図をタップして置く',false,true)
  return true
 }
 function rotateBrush(){
  if(!brush)return
  const item=pending?.parts[pending?.ids?.[0]]
  brush.r=(brush.r+1)%4
  const pair=brush.kit&&pending?kitCenter:null
  refresh()
  if(pair)preview(stroke(...pair),true)
  else if(!brush.kit&&item)preview(stroke([item.x,item.z],[item.x,item.z]),true)
 }
 function arm(p){
  if(p.type==='farm')return
  const stock=Layout.stock(s,plan)
  if(spa[p.type]){
   const spec=spa[p.type]
   if(spec.unique&&plan.some(q=>q.type===p.type))return false
   const error=stockError(Layout.stock(s,[...plan,p]))
   if(error){feedback(error,true);return false}
   if(spec.stone)p={...p,stoneIds:stock.stones.slice(0,spec.stone)}
  }
  if(devices.includes(p.type)&&!(stock.salvage[p.type]>0))return false
  const missing=devices.includes(p.type)?0:Layout.woodFor({...p,woodPaid:undefined},s)-stock.wood
  if(missing>0){feedback({woodNeeded:missing},true);return false}
  brush={...p}
  delete brush.woodPaid
  delete brush.wear
  delete brush.mended
  if(canopy(brush.type))inside=false
  else if((furniture.includes(p.type)||devices.includes(p.type))&&plan.some(q=>q.type==='cottage'))inside=true
  index=-1;refresh()
  if(tileBrush(brush.type)){touch?.lens('fit');feedback('地図を指でなぞって置く',false,true)}
  return true
 }
 // Something chosen in the maker or taken from the bag. Single pieces start
 // on a free spot, ready to be dragged. Walls, floors and rooms are drawn.
 function bring(item,at=null){
  root.scrollIntoView?.()
  if(item==='craft')return command('craft')
  if(item==='lesson'){
   const {pieces}=Layout.diningLesson(s,plan)
   if(!pieces.length)return feedback('空きがありません',true)
   // Same collision, budget and single-step undo as a hand-placed room kit.
   brush=null;preview(pieces,true);commit()
   return feedback('指でずらせます',false,true)
  }
  if(item.startsWith('kit:'))return armKit(item.slice(4))
  if(!arm({type:item,r:0}))return
  if(!devices.includes(item))lastItem=item
  // The covered stove goes up around the fire that is there.
  if(item==='fireStove')at??=plan.find(p=>p.type==='fire')
  if(tileBrush(item)&&!at)return
  const chosen=at&&{...brush,x:at.x,z:at.z,r:at.r||0}
  const spot=chosen&&!check([...plan,chosen],chosen)?chosen:Layout.free(plan,item,0,brush,s.site)
  if(!spot)return feedback('空きがありません。先に配置を調整してください。',true)
  preview([spot],true);commit()
  if(at){brush=null;select(plan.length-1);refresh();touch?.focus(selectedPart())}
  if(plan[index]?.type===item)feedback(at&&item!=='fireStove'&&keepsFire()?'この下の焚き火は、雨の日も使えます':'指でずらせます',false,true)
 }
 const keepsFire=()=>{const fire=plan.find(p=>p.type==='fire');return !!fire&&Layout.sheltered(plan,fire,s.pieces)}
 const altered=()=>JSON.stringify(plan)!==initialPlan
 // Leaving a draft asks once. Nothing has been spent yet.
 function ask(on){
  leaving=on;el('leaveAsk').hidden=!on
  root.classList.toggle('leaving',on)
  if(on)control('stay').focus()
 }
 function leave(){
  finish(false)
  if(making)MakeMenu.open()
 }
 function switchView(next){
  if(flat===next)return
  if(next)view.clear()
  else{world.set(area,s,plan);world.overview()}
  touch?.clear();flat=next;refresh(true)
 }
 function change(fn){
  const before=snapshot()
  fn()
  Layout.settle(plan)
  const err=plan[index]&&check(plan,plan[index])
  if(err){({plan,index}=before);feedback(err,true);return}
  record(before);refresh()
 }
 function closeEditor(){
  events.abort();clearTimeout(timer);observer.disconnect();galleryObserver?.disconnect();view?.clear()
  root.remove();document.body.classList.remove('editing')
  hud()
  restoreCamera()
 }
 // A layout and a timed improvement share the same material budget.
 // Price a copy first. Closing the sheet leaves the live plan and its undo stack intact.
 function draft(){
  const layout=structuredClone(plan),work=Layout.assembly(s,layout),left=Layout.stock(s,layout,true)
  const error=stockError(left)
  if(error){feedback(error,true);return}
  const altered=JSON.stringify(plan)!==initialPlan
  if(altered&&restriction){feedback(restriction,true);return}
  const {wood:lumber,...rest}=left
  const state={...structuredClone(s),...rest,lumber,layout,woodVersion:2}
  // A stove built before any fire was laid is itself the place for one.
  const stove=Layout.stoveHere(layout)
  if(state.bare&&!state.pit&&stove)state.pit=[]
  if(Array.isArray(state.pit)&&!state.pit.length&&!stove){state.pit=null;state.heat=false;state.embers=0}
  if(altered)Game.siteWork(state,'layout')
  if(Game.hasTent(s)&&!layout.some(p=>p.folding)){
   state.lastPitch=Layout.initial(s).find(p=>p.folding);state.tentAt=-1
  }
  Game.checkWind(state)
  const previous=structuredClone(layout)
  const start=work.total?{...s,layout:previous,woodVersion:2,tentAt:state.tentAt,lastPitch:state.lastPitch}:null
  const indices=work.pieces.map(p=>layout.indexOf(p))
  advanceAssembly(state,work)
  for(const [j,p] of work.pieces.entries())if(p.joinery)previous[indices[j]].joinery={...p.joinery}
  const target=work.total?structuredClone({piece:work.pieces[0],pieces:work.pieces,minutes:work.minutes,mode:'assemble'}):null
  if(target&&Game.hasTent(s)&&!Game.hasTent(state))target.packTent=state.lastPitch
  FirstCamp.note(state,'layout')
  BuildGoal.built(state,s.layout)
  return {state,start,target,total:work.total}
 }
 function assemble({state,start,target},followup){
  if(followup)target.followup=followup
  s=start
  closeEditor()
  commitAction('maintain',0,state,false,target)
  if(followup&&!Journey.current)finishAssemblyUpgrade(followup)
 }
 function finish(commit){
  let packFrom
  if(commit){
   const batch=draft()
   if(!batch)return
   if(batch.total)return assemble(batch)
   const {state}=batch
   if(Game.hasTent(s)&&!Game.hasTent(state))packFrom=structuredClone(s)
   Object.assign(s,state);save()
  }
  closeEditor()
  if(packFrom&&showTentWork(packFrom,true,true))return
  if(commit)notice(workRisk&&s.bruisedUntil>s.turn?'作業中にケガ。休憩で手当てしよう':'配置を保存しました')
 }
 const modal=document.getElementById('modal')
 let budget,batch
 function upgrades(){
  batch=JSON.stringify(plan)===initialPlan?{state:s}:draft()
  if(!batch)return
  budget=batch.state
  if(budget.end&&batch.total)return feedback('家具の組立後は補強できません。先に体調を整えよう',true)
  show('buildMenu',budget)
  if(batch.total)modal.querySelector('.upgradeStock').append(' ・ 組立 '+Game.durationText(batch.total))
 }
 function launch(op,i){
  const next=structuredClone(budget),tent=op==='toggleTent'
  const error=tent?Layout.toggleTent(next):Game.healthReason(next,op,i)||(!Game.act(next,op,i)?'建てる空きがありません。周囲の配置を見直してください。':'')
  if(error){
   const status=modal.querySelector('.upgradeStock')
   status.textContent=error;status.scrollIntoView({block:'center'})
   return
  }
  closeMenu()
  if(batch.total)return assemble(batch,[op,i])
  // Publish the proposed layout to the scene only after the action succeeds.
  // commitAction writes the final resources and time once, then animates.
  s=tent?next:budget
  closeEditor()
  if(tent)commitTentWork(Game.hasTent(budget)?budget:null)
  else commitAction(op,i,next)
 }
 listen(modal,'click',event=>{
  if(popup!=='buildMenu')return
  if(event.target.closest('[data-edit="backToPlan"]')){closeMenu();return}
  const action=event.target.closest('[data-a="build"],[data-a="ladder"],[data-a="toggleTent"]')
  if(!action||action.disabled)return
  event.stopPropagation()
  const op=action.dataset.a,i=Number(action.dataset.i||0)
  if(budget===s)return launch(op,i)
  const summary=action.closest('article')?.querySelector('b')?.textContent||action.textContent
  const cost=op==='build'?Game.cost(budget,i):op==='ladder'?2:0
  const decision=document.createElement('div')
  decision.className='upgradeDecision'
  decision.innerHTML='<b></b><p class="upgradeStock">作業後の木材　'+Pictos.amount('wood',budget.wood-cost)+'</p>'+
   '<button data-edit="commitUpgrade" class="go">配置を保存して作業を開始</button>'+
   '<button data-edit="backToPlan" class="layoutLink">置く場所に戻る</button>'
  decision.querySelector('b').textContent=(batch.total?'家具の組立 '+Game.durationText(batch.total)+' → ':'')+summary
  decision.querySelector('[data-edit="commitUpgrade"]').onclick=()=>launch(op,i)
  modal.replaceChildren(modal.querySelector('header'),decision)
  modal.scrollTop=0
 },true)
 function command(id,i,stowed=false){
  if(drag||id!=='choose'&&control(id)?.disabled)return
  feedback()
  const p=plan[index]
  switch(id){
   case 'save':finish(true);break
   case 'more':
    if(altered()){
     brush=null;refresh()
     MakeMenu.open({pick:'',draft:{plan,bring,upgrade:upgrades}})
    }else leave()
    break
   case 'care':
    if(JSON.stringify(plan)!==initialPlan)feedback('変更を保存してから手入れを開こう',true)
    else CarePanel.open(closeEditor)
    break
   case 'cancel':if(altered())ask(true);else leave();break
   case 'stay':ask(false);break
   case 'leave':leave();break
   case 'in':case 'out':case 'fit':touch?.lens(id);break
   case 'left':case 'up':case 'down':case 'right':{
    if(!p||brush||!flat)break
    const a=selectedPart(),[dx,dz]=directions[id]
    change(()=>plan[index]=move(p,a.x+dx*step(),a.z+dz*step(),true))
    touch?.focus(selectedPart())
    break
   }
   case 'plan':switchView(true);break
   case 'preview':switchView(false);break
   case 'select':case 'endBrush':select(-1);refresh();break
   case 'paintOriginal':case 'paintBlack':case 'paintWhite':{
    const [,color,,owned]=paints.find(([key])=>id===key)
    if(brush||!owned||!Layout.paintable(p)||(p.paint||'')===color)break
    change(()=>{
     plan[index]={...p}
     if(color)plan[index].paint=color
     else delete plan[index].paint
    })
    break
   }
   case 'choose':{
    const type=Layout.options[i]
    if(!stowed){select(i);refresh();touch?.focus(selectedPart(),true)}
    else if(brush?.type===type){brush=null;refresh()}
    else bring(type)
    break
   }
   case 'craft':case 'edit':{
    brush=null;refresh()
    const old=id==='edit'?p:null,others=plan.filter(t=>t!==old)
    Craft.open(Layout.stock(s,others),old,data=>{
     if(old?.woodPaid!=null&&Layout.sameWood(old,data))data.woodPaid=old.woodPaid
     let item=old?{...old,...data}:null
     if(item&&data.woodPaid==null)delete item.woodPaid
     if(!item||check(others,item))item=Layout.free(others,'custom',old?.r||0,data,s.site)
     if(!item)return '空きがありません。先に配置を調整してください。'
     if(old?.paint&&Layout.paintable(item))item.paint=old.paint
     else delete item.paint
     change(()=>{
      if(old)plan[index]=item
      else {plan.push(item);index=plan.length-1}
      inside=false
     })
     list.scrollTo(list.scrollWidth,list.scrollHeight)
     feedback('指でずらせます',false,true)
    })
    // Closing the workbench empty-handed goes back to the list it came from.
    if(making&&!old)document.getElementById('craft')?.addEventListener('close',()=>{if(root.isConnected&&!altered())leave()})
    break
   }
   case 'copy':
    if(brush)break
    if(p){if(arm(p)&&!tileBrush(p.type)){
     const spot=Layout.free(plan,p.type,p.r,brush,s.site)
     if(spot){preview([spot],true);commit();feedback('指でずらせます',false,true)}
    }}else if(lastItem)bring(lastItem)
    break
   case 'turn':
    if(brush)rotateBrush()
    else if(p)change(()=>p.r=(p.r+1)%4)
    break
   case 'remove':if(!brush&&p)change(()=>{if(p.folding)Layout.packTent(plan);else plan.splice(index,1);index=-1});break
   case 'inside':
    inside=!inside
    if(!inside&&p?.type==='bed'||inside&&canopy((brush||p)?.type))select(-1)
    refresh();break
   case 'snap':
    if(coarse)coarse=false
    else if(snap)snap=false
    else{coarse=!!touch;snap=true}
    refresh();break
   case 'undo':case 'redo':{
    const [from,to]=id==='undo'?[undo,redo]:[redo,undo]
    if(from.length){to.push(snapshot());({plan,index}=from.pop());brush=null;refresh();touch?.focus(selectedPart())}
    break
   }
   case 'reset':
    brush=null;change(()=>{plan=Layout.initial(s,false);index=-1;inside=false})
    feedback('初期配置に戻しました');break
  }
 }
 listen(root,'click',e=>{
  const b=e.target.closest('[data-edit]')
  if(b&&!b.disabled)command(b.dataset.edit,+b.dataset.i,'stowed' in b.dataset)
 })
 const step=()=>coarse?.5:snap?.25:.05
 const round=n=>Math.round(n/step())*step()
 function move(item,x,z,precise=false){
  const q={...item},home=plan[0]
  if(q.type==='bed'){
   q.detached=home?.type!=='shelter'||Math.abs(x-home.x)>2.1||Math.abs(z-home.z)>2.1
   if(!q.detached)[x,z]=Layout.rotate(x-home.x,z-home.z,-home.r)
  }
  // A nudge must not snap the untouched axis of an existing placement.
  q.x=precise?+x.toFixed(4):round(x);q.z=precise?+z.toFixed(4):round(z)
  return q
 }
 // Walls run along a single axis. Deck and roof brushes fill a rectangle of 2 m tiles.
 function stroke(start,end){
  const {type,r}=brush
  if(brush.kit){
   kitCenter=[start,end]
   const items=kitParts(brush,start,end)
   // A new room can share a wall with one already on this plot.
   if(brush.kit==='room'&&!brush.cottage)return items.filter(t=>!plan.some(p=>p.type===t.type&&p.x===t.x&&p.z===t.z&&(t.type!=='wall'||t.r%2===p.r%2)))
   return items
  }
  if(!tileBrush(type))return [move(brush,...end)]
  const span=[end[0]-start[0],end[1]-start[1]]
  const axis=type!=='wall'?-1:Math.max(...span.map(Math.abs))<.42?r%2:+(Math.abs(span[1])>Math.abs(span[0]))
  const reach=Math.floor((radius-1)/2)*2
  const center=n=>snap?Math.max(-reach,Math.min(reach,2*Math.round(n/2))):round(n)
  const coords=start.map((v,j)=>{
   if(axis!==-1&&j!==axis){
    let n=round(v)
    if(snap&&Math.abs(n)<=radius){
     // Tile edges stay on the original odd-metre lattice in a widened plot.
     const edge=Math.round((n+7)/2)*2-7
     if(Math.abs(edge-n)<.3)n=edge
    }
    if(Math.abs(n)>=radius-.001)n=Math.sign(n)*(Math.floor(radius)-.125)
    return [n]
   }
   const a=center(v),b=snap?center(end[j]):a+2*Math.round(span[j]/2)
   const n=Math.min(radius,1+Math.round(Math.abs(a-b)/2))
   return Array.from({length:n},(_,i)=>a+2*i*Math.sign(b-a))
  })
  const items=[]
  for(const x of coords[0])for(const z of coords[1]){
   const item={type,x,z,r:axis===-1?r:r-r%2+axis}
   if(!plan.some(p=>p.type===type&&p.x===x&&p.z===z&&(type!=='wall'||p.r%2===item.r%2)))items.push(item)
  }
  return items
 }
 function preview(items,adding,outside=false){
  const key=JSON.stringify([adding,outside,items])
  if(pending?.key===key)return
  const parts=Layout.settle(adding?[...plan,...items]:plan.map((p,i)=>i===index?items[0]:p))
  const ids=adding?items.map((_,i)=>plan.length+i):[index]
  const left=Layout.stock(s,parts)
  let error=outside?'白い枠の内側に配置してください':!ids.length?'すでに配置されています':''
  for(const item of items)error=error||check(parts,item)
  if(!error)error=stockError(left)
  pending={key,parts,ids,error}
  if(brush?.cottage)pending.size=footprint('cottage',...dimensions(items[0]))
  else if(brush?.kit==='room'){
   const floors=kitParts(brush,...kitCenter).filter(t=>t.type==='deck')
   const span=k=>new Set(floors.map(t=>t[k])).size*2
   pending.size=span('x')+' × '+span('z')+' m'
  }
  updateScene()
 }
 function commit(keep=false){
  if(!pending)return
  const {error,parts,ids}=pending
  if(error){feedback(error,true);refresh();return}
  const before=snapshot(),kit=brush?.kit,builtCottage=kit==='room'&&brush.cottage
  plan=parts
  const lastDevice=brush&&devices.includes(brush.type)&&Layout.stock(s,plan).salvage[brush.type]===0
  if(!brush||lastDevice||spa[brush.type]?.unique||!keep&&!tileBrush(brush.type))select(ids.at(-1))
  record(before);refresh()
  if(!kit&&!brush)touch?.focus(selectedPart())
  feedback(builtCottage?'「屋根」を押すと、室内に家具を置けます':kit==='room'?'「屋根」を押すと、屋根を表示できます':kit?'セットの家具は個別に動かせます':'')
 }
 function point(e){
  if(!flat){
   const p=view.point(e.clientX,e.clientY)
   return p?[p.x,p.z]:null
  }
  const r=plot.getBoundingClientRect()
  return [(e.clientX-r.left)*size/r.width-radius,(e.clientY-r.top)*size/r.height-radius]
 }
 function pick(e,[x,z]){
  if(!flat)return view.pick(e.clientX,e.clientY)
  const pad=touch&&e.pointerType==='touch'?22*size/plot.getBoundingClientRect().width:0
  const hits=[]
  for(const [i,item] of plan.entries()){
   if(inStove(item))continue
   const p=absolute(plan,item)
   if(canopy(p.type)&&(inside||view.fadedCanopy(i))||!inside&&p.type==='bed'&&!p.detached)continue
   const [w,d]=dimensions(p),dx=Math.abs(p.x-x),dz=Math.abs(p.z-z)
   const gap=Math.hypot(Math.max(0,dx-w/2-.045),Math.max(0,dz-d/2-.045))
   if(!gap||pad&&dx<=Math.max(pad,w/2)&&dz<=Math.max(pad,d/2))hits.push({p,i,gap})
  }
  const priority=({p,i,gap})=>p.type==='cottage'?5:p.type==='deck'?0:canopy(p.type)?1:gap?1.5:index===i?4:2
  hits.sort((a,b)=>priority(b)-priority(a)||a.gap-b.gap)
  return hits[0]?.i??-1
 }
 const onSurface=e=>flat?plot.contains(e.target):e.target===view.canvas
 const near=([x,z])=>Math.max(Math.abs(x),Math.abs(z))<=radius+.01
 function update(e){
  const pos=point(e)
  if(!pos||!near(pos)&&(!drag||brush)){
   if(pending){pending=null;updateScene();feedback()}
   return
  }
  if(brush)preview(stroke(drag?.origin||pos,pos),true)
  else if(drag&&(!drag.hit||Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>(drag.touch?7:3)||pending)){
   if(drag.touch&&drag.hit){
    const p=selectedPart()
    preview([move(plan[index],p.x+round(pos[0]-drag.origin[0]),p.z+round(pos[1]-drag.origin[1]),true)],false)
   }else preview([move(plan[index],pos[0]-drag.dx,pos[1]-drag.dz)],false)
  }
 }
 listen(document,'pointerdown',e=>{
  if(leaving||e.button!==0||document.querySelector('#craft,dialog[open]'))return
  if(touch?.track(e)||drag)return
  if(touch&&flat&&e.target===touch.stage&&touch.empty(e))return
  const card=e.target.closest('[data-edit="choose"][data-stowed]')
  if(card&&!card.disabled&&e.pointerType==='mouse'){
   cardDrag={pointer:e.pointerId,i:+card.dataset.i}
   return
  }
  if(!onSurface(e))return
  const pos=point(e)
  if(!pos)return
  const hit=brush?-1:pick(e,pos)
  if(touch&&flat&&!brush&&hit<0&&touch.empty(e))return
  if(hit<0&&(!near(pos)||!brush&&(!flat||index<0)))return
  e.preventDefault();e.stopPropagation()
  if(hit>=0){select(hit);refresh()}
  const item=hit>=0&&absolute(plan,plan[hit])
  drag={pointer:e.pointerId,origin:pos,hit:!!item,touch:touch&&flat&&e.pointerType==='touch',sx:e.clientX,sy:e.clientY,dx:item?pos[0]-item.x:0,dz:item?pos[1]-item.z:0}
  ;(flat?plot:view.canvas).setPointerCapture(e.pointerId)
  feedback();update(e)
 },true)
 listen(document,'pointermove',e=>{
  if(touch?.move(e)||document.getElementById('craft'))return
  if(cardDrag?.pointer===e.pointerId&&onSurface(e)){
   const {i}=cardDrag
   cardDrag=null
   if(!arm({type:options[i],r:0}))return
   drag={pointer:e.pointerId}
   ;(flat?plot:view.canvas).setPointerCapture(e.pointerId)
  }
  if(drag){
   if(drag.pointer===e.pointerId){e.stopPropagation();update(e)}
  }else if(brush&&e.pointerType==='mouse'){
   if(onSurface(e))update(e)
   else if(pending){pending=null;updateScene();feedback()}
  }
 },true)
 function drop(e){
  if(touch?.up(e))return
  cardDrag=null
  if(!drag||e.pointerId!==drag.pointer)return
  e.stopPropagation()
  drag=null
  if(e.type==='pointerup')commit(e.shiftKey)
  else {refresh();feedback()}
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(document,name,drop,true)
 listen(document,'contextmenu',e=>{
  if(!onSurface(e))return
  e.preventDefault();drag=null;command('select')
 })
 listen(document,'keydown',e=>{
  if(leaving){if(e.key==='Escape'){e.preventDefault();ask(false)}return}
  if(document.querySelector('#craft,dialog[open]'))return
  const mod=e.ctrlKey||e.metaKey,key=e.key.toLowerCase()
  if(e.key==='Escape'&&(drag||brush||index>=0)){
   e.preventDefault();drag=null;command('select');return
  }
  if(drag)return
  const vec=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]})[e.key]
  if(brush&&(vec||e.key==='Enter')&&!e.target.closest('button')){
   e.preventDefault()
   if(!vec&&pending){commit(e.shiftKey);return}
   const p=pending?.parts[pending.ids[0]],pos=brush.kit&&kitCenter?[...kitCenter[1]]:[p?.x||0,p?.z||0]
   if(vec)for(let j=0;j<2;j++){
    const tile=tileBrush(brush.type)&&(brush.type!=='wall'||j===brush.r%2)
    pos[j]+=vec[j]*(tile?2:step())
   }
   preview(stroke(pos,pos),true)
   return
  }
  if(brush&&key==='r'){
   e.preventDefault();rotateBrush()
   return
  }
  const id=mod?({z:e.shiftKey?'redo':'undo',y:'redo'})[key]:({r:'turn',c:'copy',delete:'remove',backspace:'remove',escape:'cancel'})[key]
  if(id){e.preventDefault();command(id);return}
  if(vec&&plan[index]){
   e.preventDefault();const p=absolute(plan,plan[index])
   change(()=>plan[index]=move(plan[index],p.x+vec[0]*step(),p.z+vec[1]*step(),true))
  }
 })
 const observer=new ResizeObserver(()=>{
  if(touch){touch.resize();return}
  if(flat)world.resize()
 })
 observer.observe(touch?.stage||plot)
 if(index>=0)select(index)
 refresh(true)
 FirstCamp.mark(root)
 if(firstItem)bring(firstItem,firstSpot)
 else if(firstSpot&&index>=0)change(()=>plan[index]=move(plan[index],firstSpot.x,firstSpot.z,true))
 if(index>=0)touch?.focus(selectedPart(),true)
}
