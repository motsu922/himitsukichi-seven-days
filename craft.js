// Wood occupies a single cell. Stone records include a unique rock ID and quarter-turn rotation.
const Craft=(()=>{
 const T=THREE,N=10
 const block=new T.BoxGeometry(.976,.976,.976)
 function woodFinish(){
  const n=64,pixels=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const grain=y*.78+.54*Math.sin(x*.117+y*.12)+.18*Math.cos(x*.24-y*.4)
   const knot=Math.cos(grain*2.4)*.36+.28*Math.cos(grain*.88)+.12*Math.sin(grain*5+x*.22)
   const light=199+51*knot+12*Math.cos(x*32.67+y*67.16)
   pixels.set([light,light,light,255],(n*y+x)*4)
  }
  const map=new T.DataTexture(pixels,n,n)
  map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;map.needsUpdate=true
  return ['#cc8a4e','#d59858','#c8864b'].map(color=>new T.MeshStandardMaterial({color,map,roughness:.88}))
 }
 // The same plate, rim and rivets on every face of an iron block.
 function ironFinish(){
  const n=64,pixels=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const rim=Math.min(x,y,n-1-x,n-1-y),u=Math.min(x,n-1-x)-10,v=Math.min(y,n-1-y)-10
   const light=(rim<3?176:222)+(u*u+v*v<13?33:0)+9*Math.sin(x*1.9+y*.13)+6*Math.cos(y*2.7-x*.31)
   pixels.set([light,light,light,255].map(c=>Math.min(255,c)),(n*y+x)*4)
  }
  const map=new T.DataTexture(pixels,n,n)
  map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;map.needsUpdate=true
  return new T.MeshStandardMaterial({color:'#8b9aa4',map,roughness:.5,metalness:.25})
 }
 const safe=str=>String(str).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const shapes=['白紙','四脚','背もたれ','三段','作業台','二人掛け','すのこ','ハンガー','L字台','階段棚','八角卓']
 const key='campWoodDrawings.v1'
 const code=([x,y,z])=>x+N*y+N*N*z
 const unpack=i=>[i%N,Math.floor(i/N)%N,Math.floor(i/N/N),0]
 // A drawing contains only wood positions, never inventory or rock IDs.
 function drawings(){
  try{
   const a=JSON.parse(localStorage.getItem(key)||'[]')
   return a.filter(p=>typeof p?.name==='string'&&p.name.length<=16&&
    typeof p.role==='string'&&(p.role===''||Object.hasOwn(Game.roles,p.role))&&Array.isArray(p.wood)&&p.wood.length&&
    p.wood.length<=N**3&&p.wood.every((v,i)=>Number.isInteger(v)&&v>=0&&v<N**3&&(!i||v>p.wood[i-1])))
  }catch{return null}
 }
 const eraser=()=>CampIcons.svg('<path d="M2 14 14 2l8 8-11 11H8Z" fill="#fd907c"/><path d="m2 14 5-5 8 8-4 4H8Z" fill="#ffe8c0"/><path d="M9 21h13"/>',20,'eraser')
 const blank=()=>CampIcons.svg('<path fill="#fff0c8" d="M5 2h9l6 6v14H5Z"/><path d="M14 2v6h6Z" fill="#51c9b3"/><path d="M9 13h7m-7 4h5" stroke="#b98a52"/>',20,'blank')
 const zoomIcon=()=>CampIcons.svg('<path d="m15 15 6 6" stroke-width="5"/><path d="m16 16 5 5" stroke-width="2.3" stroke="#fabe60"/><circle cx="10" cy="10" r="8" fill="#91dedc"/><path d="M6 10h8m-4-4v8" stroke-width="2.4"/>',17,'zoomIn')
 // Isometric thumbnails follow the actual occupied cells, including the
 // player's edits. Only the exposed faces towards the viewer need painting.
 function thumbnail(blocks){
  const visible=new Set(blocks.map(b=>b.join()))
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,paths=''
  for(const [x,y,z] of blocks.slice().sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2])){
   const u=(x-z)*8,v=(x+z)*4-y*10
   x0=Math.min(x0,u-8);x1=Math.max(x1,u+8);y0=Math.min(y0,v-10);y1=Math.max(y1,v+8)
   const path=(shade,d)=>{paths+='<path fill="'+shade+'" d="M'+u+' '+v+d+'Z"/>'}
   if(!visible.has([x,y,z+1,0].join()))path('#b97441','m0 8 -8 -4v-10l8 4')
   if(!visible.has([x+1,y,z,0].join()))path('#814727','m0 8 8 -4v-10l-8 4')
   if(!visible.has([x,y+1,z,0].join()))path('#f0b978','m0 -2 -8 -4 8 -4 8 4')
  }
  return '<svg viewBox="'+[x0-2,y0-2,x1-x0+4,y1-y0+4].join(' ')+'" aria-hidden="true" stroke="#683d27" stroke-width=".54" stroke-linejoin="round">'+paths+'</svg>'
 }
 function example(n){
  const parts=new Map()
  function fill(x,y,z,w,h,d,m=0){
   for(let a=x;a<x+w;a++)for(let b=y;b<y+h;b++)for(let c=z;c<z+d;c++)parts.set([a,b,c].join(),[a,b,c,m])
  }
  if(n===1){for(let x of [2,7])for(let z of [3,6])fill(x,0,z,1,3,1)
   fill(2,3,3,6,1,4)}
  if(n===2){
   for(let x of [3,5])for(let z of [3,5])fill(x,0,z,1,1,1)
   fill(3,1,3,3,1,3);fill(3,2,3,1,2,1);fill(5,2,3,1,2,1);fill(3,4,3,3,1,1)
  }
  if(n===3){
   for(let x of [2,7])fill(x,0,4,1,7,2)
   for(let y of [0,3,6])fill(3,y,4,4,1,2)
  }
  if(n===4){
   for(let x of [1,4,8])fill(x,0,4,1,3,3)
   fill(1,3,4,4,1,3);fill(5,3,4,4,1,3)
   fill(1,4,4,4,1,1);fill(1,4,5,1,1,2);fill(4,4,5,1,1,2)
  }
  if(n===5){
   for(const x of [1,8])fill(x,0,3,1,3,4)
   fill(2,1,3,6,1,4);fill(1,2,3,8,2,1)
  }
  if(n===6){
   for(const x of [3,6])fill(x,0,1,1,1,8)
   fill(3,1,1,4,1,8);fill(3,2,1,4,2,1)
  }
  if(n===7){
   for(const x of [2,7]){fill(x,0,3,1,1,3);fill(x,1,4,1,6,1)}
   fill(2,7,4,6,1,1)
  }
  if(n===8){
   for(const [x,z] of [[1,1],[7,1],[7,3],[1,7],[3,7],[3,3]])fill(x,0,z,1,3,1)
   fill(1,3,1,7,1,3);fill(1,3,4,3,1,4)
  }
  if(n===9){
   for(let i=0;i<3;i++){
    fill(1+2*i,0,4,1,6-i*2,2)
    fill(2+2*i,5-i*2,4,2,1,2)
   }
   fill(7,0,4,1,1,2);fill(1,0,4,7,1,2)
  }
  if(n===10){
   fill(4,0,4,2,3,2);fill(3,0,3,4,1,4)
   fill(2,3,3,6,1,4);fill(3,3,2,4,1,6)
  }
  return [...parts.values()]
 }
 function open(available,original,apply){
  const dialog=document.createElement('dialog')
  dialog.id='craft'
  document.body.append(dialog)
  const roles=Game.roles
  dialog.innerHTML=`
  <header><b>${icon('hammer',25)}オリジナル家具</b><span id="craftDims"></span><button class="circle" id="quitCraft" aria-label="戻る">${icon('x')}</button></header>
  <div class="workshop">
   <div class="benchSide">
    <div id="workView"><canvas></canvas>
    <div class="viewTools"><button id="angle" aria-label="視点を戻す" title="視点を戻す">${icon('rotate',19)}</button>
     <button id="backStep" title="元に戻す" aria-label="元に戻す">${CampIcons.icon('undo',20)}</button>
     <button id="forwardStep" title="やり直す" aria-label="やり直す">${CampIcons.icon('redo',20)}</button></div>
    <label class="craftZoom">${zoomIcon()}<input type="range" id="craftZoom" min=".55" max="2.1" step=".05" value="1" aria-label="拡大・縮小"></label>
    <small id="tip">面をタップして積む ・ ドラッグで回転</small></div>
    <div class="materials"><button data-mat="0" title="板材" aria-label="板材">${Pictos.art('lumber',24)}板材</button><button data-mat="1" title="自然石" aria-label="自然石">${Pictos.art('stone',24)}自然石</button><button data-mat="3" title="鉄" aria-label="鉄">${Pictos.art('iron',24)}鉄</button><button data-mat="2" title="外す" aria-label="外す">${eraser()}外す</button>
     <button data-shape="0" title="白紙に戻す" aria-label="白紙に戻す">${blank()}</button></div>
    <div id="rockTray" hidden><select id="stonePick" aria-label="使用する自然石"></select><button id="stoneTurn">90° 回転</button></div>
   </div>
   <section class="designSide">
    <label>用途<select id="role"><option value="">何に使う？</option>${Object.entries(roles).map(([k,[v]])=>'<option value="'+k+'">'+v+'</option>').join('')}</select></label>
    <label>作品名<input id="craftName" maxlength="16" placeholder="名前は自由です"></label>
    <p id="roleInfo"></p>
    <div class="bill"><b>材料</b><small>必要数 ／ 所持数</small><div id="bill"></div><details><summary id="timberInfo"></summary><small>25cm角の外面に厚さ18mmの板を張り、内側に補強材を入れます。板材は1本30 L相当、加工ロス35%。自然石は元の形で使います。</small></details></div>
    <p id="craftWarn" role="status"></p><button id="finishCraft" class="go"><span>${original?'変更を反映':'置く場所を選ぶ'}<span id="craftTime"></span></span> ${icon('next',20)}</button>
   </section>
   <section class="craftGallery" aria-label="設計図">
    <nav><button id="shapeTab">木製</button><button id="stoneTab" aria-label="自然石の設計図">自然石</button><button id="planTab"></button>
     <button id="savePlan">${CampIcons.icon('save',17)}<span></span></button></nav>
    <div class="examples"></div>
   </section>
  </div>`
  const q=id=>dialog.querySelector('#'+id),canvas=dialog.querySelector('canvas')
  if(original){q('craftName').value=original.title;q('role').value=original.role}
  const gallery=dialog.querySelector('.examples'),save=q('savePlan')
  const plans=drawings(),templates=shapes.map((name,i)=>({name,blocks:example(i)})).slice(1)
  let tab,stonePlans
  function woodIds(blocks){return blocks.map(code).sort((a,b)=>a-b)}
  function blueprint(){
   if(!cells.length||cells.some(b=>b[3]))return null
   return {name:q('craftName').value.trim(),role:q('role').value,wood:woodIds(cells)}
  }
  function locate(p){
   if(!p||!plans)return -1
   return plans.findIndex(a=>a.name===p.name&&a.role===p.role&&a.wood.join()===p.wood.join())
  }
  function selection(){
   const p=blueprint(),index=locate(p),match=p?.wood.join()
   const label=!plans?'端末に保存できません':!cells.length?'板材で形を作ると保存できます':!p?'自然石や鉄を含む図面は保存できません':index>=0?'この図面の保存を解除':'木製の設計図をこの端末に保存'
   save.disabled=!p||!plans
   save.title=save.dataset.tip=label
   save.setAttribute('aria-label',label);save.setAttribute('aria-pressed',index>=0)
   save.querySelector('span').textContent=index>=0?'保存を解除':cells.length&&!p?'木製のみ':'図面を保存'
   for(const b of gallery.querySelectorAll('button')){
    const i=tab==='plan'?+b.dataset.blueprint:tab==='stone'?+b.dataset.stoneShape:+b.dataset.shape-1
    const selected=tab==='plan'?i===index:tab==='stone'?!b.disabled&&stonePlans[i].blocks.length===cells.length&&
     cells.every((c,j)=>c.join()===stonePlans[i].blocks[j].join()):match===woodIds(templates[i].blocks).join()
    b.setAttribute('aria-pressed',selected)
   }
  }
  function showPlans(next){
   tab=next==='plan'&&!plans?.length?'shape':next
   for(const id of ['shape','stone','plan'])q(id+'Tab').setAttribute('aria-pressed',id===tab)
   q('planTab').textContent='保存済み '+(plans?.length||0)
   q('planTab').disabled=!plans?.length
   gallery.dataset.tab=tab
   if(tab==='stone'&&!stonePlans)stonePlans=stoneExamples()
   const designs=tab==='stone'?stonePlans:tab==='plan'?plans:templates
   const ranked=designs.map((p,i)=>{
    const {wood,stone}=Layout.cost(tab==='plan'?p.wood.map(unpack):p.blocks,s)
    return {p,i,cost:wood+stone}
   }).sort((a,b)=>a.cost-b.cost)
   gallery.innerHTML=ranked.map(({p,i})=>{
    const cells=tab==='plan'?p.wood.map(unpack):p.blocks
    const {wood,stone}=Layout.cost(cells,s),title=safe(p.name||roles[p.role]?.[0]||'図面 '+(i+1))
    let hint=title+' ・ 板材 '+wood
    if(tab==='stone'){
     const need=stone+'個',missing=safe(p.missing)
     hint+=' ・ 自然石 '+need+(missing?' ・ '+missing:'')
     const name=title.replace(/^.*の/,'<span>$&</span>')
     return '<button data-stone-shape="'+i+'" title="'+hint+'" aria-label="'+hint+'"'+(missing?' disabled':'')+'><img alt="" src="'+p.img+'"><small>'+name+'</small><em><span>石 </span>'+need+(missing?'・'+missing.replace(/^自然石\s*/,''):'')+'</em></button>'
    }
    return '<button '+(tab==='plan'?'data-blueprint="'+i+'"':'data-shape="'+(i+1)+'"')+' title="'+hint+'" aria-label="'+hint+'">'+thumbnail(cells)+'<small>'+title+'</small></button>'
   }).join('')
   gallery.scrollTop=0;selection()
  }
  save.onclick=()=>{
   const p=blueprint(),index=locate(p)
   if(!plans||!p)return
   const next=plans.slice()
   if(index<0)next.unshift(p)
   else next.splice(index,1)
   try{localStorage.setItem(key,JSON.stringify(next))}
   catch{q('craftWarn').textContent='端末に保存できませんでした。';return}
   plans.splice(0,plans.length,...next)
   showPlans('plan')
  }
  for(const id of ['shape','stone','plan'])q(id+'Tab').onclick=()=>showPlans(id)
  gallery.onclick=e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled)return
   if(tab==='stone'){
    const p=stonePlans[+b.dataset.stoneShape]
    if(!p||p.missing)return
    replace(p.blocks.map(c=>c.slice()),p)
   }else{
    const p=tab==='plan'?plans[+b.dataset.blueprint]:null
    replace(p?p.wood.map(unpack):example(+b.dataset.shape),p)
   }
   setMode(0)
  }
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,8,-8,.1,100)
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const sun=new T.DirectionalLight(0xffe6b3,2.55)
  sun.position.set(5,12,7)
  sun.castShadow=true;sun.shadow.normalBias=.035
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:12,bottom:-8,near:.1,far:35})
  sun.shadow.camera.updateProjectionMatrix()
  scene.add(sun,new T.HemisphereLight(0xfffdf6,0xe6d0ca,1.94))
  const floor=new T.Mesh(new T.BoxGeometry(N,.28,N),new T.MeshStandardMaterial({color:'#90a984'}))
  floor.position.set(0,-.15,0);floor.receiveShadow=true;scene.add(floor)
  const grid=new T.GridHelper(N,N,0xe3f0d4,0xdde5c5);scene.add(grid)
  const ghost=new T.Mesh(block,new T.MeshBasicMaterial({transparent:true,opacity:.56,depthWrite:false}))
  ghost.visible=false;scene.add(ghost)
  let az=.58,tilt=.56,mode=0,zoom=1,cells=original?.blocks.map(b=>b.slice())||[],pieces=[],past=[],future=[],pointer
  let rotation=0,rockId=0
  const rocks=new Map(),mats=woodFinish(),iron=ironFinish()
  function part(o,b){
   const [x,y,z,m,id,r]=b,[w,h,d]=Stones.size(b)
   if(m===1&&!rocks.has(id)){
    const data=Stones.data(id),g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(data.faces.flat(2),3));g.computeVertexNormals()
    rocks.set(id,[g,new T.MeshStandardMaterial({color:data.tint,flatShading:true,side:T.DoubleSide})])
   }
   const [geometry,material]=m===2?[block,iron]:m?rocks.get(id):[block,mats[(x*7+y*5+z*2)%mats.length]]
   o.geometry=geometry;if(o!==ghost)o.material=material
   o.position.set(x+w/2-5,y+h/2,z+d/2-5)
   o.rotation.y=-(r||0)*Math.PI/2
  }
  // Render the actual uncut rocks in one strip, with a single GPU readback.
  // The workbench shares geometry and materials with these previews.
  function stoneExamples(){
   const designs=StoneFurniture.templates(available.stones),w=168,h=104,width=w*designs.length
   const display=new T.Scene(),key=new T.DirectionalLight(0xffebcb,2.5)
   key.position.set(3,6,4);display.add(key,new T.HemisphereLight(0xfff8ed,0xb3baca,2.1))
   const lens=new T.OrthographicCamera(-w/h,w/h,1,-1,.01,50)
   lens.position.set(9,8,15);lens.lookAt(0,0,0);lens.updateMatrixWorld()
   const rt=new T.WebGLRenderTarget(width,h,{samples:2}),previous=renderer.getRenderTarget()
   rt.texture.colorSpace=T.SRGBColorSpace;rt.scissorTest=true
   const pixels=new Uint8Array(width*h*4)
   try{
    for(const [i,p] of designs.entries()){
     const model=new T.Group()
     for(const b of p.blocks){
      const o=new T.Mesh(block,mats[0]);part(o,b);model.add(o)
     }
     const box=new T.Box3().setFromObject(model)
     model.position.copy(box.getCenter(new T.Vector3())).negate()
     const size=box.translate(model.position).applyMatrix4(lens.matrixWorldInverse).getSize(new T.Vector3())
     lens.zoom=1.92/Math.max(size.x*h/w,size.y);lens.updateProjectionMatrix()
     rt.viewport.set(i*w,0,w,h);rt.scissor.copy(rt.viewport)
     renderer.setRenderTarget(rt)
     display.add(model);renderer.render(display,lens);display.remove(model)
    }
    renderer.readRenderTargetPixels(rt,0,0,width,h,pixels)
   }finally{renderer.setRenderTarget(previous);rt.dispose()}
   const out=document.createElement('canvas')
   out.width=w;out.height=h
   const ctx=out.getContext('2d'),data=ctx.createImageData(w,h)
   return designs.map((p,i)=>{
    for(let row=0;row<h;row++){
     const start=(row*width+i*w)*4
     data.data.set(pixels.subarray(start,start+w*4),(h-1-row)*w*4)
    }
    ctx.putImageData(data,0,0)
    return {...p,img:out.toDataURL()}
   })
  }
  function tray(){
   const ids=available.stones.filter(id=>!cells.some(c=>c[3]===1&&c[4]===id))
   if(!ids.includes(rockId))rockId=ids[0]||0
   q('rockTray').hidden=mode!==1
   q('stonePick').innerHTML=ids.length?ids.map(id=>'<option value="'+id+'">'+Stones.summary(id,rotation)+'</option>').join(''):'<option value="0">手持ちの自然石がありません</option>'
   q('stonePick').value=String(rockId);q('stoneTurn').disabled=!ids.length
   if(mode===1)q('tip').textContent=rockId?'石を選んで、置く面をタップ':'「素材集め」で石を拾えます'
  }
  q('stonePick').onchange=e=>{rockId=+e.target.value;ghost.visible=false;render()}
  q('stoneTurn').onclick=()=>{rotation=(rotation+1)%4;ghost.visible=false;tray();render()}
  const render=()=>{if(dialog.open&&canvas.width&&canvas.height)renderer.render(scene,camera)}
  function view(){
   const {width:w,height:h}=canvas.getBoundingClientRect()
   if(!dialog.open||w<2||h<2)return
   const scale=Math.min(w/14.5,h/12.2)*zoom,ratio=Math.min(devicePixelRatio||1,1.7)
   if(renderer.getPixelRatio()!==ratio||canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))
    renderer.setDrawingBufferSize(w,h,ratio)
   Object.assign(camera,{left:-w/(2*scale),right:w/(2*scale),top:h/(2*scale),bottom:-h/(2*scale)})
   const y=Math.max(1.65,...cells.map(b=>b[1]/2+.18))
   camera.position.set(30*Math.cos(tilt)*Math.sin(az),y+30*Math.sin(tilt),30*Math.cos(tilt)*Math.cos(az))
   camera.lookAt(0,y,0);camera.updateProjectionMatrix();render()
  }
  function bill(){
   const c=Layout.timber(cells,s),role=q('role').value
   const reuse=original?.woodPaid!=null&&Layout.sameWood(original,{type:'custom',blocks:cells})
   if(reuse)c.wood=Layout.refund(original,s)
   const design={type:'custom',blocks:cells,woodPaid:original?.woodPaid,wear:original?.wear,mended:original?.mended}
   const unchanged=original&&reuse&&original.woodPaid!=null&&Layout.assembly({...s,layout:[original]},[design]).total===0
   const total=unchanged?0:Layout.assemblyMinutes(design)
   q('craftTime').innerHTML=actionImpact({time:'組立 '+Game.durationText(total),hp:0,stress:0})
   q('timberInfo').textContent=reuse?'元の板材を再利用します。':'外面 '+c.faces+' 枚・補強込み '+c.litres.toFixed(1)+' L ・ DIY −'+Skills.saving(s)+'%'
   q('roleInfo').textContent=role?roles[role][1]:'形は自由。効果は用途で決まります。'
   const size=cells.length?Layout.bounds(cells).size:null
   const height=Math.max(0,...cells.map(b=>b[1]+Stones.size(b)[1]))
   q('craftDims').textContent=size?[...size.map(n=>n*100),height*25].join(' × ')+' cm':'1マス 25 cm'
   q('craftDims').title='幅 × 奥行き × 高さ'
   q('bill').innerHTML=['wood','stone',...(c.iron||mode===3?['iron']:[])].map(k=>'<span class="'+(c[k]>(available[k]||0)?'missing':'')+'">'+Pictos.amount(k==='wood'?'lumber':k,c[k])+' / '+(available[k]||0)+'</span>').join('')
   const error=!cells.length?'材料を置くか、見本を選ぼう':!role?'用途を選ぼう':role==='grill'&&(!c.stone&&!c.iron||!cells.some(b=>!b[3]))?'台には木と自然石が必要です':c.wood>available.wood||c.stone>available.stone||c.iron>(available.iron||0)?'材料が足りません。':''
   q('craftWarn').textContent=error||ReclaimNews.lastPlate((available.iron||0)-c.iron,c.iron);q('finishCraft').disabled=!!error
   q('backStep').disabled=!past.length;q('forwardStep').disabled=!future.length
   dialog.querySelector('[data-shape="0"]').disabled=!cells.length
   selection()
  }
  function redraw(){
   ghost.visible=false
   for(const o of pieces)scene.remove(o)
   tray();pieces=cells.map((b,i)=>{
    const obj=new T.Mesh(block,mats[0]);part(obj,b);obj.userData.index=i
    obj.castShadow=obj.receiveShadow=true;scene.add(obj);return obj
   })
   renderer.shadowMap.needsUpdate=true
   view();bill()
  }
  function draft(){return {cells,name:q('craftName').value,role:q('role').value}}
  function restore(p){
   cells=p.cells;q('craftName').value=p.name;q('role').value=p.role;redraw()
  }
  function replace(next,p){
   past.push(draft());if(past.length>90)past.shift();future=[]
   if(p)restore({...p,cells:next})
   else{cells=next;redraw()}
  }
  function setMode(i){
   mode=i;ghost.visible=false;render()
   for(const b of dialog.querySelectorAll('[data-mat]'))b.setAttribute('aria-pressed',+b.dataset.mat===mode)
   q('tip').textContent=(i===2?'タップで材料を丸ごと外す':'面をタップして積む')+' ・ ドラッグで回転';tray()
   if(i===3)q('tip').textContent='面をタップして積む ・ 鉄は'+Layout.ironPack+'個で鉄板1枚'
   bill()
  }
  const ray=new T.Raycaster()
  function hit(e){
   const r=canvas.getBoundingClientRect()
   if(!r.width||!r.height)return
   ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
   const h=ray.intersectObjects([...pieces,floor],false)[0]
   if(!h)return
   const i=h.object.userData.index
   if(mode===2)return i==null?null:{next:cells[i],i}
   if(mode===1&&!rockId)return
   const next=mode===1?[0,0,0,1,rockId,rotation]:[0,0,0,mode===3?2:0]
   const size=Stones.size(next),point=[h.point.x+5,h.point.y,h.point.z+5]
   for(let j=0;j<3;j++)next[j]=Math.max(0,Math.min(N-size[j],Math.round(point[j]-size[j]/2)))
   if(i==null)next[1]=0
   else{
    const normal=h.face.normal.clone().transformDirection(h.object.matrixWorld).toArray()
    const axis=normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)))
    next[axis]=cells[i][axis]+(normal[axis]>0?Stones.size(cells[i])[axis]:-size[axis])
   }
   if(size.some((d,j)=>next[j]<0||next[j]+d>N)||cells.some(c=>Stones.intersects(c,next)))return
   return {next,i}
  }
  // Pinch zooms like the slider. A second finger cancels the tap of the first,
  // so a pinch never adds or removes a block.
  const fingers=TwoFinger.create()
  canvas.onpointerdown=e=>{
   fingers.down(e);canvas.setPointerCapture(e.pointerId)
   if(fingers.count>1){pointer=null;return}
   pointer={id:e.pointerId,x:e.clientX,y:e.clientY,az,tilt,moved:false}
  }
  canvas.onpointermove=e=>{
   const g=fingers.move(e)
   if(fingers.count>1){if(g){zoom=Math.max(.55,Math.min(2.1,zoom*g.scale));q('craftZoom').value=zoom;view()}return}
   if(pointer&&pointer.id!==e.pointerId)return
   ghost.visible=false
   if(pointer){
    let x=e.clientX-pointer.x,y=e.clientY-pointer.y
    if(Math.hypot(x,y)>4)pointer.moved=true
    if(pointer.moved){az=pointer.az-x*.011;tilt=Math.max(.07,Math.min(1.56,pointer.tilt+y*.01));view()}
    return
   }
   let h=hit(e)
   if(h){part(ghost,h.next);ghost.visible=true;ghost.scale.setScalar(mode===2?1.04:1);ghost.material.color.set(mode===2?'#ff4735':mode===1?'#cae7ec':mode===3?'#b9c8d2':'#ffca5b')}
   render()
  }
  canvas.onpointerup=e=>{
   const multi=fingers.busy();fingers.up(e)
   if(pointer?.id!==e.pointerId)return
   if(!pointer.moved&&!multi){
    let h=hit(e)
    if(h)replace(mode===2?cells.filter((_,i)=>i!==h.i):[...cells,h.next])
   }
   pointer=null
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{fingers.up(e);if(pointer?.id===e.pointerId)pointer=null}
  canvas.onpointerleave=()=>{ghost.visible=false;render()}
  q('craftZoom').oninput=e=>{zoom=+e.target.value;view()}
  canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.55,Math.min(2.1,zoom-e.deltaY*.001));q('craftZoom').value=zoom;view()}
  q('angle').onclick=()=>{az=.58;tilt=.56;q('craftZoom').value=zoom=1;view()}
  q('backStep').onclick=()=>{if(past.length){future.push(draft());restore(past.pop())}}
  q('forwardStep').onclick=()=>{if(future.length){past.push(draft());restore(future.pop())}}
  for(let b of dialog.querySelectorAll('[data-mat]'))b.onclick=()=>setMode(+b.dataset.mat)
  dialog.querySelector('[data-shape="0"]').onclick=()=>replace([])
  q('craftName').oninput=selection
  q('role').onchange=bill
  q('finishCraft').onclick=()=>{
   const role=q('role').value,title=q('craftName').value.trim()||roles[role][0]
   const err=apply({type:'custom',title,role,blocks:cells})
   if(err)q('craftWarn').textContent=err
   else dialog.close()
  }
  q('quitCraft').onclick=()=>dialog.close()
  // Drop the old gesture without losing the draft or resetting the camera.
  function resize(){pointer=null;ghost.visible=false;view()}
  const observer=new ResizeObserver(resize)
  window.addEventListener('yaeiviewport',resize)
  dialog.onclose=()=>{
   observer.disconnect()
   window.removeEventListener('yaeiviewport',resize)
   for(const o of [floor,grid,ghost]){if(o!==ghost)o.geometry.dispose();o.material.dispose()}
   for(const [g,m] of rocks.values()){g.dispose();m.dispose()}
   mats[0].map.dispose();iron.map.dispose();iron.dispose();mats.forEach(m=>m.dispose())
   sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();dialog.remove()
  }
  dialog.showModal();observer.observe(canvas);showPlans(cells.some(c=>c[3]===1)?'stone':'shape');setMode(0);redraw()
 }
 return {open,example,safe}
})()
