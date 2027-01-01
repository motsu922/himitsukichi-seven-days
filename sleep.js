// A single in-world bedtime routine. All motion follows the journey clock,
// so pausing or resuming leaves the bedding and the sleeper in sync.
function CampSleep(w,s,stop){
 const {bed}=stop,{sin,cos,atan2,max,min,PI}=Math,T=THREE
 const ease=v=>{v=max(0,min(1,v));return v*v*(3-2*v)}
 const cabin=bed.cover?.type==='cottage',inside=bed.type==='shelter'||bed.type==='bed'&&!bed.detached
 const roots=w.roots(),tent=inside&&Game.hasTent(s)
 const destination=tent?'テントへ':cabin||inside&&s.built.includes(6)?'コテージへ':inside?'シェルターへ':bed.type==='ground'?'野宿の場所へ':'寝床へ'
 const roof=!stop.sheltered&&inside&&(tent?w.geo.camp:w.geo.shelterRoof)
 const original=roof&&roof.material
 const gauze=roof&&new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,transparent:true,depthWrite:false})
 let yaw=-bed.r*PI/2,height=stop.ground(bed.x,bed.z),slope=0
 if(inside){
  const g=roots.shelter
  slope=g.rotation.x
  height=g.position.y-(bed.z-g.position.z)*Math.tan(slope)+(tent?.055:.135)
 }
 if(bed.type==='bed'){
  height=roots.bed.position.y+(s.built.includes(4)?.36:tent?.06:inside?.17:0)+.31
 }else if(bed.type==='vineBed'||bed.type==='astroBed'){
  // The woven daybed lies along local X with its pillow on the left.
  yaw+=PI/2
  height=Layout.support(s.site,Layout.initial(s),bed)+Game.furnitureHeight[bed.type]
 }else if(bed.type==='custom'){
  const [width,depth]=Layout.bounds(bed.blocks).size
  if(width>depth)yaw-=PI/2
  const top=max(...bed.blocks.map(b=>(b[1]+Stones.size(b)[1])/4))
  height=Layout.support(s.site,Layout.initial(s),bed)+top
 }else if(cabin){
  // The rotated bed position is local to a flat, raised room. The cutaway
  // follows the actor through the doorway, including the walk to the bed.
  height=Layout.base(s.site,bed.cover)+.04
 }else if(!inside){
  slope=atan2(stop.ground(bed.x,bed.z-.4)-stop.ground(bed.x,bed.z+.4),.8)
 }
 const distance=Math.hypot(bed.x-stop.x,bed.z-stop.z)
 const turn=atan2(sin(yaw-stop.angle),cos(yaw-stop.angle))
 const layers=new T.Group()
 layers.name='nightRest'
 layers.position.set(bed.x,height,bed.z);layers.rotation.set(slope,yaw,0)
 w.scene.add(layers)
 // Keep the rolled cover at the foot until the camper is lying down.
 let quilt
 if(bed.type==='bed'||s.bag.includes(1)){
  for(let k=0;k<10;k++){
   const z=-k*.145
   w.blob(0,.12,z,.397-.005*k,.233,.11,k%2?'#387d7e':'#418d87',1)
   for(const side of [-1,1])w.rod([side*(.374-.008*k),.114,z+.075],[side*(.366-.008*k),.114,z-.075],.015,'#ffd089')
  }
  w.blob(0,.177,-1.36,.296,.19,.088,'#f2c572',1)
  quilt=w.flush('bedCover');quilt.position.z=.892;layers.add(quilt)
 }
 // A small, camera-facing sleep cue stays legible behind a tent pole.
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=64
 const ctx=canvas.getContext('2d')
 ctx.lineCap=ctx.lineJoin='round'
 ctx.beginPath();ctx.moveTo(13,14);ctx.lineTo(51,14);ctx.lineTo(13,50);ctx.lineTo(51,50)
 ctx.strokeStyle='#203941';ctx.lineWidth=14;ctx.stroke()
 ctx.strokeStyle='#fff4cd';ctx.lineWidth=8;ctx.stroke()
 const map=new T.CanvasTexture(canvas)
 const signs=[0,1,2].map(()=>{
  const z=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:false}))
  z.renderOrder=12;layers.add(z);return z
 })
 function pose(u,t){
  const f=(a,b)=>ease((u-a)/(b-a))
  // Let the camper get into bed at walking speed, leaving most of the
  // night for sleep and a few seconds at dawn to stretch and stand up.
  const entry=f(0,.04),exit=f(.96,1),at=entry-exit
  const seated=stop.sheltered?1:f(.032,.061)-f(.934,.972),lie=f(.056,.1)-f(.87,.91)
  const closed=f(.088,.119)-f(.845,.877),stretch=f(.9,.925)-f(.925,.954)
  // A slow, slightly uneven breath lifts the shoulders and the top of
  // the quilt together. The head settles to either side between breaths.
  const phase=1.32*t+.32*sin(.39*t)+.12*sin(.17*t)
  const breath=sin(phase+.17*sin(phase))*(.9+.1*cos(.29*t))
  const shift=f(.271,.318)-f(.558,.611)+.52*(f(.715,.755)-f(.813,.862))
  const look=lie*(.025*breath-.49*shift)
  const step=distance*5.9*(entry+exit),walk=stop.sheltered?0:sin(PI*entry)+sin(PI*exit)
  const duck=tent?.87*(1-seated)*(f(.001,.012)-f(.985,.999)):0
  const slopeAt=slope*at
  const label=u<.04?(tent&&!stop.sheltered?'テントに入る':'寝る準備'):u<.061?'腰を下ろす':u<.1?'横になる':
   u<.86?'すやすや眠る':u<.91?'目を覚ます':u<.96?'朝の伸び':tent&&!stop.sheltered?'テントを出る':'起き上がる'
  const slumber={x:stop.x+(bed.x-stop.x)*at,z:stop.z+(bed.z-stop.z)*at,
   y:stop.y+(height+.01-stop.y)*at,yaw:stop.angle+turn*f(.021,.055),
   slope:slopeAt,lie,stretch,settle:seated*(1-stretch),closed,breath,label}
  const reveal=f(0,.025)-f(.977,1)
  if(roof){
   gauze.opacity=1-.907*reveal
   roof.material=reveal>.001?gauze:original
  }
  if(quilt){
   const cover=f(.083,.13)-f(.849,.896)
   quilt.visible=reveal>.02
   quilt.scale.set(1,.45+.55*cover,.085+.915*cover)
   quilt.rotation.x=.011*breath*cover
  }
  signs.forEach((sprite,k)=>{
   const q=(t*.26+k/3)%1
   sprite.visible=closed>.01&&!document.body.classList.contains('photoMode')
   sprite.position.set(.1+.2*q+.065*sin(PI*q*2),.38+.85*q,-.73-.18*q)
   sprite.scale.setScalar(.104+.17*q)
   sprite.material.opacity=closed*sin(PI*q)*(.69+.24*cos(.46*t))
   sprite.material.rotation=.16*sin(PI*q*2)
  })
  return {slumber,seated,walk,step,look,bendDown:duck,lean:.63*duck+.23*seated*(1-lie)-.37*stretch,focus:.13*seated-.33*stretch}
 }
 function dispose(){
  layers.removeFromParent()
  if(roof){roof.material=original;gauze.dispose()}
  signs.forEach(z=>z.material.dispose());map.dispose()
  if(quilt){quilt.geometry.dispose();delete w.geo.bedCover}
 }
 return {pose,dispose,destination}
}
