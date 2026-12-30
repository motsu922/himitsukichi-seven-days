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
  CampClock.advance(state,work.minutes[i])
  state.layout.push(p)
 }
 const complete=new Set(state.layout)
 state.layout=order.filter(p=>complete.has(p))
 state.log.unshift('家具を'+work.pieces.length+'点組み立てた ・ '+Game.durationText(work.total))
 state.log.length=Math.min(60,state.log.length)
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
function startEditor(openCraft=false,selectedIndex=-1,openUpgrade=false){
 if(!world){notice('配置の編集にはWebGLが必要です。');return}
 closeMenu()
 const restoreCamera=world.rememberCamera()
 let plan=Layout.initial(s),index=plan[selectedIndex]?selectedIndex:-1,tab=index>=0?'placed':'add',flat=true,inside=false,snap=true,drag=null,undo=[],redo=[]
 const initialPlan=JSON.stringify(plan)
 const diningLesson=FirstCamp.active(s)&&FirstCamp.next(s).action==='layout'
 const workRisk=Game.injuryRisk(s,'layout',0),restriction=Game.healthReason(s,'layout',0)
 const {catalog,options,absolute,dimensions,radius,size}=Layout
 const check=(a,p)=>Layout.check(a,p,s.site)
 // Only the display order changes. Keep the IDs in Layout.options stable.
 const spa=Layout.spa,amenities=Object.keys(spa).filter(type=>spa[type].unique)
 const spaUse={...Object.fromEntries(Layout.workshopTypes.map(type=>[type,Game.roles[Game.furnitureRole({type})][1]])),sauna:'蒸気で温まる',coldBath:'体を冷やす',goemon:'お湯に浸かる',hammock:'揺られて休む',vineChair:'腰掛ける',vineShelf:'道具を飾る',vineBed:'横になる'}
 const shortName={hammock:'ハンモック',vineChair:'蔦編みチェア'}
 const goal=type=>type==='sauna'||type==='coldBath'
 const supply=(k,...args)=>Pictos.amount(k==='wood'?'lumber':k,...args)
 const materials=['wood','stone',...Layout.components]
 const resourceNames={stone:'自然石',wood:'板材',plantRope:'植物のロープ',weave:'編み地',staves:'桶板'}
 const units={stone:'個',wood:'束',plantRope:'本',weave:'枚',staves:'組'}
 function costMarks(type,wood,left){
  const spec={...spa[type],wood}
  return materials.filter(k=>spec[k]).map(k=>supply(k,spec[k],left&&left[k]<spec[k])).join('')
 }
 const palette=[...amenities,...Layout.workshopTypes,...options.filter(type=>type!=='tarp'&&type!=='cottage'&&!spa[type])]
 palette.splice(palette.indexOf('roof'),0,'tarp')
 const canopy=type=>type==='roof'||type==='tarp'||type==='cottage'
 const facing=r=>['↓','←','↑','→'][r]
 const tables=['table','roundTable','lowTable','longTable']
 const seats=['bench','stool','campChair','armchair']
 const furniture=[...tables,...seats,'chest','vineChair','vineShelf','vineBed',...Layout.workshopTypes]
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
 const discovered=devices.filter(t=>s.collection?.[t]>0||finds.includes(t)).length
 const drawIcon=(path,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
 const graphics={
  tank:paths.drop,custom:paths.hammer,
  shelter:'M2 20 14 3M22 20 10 3M4 20h16M8 20l4-7 4 7',
  logs:paths.wood,stump:'M4 7v12q8 4 16 0V7M4 7c0-6 16-6 16 0S4 13 4 7ZM9 14v4m7-5v3',
  fire:paths.fire,stove:paths.cook,bed:'M3 21V5M3 17h18v4m0-4v-5q0-2-3-2h-7v7M5 14h3v-3H5Z',
  deck:'M2 12 12 5l10 7-10 7ZM2 16l10 6 10-6M6 10l9 6M10 7l9 6',
  cottage:'M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7M16 6V4h3v5',
  lock:'M5 10h14v11H5ZM8 10V7a4 4 0 018 0v3M12 14v3',
  roof:'M2 10 12 3l10 7H2ZM4 10v11m16-11v11',
  wall:'M3 5h18v14H3ZM3 10h18M3 15h18M7 5v5m9 0v5m-6 0v4',
  table:'M2 7h20v4H2ZM5 11v9m14-9v9M9 11v6m6-6v6',
  bench:'M4 4h16v5H4ZM2 13h20v3H2ZM6 9v4m12-4v4M5 16v4m14-4v4',
  chest:'M3 9V6q0-2 3-2h12q3 0 3 2v3M3 10h18v10H3ZM10 10v4h4v-4',
  farm:paths.herbBud,plant:'M6 13h12l-2 8H8ZM12 13V8M12 11Q3 11 3 4q8 0 9 7Zm0-2q0-7 9-7 0 7-9 7Z',
  light:'M10 4a2 2 0 014 0M6 8h12l-3-3H9ZM8 8l-2 10h12L16 8M5 21h14M12 12v3',
  trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  copy:'M8 8h13v13H8ZM4 16H3V3h13v1',
  undo:'M3 10h11q7 0 7 8M9 4l-6 6 6 6',
  redo:'M21 10H10q-7 0-7 8M15 4l6 6-6 6',
  flat:'M3 3h18v18H3ZM3 12h18M12 3v18',
  cube:'M12 2 2 7v10l10 5 10-5V7ZM2 7l10 5 10-5m-10 5v10',
  move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
  pointer:'M4 3 20 12 12 13 8 21Z', reset:'M4 11 12 4l8 7v10H4Zm6 10v-7h4v7',
  turn:'M20 5v6h-6M20 11a8 8 0 10-2 7'
 }
 const pict=(k,size)=>drawIcon(graphics[k]||paths[k]||paths.hammer,size)
 const button=(id,text,img='',title=text)=>`<button data-edit="${id}" aria-label="${title}" title="${title}">${img?pict(img):''}${text}</button>`
 // Original miniature timber models for the catalog. Same orientation as the plan thumbnails.
 function thumbnail(type){
  const oak=['#f3bd79','#b86d3d','#7c442f'],birch=['#f6d194','#cf8c52','#985431'],iron=['#79a395','#365d55','#253f38']
  let art=''
  const p=(i,j,k)=>(42+i*1.65-k*1.22)+','+(37+i*.48+k*.63-j)
  const rail=(a,b,width=3,color=oak[2])=>{art+='<path d="M'+p(...a)+' L'+p(...b)+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"/>'}
  function beam(x,y,z,w,h,d,color=oak){
   const a=p(x,y+h,z),b=p(x+w,y+h,z),c=p(x+w,y+h,z+d),e=p(x,y+h,z+d)
   const f=p(x+w,y,z),g=p(x+w,y,z+d),l=p(x,y,z+d)
   art+=`<polygon fill="${color[0]}" points="${a} ${b} ${c} ${e}"/><polygon fill="${color[1]}" points="${e} ${c} ${g} ${l}"/><polygon fill="${color[2]}" points="${c} ${b} ${f} ${g}"/>`
  }
  switch(type){
   case 'goemon':
    beam(-11,0,-9,22,5,18,iron)
    art+='<path fill="#e77530" d="M27 34h10v8H27z"/><path fill="#39494a" d="M20 21a22 9 0 1 1 44 0l-3 12q-19 14-38 0Z"/><ellipse cx="42" cy="21" rx="21" ry="8" fill="#84c7cc" stroke="#647474" stroke-width="3"/><path d="M34 16q-5-4 0-7m8 7q-5-5 0-12m8 12q-5-4 0-7" stroke="white" stroke-width="3" fill="none"/>'
    break
   case 'hammock':
    for(const x of [-1,1])rail([x*10,0,0],[x*19,22,0],4)
    beam(-13,1,-2,26,2,3)
    art+='<path d="M11 7Q37 40 73 24Q35 51 11 7Z" fill="#719858"/><path d="M11 7Q38 45 73 24" fill="none" stroke="#455e38" stroke-width="2"/>'
    break
   case 'vineShelf':
    for(const x of [-10,10])for(const z of [-4,4])rail([x,3,z],[x,30,0],1.6,'#4a7744')
    for(const y of [3,13,23])beam(-12,y,-5,24,1.5,10,birch)
    break
   case 'vineBed':
    for(const x of [-14,12])for(const z of [-7,5])beam(x,0,z,2,9,2)
    beam(-16,8,-8,32,3,16)
    for(let x=-15;x<15;x+=2)rail([x,11.5,-7],[x,11.5,7],2,x%4===-1?'#557049':'#90ad68')
    beam(-15,11,-7,6,3,14,['#fff9da','#d8d4b7','#d0cca8'])
    break
   case 'sauna':{
    beam(-11,0,-10,22,3,20,iron)
    for(let y=3;y<=21;y+=3)beam(-10,y,-9,20,2.9,18,y%2?oak:birch)
    beam(-8,3,9,7,17,.6,iron)
    beam(-7.1,5,9.6,5.2,14,.35,['#fedb8d','#ff974c','#ac522a'])
    beam(1,10,9,7,8,.6,iron)
    for(let x of [1.6,4.8])beam(x,11,9.6,2.6,6,.35,['#ffdc69','#ffbd55','#ac522a'])
    beam(-11.5,24,-10,23,2.7,20,iron)
    beam(5,26,0,2.5,5,2.5,iron)
    art+='<path d="M51 11Q48 9 51 7T50 2" stroke="#fdfdfb" stroke-width="3" stroke-linecap="round" fill="none"/>'
    break
   }
   case 'coldBath':{
    beam(-11,0,-10,22,2,20,iron)
    for(let y=2;y<12;y+=3)beam(-10,y,-9,20,2.9,18,y%2?oak:birch)
    beam(-9,14,-8,18,.4,16,['#6bc9dc','#3488a5','#2b627b'])
    for(let x of [-10,9])beam(x,14,-9,1,1,18,oak)
    for(let z of [-9,8])beam(-9,14,z,18,1,1,oak)
    for(let z of [-4,2])rail([-6,14.6,z],[4,14.6,z],1.4,'#d0f8ff')
    for(let x of [-7,-3]){
     rail([x,15,6],[x,20,6],2,'#61898e')
     rail([x,20,6],[x,20,11],2,'#61898e')
     rail([x,20,11],[x,7,11],2,'#61898e')
    }
    break
   }
   case 'tv':{
    beam(-8,0,-3,16,2,7,iron);beam(-2,2,-1,4,5,2,iron)
    beam(-15,6,-2,30,19,4,['#697674','#363e40','#192f36'])
    beam(-13.5,7.6,2,27,16,.35,['#aececc','#527877','#263d3e'])
    art+='<path d="M21 14 28 15 34 32 27 30Z" fill="#b9dcce" opacity=".55" stroke="none"/><circle cx="59" cy="37" r="1.2" fill="#e6a348"/>'
    break
   }
   case 'microwave':{
    const enamel=['#fff9e6','#dad6c3','#999b8f']
    beam(-13,0,-8,26,16,16,enamel)
    beam(-12,1.5,8,18,13,.5,iron)
    beam(-11,2.5,8.5,16,11,.3,['#9eb4ae','#3b514f','#233e36'])
    beam(4.3,3,9,1,10,1,enamel)
    beam(7,10,8,4.75,4,.6,iron)
    for(const y of [3,6.5])beam(8,y,8,3,2,.75,oak)
    break
   }
   case 'radio':{
    for(const x of [-8,7])beam(x,16,-1,1.2,6,1,iron)
    beam(-8,22,-1,16,1.5,1,iron)
    beam(-12,0,-5,24,16,10,['#ffbb75','#d36139','#9e4929'])
    beam(-10,2,5,12,12,.5,iron)
    for(let j=0;j<5;j++)beam(-9,3+j*2,5.5,10,1,.3,['#849485','#596c61','#334538'])
    beam(3.5,10,5,7,4,.5,birch)
    for(const x of [4,8])beam(x,4,5,2.5,3,1,iron)
    art+='<path d="M64 23 74 7" stroke="#444f48" stroke-width="2" stroke-linecap="round"/><circle cx="74" cy="7" r="1.8" fill="#585e5b"/>'
    break
   }
   case 'table':case 'bench':{
    const t=type==='table',h=t?17:10,d=t?16:8
    for(const z of [-d/2,d/2-2])for(const x of [-11,9])beam(x,0,z,2,h,2)
    if(!t)for(const x of [-11,9])beam(x,8,-4,2,14,1.5)
    if(!t)beam(-13,16,-4,26,6,2,birch)
    for(let z=-d/2;z<d/2;z+=4)beam(-13,h,z,26,2.5,3.85,z%8?oak:birch)
    break
   }
   case 'roundTable':case 'stool':{
    const table=type==='roundTable',h=table?21:14,r=table?27:16
    if(table){
     for(const side of [-1,1]){
      rail([0,1,0],[side*10,0,0],4)
      rail([0,1,0],[0,0,side*10],4)
     }
     beam(-1.7,0,-1.7,3.4,h,3.4)
    }else for(let j=0;j<3;j++){
     const x=Math.sin(2*Math.PI*j/3),z=Math.cos(2*Math.PI*j/3)
     rail([x*8,0,z*8],[x*5,h,z*5],4)
    }
    for(const j of [3,0])art+='<ellipse cx="42" cy="'+(37-h+j)+'" rx="'+r+'" ry="'+r*.39+'" fill="'+(j?oak[2]:oak[0])+'"/>'
    break
   }
   case 'lowTable':case 'longTable':{
    const low=type==='lowTable',h=low?8:17,w=low?25:35,d=low?16:12
    const finish=low?['#b66846','#773e2b','#552d22']:birch
    for(const side of [-1,1]){
     const x=side*(w/2-3)
     for(const z of [-d/2+1,d/2-1])rail([x,0,z],[x,h,low?-z:z],3,finish[2])
    }
    for(let n=0;n<4;n++)beam(-w/2,h,n*d/4-d/2,w,2.3,d/4-.12,finish)
    if(!low)beam(8,h+2.3,-d/2,3,.4,d,iron)
    break
   }
   case 'campChair':case 'armchair':case 'vineChair':{
    const arms=type!=='campChair'
    for(const side of [-1,1]){
     const x=side*8
     for(const z of [-6,6])rail([x,0,z],[x,11,arms?z:-z])
     rail([x,10,-6],[x,27,-8])
    }
    if(arms){
     for(let j=-2;j<=2;j++)rail([j*3,10,-6],[j*4.6,28-j*j*.8,-8],6,j%2?oak[1]:birch[1])
     for(const x of [-9,7]){
      beam(x,10,5,2,6,2)
      beam(x-1,16,-7,4,2,15,birch)
     }
    }else for(const y of [18,24])beam(-10,y,-8,20,4,2,birch)
    for(const z of [-6,-2,2])beam(-8,10,z,16,2,3.9,birch)
    if(type==='vineChair')for(let j=-5;j<=5;j++)rail([j*1.5,12,-6],[j*1.7,25,-8],2,j%2?'#557049':'#90ad68')
    break
   }
   case 'deck':
    for(const x of [-11,9])beam(x,-2,-12,2,4,24)
    for(let i=0;i<6;i++)beam(-12,2,-12+i*4,24,3,3.9,i%2?oak:birch)
    break
   case 'wall':
    for(let i=0;i<5;i++)beam(-14,i*5,-2,28,4.85,4,i%2?oak:birch)
    for(const x of [-12,9])beam(x,0,2,2.4,26,1)
    break
   case 'tarp':return RoomKits.sketch([{type,x:0,z:0,r:0}])
   case 'cottage':
    for(let j=0;j<5;j++)beam(-11,j*3.4,-10,22,3.35,20,j%2?oak:birch)
    beam(-3.5,0,10,7,14,.6,iron)
    for(const x of [-9,5])beam(x,6,10,4,5,.6,['#f9e7a8','#ffdc81','#94603f'])
    art+='<path d="M11.65 21.02 29.8 15.3 47.95 31.58Z" fill="#d89c59"/><path d="M7.56 21.8 27.36 16.56 56.64 1.44 36.84 6.68Z" fill="#345b4e"/><path d="M27.36 16.56 56.64 1.44 76.44 18.2 47.16 33.32Z" fill="#618374"/>'
    rail([-12,17,12],[0,28,12],2,iron[2]);rail([0,28,12],[12,17,12],2,iron[2])
    break
   case 'roof':
    for(const z of [-9,8])for(const x of [-11,10])beam(x,0,z,1,22,1)
    art+='<path d="M10 22 31 4 66 13 54 33Z" fill="#608961"/><path d="M31 4 50 10 76 18 66 13Z" fill="#e9c37c"/><path d="M66 13 76 18 54 33Z" fill="#2d5949"/><path d="M10 22 54 33 66 13" fill="none" stroke="#f9d28f" stroke-width="2"/>'
    break
   case 'chest':
    for(let i=0;i<3;i++)beam(-11,i*5,-7,22,5,14,i%2?oak:birch)
    beam(-12,15,-8,24,3,16,oak)
    for(const x of [-9,7])beam(x,.5,-8,1.6,18,16.5,iron)
    beam(-1.4,10,7,3,6,2,['#fff9ac','#f6c554','#be762f'])
    break
   case 'light':
    beam(-3,0,-3,6,3,6)
    beam(-1,2,-1,2,26,2)
    beam(-3,26,-1,13,2,2,iron)
    beam(4,14,-2,4,9,4,['#fff2a0','#ffd552','#ec8e2f'])
    for(const h of [13,23])beam(3,h,-3,6,1.8,6,iron)
    break
   case 'plant':
    beam(-5,0,-5,10,10,10,['#efae7e','#c86248','#94453a'])
    beam(-6,9,-6,12,3,12)
    art+='<path d="M42 25Q21 23 23 9Q42 9 42 25Z" fill="#619f62"/><path d="M42 25Q31 15 43 4Q53 15 42 25Z" fill="#355f40"/><path d="M42 25Q46 6 62 9Q61 24 42 25Z" fill="#83ad4d"/><circle cx="51" cy="10" r="4" fill="#ffd45b"/>'
    break
   default:return pict(devices.includes(type)?'pack':type,26)
  }
  return `<svg class="model" viewBox="0 0 84 56" aria-hidden="true" stroke="#5a392854" stroke-linejoin="round" stroke-width=".65"><ellipse cx="43" cy="39" rx="26" ry="8" fill="#9c73362a" stroke="none"/>${art}</svg>`
 }
 const paints=[
  ['paintOriginal','','元の色に戻す',true],
  ['paintBlack','black','黒',s.collection?.sprayBlack>0],
  ['paintWhite','white','白',s.collection?.sprayWhite>0]
 ]
 const root=document.createElement('div')
 root.id='designer';root.className='workshop'
 root.innerHTML=`
 <aside class="buildShelf">
  <div class="buildBrand">${pict('plan',22)}<b>レイアウト</b><div id="stocks"></div></div>
  <div class="buildTabs">${button('add','単品')}${button('kits','セット')}${button('placed','配置済み')}</div>
  <div class="buildFilters">
   ${button('group0','すべて')}${button('group1','建築')}${button('group5','休憩')}${button('group2','家具')}${button('group3','装飾')}${finds.length?button('group4','発見品'):''}
   ${button('roomNormal','通常','deck')}${button('roomCottage','コテージ','cottage')}
  </div>
  <div id="buildItems"></div>
  <div class="buildExtras">
   ${s.site?'<button data-edit="terrace" title="整地・階段" aria-label="整地・階段">'+pict('steps',19)+'</button>':''}
   <button data-edit="craft" title="オリジナル家具 ・ 組立時間は設計に応じて変わります">${pict('hammer')}<span>オリジナル家具</span></button>
   <button data-edit="upgrade" title="テントの設営と撤去、シェルターやコテージへの強化">${pict('shelter')}<span>${s.built.includes(0)?'基地補強':'テント補強'}</span></button>
   <button data-edit="gallery" title="発見品の図鑑" aria-label="発見品の図鑑">${pict('book',18)}<span><b>${discovered} / ${devices.length}</b><small></small></span></button>
  </div>
 </aside>
 <section class="buildCanvas">
  <div class="buildHeader">
   <div class="buildTools">${button('plan','平面','flat')}${button('preview','3D','cube')}</div>
   <div class="buildTools">${button('cancel','戻る')}${button('save','<span>保存<small>'+(workRisk?'ケガ '+workRisk+'%':Game.timeLabel(s,'layout'))+'</small></span>','check','配置を保存')}</div>
  </div>
  <div class="buildStage">
   <div id="plot" aria-label="${size}メートル四方の配置エリア" style="--metre:${100/size}%">${s.site?.loft?'<div class="loftTag">岩上ロフト</div>':''}<div id="buildMarks"></div><span>${size} m</span></div>
   <div id="editHint" role="status"></div>
  </div>
  <div class="buildSub">
   <div class="buildTools">${button('select','','pointer','選択・移動（Esc）')}${button('undo','','undo','元に戻す（Ctrl + Z）')}${button('redo','','redo','やり直す（Ctrl + Y）')}</div>
   ${CarePanel.available(s)?'<div class="buildTools careTool">'+button('care',CarePanel.caption(s),'','木製家具の手入れ・作り直し')+'</div>':''}
   <div class="buildTools">${button('inside','','off','屋根を隠す')}${button('snap','25 cm','','グリッド間隔を切り替え')}${button('reset','','reset','初期配置に戻す')}</div>
  </div>
  <div class="buildBar">
   <div id="buildSelection"></div>
   <div id="paintOptions" role="group" aria-label="家具の色" hidden>${paints.map(([id,color,name,owned])=>
    button(id,'',!owned?'lock':color?'check':'undo',!owned?'スプレー'+name+'の発見で解放':color?name+'く塗る':name)
   ).join('')}</div>
   ${button('edit','','hammer','家具を編集')}${button('turn','','turn','90度回転（R）')}${button('copy','','copy','複製（C）')}${button('remove','','trash','撤去して材料を回収（Delete）')}${button('endBrush','','x','配置ツールを閉じる（Esc）')}
  </div>
 </section>`
 document.body.append(root)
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
 const categories=[[],['deck','wall','tarp','roof'],furniture,['light','plant'],finds,amenities]
 const tileBrush=type=>type==='deck'||type==='wall'||type==='roof'
 const safe=Craft.safe
 const price=items=>items.reduce((sum,p)=>sum+Layout.woodFor(p,s),0)
 const kitCards=RoomKits.catalog.map(k=>{
  const parts=RoomKits.build(k.id)
  return {...k,cost:price(parts),minutes:parts.reduce((sum,p)=>sum+Layout.assemblyMinutes(p),0),picture:RoomKits.sketch(parts)}
 })
 const room={id:'room',name:'部屋を描く',description:'通常かコテージを選び、ドラッグで広げます',picture:RoomKits.sketch(RoomKits.rectangle([-2,-2],[0,0])),cost:price(RoomKits.rectangle([0,0],[0,0]))}
 const cottage={...room,name:'コテージ',description:'4〜14 mでドラッグ。回転で玄関の向きを変更',picture:thumbnail('cottage'),cost:price(RoomKits.rectangle([0,0],[0,0],0,true))}
 const kitButton=(kit,i)=>`<button data-edit="kit" data-kind="${kit.id}" data-i="${i}" title="${kit.description}" aria-pressed="${brush?.kit===kit.id}"><i>${kit.picture}</i><b>${kit.name}</b><small>${supply('wood',kit.cost)}${i<0?'〜':''}</small></button>`
 const kitParts=(p,at=[0,0],end=at)=>p.kit==='room'?RoomKits.rectangle(at,end,p.r,p.cottage):RoomKits.build(p.kit,round(end[0]),round(end[1]),p.r)
 const slot=p=>p.kit==='room'?(p.cottage?cottage:room):kitCards.find(k=>k.id===p.kit)
 let kitCenter=null
 let group=0,brush=null,pending=null,timer,rendered=null,cardDrag=null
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
  const timberInfo='素材を加工で丸太1本を板材1束に。加工ロス35% ・ DIYで'+Skills.saving(s)+'%節約'
  el('stocks').innerHTML=materials.filter(k=>k==='wood'||k==='stone'||spa[type]?.[k]).map(k=>
   `<span ${k==='wood'?'title="'+timberInfo+'"':''} class="${left[k]<0?'short':''}">${supply(k,left[k])}</span>`
  ).join('')
 }
 function updateScene(rebuild=false){
  const parts=pending?.parts||plan
  const indices=pending?.ids||(brush||!plan[index]?[]:[index])
  const err=pending?.error
  const left=Layout.stock(s,parts)
  const schedule=Layout.assembly(s,parts)
  const saveButton=control('save')
  const elapsed=Game.durationText(schedule.total)
  saveButton.querySelector('small').textContent=elapsed
  saveButton.title='配置を保存 ・ 組立 '+schedule.pieces.length+'点 '+elapsed+(workRisk?' ・ ケガ '+workRisk+'%':'')
  saveButton.setAttribute('aria-label',saveButton.title)
  showStock(left,indices.length?parts[indices.at(-1)].type:brush?.type)
  const placed=plan.filter(p=>devices.includes(p.type)).length
  const gallery=control('gallery')
  gallery.querySelector('small').textContent='配置 '+placed
  gallery.title='発見品の図鑑 ・ 発見 '+discovered+' / '+devices.length+' ・ 配置 '+placed
  gallery.setAttribute('aria-label',gallery.title)
  const selected=indices.length?absolute(parts,parts[indices.at(-1)]):brush
  let label='選択・移動',detail=flat?'カタログから選んで配置':'空き地をドラッグで回転'
  if(brush?.kit){
   const kit=slot(brush),isRoom=brush.kit==='room'
   const proposed=pending?indices.map(i=>parts[i]):[]
   const wood=proposed.length?price(proposed):kit.cost
   const roomSize=pending?.size||(brush.cottage?'4〜14 m':'')
   label=kit.name+(roomSize?'　'+roomSize:'')+' <em>'+brush.r*90+'°</em>'
   detail=supply('wood',wood)+(isRoom?(proposed.length?'':'〜　ドラッグ')+(brush.cottage?'　玄関 ':'　入口 ')+facing(brush.r):'　'+(proposed.length||kitParts(brush).length)+' 点・まとめて配置')
  }else if(selected){
   const [w,d]=dimensions(selected),count=indices.length||1
   label=safe(Layout.label(selected))
   const onRock=indices.length&&Layout.base(s.site,selected)>=2
   const sizeText=footprint(selected.type,w,d),height=heightLabel(selected.type)
   if(height)label+=' <em>'+height+'</em>'
   detail=`${sizeText}　${selected.r*90}°${onRock?' ・ ロフト':''}`
   if(spa[selected.type]){
    label=(shortName[selected.type]||label)+' <em>'+spaUse[selected.type]+' '+facing(selected.r)+'</em>'
    detail=(brush?'':'撤去 +')+costMarks(selected.type,Layout.refund(selected,s))+'　'+sizeText
   }else if(selected.type==='cottage'){
    label+=' <em>玄関 '+facing(selected.r)+'</em>'
    const cost=selected.woodPaid??Layout.woodFor(selected,s)
    detail=sizeText+(brush?'　':'　撤去 +')+supply('wood',cost)
   }else if(devices.includes(selected.type)){
    const available=left.salvage[selected.type]
    const usable=typeof Appliances!=='undefined'&&Appliances.has(selected.type)
    detail=brush?'手持ち '+Math.max(0,available)+' 個　タップで配置':usable?'基地でタップして使う':'撤去で手持ちに戻す ・ '+selected.r*90+'°'
   }else if(brush){
    const mode=brush.type==='wall'?'ドラッグで連結':tileBrush(brush.type)?'ドラッグで範囲指定':'タップで配置'
    const cost=Layout.woodFor(brush,s)*count
    const furnishing=furniture.includes(brush.type)
    if(!furnishing)label+=` <em>× ${count}</em>`
    detail=supply('wood',cost)+(furnishing||canopy(brush.type)?'　'+sizeText:'')+'　'+mode
   }else if(selected.folding){
    detail='撤去すると収納。別の拠点に持ち運べます'
   }else if(selected.type==='farm'){
    detail=selected.crop?Game.foods[selected.crop]+' ・ 収穫後に撤去できます':'耕した畑 ・ 位置を変更できます'
   }else if(options.includes(selected.type)){
    const refund=Layout.refund(selected,s)
    const rocks=selected.blocks?.filter(c=>c[3]).length||0
    detail+=`　撤去 +${supply('wood',refund)}${rocks?' +'+Pictos.amount('stone',rocks):''}`
   }
  }
  if(!brush&&selected&&WoodCare.eligible(selected)){
   label=(WoodCare.mold(selected)?'カビ ・ ':'')+safe(Layout.label(selected))+' <em>耐久 '+(100-(selected.wear||0))+'</em>'
   if(WoodCare.covered({layout:parts,site:s.site},selected))label+=' <em>屋根の下</em>'
  }
  const itemTime=brush?.kit?slot(brush).minutes:selected&&Layout.assemblyMinutes(selected)
  if(itemTime&&(brush||schedule.pieces.includes(selected)))label+=' <em>組立 '+Game.durationText(itemTime)+'</em>'
  if(!selected&&schedule.total)detail='組立 '+schedule.pieces.length+'点 ・ '+elapsed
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
  const ready=roles.has('chair')&&roles.has('desk')
  control('save').classList.toggle('lessonReady',ready&&!stockError(left))
  if(ready||tab==='placed')return
  const {pieces,cost}=Layout.diningLesson(s,plan)
  const title=roles.has('chair')?'テーブルを置く':roles.has('desk')?'背付き椅子を置く':'椅子とテーブルを並べる'
  const shortage=!pieces.length?'空きがありません':cost>left.wood?'あと'+(cost-left.wood)+'束':''
  const models=(roles.has('chair')?'':thumbnail('campChair'))+(roles.has('desk')?'':thumbnail('table'))
  list.insertAdjacentHTML('afterbegin',`<button data-edit="diningLesson" class="lessonTarget" ${shortage?'disabled':''}>
   <i>${models}</i><b>${title}</b><small>板材 ${cost}束${shortage?' ・ '+shortage:'　仮配置'}</small>
  </button>`)
 }
 function refresh(rebuild=false){
  pending=null
  const item=plan[index],p=brush||item,adding=tab==='add'
  root.classList.toggle('perspective',!flat)
  root.classList.toggle('placing',!!brush)
  const paintable=!brush&&Layout.paintable(item)
  el('paintOptions').hidden=!paintable
  for(const [id,color,,owned] of paints){
   const swatch=control(id)
   swatch.disabled=!paintable||!owned
   swatch.setAttribute('aria-pressed',paintable&&(item.paint||'')===color)
  }
  control('turn').disabled=!p
  control('edit').hidden=!!brush||p?.type!=='custom'
  control('endBrush').hidden=!brush
  control('remove').hidden=control('copy').hidden=!!brush
  control('remove').disabled=!item?.folding&&!options.includes(item?.type)||item?.type==='farm'&&!!item.crop
  const uniqueStone=item?.blocks?.some(c=>c[3]),single=spa[item?.type]?.unique
  const device=devices.includes(item?.type)
  control('copy').disabled=!!item?.folding||item?.type==='farm'||control('remove').disabled||!!uniqueStone||!!single||device
  control('copy').title=single?'各拠点に1つまでです':device?'発見品は複製できません':uniqueStone?'一点ものの自然石は複製できません':'複製（C）'
  control('remove').title=item?.folding?'撤去してテントを収納（Delete）':device?'撤去して手持ちに戻す（Delete）':'撤去して材料を回収（Delete）'
  for(const id of ['copy','remove'])control(id).setAttribute('aria-label',control(id).title)
  control('undo').disabled=!undo.length;control('redo').disabled=!redo.length
  const eye=control('inside')
  eye.title=inside?'屋根を表示':'屋根を隠す'
  eye.setAttribute('aria-label',eye.title)
  for(const [id,active] of Object.entries({plan:flat,preview:!flat,inside,add:adding,kits:tab==='kits',placed:tab==='placed',select:!brush}))control(id).setAttribute('aria-pressed',active)
  control('snap').textContent=snap?'25 cm':'5 cm'
  const drawing=brush?.kit==='room',roomCard=drawing?slot(brush):room
  root.querySelector('.buildFilters').hidden=!adding&&!drawing
  categories.forEach((_,i)=>{
   const button=control('group'+i)
   if(!button)return
   button.hidden=drawing;button.setAttribute('aria-pressed',i===group)
  })
  for(const id of ['roomNormal','roomCottage']){
   const button=control(id)
   button.hidden=!drawing
   button.setAttribute('aria-pressed',drawing&&(id==='roomCottage')===!!brush.cottage)
  }
  const scroll=[list.scrollLeft,list.scrollTop],left=Layout.stock(s,plan),{salvage:available,wood}=left
  const furnishings=adding&&group===2
  list.classList.toggle('furnitureList',furnishings)
  list.classList.toggle('kitList',tab==='kits')
  list.innerHTML=tab==='kits'?kitButton(roomCard,-1)+kitCards.map(kitButton).join(''):
   (adding&&(!group||group===1)?kitButton(roomCard,-1):'')+(furnishings?furniture:adding?palette:plan).map((entry,i)=>{
   const type=adding?entry:entry.type
   if(adding)i=options.indexOf(type)
   if(i<0)return ''
   if(adding&&(type==='farm'||type==='custom'||group&&!categories[group].includes(type)))return ''
   const found=devices.includes(type)
   if(adding&&found&&!finds.includes(type))return ''
   const name=type==='custom'?safe(entry.title):entry.folding?'折りたたみテント':catalog[type][0]
   const [w,d]=adding?catalog[type].slice(1):dimensions(entry)
   const checked=adding?(!brush?.kit&&brush?.type===type):index===i
   const furnishing=furniture.includes(type),cost=adding&&!found?Layout.woodFor({type},s):0
   const height=heightLabel(type),sizeText=footprint(type,w,d)
   if(adding&&spa[type]){
    const spec=spa[type],done=spec.unique&&plan.some(p=>p.type===type)
    const bill=materials.filter(k=>spec[k]).map(k=>resourceNames[k]+' '+(k==='wood'?cost:spec[k])+units[k]).join(' ・ ')
    const title=(goal(type)?'終盤の目標 ・ ':'')+name+'　'+spaUse[type]+'　'+sizeText+'　'+bill+(spec.unique?'　各拠点に1つまで':'')
    const tag=done?'設置済':goal(type)?'終盤':''
    return `<button data-edit="choose" data-i="${i}" data-kind="${type}" class="spaCard${spec.stone?'':' woven'}" ${done?'disabled':''} title="${title}" aria-label="${title}" aria-pressed="${!!checked}"><i data-furniture="${type}">${thumbnail(type)}</i>${tag?'<em>'+tag+'</em>':''}<b>${shortName[type]||name}</b><small>${costMarks(type,cost,!done&&left)}</small></button>`
   }
   const meta=adding&&found?'手持ち '+available[type]+' 個':adding?supply('wood',cost,furnishing&&cost>wood):type==='custom'?Game.roles[entry.role][0]:sizeText
   const disabled=adding&&found&&available[type]<1
   const source=found?'data-find':furnishing?'data-furniture':''
   const model='<i'+(source?' '+source+'="'+type+'"':'')+'>'+thumbnail(type)+'</i>'
   const title=[name,sizeText,height,adding&&furnishing?'板材 '+cost+'束':''].filter(Boolean).join('　')
   return `<button data-edit="choose" data-i="${i}" data-kind="${type}" ${disabled?'disabled':''} title="${title}" aria-pressed="${!!checked}">${model}<b>${name}</b><small>${meta}${adding&&height?'<span class="furnitureHeight">'+height+'</span>':''}</small></button>`
  }).join('')
  if(adding||tab==='kits'){
   const cards=Array.from(list.children)
   for(const node of cards){
    const v=node.dataset
    const kit=v.edit==='kit'?(+v.i<0?room:kitCards[+v.i]):null
    v.materialCost=kit?kit.cost:Layout.materialCost(v.kind,s)
    const minutes=kit?kit.minutes:Layout.assemblyMinutes({type:v.kind})
    if(minutes){
     v.assemblyMinutes=minutes
     node.title+=' ・ 組立 '+Game.durationText(minutes)
     node.setAttribute('aria-label',node.title)
    }
   }
   list.append(...cards.sort((a,b)=>a.dataset.materialCost-b.dataset.materialCost))
  }
  if(!list.childElementCount)list.innerHTML='<div class="buildEmpty">まだ何も置いていません</div>'
  if(diningLesson)guideDining(left)
  list.scrollTo(...scroll)
  galleryObserver?.disconnect()
  for(const card of list.querySelectorAll('[data-find],[data-furniture]')){
   if(!galleryObserver||images.has(card.dataset.find||card.dataset.furniture))reveal(card)
   else galleryObserver.observe(card)
  }
  updateScene(rebuild)
 }
 function select(i){
  index=i;brush=null
  const p=plan[i]
  if(canopy(p?.type))inside=false
  else if(p&&(p.type==='bed'||Layout.cabinAt(plan,p.x,p.z)))inside=true
 }
 function armKit(i,asCottage=false,r=0){
  const kit=i<0?(asCottage?cottage:room):kitCards[i]
  kitCenter=null
  index=-1;brush={kit:kit.id,r,cottage:asCottage}
  inside=!asCottage&&kit.id!=='tarpDining';refresh()
  const shortage=kit.cost-Layout.stock(s,plan).wood
  if(shortage>0)feedback({woodNeeded:shortage},true)
  else feedback(kit.description)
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
   if(error){
    brush=null;select(-1);refresh()
    feedback(error,true)
    showStock(stock,p.type)
    el('buildSelection').innerHTML='<b>'+(goal(p.type)?'終盤の目標 ・ ':'')+Layout.label(p)+'</b><small>'+spaUse[p.type]+'　'+footprint(p.type,...dimensions(p))+'</small>'
    const part=['wood',...Layout.components].find(k=>error[k+'Needed'])
    if(part){
     const link=JSON.stringify(plan)===initialPlan?button('process','素材を加工 ›'):'<small>配置を保存後に「素材を加工」へ</small>'
     const need=resourceNames[part]+'があと'+error[part+'Needed']+units[part]+'必要'
     el('buildSelection').innerHTML='<div class="componentGuide"><div><b>'+(shortName[p.type]||Layout.label(p))+' ・ '+spaUse[p.type]+'</b><small>'+need+'</small></div>'+link+'</div>'
    }
    return false
   }
   if(spec.stone)p={...p,stoneIds:stock.stones.slice(0,spec.stone)}
  }
  if(devices.includes(p.type)&&!(stock.salvage[p.type]>0))return false
  brush={...p}
  delete brush.woodPaid
  delete brush.wear
  delete brush.mended
  if(canopy(brush.type))inside=false
  else if((furniture.includes(p.type)||devices.includes(p.type))&&plan.some(q=>q.type==='cottage'))inside=true
  index=-1;tab='add';refresh()
  const missing=Layout.woodFor(brush,s)-stock.wood
  if(missing>0){
   feedback('板材があと'+missing+'束必要です。建築から「素材を加工」で製材しよう。',true)
   if(JSON.stringify(plan)===initialPlan)el('buildSelection').innerHTML='<div class="componentGuide"><b>板材があと'+missing+'束必要</b>'+button('process','素材を加工 ›')+'</div>'
  }
  return true
 }
 function switchView(next){
  if(flat===next)return
  if(next)view.clear()
  else{world.set(area,s,plan);world.overview()}
  flat=next;refresh(true)
 }
 function change(fn){
  const before=snapshot()
  fn()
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
  if(altered)Game.siteWork(state,'layout')
  if(Game.hasTent(s)&&!layout.some(p=>p.folding)){
   state.lastPitch=Layout.initial(s).find(p=>p.folding);state.tentAt=-1
  }
  Game.checkWind(state)
  const start=work.total?{...s,layout:structuredClone(layout),woodVersion:2,tentAt:state.tentAt,lastPitch:state.lastPitch}:null
  const target=work.total?structuredClone({piece:work.pieces[0],pieces:work.pieces,minutes:work.minutes,mode:'assemble'}):null
  if(target&&Game.hasTent(s)&&!Game.hasTent(state))target.packTent=state.lastPitch
  advanceAssembly(state,work)
  FirstCamp.note(state,'layout')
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
   '<button data-edit="backToPlan" class="layoutLink">レイアウト編集に戻る</button>'
  decision.querySelector('b').textContent=(batch.total?'家具の組立 '+Game.durationText(batch.total)+' → ':'')+summary
  decision.querySelector('[data-edit="commitUpgrade"]').onclick=()=>launch(op,i)
  modal.replaceChildren(modal.querySelector('header'),decision)
  modal.scrollTop=0
 },true)
 function command(id,i){
  if(drag||id!=='choose'&&control(id)?.disabled)return
  feedback()
  const p=plan[index]
  if(id.startsWith('group')){
   group=Number(id.slice(5));brush=null;refresh()
   list.scrollTo(0,0);return
  }
  switch(id){
   case 'terrace':
    if(JSON.stringify(plan)!==initialPlan){feedback('先に配置を保存してください',true);return}
    closeEditor();Terrace.open();break
   case 'save':finish(true);break
   case 'diningLesson':{
    if(!diningLesson)break
    const {pieces}=Layout.diningLesson(s,plan)
    if(!pieces.length)break
    // Same collision, budget and single-step undo as a hand-placed room kit.
    brush=null
    preview(pieces,true)
    commit()
    if(control('save').classList.contains('lessonReady'))feedback('ドラッグで位置を調整。右上の「保存」で確定')
    break
   }
   case 'process':
    if(JSON.stringify(plan)===initialPlan){finish(false);show('processMenu')}
    break
   case 'gallery':collectionView();break
   case 'care':
    if(JSON.stringify(plan)!==initialPlan)feedback('変更を保存してから手入れを開こう',true)
    else CarePanel.open(closeEditor)
    break
   case 'upgrade':upgrades();break
   case 'cancel':finish(false);break
   case 'plan':switchView(true);break
   case 'preview':switchView(false);break
   case 'add':case 'kits':case 'placed':tab=id;brush=null;refresh();list.scrollTo(0,0);break
   case 'select':case 'endBrush':select(-1);refresh();break
   case 'roomNormal':case 'roomCottage':
    if(brush?.kit==='room')armKit(-1,id==='roomCottage',brush.r)
    break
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
   case 'kit':
    if(brush?.kit===(i<0?room:kitCards[i]).id){brush=null;refresh()}
    else armKit(i)
    break
   case 'choose':
    if(tab==='add'){
     if(brush?.type===options[i]){brush=null;refresh()}
     else arm({type:options[i],r:0})
    }else{select(i);refresh()}
    break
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
      tab='placed';inside=false
     })
     list.scrollTo(list.scrollWidth,list.scrollHeight)
     feedback(Game.roles[data.role][0]+'を仮配置。ドラッグで移動できます')
    })
    break
   }
   case 'copy':if(!brush&&p)arm(p);break
   case 'turn':
    if(brush)rotateBrush()
    else if(p)change(()=>p.r=(p.r+1)%4)
    break
   case 'remove':if(!brush&&p)change(()=>{if(p.folding)Layout.packTent(plan);else plan.splice(index,1);index=-1});break
   case 'inside':
    inside=!inside
    if(!inside&&p?.type==='bed'||inside&&canopy((brush||p)?.type))select(-1)
    refresh();break
   case 'snap':snap=!snap;refresh();break
   case 'undo':case 'redo':{
    const [from,to]=id==='undo'?[undo,redo]:[redo,undo]
    if(from.length){to.push(snapshot());({plan,index}=from.pop());brush=null;refresh()}
    break
   }
   case 'reset':
    brush=null;change(()=>{plan=Layout.initial(s,false);index=-1;inside=false})
    feedback('初期配置に戻しました');break
  }
 }
 listen(root,'click',e=>{
  const b=e.target.closest('[data-edit]')
  if(b&&!b.disabled)command(b.dataset.edit,+b.dataset.i)
 })
 const step=()=>snap?.25:.05
 const round=n=>Math.round(n/step())*step()
 function move(item,x,z){
  const q={...item},home=plan[0]
  if(q.type==='bed'){
   q.detached=home?.type!=='shelter'||Math.abs(x-home.x)>2.1||Math.abs(z-home.z)>2.1
   if(!q.detached)[x,z]=Layout.rotate(x-home.x,z-home.z,-home.r)
  }
  q.x=round(x);q.z=round(z)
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
  const parts=adding?[...plan,...items]:plan.map((p,i)=>i===index?items[0]:p)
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
  record(before);refresh();feedback(builtCottage?'目のボタンで屋根を隠して、室内に家具を置けます':kit==='room'?'部屋を作りました。目のボタンで屋根を表示':kit?'セットの家具は個別に動かせます':'')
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
  const hits=plan.map((p,i)=>({p:absolute(plan,p),i})).filter(({p})=>{
   if(inside&&canopy(p.type)||!inside&&p.type==='bed'&&!p.detached)return false
   const [w,d]=dimensions(p)
   return Math.abs(p.x-x)<=w/2+.045&&Math.abs(p.z-z)<=d/2+.045
  })
  const priority=({p,i})=>p.type==='cottage'?5:p.type==='deck'?0:canopy(p.type)?1:index===i?4:2
  hits.sort((a,b)=>priority(b)-priority(a))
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
  else if(drag&&(!drag.hit||Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>3)){
   preview([move(plan[index],pos[0]-drag.dx,pos[1]-drag.dz)],false)
  }
 }
 listen(document,'pointerdown',e=>{
  if(drag||e.button!==0||document.getElementById('craft'))return
  const card=e.target.closest('[data-edit="choose"],[data-edit="kit"]')
  if(card&&!card.disabled&&tab!=='placed'&&e.pointerType==='mouse'){
   cardDrag={pointer:e.pointerId,i:+card.dataset.i,kit:card.dataset.edit==='kit'}
   return
  }
  if(!onSurface(e))return
  const pos=point(e)
  if(!pos)return
  const hit=brush?-1:pick(e,pos)
  if(hit<0&&(!near(pos)||!brush&&(!flat||index<0)))return
  e.preventDefault();e.stopPropagation()
  if(hit>=0){select(hit);refresh()}
  const item=hit>=0&&absolute(plan,plan[hit])
  drag={pointer:e.pointerId,origin:pos,hit:!!item,sx:e.clientX,sy:e.clientY,dx:item?pos[0]-item.x:0,dz:item?pos[1]-item.z:0}
  ;(flat?plot:view.canvas).setPointerCapture(e.pointerId)
  feedback();update(e)
 },true)
 listen(document,'pointermove',e=>{
  if(document.getElementById('craft'))return
  if(cardDrag?.pointer===e.pointerId&&onSurface(e)){
   const {i,kit}=cardDrag
   cardDrag=null
   if(!(kit?armKit(i):arm({type:options[i],r:0})))return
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
   change(()=>plan[index]=move(plan[index],p.x+vec[0]*step(),p.z+vec[1]*step()))
  }
 })
 const observer=new ResizeObserver(()=>{if(flat)world.resize()})
 observer.observe(plot)
 if(index>=0)select(index)
 refresh(true)
 FirstCamp.mark(root)
 if(openUpgrade)command('upgrade')
 else if(openCraft)command('craft')
}
