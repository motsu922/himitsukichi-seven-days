const Journey=(()=>{
 const kinds={
  relocate:['基地間の移動','次の基地へ',''],
  study:['タブレット学習','技術を学ぶ',''],farm:['畑仕事','土を耕す',''],worms:['釣りエサ','ミミズを掘る',''],forage:['山の恵み','山の恵みを摘む','fruit'],
  moment:['ひととき','ひと息つく',''],
  wood:['木材集め','枝を集める','wood'],stone:['石拾い','自然石を拾う','stone'],mixed:['素材集め','木と石を拾う','wood'],
  bamboo:['竹集め','竹を切る','bamboo'],berry:['木の実と香草','木の実を摘む','fruit'],
  roots:['いもときのこ','土を掘る','fruit'],fish:['釣り','魚を釣る','fish'],hunt:['狩り','獲物を追う',''],
  fetch:['水くみ','水をくむ',''],cook:['料理','鍋をかき混ぜる',''],boil:['煮沸','湯を沸かす',''],
  build:['基地づくり','木材を組む',''],pipe:['水路づくり','竹を組む',''],rest:['ひと休み','ひと息つく',''],drink:['水分補給','水を飲む',''],heat:['焚き火','薪をくべる','']
 }
 Object.assign(kinds,{
  device:['基地で過ごす','使う',''],pack:['携行食','携行食を作る',''],drift:['流木集め','流木を拾う','wood'],tidy:['片付け','食べ残しを片付ける',''],wash:['洗顔','顔を洗う',''],rinse:['水洗い','道具を洗う',''],
  sleep:['睡眠','体を休める',''],kindle:['薪割り','薪を割る',''],outFire:['消火','火を消す','']
 })
 const key=(a,i)=>a==='gear'||a==='ladder'?'build':a==='get'?['berry','roots','fish','hunt'][i]:a
 const campTypes=['cook','boil','build','pipe','rest','drink','heat']
 const {sin,cos,PI,max,min}=Math
 const limit=n=>max(0,min(1,n))
 function ease(n){n=limit(n);return n*n*(3-2*n)}
 function stage(w,actor,s,k,i,result){
  const T=THREE,{box,log,rod,blob,quad,tri,flush,pine,palm,rand,seed,stoneMesh}=w
  const home=campTypes.includes(k),snow=s.map===2,coast=s.map===1,water=k==='fish'||k==='fetch',cut=k==='bamboo'||k==='wood'&&s.bag.includes(3),work=k==='build'||k==='pipe',stew=k==='cook'||k==='boil'
  const axe=cut||work,angle=.99
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.055,96),objects=[]
  const sunlight=w.sun.clone(),sky=w.sky.clone()
  sky.intensity=Math.max(.86,sky.intensity);sunlight.position.set(4,8,5);sunlight.target.position.set(0,0,0)
  Object.assign(sunlight.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:22})
  sunlight.shadow.mapSize.set(1024,1024)
  scene.add(sunlight,sky,actor.root)
  scene.background=w.scene.background.clone();scene.fog=new T.FogExp2(scene.background,.055)
  function layer(name,p=scene,shadow=true){
   const obj=flush('watch_'+name,undefined,shadow)
   p.add(obj);objects.push(obj);return obj
  }
  seed(551+s.map*93+k.length)
  const R=(a,b)=>a+(b-a)*rand(),choose=a=>a[Math.floor(rand()*a.length)]
  const grass=snow?'#d2e3ee':coast?'#edcf99':'#83a24c'
  for(let j=-20;j<22;j++)for(let l=-20;l<8;l++){
   let x=j*.65,z=l*.65
   const g=(x,z)=>[x,(water&&x>.7?-min(1,(x-.7)*1.7):0)-.012,z]
   let c=snow||coast?grass:Math.abs(z)<1.25+R(-.4,.4)?'#be975f':grass
   quad(g(x,z),g(x,z+.65),g(x+.65,z+.65),g(x+.65,z),c,R(.9,1.06))
  }
  if(water){
   quad([.5,-.11,-19],[.5,-.11,8],[19,-.11,8],[19,-.11,-19],coast?'#37b7bd':'#3998b1')
   for(let j=0;j<260;j++)box(R(1,9),-.1,R(-11,5),R(.09,.74),.008,R(.009,.047),choose(['#abd7d4','#89ccd1','#6cb5bf']))
  }
  layer('ground',scene,false)
  for(let j=0;j<140;j++){
   const x=R(-26,18),z=R(-26,-3)
   if(water&&x>.4)continue
   ;(coast&&j<24?palm:pine)(x,0,z,R(3,9),true)
  }
  layer('land',scene,false)
  for(let j=0;j<16;j++){
   const x=R(-12,9),z=R(-9,-3.45)
   if(water&&x>.5||home&&Math.abs(x)<3)continue
   ;(coast?palm:pine)(x,0,z,R(3.6,6.7),false)
  }
  for(let j=0;j<80;j++){
   const x=R(-9,6),z=R(-6,-1.8),d=R(.11,.6)
   if(water&&x>1)continue
   blob(x,.1,z,d,.63*d,d,choose(snow?['#cedae8','#a3b1c5']:['#596f40','#4a7636','#8e8f78']))
  }
  for(let j=0;j<1450;j++){
   const x=R(-8,5),z=R(-5,3)
   if(water&&x>.6||Math.abs(z)<.89+R(-.25,.26))continue
   let h=R(.07,.36)
   const c=snow?'#adb9b5':choose(['#638e35','#709739','#a5b544','#609144'])
   for(let l=0;l<6;l++){
    let a=l*2.4
    tri([x-.038,.001,z],[x+.038,.001,z+.03],[x+.22*cos(a),h*R(.42,1),z+.23*sin(a)],c)
   }
   if(j%13===0)blob(x,h,z,.052,.05,.052,choose(['#fffcec','#ffbc32','#e77b35']))
  }
  if(home&&(!s.bare||s.built.includes(0))){
   for(let m of [-1,1]){
    log([m*2.1-1.8,0,-2.5],[-1.8,.0+3,-2.5],.104)
    quad([-1.8,3,-2.54],[-1.8,3,-6],[m*2.14-1.8,0,-6],[m*2.14-1.8,0,-2.54],s.bag.includes(2)?'#3b87ae':'#cd722d')
   }
   tri([-3.9,0,-5.9],[.3,0,-5.9],[-1.8,3,-5.9],'#69391f')
   for(let j=0;j<4;j++)log([.72,.12+j*.21,-2.12],[2.2,.12+j*.21,-2.12],.12)
  }
  layer('green')
  const site=new T.Group();site.rotation.y=angle;scene.add(site)
  const brown='#704121',green='#738f35'
  if(k==='berry'||k==='roots'){
   for(let j=0;j<33;j++){
    let x=R(-.38,.4),z=R(.58,1.29)
    blob(x,k==='berry'?.22:.04,z,.21,k==='berry'?R(.17,.397):.113,.206,choose(['#477d39','#769836','#638c33']))
   }
   if(k==='roots')for(let j=0;j<8;j++){
    const x=R(-.5,.5),z=R(.48,1.1)
    rod([x,.025,z],[x,.19,z],.035,'#edc895');blob(x,.187,z,.09,.055,.094,'#a95c32')
   }
  }
  if(k==='stone'||k==='mixed')for(let j=0;j<4;j++){
   const id=s.serial+j
   stoneMesh(id,(j-1.7)*.46,.125*Stones.profile(id)[2],1.12+(j%2)*.24)
  }
  if(k==='wood'||k==='mixed'){
   if(cut)log([-.18,0,.92],[-.18,.832,.92],.228)
   for(let j=0;j<4;j++)log([-.55,.064+.054*j,1.06+.12*j],[.66,.064+.054*j,1.15+.12*j],.077)
  }
  if(k==='bamboo')for(let j=0;j<7;j++){
   let x=.12+j*.164,z=1.1+.06*j
   for(let m=0;m<7;m++)rod([x,m*.58,z],[x,m*.58+.56,z],.078,green)
  }
  if(work){
   for(let x of [-.5,.5])log([x,0,.7],[x,.77,.7],.071)
   box(0,.78,.7,1.36,.1,.46,'#b47640')
   if(k==='pipe')rod([-.62,.88,.68],[.62,.88,.68],.067,green)
  }
  if(stew||k==='heat'){
   for(let j=0;j<12;j++)blob(.41*sin(j*.524),.07,.72+.41*cos(j*.524),.134,.12,.133,'#716c5f')
   for(let j=0;j<6;j++)log([-.32,.09,.53+j*.07],[.32,.09,.55+j*.07],.048)
   if(stew){
    rod([0,.32,.72],[0,.65,.72],.28,'#3b4746',.33,18)
    rod([0,.65,.72],[0,.664,.72],.295,'#cd7029',.295,18)
    for(let j=0;j<12;j++)blob(.194*sin(j*.524),.669,.72+.2*cos(j*.524),.034,.022,.036,j%2?'#f1c26f':'#849431')
   }
   const lamp=new T.PointLight(0xff8725,3,2.5);lamp.position.set(0,.25,.72);site.add(lamp)
  }
  if(k==='rest')log([0,-.03,-.19],[0,.46,-.19],.28)
  const prop=layer('prop',site)
  const target=new T.Group();site.add(target)
  if(k==='berry')for(let j=0;j<16;j++)blob(R(-.37,.39),R(.38,.58),R(.59,1.07),.057,.065,.064,'#ec4433')
  if(k==='roots')blob(-.24,.149,.58,.142,.127,.092,'#c89a50')
  if(k==='wood'||k==='mixed')log([-.58,0,0],[.3,0,0],.082)
  if(k==='stone')stoneMesh(s.serial,0,.125*Stones.profile(s.serial)[2],0)
  if(k==='bamboo'){
   for(let j=0;j<8;j++){
    rod([0,j*.47,0],[0,j*.47+.47,0],.075,'#8da735')
    rod([0,j*.47,0],[0,j*.47+.039,0],.086,'#c3c867')
   }
  }
  if(k==='fish'){
   blob(0,0,0,.083,.206,.077,'#87b9c2',1)
   tri([0,-.12,0],[0,-.301,.102],[0,-.301,-.102],'#ecab61')
   blob(0,.109,.059,.016,.018,.019,'#191f1e')
  }
  if(k==='hunt'){
   blob(0,.23,0,.2,.208,.356,'#ae9278');blob(0,.4,.21,.154,.155,.166,'#b39c83')
   for(let side of [-1,1]){blob(side*.085,.58,.198,.049,.188,.055,'#bd9d7a');blob(side*.076,.413,.349,.014,.017,.015,'#231912')}
  }
  layer('goods',target)
  const extra=new T.Group();site.add(extra)
  if(axe)for(let j=0;j<13;j++)box(R(-.35,.34),R(.01,.33),R(-.2,.2),.041,.026,.055,'#e4ba7e',R(0,3))
  if(stew||k==='heat')for(let j=0;j<10;j++)rod([R(-.26,.26),0,R(-.18,.17)],[R(-.19,.19),R(.23,.43),R(-.2,.2)],.09,j%2?'#ffce42':'#ff6a17',.004)
  layer('extra',extra)
  const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:'#f6e9cf'}))
  if(k==='fish')scene.add(line)
  w.rain.position.set(0,0,0)
  const wet=w.rain.visible
  if(wet)scene.add(w.rain)
  const duration=home?3.7:8.2,load=kinds[k][2]
  function frame(t){
   const u=home?t/duration:limit((t-2.04)/4.07),workTime=u*4.07
   const blend=ease(u*7)*ease((1-u)*7),enter=home?1:limit(t/2.04),leave=home?0:limit((t-6.11)/2.09)
   const inWork=enter===1&&leave===0
   const ph=workTime*PI*1.52,reach=(1-cos(ph))*.5,walking=home?0:1-ease((t-1.65)/.42)+ease((t-6.14)/.42)
   let opts={hat:s.bag.includes(8),walk:walking,step:t*9.42,load:leave>0?load:'',focus:.16,look:.12}
   const swing=reach*reach
   if(inWork){
    opts.focus=.34
    if(axe){
     opts.lean=(.03+swing*.32)*blend
     opts.tool=work?'hammer':'axe';opts.angle=.05+1.52*swing
     opts.rightHand=[-.155,1.59-.648*swing,.27+.262*swing,blend]
     opts.leftHand=[-.088,1.59-.648*swing-.114*cos(opts.angle),.27+.262*swing-.114*sin(opts.angle),blend]
     extra.position.set(-.155,.86,.82);extra.visible=reach>.72
     extra.scale.setScalar(.34+1.1*reach)
    }else if(k==='fish'){
     const hook=ease((u-.61)*4.7)
     opts.tool='fish';opts.angle=1.23-.96*hook+.065*sin(ph)
     opts.rightHand=[-.16,.968+.26*hook,.449,blend];opts.leftHand=[.012,1.015+.27*hook,.49,blend]
     opts.focus=.16-.2*hook
    }else if(stew){
     opts.tool='spoon';opts.angle=-.35
     opts.lean=.27*blend;opts.rightHand=[-.08+.113*sin(ph),.95,.57+.083*cos(ph),blend]
     extra.position.set(0,.108,.72);extra.scale.y=.88+.16*sin(t*24)
    }else if(k==='drink'||k==='rest'){
     opts.bendDown=k==='rest'?1:0;opts.tool='cup';opts.angle=-.47*reach
     opts.rightHand=[-.124,1.04+(k==='rest'?-.38:0)+reach*.43,.36-.04*reach,blend]
     opts.focus=.18-reach*.31
    }else if(k==='hunt'){
     opts.tool='bow';opts.leftHand=[.083,1.31,.4-.34*reach,blend];opts.rightHand=[-.125,1.31,.57,blend];opts.focus=.06
    }else{
     const picking=k==='berry'?.65:1
     opts.bendDown=(.59+.41*reach)*blend*picking
     opts.lean=(.27+.51*reach)*blend
     opts.rightHand=[-.19,(k==='berry'?.95:.76)-reach*(k==='berry'?.42:k==='fetch'?.48:.58),.25+.32*reach,blend]
     opts.leftHand=[.227,.647-.16*reach,.361,blend]
     if(k==='fetch')opts.tool='bucket'
     if(k==='heat'){extra.position.set(0,.115,.72);extra.scale.y=.96+.13*sin(t*18)}
    }
   }else if(leave>0&&k==='fetch'){opts.tool='bucket';opts.rightHand=[-.372,.728,.161]}
   if(axe&&!inWork)extra.visible=false
   if(k==='wood'||k==='mixed'||k==='stone'){
    target.position.set(-.15,cut?.919:.04,cut?.907:.642)
    target.visible=u<.816
   }
   if(k==='bamboo'){target.position.set(-.144,.041,.91);target.rotation.x=ease((u-.74)*4.2)*1.52}
   if(k==='fish'){
    const hook=ease((u-.62)*4.6)
    target.position.set(-.148,-.22+hook*1.12,2.09-.95*hook);target.rotation.y=sin(t*18);target.visible=u>.65&&u<.96
    line.visible=inWork&&u<.96
   }
   if(k==='hunt'){const flee=ease((u-.48)*3);target.position.set(.3-4*flee,.11*Math.abs(sin(t*9)),2.24+flee*2);target.rotation.y=-1.34}
   if(k==='berry'||k==='roots')target.visible=u<.833
   actor.root.position.set(-3.81*(1-enter)-3.81*leave,0,.07*sin(t*2)*walking)
   actor.root.rotation.y=PI/2+(angle-PI/2)*ease((t-1.52)/.53)+(-PI/2-angle)*ease((t-5.94)/.68)
   if(home)actor.root.rotation.y=angle
   actor.pose(t,opts)
   if(line.visible){
    const a=actor.rod.localToWorld(new T.Vector3(0,1.7,0)),b=target.getWorldPosition(new T.Vector3())
    line.geometry.attributes.position.setXYZ(0,a.x,a.y,a.z).setXYZ(1,b.x,b.y,b.z)
    line.geometry.attributes.position.needsUpdate=true;line.frustumCulled=false
   }
   const f=cam.aspect=innerWidth/innerHeight
   const distance=(home?4.12:4.58-.53*blend)*max(1,.76/f)
   const x=actor.root.position.x+.37*(1-leave),a=.08-.42*sin(t/duration*PI)
   cam.position.set(x+sin(a)*distance,1.98+.35*blend,cos(a)*distance)
   cam.lookAt(x,.86-.157*(opts.bendDown||0),.172);cam.updateProjectionMatrix()
   w.renderer.shadowMap.needsUpdate=true;w.renderer.render(scene,cam)
   return home?kinds[k][1]:t<2.04?'採集場所へ移動中':t<6.11?(cut&&k==='wood'?'手斧で薪を割る':kinds[k][1]):'基地へ戻る'
  }
  function dispose(){
   w.scene.add(actor.root,w.rain)
   for(const obj of objects){obj.removeFromParent();obj.geometry.dispose();delete w.geo[obj.name]}
   sunlight.shadow.dispose()
   line.geometry.dispose();line.material.dispose();w.renderer.shadowMap.needsUpdate=true
  }
  return {duration,frame,dispose}
 }
 return {key,kinds,stage}
})()

let hikeFirst=false
function watchAction(action,i,next,queued=false,target,why=''){
 const kind=Journey.key(action,i)
 if(!world||!Journey.kinds[kind]||!watchOn||kind==='farm'&&(i==='heirloom'||i.startsWith('gift:')))return false
 if(!queued&&['tidy','wash','rinse','sleep','kindle','outFire'].includes(kind))return false
 const stage=world.watch(kind,i,next,queued,target)
 const landscape=kind==='relocate'?$('#scene'):null
 const initialOpacity=landscape?.style.opacity
 const bar=document.createElement('section')
 bar.id='watchBar'
 if(stage.inWorld)bar.className='following'
 const site=action==='get'?Game.maps[s.map][4][i]:action==='fetch'?(i?'池':'川'):Game.maps[s.map][0]
 bar.innerHTML=`<header><div>${icon('pin',18)} ${why?'自律 ・ '+why:site}</div><b>${Journey.kinds[kind][0]}</b></header>
 <div class="watchDeck"><div><b id="phase"></b><div class="watchProgress"><i></i></div></div>
 ${stage.canHike?'<button id="hikeView" title="歩行時の視点を切り替える（V）" aria-label="歩行時の視点を切り替える">'+icon('eye',19)+'</button>':''}
  <button id="pauseWatch" aria-label="一時停止" title="一時停止"><span>Ⅱ</span></button><button id="speedWatch"></button><button id="skipWatch">スキップ</button></div>`
 document.body.classList.add('watching');document.body.append(bar)
 let last=0,t=0,paused=false,ended=false
 const pause=$('#pauseWatch'),speed=$('#speedWatch'),pov=$('#hikeView')
 if(pov){
  function change(value){
   hikeFirst=value;stage.first=value;stage.dirty=true
   pov.setAttribute('aria-pressed',value);pov.title=value?'一人称 ・ 追従に戻す（V）':'歩く人の目線にする（V）'
  }
  change(hikeFirst)
  pov.onclick=()=>change(!hikeFirst)
 }
 const refresh=()=>{
  const still=paused||Tempo.paused
  speed.textContent=Tempo.rate+'倍'
  speed.title='ゲーム速度'
  pause.textContent=still?'▶':'Ⅱ'
  pause.title=still?'再生':'演出を一時停止'
  pause.setAttribute('aria-label',pause.title)
 }
 const changed=()=>{paused=false;stage.dirty=true;last=0;refresh()}
 window.addEventListener('tempochange',changed)
 refresh()
 pause.onclick=()=>{if(Tempo.paused)Tempo.set(1);else{paused=!paused;refresh()}}
 speed.onclick=()=>Tempo.set(Tempo.rate===16||!Tempo.rate?1:Tempo.rate*2)
 function finish(){
  if(ended)return
  ended=true
  window.removeEventListener('tempochange',changed)
  document.removeEventListener('keydown',keys)
  // Rebase the same canvas to the destination only after the hike has ended.
  if(landscape)landscape.style.opacity=initialOpacity
  world.endWatch();bar.remove();document.body.classList.remove('watching');hud()
  if(landscape&&stage.arrivalFade)landscape.animate?.([{opacity:1-stage.arrivalFade},{opacity:1}],{duration:380,easing:'ease-out'})
 }
 function keys(e){
  if(document.querySelector('#observation[open]'))return
  if(e.key==='Escape')finish()
  if(e.code==='KeyV'&&!e.repeat&&pov)pov.click()
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)pause.click()}
 }
 document.addEventListener('keydown',keys)
 $('#skipWatch').onclick=finish
 stage.onFrame=ms=>{
  if(!paused&&!document.hidden&&last)t+=Math.min(.18*Tempo.rate,Math.max(0,(ms-last)/1000))*(stage.inWorld?stage.rate:1)
  last=ms
  if(t>=stage.duration){finish();return}
  if(!paused||stage.dirty){
   stage.render=true
   $('#phase').textContent=stage.frame(t);stage.dirty=false
   if(landscape&&stage.arrivalFade)landscape.style.opacity=String(1-stage.arrivalFade)
   bar.querySelector('.watchProgress i').style.width=100*t/stage.duration+'%'
  }
 }
 return true
}
