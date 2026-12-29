// Mime the chosen activity at the placed object, in the same scene and
// clock as a harvesting trip. The simulation owns all costs and rewards.
function DeviceAction(w,p){
 const k=String(p.i).split(':')[0],{sin,cos,PI,min,max}=Math
 const is=(...names)=>names.includes(k)
 const key='handheld-'+w.actor.root.id
 const cup=is('coffeeMaker','RFcart','RFtea','RFwine','iceShaver','nutMill')
 const book=is('RFbookcase','RFdesk')
 const cue=k==='RFbilliards',watch=is('tv','projector','planetarium')
 const keyboard=is('synthesizer','RFpiano','RFmarimba','RFdrums','computer','gameConsole','pinball','RFfoosball')
 const craft=is('RFpottery','RFloom','RFwheel','sewingMachine','RFsailboat','RFeasel','RFbonsai','RFgreenhouse','RFterrarium')
 const listen=is('RFchimes','radio','boombox','turntable','guitarAmp','RFharp','RFcello')
 let prop,glow
 if(cup){
  w.rod([0,-.044,0],[0,.062,0],.053,'#e4d3ab',.068,20)
  w.rod([0,.062,0],[0,.064,0],.062,k==='iceShaver'?'#f2b4b2':'#934522',.062,20)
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
 if(cup||cue||book||is('phone','camera')){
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
  if(p.seat){
   o.lean=a*(-.09+.09*wave)
   o.look=sin(t)*a*.24;o.focus=-.08*a
   hands([.21,.69,.22],[-.21,.69,.22])
  }else if(cue){
   const thrust=min(1,max(0,(u-.56)*16)),stroke=.11*wave+.15*thrust
   o.lean=.74*a;o.bendDown=.39*a;o.focus=-.22*a
   hands([.026,.878,.69],[-.185,.986,.21+stroke])
   prop.position.set(-.135,.95,.28+stroke);prop.rotation.set(.135,.31,0)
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
