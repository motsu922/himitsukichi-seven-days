// Render the same animated model as the game, independently of the field
// camera, so trying clothes on never changes the player's saved viewpoint.
function FittingRoom(canvas){
 const T=THREE,rig=Camper(),stage=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,12)
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2.5))
 const key=new T.DirectionalLight(0xffeac6,2.48),rim=new T.DirectionalLight(0xfff7d5,2.37)
 key.position.set(3,4,5);rim.position.set(-3,2,-3)
 stage.add(rig.root,new T.HemisphereLight(0xfff8e9,0xe5d2bd,1.56),key,rim)
 let close=false,yaw=.32,elevation=.03,drag,frame=0,stopped=false
 const schedule=()=>{if(!frame&&!stopped)frame=requestAnimationFrame(draw)}
 function draw(){
  frame=0
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h||stopped)return
  const scale=renderer.getPixelRatio()
  if(canvas.width!==Math.floor(w*scale)||canvas.height!==Math.floor(h*scale))renderer.setSize(w,h,false)
  // Keep the widest brim and the top of a bun visible in portrait mode.
  const span=close?Math.max(.291,.24*h/w):Math.max(1.035,.55*h/w)
  const center=close?1.572:.9
  cam.left=-span*w/h;cam.right=-cam.left;cam.top=span;cam.bottom=-span
  const pitch=close?elevation:.108
  cam.position.set(0,center+4.5*Math.sin(pitch),4.5*Math.cos(pitch));cam.lookAt(0,center,0);cam.updateProjectionMatrix()
  rig.root.rotation.y=yaw
  rig.pose(.22,{hat:true,grounded:false,focus:-.045,look:0})
  renderer.render(stage,cam)
 }
 function turn(delta){yaw+=delta;schedule()}
 canvas.onpointerdown=e=>{
  if(drag)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  if(close)elevation=Math.max(-.46,Math.min(.62,elevation+(e.clientY-drag.y)*.006))
  turn((e.clientX-drag.x)*.018);drag.x=e.clientX;drag.y=e.clientY
 }
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?.26:-.26)}
  if(close&&(e.key==='ArrowUp'||e.key==='ArrowDown')){
   e.preventDefault();elevation=Math.max(-.46,Math.min(.62,elevation+(e.key==='ArrowUp'?.12:-.12)));schedule()
  }
 }
 const resize=new ResizeObserver(schedule);resize.observe(canvas)
 return {
  turn,outfit(data){rig.outfit(data);schedule()},toggle(){close=!close;schedule();return close},
  dispose(){
   stopped=true;cancelAnimationFrame(frame);resize.disconnect()
   VisitRelease(stage);renderer.dispose();renderer.forceContextLoss()
  }
 }
}
