// Mime the chosen activity at the placed object, in the same scene and
// clock as a harvesting trip. The simulation owns all costs and rewards.
function DeviceAction(w,p){
 const k=String(p.i).split(':')[0],{sin,cos,PI,min,max}=Math
 const is=(...names)=>names.includes(k)
 const key='handheld-'+w.actor.root.id
 const cup=is('coffeeMaker','RFcart','RFtea','RFwine')
 const dessert=is('iceShaver','nutMill')
 const book=is('RFbookcase','RFdesk')
 const cue=k==='RFbilliards',watch=is('tv','projector','planetarium')
 const keyboard=is('synthesizer','RFpiano','RFmarimba','RFdrums','computer','gameConsole','pinball','RFfoosball')
 const craft=is('RFpottery','RFloom','RFwheel','sewingMachine','RFsailboat','RFeasel','RFbonsai','RFgreenhouse','RFterrarium')
 const listen=is('RFchimes','radio','boombox','turntable','guitarAmp','RFharp','RFcello')
 let prop,glow
 if(cup){
  w.rod([0,-.044,0],[0,.062,0],.053,'#e4d3ab',.068,20)
  w.rod([0,.062,0],[0,.064,0],.062,'#934522',.062,20)
 }else if(dessert){
  const ice=k==='iceShaver'
  w.rod([0,-.05,0],[0,.03,0],.053,'#ffedca',.102,20)
  w.rod([0,.023,0],[0,.034,0],.103,'#487770',.103,20)
  w.blob(0,.036,0,.094,ice?.078:.028,.094,ice?'#effaff':'#a86539')
  for(let j=0;j<8;j++)w.blob(.051*sin(j*2.4),ice?.094:.059,.051*cos(j*2.4),.014,.01,.013,ice?'#dd5067':'#efc086')
 }else if(cue){
  w.rod([0,0,-.46],[0,0,.79],.017,'#ad7340',.007,10)
  w.rod([0,0,-.48],[0,0,-.18],.019,'#352d23',.017,10)
  w.rod([0,0,.79],[0,0,.8],.008,'#5b92b2')
 }else if(book){
  for(const j of [-1,1]){
   w.box(.084*j,0,0,.168,.028,.224,'#692e20')
   w.box(.083*j,.02,0,.156,.019,.204,'#ffedca')
   for(let i=0;i<6;i++)w.box(.082*j,.032,.063-i*.026,.105,.003,.004,'#89684c')
  }
 }else if(k==='phone'){
  w.box(0,0,0,.04,.175,.04,'#221d20')
  for(const j of [-1,1])w.blob(.022,j*.077,0,.04,.032,.042,'#211b21')
 }else if(k==='camera'){
  w.box(0,0,0,.144,.105,.068,'#2d322d')
  w.rod([0,0,.02],[0,0,.087],.04,'#838b93')
  w.rod([0,0,.087],[0,0,.09],.034,'#152b34')
 }
 if(cup||dessert||cue||book||is('phone','camera')){
  prop=w.flush(key);w.actor.root.add(prop);prop.visible=false
 }
 if(watch||is('RFstove','heater','growLamp')){
  glow=new THREE.PointLight(watch?0x94cfff:k==='growLamp'?0xe6a3ec:0xff882b,0,2.45)
  glow.position.set(p.faceX,p.y+.78,p.faceZ)
  w.scene.add(glow)
 }
 function pose(u,t){
  const a=sin(PI*min(.5,u*3,(1-u)*3))**2,phase=u*PI*6
  const wave=sin(phase),tap=cos(phase*2),lift=sin(PI*u)**2
  const o={hat:p.hat,focus:.15*a,lean:.11*a}
  const hands=(l,r)=>{o.leftHand=[...l,a];o.rightHand=[...r,a]}
  if(prop)prop.visible=a>.18
  if(glow)glow.intensity=a*(watch?.53+.22*tap:1+.1*wave)
  if(p.deviceSetup&&watch){
   o.bendDown=.76*a;o.lean=.54*a;o.focus=.44*a
   o.rightHand=[-.095,.4+.04*tap,.5,a]
  }else if(p.seat){
   o.lean=a*(-.09+.09*wave)
   o.look=sin(t)*a*.24;o.focus=-.08*a
   hands([.21,.69,.22],[-.21,.69,.22])
  }else if(cue){
   const thrust=min(1,max(0,(u-.56)*16)),stroke=.11*wave+.15*thrust
   o.lean=.74*a;o.bendDown=.39*a;o.focus=-.22*a
   hands([.026,.878,.69],[-.185,.986,.21+stroke])
   prop.position.set(-.135,.95,.28+stroke);prop.rotation.set(.135,.31,0)
  }else if(dessert){
   // Operate the machine low down, collect the bowl, then lift it only
   // to inspect the topping. The first taste belongs to the eat action.
   const reach=sin(PI*min(1,u/.7))**2
   const take=sin(PI*.5*min(1,max(0,(u-.52)/.34)))**2
   const y=.46+.55*take,z=.499-.14*take
   o.bendDown=.74*(1-take)*a;o.lean=.43*(1-take)*a;o.focus=.51*a
   prop.visible=u>.56&&a>.16
   prop.position.set(.054,y,z)
   hands([.142,y-.041,z],[-.118+.091*reach,y+.062*reach+.019*wave,.39+.14*reach])
  }else if(cup){
   const sip=min(1,lift*1.4),y=.93+.59*sip,z=.37-.154*sip
   hands([.055,y-.034,z],[-.082,y,z]);o.lean=0;o.focus=a*(.34-.56*sip)
   prop.position.set(-.019,y,z);prop.rotation.x=-.64*sip
  }else if(book){
   hands([.162,1.08,.33],[-.16,1.072,.31+.047*wave])
   prop.position.set(0,1.07,.34);prop.rotation.x=-.37
   o.focus=.43*a;o.look=wave*.11
  }else if(k==='phone'||k==='camera'){
   const phone=k==='phone',y=1+lift*.57,z=.39-lift*(phone?.37:.144)
   prop.position.set(phone?-.114:0,y,z)
   hands(phone?[.1,.92,.24]:[.085,y,z],[-(phone?.144:.079),y,z])
   o.focus=-.075*lift;o.look=phone?wave*.09:0
  }else if(keyboard||craft){
   const height=is('RFeasel','RFloom','RFgreenhouse')?1.15:.8
   const spread=k==='RFfoosball'?.36:.19
   hands([spread+.083*wave,height+.063*tap,.47],[-spread+.064*cos(phase),height-.082*tap,.49+.062*wave])
   o.lean=.26*a;o.focus=.33*a;o.bendDown=.18*a
  }else if(is('RFdart','RFchess','RFshogi')){
   o.lean=(.26+.09*wave)*a;o.focus=(k==='RFdart'?0:.36)*a
   o.rightHand=[-.14,k==='RFdart'?1.51:.85+.07*tap,.41+.27*wave,a]
  }else if(listen){
   o.look=.32*wave*a;o.lean=.075*tap*a;o.focus=.07*wave
   if(is('RFcello','RFharp','guitarAmp'))hands([.14,1.26,.42],[-.17+.21*wave,.88,.39])
  }else if(watch||is('RFtelescope','RFscreen','RFglobe','RFfountain','RFparasol','RFvanity')){
   o.lean=-.06*a;o.look=.28*wave*a;o.focus=(is('planetarium','RFtelescope')?-.62:.07)*a
   if(k==='RFtelescope')hands([.13,1.31,.31],[-.12,1.33,.34])
  }else{
   const floor=is('vacuum','washer','wormBin','sprinkler','RFtrunk','RFstove')
   const warm=is('heater','RFstove','hairDryer')
   o.lean=(floor?.49:.21)*a;o.bendDown=(floor?.65:.27)*a;o.focus=(floor?.49:.25)*a
   const y=(floor?.49:.85)+wave*.092
   hands([.19,y+.09,.46],[-.17,y,.46+(warm?.05:.16)*tap])
  }
  return o
 }
 function dispose(){
  if(prop){prop.removeFromParent();prop.geometry.dispose();delete w.geo[key]}
  glow?.removeFromParent()
 }
 return {pose,dispose}
}
DeviceAction.seats={RFsofa:.54,RFegg:.57,RFcanopy:.64,RFhammock:.63,RFthrone:.55,RFrocker:.47,RFswing:.55,RFtub:.42,footBath:.43,massager:.52}
// An original, silent mountain short for the portable eight-millimetre
// projector. Use its lens direction and leave furniture, paths and the
// saved layout alone. In a cramped corner only the reflected light shows.
DeviceAction.cinema=function(w,layout,p,stay){
 const T=THREE,[dx,dz]=Layout.rotate(-1,0,p.device.r)
 const lamp=new T.PointLight(0xffcb91,0,3.5)
 lamp.position.set(p.seat.x+dx*.9,p.ground(p.seat.x,p.seat.z)+1.16,p.seat.z+dz*.9)
 w.scene.add(lamp)
 const screen=new T.Group()
 screen.name='camp-cinema'
 let draw,last=-1
 for(const distance of [2.25,1.75,1.25]){
  const x=p.device.x+dx*distance,z=p.device.z+dz*distance
  const fits=layout.every(piece=>{
   if(['deck','tarp','roof'].includes(piece.type)||Layout.canopy(piece.type)||Layout.mat(piece.type))return true
   const [a,b]=Layout.dimensions(piece)
   return Math.abs(piece.x-x)>a/2+(dx ? .2 : 1)||Math.abs(piece.z-z)>b/2+(dz ? .2 : 1)
  })
  if(!fits||Math.abs(p.ground(x,z)-p.y)>.65)continue
  screen.position.set(x,p.ground(x,z),z)
  screen.rotation.y=Math.atan2(dx,dz)
  const canvas=document.createElement('canvas')
  canvas.width=192;canvas.height=108
  const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter
  const sheet=new T.Mesh(new T.PlaneGeometry(1.8,1.0125),new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}))
  sheet.position.y=1.13;screen.add(sheet)
  for(const m of [-1,1]){
   const post=new T.Mesh(new T.BoxGeometry(.038,1.83,.038),new T.MeshStandardMaterial({color:0x805939}))
   post.position.set(.915*m,.75,0);screen.add(post)
  }
  w.scene.add(screen)
  const sky=c.createLinearGradient(0,0,0,108)
  sky.addColorStop(0,'#213453');sky.addColorStop(.54,'#ffa767');sky.addColorStop(1,'#4c4464')
  draw=t=>{
   c.fillStyle=sky;c.fillRect(0,0,192,108)
   c.fillStyle='#fff0ab';c.beginPath();c.arc(130,42+12*t,15,0,Math.PI*2);c.fill()
   for(let i=0;i<3;i++){
    c.fillStyle=['#945662','#523859','#153048'][i];c.beginPath();c.moveTo(0,108)
    for(let x=0;x<=192;x+=4){
     const q=x*.046+i*2+t*i
     c.lineTo(x,57+i*16+11*Math.sin(q)+5*Math.sin(q*2.4)+2*Math.sin(q*8))
    }
    c.lineTo(192,108);c.fill()
   }
   c.strokeStyle='#24293d';c.lineWidth=1.7
   for(let i=0;i<5;i++){
    const x=(t*245-10-i*14)%235,y=25+Math.sin(i*5+t*6)*7+i*2,flap=Math.sin(95*t+i)*3
    c.beginPath();c.moveTo(x-4,y-flap);c.lineTo(x,y);c.lineTo(x+4,y-flap);c.stroke()
   }
   c.strokeStyle='#30262c';c.lineWidth=5;c.strokeRect(0,0,192,108)
   map.needsUpdate=true
  }
  break
 }
 return {...stay,pose(u,t){
  screen.visible=u>0&&u<1
  const frame=Math.floor(t*8)
  if(screen.visible&&frame!==last){
   last=frame
   draw?.(u)
  }
  lamp.intensity=screen.visible ? .66+.045*Math.sin(frame*7) : 0
  return stay.pose(u,t)
 },dispose(){
  stay.dispose()
  lamp.removeFromParent()
  screen.removeFromParent()
  for(const o of screen.children){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}
 }}
}
