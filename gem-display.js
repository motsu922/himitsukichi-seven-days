// Gems and gold shown on shelves and decorative pieces. Drawn from the same
// list the comfort score uses, so what a visitor sees is what counts.
// Nothing here writes to the save.
function GemDisplay(w){
 const T=THREE,{sin,cos,hypot}=Math
 const group=new T.Group();group.name='GemDisplay';w.scene.add(group)
 // The open top board of each piece (the jar shelf's top board holds no jars).
 const tops={chest:.685,plant:.43,light:.87,bootStand:.61,jarShelf:1.625,vineShelf:.865,herbRail:.82}
 const looks={
  crystal:{color:'#dff6ff',emissive:'#6fc4e8',size:.07,shape:'tall'},
  amethyst:{color:'#a76ad8',emissive:'#5a2a8a',size:.075,shape:'gem'},
  ruby:{color:'#e2203f',emissive:'#7d0a1c',size:.08,shape:'gem'},
  goldFigure:{color:'#f2c14e',emissive:'#7a5410',size:.085,shape:'figure'},
  gold:{color:'#f2c14e',emissive:'#5b3d08',size:.06,shape:'jar'}
 }
 const materials={},geometry={
  gem:new T.OctahedronGeometry(1,0),
  tall:new T.OctahedronGeometry(1,0).scale(.7,1.5,.7),
  figure:new T.SphereGeometry(1,10,8),
  jar:new T.CylinderGeometry(.8,.9,1.6,10)
 }
 const material=k=>materials[k]||=(()=>{
  const {color,emissive}=looks[k]
  return new T.MeshStandardMaterial({color,emissive,emissiveIntensity:.35,metalness:k.startsWith('gold')?.85:.15,roughness:.25,flatShading:true})
 })()
 let key='',spots=[]
 function clear(){
  for(const m of group.children.slice())group.remove(m)
  spots=[]
 }
 function sync(s){
  const list=s?.layout&&typeof CampComfort!=='undefined'?CampComfort.displays(s).spots:[]
  const next=JSON.stringify(list.map(({piece,items})=>[piece.type,piece.x,piece.z,piece.r,items]))+(s?.site?.x??'')
  if(next===key)return
  key=next;clear()
  if(!s)return
  for(const {piece,items} of list){
   const item=Layout.absolute(s.layout,piece)
   const [width]=Layout.dimensions({...item,r:0})
   const height=tops[item.type]||Game.furnitureHeight?.[item.type]||.72
   const base=Layout.support(s.site,s.layout,item)+height
   const holder=new T.Group();holder.position.set(item.x,base,item.z);holder.rotation.y=-(item.r||0)*Math.PI/2
   items.forEach((k,i)=>{
    const look=looks[k]
    const mesh=new T.Mesh(geometry[look.shape],material(k))
    const along=(i-(items.length-1)/2)*Math.min(.32,width/3.2)
    mesh.scale.setScalar(look.size)
    mesh.position.set(along,look.size*(look.shape==='tall'?1.5:look.shape==='jar'?.8:1)+.004,0)
    mesh.userData.spin=k!=='gold'
    mesh.castShadow=false
    holder.add(mesh)
   })
   group.add(holder)
   spots.push({x:item.x,z:item.z,y:base,items})
  }
 }
 // A slow turn and a faint pulse so the finds read as finds from a distance.
 function frame(t){
  group.children.forEach((holder,j)=>holder.children.forEach((m,i)=>{
   if(m.userData.spin)m.rotation.y=t*.6+i+j
   m.material.emissiveIntensity=.45+.2*sin(t*2.1+i*1.7+j)
  }))
 }
 // The nearest shelf with something on it, within r metres of (x, z).
 function near(x,z,r=3){
  let best=null,d=r
  for(const p of spots){const e=hypot(p.x-x,p.z-z);if(e<d){d=e;best=p}}
  return best
 }
 // Visitors who come close to a shelf with finds on it are surprised once
 // per approach: a short hop, a look at the shelf and a speech bubble.
 const lines={ruby:'わっ、ルビーだ！',amethyst:'アメジスト、きれい！',crystal:'水晶が光ってる！',goldFigure:'金の置物！？',gold:'砂金だ！'}
 const seen=new Map(),point=new T.Vector3()
 function bubble(who){
  let el=seen.get(who)?.el
  if(!el){
   el=document.createElement('div');el.className='gemWow';el.hidden=true
   el.innerHTML='<b>！</b><span></span>'
   document.getElementById('ui')?.before(el)
  }
  return el
 }
 function react(who,x,z,y,t){
  let v=seen.get(who)
  if(!v){v={el:bubble(who),at:-99,spot:null,armed:true};seen.set(who,v)}
  const spot=near(x,z,2.6)
  if(!spot&&!near(x,z,6))v.armed=true
  if(spot&&v.armed){
   v.armed=false;v.at=t;v.spot=spot
   const text=lines[spot.items[0]]||'宝石だ！'
   v.el.lastChild.textContent=text;v.el.setAttribute('aria-label',text)
  }
  const u=t-v.at,active=u>=0&&u<2.6
  if(active&&v.el.isConnected&&w.cam){
   point.set(x,y+2.05,z).project(w.cam)
   const off=Math.abs(point.z)>1||Math.abs(point.x)>1||Math.abs(point.y)>1
   v.el.hidden=off
   if(!off){
    v.el.style.transform='translate3d('+Math.round((1+point.x)*innerWidth/2)+'px,'+Math.round((1-point.y)*innerHeight/2)+'px,0) translate(-50%,-100%)'
    v.el.style.opacity=String(Math.min(1,u*4,(2.6-u)*3))
   }
  }else if(!v.el.hidden)v.el.hidden=true
  return active?{u,spot:v.spot,hop:u<.9?.13*Math.abs(sin(u*Math.PI*2.2)):0,look:Math.atan2(v.spot.x-x,v.spot.z-z)}:null
 }
 function forget(who){const v=seen.get(who);v?.el.remove();seen.delete(who)}
 return {sync,frame,near,react,forget,get spots(){return spots}}
}
if(typeof module==='object')module.exports=GemDisplay
