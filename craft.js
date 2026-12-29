// Wood occupies a single cell. Stone records include a unique rock ID and quarter-turn rotation.
const Craft=(()=>{
 const T=THREE,N=10
 const colors=['#ba7340','#8d9795']
 const block=new T.BoxGeometry(.976,.976,.976)
 const mats=colors.map(c=>new T.MeshStandardMaterial({color:c,roughness:.94}))
 const safe=str=>String(str).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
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
  return [...parts.values()]
 }
 function open(available,original,apply){
  const dialog=document.createElement('dialog')
  dialog.id='craft'
  document.body.append(dialog)
  const roles=Game.roles
  dialog.innerHTML=`
  <header><b>${icon('hammer',25)}家具工作</b><button class="circle" id="quitCraft" aria-label="閉じる">${icon('x')}</button></header>
  <div class="workshop">
   <div class="benchSide">
    <div id="workView"><canvas></canvas>
    <div class="viewTools"><button id="angle" title="視点を戻す">${icon('rotate',19)}</button><button id="backStep">元に戻す</button><button id="forwardStep">やり直す</button></div>
    <small id="tip">面をタップして積む ・ ドラッグで回転</small></div>
    <div class="materials"><button data-mat="0" title="木材" aria-label="木材">${Pictos.art('wood',24)}</button><button data-mat="1" title="自然石" aria-label="自然石">${Pictos.art('stone',24)}</button><button data-mat="2" title="外す" aria-label="外す">${icon('x',20)}</button></div>
    <div id="rockTray" hidden><select id="stonePick" aria-label="使用する自然石"></select><button id="stoneTurn">90° 回転</button></div>
    <div class="examples"><span>形の例</span>${['四脚','背もたれ','三段','作業台','白紙'].map((n,i)=>'<button data-shape="'+((i+1)%5)+'">'+n+'</button>').join('')}</div>
   </div>
   <section class="designSide">
    <label>作品名<input id="craftName" maxlength="16" placeholder="好きな名前（任意）"></label>
    <label>何に使う？<select id="role"><option value="">自分で用途を選ぶ</option>${Object.entries(roles).map(([k,[v]])=>'<option value="'+k+'">'+v+'</option>').join('')}</select></label>
    <p id="roleInfo"></p>
    <div class="bill"><b>材料</b><small>必要数 ／ 所持数</small><div id="bill"></div><details><summary id="timberInfo"></summary><small>25cm角の外面に厚さ18mmの板を張り、内側に補強材を入れます。木材は1本30 L相当、加工ロス15%。自然石は元の形で使います。</small></details></div>
    <p id="craftWarn"></p><button id="finishCraft" class="go">${original?'変更を反映':'組み立てて配置'} ${icon('next',20)}</button>
   </section>
  </div>`
  const q=id=>dialog.querySelector('#'+id),area=q('workView'),canvas=dialog.querySelector('canvas')
  if(original){q('craftName').value=original.title;q('role').value=original.role}
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,8,-8,.1,100)
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
  const sun=new T.DirectionalLight(0xffe6b3,2.55)
  sun.position.set(5,12,7)
  scene.add(sun,new T.HemisphereLight(0xfffdf6,0xe6d0ca,1.94))
  const floor=new T.Mesh(new T.BoxGeometry(N,.28,N),new T.MeshStandardMaterial({color:'#90a984'}))
  floor.position.set(0,-.15,0);scene.add(floor)
  const grid=new T.GridHelper(N,N,0xe3f0d4,0xdde5c5);scene.add(grid)
  const ghost=new T.Mesh(block,new T.MeshBasicMaterial({transparent:true,opacity:.56,depthWrite:false}))
  ghost.visible=false;scene.add(ghost)
  let az=.58,tilt=.56,mode=0,zoom=1,cells=original?.blocks.map(b=>b.slice())||[],pieces=[],past=[],future=[],pointer
  let rotation=0,rockId=0
  const rocks=new Map()
  function part(o,b){
   const [x,y,z,m,id,r]=b,[w,h,d]=Stones.size(b)
   if(m&&!rocks.has(id)){
    const data=Stones.data(id),g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(data.faces.flat(2),3));g.computeVertexNormals()
    rocks.set(id,[g,new T.MeshStandardMaterial({color:data.tint,flatShading:true,side:T.DoubleSide})])
   }
   const [geometry,material]=m?rocks.get(id):[block,mats[0]]
   o.geometry=geometry;if(o!==ghost)o.material=material
   o.position.set(x+w/2-5,y+h/2,z+d/2-5)
   o.rotation.y=-(r||0)*Math.PI/2
  }
  function tray(){
   const ids=available.stones.filter(id=>!cells.some(c=>c[3]&&c[4]===id))
   if(!ids.includes(rockId))rockId=ids[0]||0
   q('rockTray').hidden=mode!==1
   q('stonePick').innerHTML=ids.length?ids.map(id=>'<option value="'+id+'">'+Stones.summary(id,rotation)+'</option>').join(''):'<option value="0">手持ちの自然石がありません</option>'
   q('stonePick').value=String(rockId);q('stoneTurn').disabled=!ids.length
   if(mode===1)q('tip').textContent=rockId?'石を選んで、置く面をタップ':'「素材集め」で石を拾えます'
  }
  q('stonePick').onchange=e=>{rockId=+e.target.value;ghost.visible=false;render()}
  q('stoneTurn').onclick=()=>{rotation=(rotation+1)%4;ghost.visible=false;tray();render()}
  const render=()=>renderer.render(scene,camera)
  function view(){
   const w=area.clientWidth,h=area.clientHeight,scale=Math.min(w/15,h/14)*zoom
   renderer.setSize(w,h,false)
   Object.assign(camera,{left:-w/(2*scale),right:w/(2*scale),top:h/(2*scale),bottom:-h/(2*scale)})
   const y=Math.max(1.65,...cells.map(b=>b[1]/2+.18))
   camera.position.set(30*Math.cos(tilt)*Math.sin(az),y+30*Math.sin(tilt),30*Math.cos(tilt)*Math.cos(az))
   camera.lookAt(0,y,0);camera.updateProjectionMatrix();render()
  }
  function bill(){
   const c=Layout.timber(cells),role=q('role').value
   const reuse=original?.woodPaid!=null&&Layout.sameWood(original,{type:'custom',blocks:cells})
   if(reuse)c.wood=original.woodPaid
   q('timberInfo').textContent=reuse?'元の木材を再利用します。':'外面 '+c.faces+' 枚・補強込み '+c.litres.toFixed(1)+' L。'
   q('roleInfo').textContent=role?roles[role][1]:'同じ形でも、用途に応じて効果が変わります。'
   q('bill').innerHTML=['wood','stone'].map(k=>'<span class="'+(c[k]>available[k]?'missing':'')+'">'+Pictos.amount(k,c[k])+' / '+available[k]+'</span>').join('')
   const error=!cells.length?'材料を置くか、形の例を選んでください。':!role?'用途を選んでください。':c.wood>available.wood||c.stone>available.stone?'材料不足です。「素材集め」で補充できます。':''
   q('craftWarn').textContent=error;q('finishCraft').disabled=!!error
   q('backStep').disabled=!past.length;q('forwardStep').disabled=!future.length
  }
  function redraw(){
   ghost.visible=false
   for(const o of pieces)scene.remove(o)
   tray();pieces=cells.map((b,i)=>{
    const obj=new T.Mesh(block,mats[0]);part(obj,b);obj.userData.index=i
    scene.add(obj);return obj
   })
   view();bill()
  }
  function replace(next){
   past.push(cells);if(past.length>90)past.shift();future=[];cells=next;redraw()
  }
  function setMode(i){
   mode=i;ghost.visible=false;render()
   for(const b of dialog.querySelectorAll('[data-mat]'))b.setAttribute('aria-pressed',+b.dataset.mat===mode)
   q('tip').textContent=(i===2?'タップで材料を丸ごと外す':'面をタップして積む')+' ・ ドラッグで回転';tray()
  }
  const ray=new T.Raycaster()
  function hit(e){
   const r=canvas.getBoundingClientRect()
   ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
   const h=ray.intersectObjects([...pieces,floor],false)[0]
   if(!h)return
   const i=h.object.userData.index
   if(mode===2)return i==null?null:{next:cells[i],i}
   if(mode===1&&!rockId)return
   const next=mode===1?[0,0,0,1,rockId,rotation]:[0,0,0,0]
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
  canvas.onpointerdown=e=>{pointer={x:e.clientX,y:e.clientY,az,tilt,moved:false};canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{
   ghost.visible=false
   if(pointer){
    let x=e.clientX-pointer.x,y=e.clientY-pointer.y
    if(Math.hypot(x,y)>4)pointer.moved=true
    if(pointer.moved){az=pointer.az-x*.011;tilt=Math.max(.07,Math.min(1.56,pointer.tilt+y*.01));view()}
    return
   }
   let h=hit(e)
   if(h){part(ghost,h.next);ghost.visible=true;ghost.scale.setScalar(mode===2?1.04:1);ghost.material.color.set(mode===2?'#ff4735':mode===1?'#cae7ec':'#ffca5b')}
   render()
  }
  canvas.onpointerup=e=>{
   if(pointer&&!pointer.moved){
    let h=hit(e)
    if(h)replace(mode===2?cells.filter((_,i)=>i!==h.i):[...cells,h.next])
   }
   pointer=null
  }
  canvas.onlostpointercapture=()=>pointer=null
  canvas.onpointerleave=()=>{ghost.visible=false;render()}
  canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.55,Math.min(2.1,zoom-e.deltaY*.001));view()}
  q('angle').onclick=()=>{az=.58;tilt=.56;zoom=1;view()}
  q('backStep').onclick=()=>{if(past.length){future.push(cells);cells=past.pop();redraw()}}
  q('forwardStep').onclick=()=>{if(future.length){past.push(cells);cells=future.pop();redraw()}}
  for(let b of dialog.querySelectorAll('[data-mat]'))b.onclick=()=>setMode(+b.dataset.mat)
  for(let b of dialog.querySelectorAll('[data-shape]'))b.onclick=()=>replace(example(+b.dataset.shape))
  q('role').onchange=bill
  q('finishCraft').onclick=()=>{
   const role=q('role').value,title=q('craftName').value.trim()||roles[role][0]
   const err=apply({type:'custom',title,role,blocks:cells})
   if(err)q('craftWarn').textContent=err
   else dialog.close()
  }
  q('quitCraft').onclick=()=>dialog.close()
  const observer=new ResizeObserver(view)
  dialog.onclose=()=>{
   observer.disconnect()
   for(const o of [floor,grid,ghost]){if(o!==ghost)o.geometry.dispose();o.material.dispose()}
   for(const [g,m] of rocks.values()){g.dispose();m.dispose()}
   renderer.dispose();renderer.forceContextLoss();dialog.remove()
  }
  dialog.showModal();observer.observe(area);setMode(0);redraw()
 }
 return {open,example,safe}
})()
