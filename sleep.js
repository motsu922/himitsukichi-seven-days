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
 const owns=k=>typeof CampScore!=='undefined'&&CampScore.owns(s,k)
 const lift=owns('mat')?.087:0,down=owns('down')
 const restY=height+lift*cos(slope),restZ=bed.z+lift*sin(slope)
 let pad
 if(lift){
  // Crosswise air chambers, raised side rails and a valve at the foot.
  w.box(0,.034,0,.834,.058,2.024,'#cb8121')
  for(let k=-11;k<=11;k++){
   const z=.088*k
   w.rod([-.42,.042,z],[.42,.042,z],.048,k%2?'#f8bd41':'#ffd25a',.048,10)
  }
  for(const x of [-.423,.423])w.rod([x,.05,-1.014],[x,.05,1.014],.049,'#e79c24')
  w.rod([.36,.064,.956],[.36,.105,.956],.031,'#354153')
  pad=w.flush('sleepMat');layers.add(pad)
 }
 // Keep the rolled cover at the foot until the camper is lying down.
 let quilt
 if(down){
  // Continuous sections keep the quilt closed between the lofted baffles.
  // Taper towards the feet, leaving room for the elbows and folded hands.
  const navy='#23334c',shell='#d95328',trim='#ffaf53'
  function section(u){
   const loft=sin(PI*10*u),shoulder=ease(u*1.52),neck=ease((u-.85)/.15)
   const width=.268+.13*shoulder-.067*neck+.02*loft*loft
   const height=.157+.045*shoulder-.04*neck+.024*loft*loft
   return a=>[width*cos(a),height*(1+sin(a)),.015-1.436*u]
  }
  let prev=section(0)
  for(let k=1;k<=40;k++){
   const next=section(k/40)
   for(let j=0;j<20;j++){
    const a=j*PI/10,b=(j+1)*PI/10
    w.quad(prev(a),next(a),next(b),prev(b),j>=10?'#ad3e24':k%8<4?shell:'#ec6d31')
   }
   w.rod(prev(.1*PI),next(.1*PI),.009,navy,.009,6)
   prev=next
  }
  w.blob(0,.155,.015,.268,.163,.081,'#bc4523',1)
  w.blob(0,.166,-1.42,.331,.17,.073,navy,1)
  // The hood wraps around the back of the head, clear of the face.
  const rim=(a,r,y)=>[r*cos(a),y,-1.566-r*sin(a)]
  for(let k=-2;k<14;k++){
   const a=k*PI/12,b=(k+1)*PI/12
   w.rod(rim(a,.265,.087),rim(b,.265,.087),.08,shell,.08,8)
   w.rod(rim(a,.215,.101),rim(b,.215,.101),.064,navy,.064,8)
   w.rod(rim(a,.241,.161),rim(b,.241,.161),.009,trim,.009,6)
  }
  quilt=w.flush('bedCover');quilt.position.set(0,lift,.95);layers.add(quilt)
 }else if(bed.type==='bed'||s.bag.includes(1)){
  for(let k=0;k<10;k++){
   const z=-k*.145
   w.blob(0,.12,z,.397-.005*k,.233,.11,k%2?'#387d7e':'#418d87',1)
   for(const side of [-1,1])w.rod([side*(.374-.008*k),.114,z+.075],[side*(.366-.008*k),.114,z-.075],.015,'#ffd089')
  }
  w.blob(0,.177,-1.36,.296,.19,.088,'#f2c572',1)
  quilt=w.flush('bedCover');quilt.position.set(0,lift,.892);layers.add(quilt)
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
  const slumber={x:stop.x+(bed.x-stop.x)*at,z:stop.z+(restZ-stop.z)*at,
   y:stop.y+(restY+.01-stop.y)*at,yaw:stop.angle+turn*f(.021,.055),
   slope:slopeAt,lie,stretch,settle:seated*(1-stretch),closed,breath,label}
  const reveal=f(0,.025)-f(.977,1)
  if(roof){
   gauze.opacity=1-.907*reveal
   roof.material=reveal>.001?gauze:original
  }
  if(pad){
   pad.visible=reveal>.02
   pad.scale.y=reveal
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
   sprite.position.set(.1+.2*q+.065*sin(PI*q*2),lift+.38+.85*q,-.73-.18*q)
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
  if(pad){pad.geometry.dispose();delete w.geo.sleepMat}
 }
 return {pose,dispose,destination}
}
