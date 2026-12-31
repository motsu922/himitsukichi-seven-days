// One continuous sheet. Its base stays on the work surface. The sides
// lift first, the lips meet over the food, then the ends crimp.
function KitchenFoil(parent,materials,geometries){
 const T=THREE,{cos,sin,PI,abs,min,max}=Math
 const unit=x=>min(1,max(0,x)),ramp=x=>{x=unit(x);return x*x*(3-2*x)}
 const sheet=new T.PlaneGeometry(1,1,64,32),a=sheet.attributes.position
 const mat=new T.MeshStandardMaterial({color:0xe2ebf0,roughness:.31,metalness:.57,side:T.DoubleSide})
 // This scene has no environment map. Give each crease a soft reflection
 // of the sky and treeline, while direct light still comes from the camp.
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 skyRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float skyBand=smoothstep(-.06,.45,skyRay.y);
   float gleam=pow(max(0.,dot(skyRay,normalize(vec3(.4,.8,-.24)))),9.);
   outgoingLight+=vec3(.73,.84,.94)*(.026+.16*skyBand+.22*gleam);
   #include <opaque_fragment>`)
 }
 materials.push(mat);geometries.push(sheet)
 const mesh=new T.Mesh(sheet,mat)
 mesh.name='CookingFoil';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
 parent.add(mesh)
 // Stable irregular creases, independent of the simulation's random seed.
 let seed=5138
 const wrinkles=Float32Array.from({length:a.count},(_,i)=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/2147483648-1+.43*cos(i%65*1.07+sin(i/65)*2.6)
 })
 let prior=-1,grip
 return function fold(q){
  if(q===prior)return grip
  prior=q
  const up=ramp((q-.04)/.44),over=ramp((q-.36)/.36),pinch=ramp((q-.69)/.27)
  const A=up*PI/2,B=A+over*1.48,C=B-over*1.65+pinch*1.37
  const side=.096,top=.106
  const ex=.104+side*cos(A)+top*cos(B),ey=side*sin(A)+top*sin(B)
  grip={x:max(.002,ex+.014*cos(C)),y:ey+.014*sin(C),pinch}
  for(let j=0;j<=64;j++){
   const d=abs(j-32),sgn=j<32?-1:1
   const wall=side*unit((d-10)/9),roof=top*unit((d-19)/11),rim=.019*unit((d-30)/2)
   const x=min(d,10)*.0104+wall*cos(A)+roof*cos(B)+rim*cos(C)+.007*up*sin(PI*wall/side)
   const y=wall*sin(A)+roof*sin(B)+rim*sin(C)+.004*over*sin(PI*roof/top)
   for(let k=0;k<=32;k++){
    const idx=k*65+j,l=k/16-1,end=ramp((abs(l)-.52)/.48)
    const press=pinch*end,crease=wrinkles[idx]*(.00135+.00065*end+(.0012+.0009*end)*up)
    // Wrinkles stay attached to the same vertices throughout the fold.
    const edge=ramp((d-9)/4)
    const crimp=press*(.30+.045*sin(j*2.8))
    a.setXYZ(idx,sgn*(x*(1-crimp)+crease*edge*up),
     .003+max(-.002,y*(1-.98*press)+.043*press+crease*(.48+edge+.55*press)),
     .166*l*(1-.14*press)+.28*crease)
   }
  }
  a.needsUpdate=true
  sheet.computeVertexNormals()
  return grip
 }
}
// One physical work surface. A single recipe may visit it more than once.
// Everything, including steam and sound, is driven by the journey clock.
function KitchenStage(w,s,p,site,layer,materials,ground){
 const T=THREE,{PI,sin,cos,max,min,hypot}=Math,{box,rod,blob}=w
 const {food,utensil,small,skin,oval}=KitchenProps(w)
 const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
 const {i,packed,hearth,score,firstStep,lastStep}=p,{steps}=score
 const begin=steps[firstStep].from,duration=steps[lastStep].to-begin
 const d=hypot(p.faceX-p.x,p.faceZ-p.z)
 const boardZ=hearth?.49:p.sheltered?.41:p.piece?.601:.523
 const boardY=p.sheltered?.56:p.boardY??(hearth?.56:.51)
 const fireY=p.hearthY-p.y+.52
 const allIds=Object.keys((packed?Game.rations:Game.recipes)[i][1]).map(Number)
 const broth=!packed&&CampBroth[i],parts=new Map(),scenes=new Map()
 const textures=[],finish=CampMealFinish(T,textures),surfaces=new Map()
 const foilDish=!packed&&[1,9,27,43,64,65,79].includes(i)
 const wrapIndex=foilDish?steps.findIndex(step=>step.op==='wrap'):-1
 const openIndex=foilDish?steps.findIndex(step=>step.op==='open'):-1
 const pads=Array.from({length:4},()=>new T.Vector4(0,0,0,0)),padPoint=new T.Vector3()
 // Soft local contact on the food, even on phones without shadow maps.
 // Only ingredients touched by the guiding hand need this shader.
 function contact(mat){
  if(mat.userData.pads)return
  mat.userData.pads=pads
  const compile=mat.onBeforeCompile
  mat.onBeforeCompile=shader=>{
   compile(shader)
   shader.uniforms.pads={value:pads}
   shader.vertexShader='varying vec3 boardPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\nboardPoint=(modelMatrix*vec4(transformed,1.)).xyz;')
   shader.fragmentShader='varying vec3 boardPoint; uniform vec4 pads[4];\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float shade=0.;
    for(int i=0;i<4;i++){
     vec3 d=boardPoint-pads[i].xyz;
     shade+=pads[i].w/(1.+dot(d,d)*6400.);
    }
    outgoingLight*=1.-min(.5,shade*.42);
    #include <opaque_fragment>`)
  }
  mat.needsUpdate=true
 }
 function texture(mesh,key){
  finish.project(mesh,key)
  if(!surfaces.has(key)){
   let mat
   if(key.startsWith('stock'))mat=finish.stock(Number(key.slice(5)),false)
   else if(key==='board'){
    mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true})
    mesh.material=mat;finish.board(mesh,.349)
   }else mat=finish.pieces(key==='seared',false,key)
   surfaces.set(key,mat);materials.push(mat)
  }
  mesh.material=surfaces.get(key)
  return mesh
 }
 const active=new T.Group(),focus=new T.Vector3()
 active.name='MealInPan';site.add(active);active.visible=false
 const serving=new T.Group()
 serving.visible=false;active.add(serving)
 let fill,prior=-1,lastPose
 function group(parent,name){
  const obj=new T.Group();parent.add(obj);obj.name=name;return obj
 }
 function part(parent,key,draw,x=0,y=0,z=0){
  let template=parts.get(key)
  if(!template){
   if(draw)draw();else utensil(key)
   template=layer()
   template.removeFromParent()
   parts.set(key,template)
  }
  const mesh=template.clone()
  parent.add(mesh);mesh.position.set(x,y,z);mesh.userData.part=key
  return mesh
 }
 texture(part(active,'board',null,0,boardY,boardZ),'board')
 if(!p.piece&&!p.sheltered){
  for(const a of [-.248,.248])for(const b of [-.14,.14])
   rod([a,ground(a,boardZ+b)-.025,boardZ+b],[a,boardY-.035,boardZ+b],.022,0x794925)
  active.add(layer())
 }
 if(hearth)part(active,'rack',null,0,fireY,d)
 function ingredient(parent,id,form,cooked=false){
  const item=part(parent,'food-'+id+'-'+form+'-'+cooked,()=>food(id,form,cooked))
  return texture(item,cooked&&!broth?'seared':finish.ingredient(id,form))
 }
 function formOf(id,before){
  const s=before[id]||{}
  return s.shape?'ball':s.grate||s.mash||s.crush?'paste':
   s.fillet||s.cut&&!small(id)&&id!==3&&!(id>=27&&id<=33)?'slice':s.peel?'peeled':'raw'
 }
 const steamGeo=new T.BufferGeometry(),coords=new T.BufferAttribute(new Float32Array(26*3),3)
 const colors=new T.BufferAttribute(new Float32Array(26*4),4)
 steamGeo.setAttribute('position',coords);steamGeo.setAttribute('color',colors)
 const mist=new T.PointsMaterial({map:finish.vapour(),size:.165,transparent:true,vertexColors:true,depthWrite:false})
 materials.push(mist)
 const vapor=new T.Points(steamGeo,mist)
 vapor.frustumCulled=false;active.add(vapor)
 function steam(t,y,z,smoke,weight){
  vapor.visible=weight>0
  if(!vapor.visible)return
  vapor.position.set(0,y,z)
  mist.size=smoke?.36:.256
  for(let j=0;j<26;j++){
   const q=(t*(smoke?.4:.74)+j*.617)%1,r=.134+.041*sin(j*6.27+q*4)
   coords.setXYZ(j,r*cos(2.4*j)+.073*sin(4*q+j)*q+.064*q,q*(smoke?.54:.34),r*sin(2.4*j))
   colors.setXYZW(j,1,.98,smoke?.87:1,1.54*weight*sin(q*PI))
  }
  coords.needsUpdate=colors.needsUpdate=true
 }
 // Decide where the hands and food belong independently of the mounted
 // fire grate. Cold prep, slicing and packing never happen over the flames.
 function profile(step){
  const {op,k,label,ids,before}=step,prev=steps[k-1]?.op
  const is=(...v)=>v.includes(op)
  const foil=foilDish&&k>=wrapIndex&&k<=openIndex
  const wrapped=foil&&k>wrapIndex
  const ballSoup=is('shape')&&/湯に落と/.test(label)
  const finish=is('serve','pack')
  const braise=is('boil','blanch','simmer','stir')||ballSoup||is('pour')&&/鍋|水|湯/.test(label)
  const cook=hearth&&(Kitchen.heat.has(op)||braise||is('season','garnish','sauce')&&Kitchen.heat.has(prev))
  const stew=cook&&(braise||is('garnish','season','cover')&&broth||is('saute')&&broth)
  const grill=cook&&!stew&&!is('steam','cover','sear','saute','toast')&&!(is('flip')&&['sear','saute'].includes(prev))&&![78,81,90,91].includes(i)
  const pot=stew?'pot':cook?grill?'':is('steam')?'steam':'pan':
   is('wash','mix','strain','mash','drain','cool')?'bowl':is('crush')?'mortar':is('serve')?'plate':''
  const y=cook?fireY:boardY,z=cook?d:boardZ
  const level=wrapped&&stew?.028:stew?.16:pot==='bowl'||pot==='mortar'?.057:pot==='steam'?.025:pot?.012:.003
  return {is,foil,wrapped,finish,ballSoup,cook,stew,grill,pot,y,z,level}
 }
 function create(step){
  const {op,k,label,before}=step
  const {is,foil,wrapped,finish,ballSoup,cook,stew,grill,pot,y,z,level}=profile(step)
  const ids=foil?steps[wrapIndex].ids:step.ids
  const folding=foil&&is('wrap','open','press')
  const root=group(active,op)
  root.position.set(0,y,z)
  if(pot)part(root,pot)
  const pile=group(root,'ingredients')
  const meatRoll=!packed&&[14,45,76,84].includes(i)&&ids.some(id=>before[id]?.wrap)
  const kebab=is('skewer')&&!wrapped||ids.some(id=>before[id]?.skewer)&&!foil
  const fish=ids.includes(4)&&!before[4]?.fillet&&!before[4]?.cut
  const slice=is('cut','fillet','score','trim','peel'),paste=!foil&&is('crush','mash','grate','press')
  const sauté=is('saute','stir','mix')
  const flip=is('flip'),lidOn=is('cover','steam')||is('bake')&&steps[k-1]?.op==='cover'
  const hot=cook&&!is('pour','cover','garnish')||is('dry')&&/加熱|温|焼/.test(label)
  const surface=stew||is('wash')
  const main=ids[0]??allIds[0],wet=stew?broth||0xf3c779:0x84c6d2
  const pieces=[],crumbs=[]
  let water,bubbles,lid,knife,grip,seed,stream,skewer,wrap,canLid,marks
  if(surface){
   water=part(root,'liquid-'+wet,()=>rod([0,-.008,0],[0,0,0],1,wet,1,36))
   texture(water,'stock'+wet)
   bubbles=part(root,'foam',()=>{
    for(let j=0;j<45;j++){
     const r=.161+.034*sin(j*8.3)
     blob(r*cos(j*2.4),.003*sin(j),r*sin(j*2.4),.008,.006,.009,0xfff0c9)
    }
   })
  }
  if(lidOn)lid=part(root,'lid')
  const cuts=slice&&(is('cut','fillet','peel')||/切|割|除/.test(label))
  const chopped=formOf(main,before)==='slice'
  const splitFish=packed&&[2,8].includes(i)&&before[4]?.fillet
  const count=foil?i===1?1:max(ids.length,3):is('serve')?0:splitFish||fish&&(!stew||ids.length===1)||meatRoll||slice&&!chopped||main===6&&is('open')||is('grate')?1:
   kebab?6:ballSoup||is('shape')?3:stew?max(7,ids.length):paste?5:chopped||small(main)?max(5,ids.length):max(ids.length,1)
  for(let j=0;j<count;j++){
   const id=is('sauce')?main:ids[j%ids.length]??main
   const form=splitFish?'open':!packed&&i===35&&k<4?'husk':ballSoup||is('shape')?'ball':meatRoll?'slice':formOf(id,before)
   const item=ingredient(pile,meatRoll?5:id,form,!!before[id]?.hot)
   const a=j*2.4,r=count===1?0:(pot==='mortar'?.1:pot==='bowl'?.121:.162)*Math.sqrt((j+.5)/count)
   const x=is('sauce')?(j-(count-1)*.5)*.058:kebab&&!fish?(j-(count-1)*.5)*.064:count===2?(j-.5)*.2:r*cos(a)
   const b=kebab||is('sauce')?0:r*sin(a)
   const size=count===1?1:count===2?.76:small(id)?.71:form==='raw'&&[2,4,5,9,17,23,25,26].includes(id)?.39:.695
   if(foil){
    const g=item.geometry
    if(!g.boundingBox)g.computeBoundingBox()
    const lo=g.boundingBox.min,hi=g.boundingBox.max
    const fit=min(.193/(hi.x-lo.x),.139/(hi.z-lo.z),.089/(hi.y-lo.y),count===1?1:.54)
    const scale=count===1?fit:min(fit,.097/(hi.x-lo.x),.09/(hi.z-lo.z))
    const offset=count===1?0:.046*cos(a),depth=count===1?0:.036*sin(a)
    item.position.set(offset-scale*(hi.x+lo.x)/2,.006-scale*lo.y,depth-scale*(hi.z+lo.z)/2)
    item.scale.setScalar(scale)
   }
   pieces.push({item,x,b,size,a,id})
  }
  if(kebab)skewer=part(pile,'skewer',()=>rod([-.304,.047,0],[.264,.047,0],.006,0xe7c27e,.003,8))
  if(is('open')&&main===6)canLid=part(root,'canLid',()=>{
   rod([0,0,.077],[0,.006,.077],.08,0xb7c3bf,.08,32)
   oval(0,.008,.133,.012,.005,.024,0x414846)
  },0,.137,-.077)
  if(is('grate'))part(root,'grater')
  if(cuts||paste||is('score')){
   for(let j=0;j<4;j++){
    const bit=is('score')?part(root,'score',()=>box(0,0,0,.004,.005,.08,0x672c16,.44)):
     ingredient(root,main,paste?'paste':is('peel')?'raw':'slice')
    crumbs.push(bit)
   }
  }
  if(is('dry')&&packed)part(root,'drying-net',()=>{
   for(let j=-8;j<=8;j++){
    box(.026*j,.003,0,.003,.003,.336,0xa37a4e)
    box(0,.005,.02*j,.427,.003,.003,0xa37a4e)
   }
   for(const s of [-1,1]){
    box(s*.219,.011,0,.018,.029,.36,0x824624)
    box(0,.011,s*.172,.42,.029,.018,0x824624)
   }
  })
  const sheet=foil?KitchenFoil(pile,materials,textures):null
  if(!foil&&(is('wrap','pack')||meatRoll)){
   wrap=group(root,'fold')
   const color=is('pack')?0xc5985b:0xb45446
   for(const s of [-1,1]){
    part(wrap,'sheet-'+color+'-'+s,()=>{
     for(let j=0;j<10;j++)box(0,.003*sin(j),s*(j+.5)*.021,.405,.004,.024,color)
    })
   }
  }
  if((grill||is('sear','flip','toast'))&&![4,5,25].includes(main)){
   marks=part(pile,'sear-marks',()=>{
    for(let j=-3;j<=3;j++)for(let k=-1;k<=1;k++)
     box(j*.032,0,k*.023,.007,.002,.019,0x713313,.2)
   })
  }
  const glaze=is('sauce')?part(root,'glaze-'+main,()=>{
   for(let j=0;j<24;j++)oval(-.142+j*.012,.003,.036*sin(.62*j),.012,.004,.01,ids.includes(16)?0x822342:0x9b431e,7)
  }):null
  const scatter=is('season','garnish'),flow=is('pour','strain','sauce','drain')
  if(scatter||flow){
   const green=is('garnish'),sauce=is('sauce')||is('strain')&&![2,17].includes(main)
   const c=green?skin[main]:sauce?ids.includes(16)?0x741535:broth||0x9b4323:scatter?0xfff5c8:0x9dd6e4
   if(flow)stream=part(root,'pour-'+c,()=>rod([0,0,0],[0,-1,0],.009,c,.006))
   else seed=part(root,'seed-'+c,()=>{
    for(let j=0;j<32;j++){
     const r=.034*(j%4)/3
     blob(r*cos(j*3),-(j/32)*.17,r*sin(j*3),green?.008:.002,.003,.004,c)
    }
   })
  }
  const tool=folding?'':cuts||is('score')?'knife':scatter?'salt':flow?'cup':is('crush','mash','press')?'pestle':
   flip||is('sear','saute','grill','toast','bake','smoke')?kebab||wrapped||fish||splitFish||main===25?'tongs':'spatula':
   stew||is('mix','serve')?'ladle':''
  if(tool)grip=part(root,tool)
  const span=step.to-step.from,lead=min(tool==='knife'?.094:.24,.58/span)
  const strokes=cuts||is('score')?4:paste?max(5,Math.round(span/.88)):
   sauté||is('wash','boil','simmer','blanch')?max(3,Math.round(span/1.6)):3
  // Plan on the actual ingredient in board space, once per cutting step.
  // Keep the uncut end in place. A potato loses width, not height, when
  // sliced. Use the four pads of the actual tucked hand for each stroke.
  const sliceAway=cuts&&count===1&&is('cut','fillet')
  function cuttingPlan(){
   const {item}=pieces[0],g=item.geometry
   if(!g.boundingBox)g.computeBoundingBox()
   const lo=g.boundingBox.min,hi=g.boundingBox.max
   const center=(lo.x+hi.x)/2,r=max(.037,(hi.x-lo.x)/2)
   const contacts=w.actor.cuttingPads()
   const probe=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0))
   const a=new T.Vector3(),b=a.clone(),c=a.clone(),hit=a.clone()
   const pos=g.attributes.position
   const point=(v,k)=>v.fromBufferAttribute(pos,g.index?g.index.getX(k):k)
   const start=center-.69*r,end=center+min(.22*r,.66*r-.044)
   const scale=i=>sliceAway?1-(.155+.5*(end-start)/r*i/3):1
   function surfaceAt(x,z,width){
    let height=0
    for(const pad of contacts){
     probe.origin.set(hi.x+(x+pad.x-hi.x)/width,.4,z+pad.z)
     for(let k=0;k<(g.index||pos).count;k+=3){
      point(a,k);point(b,k+1);point(c,k+2)
      if(probe.intersectTriangle(a,b,c,false,hit))height=max(height,hit.y-pad.y+.006)
     }
    }
    return height
   }
   return Array.from({length:4},(_,i)=>{
    const blade=start+(end-start)*i/3
    const finger=max(blade+.044,center+(.06+.16*i)*r)-contacts[2].x
    const previous=i?scale(i-1):1
    let offset=0,height=surfaceAt(finger,offset,previous)
    // On branching stems or an uneven cluster the centre can be empty.
    for(const dz of [.02,-.02,.04,-.04]){
     if(height)break
     offset=dz;height=surfaceAt(finger,offset,previous)
    }
    return {blade,finger,offset,height:level+(height||hi.y+.062),scale:scale(i)}
   })
  }
  const cutsAt=tool==='knife'?cuttingPlan():null
  if(cutsAt)contact(pieces[0].item.material)
  function draw(v,t,o){
   root.visible=true
   // A longer turn gives the cook time to check both sides. Keep the
   // actual flip brisk and contacts in sync with the sound of each stroke.
   const q=flip?ease(.5+(v-.5)*span/1.28):ease(v),arc=sin(PI*(flip?q:v))
   const cycles=v*2*PI*strokes,wave=sin(cycles),down=(1-cos(cycles))*.5
   const blend=ease(v/lead)*ease((1-v)/lead),press=.5+.5*cos(cycles)
   const stroke=4*v,index=min(3,Math.floor(stroke))
   const advance=min(3,max(0,stroke-.5))
   const first=Math.floor(advance),shift=ease((advance-first-.17)/.66)
   const at=key=>cutsAt[first][key]+(cutsAt[min(3,first+1)][key]-cutsAt[first][key])*shift
   const handleZ=cook?-.36:-.154,reach=cook?.667:.32
   let x=-.126,h=.177,b=handleZ,rx=.02,rz=0
   let left=[.187,y+.131,z+handleZ*.9]
   const cooked=ids.some(id=>before[id]?.hot)
   const color=cook&&!stew&&!lidOn?(cooked?.25+.29*q:.65*q):0
   for(const mat of surfaces.values())if(mat.userData.browning)mat.userData.browning.value=0
   for(const {item} of pieces)item.material.userData.browning.value=color
   const spin=flip?PI*q:0
   pile.position.y=level+(flip?.108*arc+.049*(1-cos(spin)):0)
   pile.rotation.x=spin
   pile.rotation.y=sauté?v*PI*1.8:0
   const foldTime=clamp((v-lead)/(1-2*lead)),fold=is('open')?1-foldTime:is('wrap')?(i===79?.33:1)*foldTime:
    is('press')?.33+.67*foldTime:1
   const edge=sheet?.(fold)
   if(foil&&flip)pile.position.y=level+.144*arc+.059*(1-cos(spin))
   if(water){
    const fillLevel=is('pour')?.036+(level-.036)*q:level
    water.position.y=fillLevel
    water.rotation.y=.23*sin(t*.85)+.13*wave
    water.scale.setScalar(stew?.209+fillLevel*.105:.166)
    bubbles.position.y=fillLevel+.004
    bubbles.visible=hot||is('wash')
    bubbles.rotation.y=t*.42
    bubbles.scale.setScalar((stew?1:.72)*(.92+.058*sin(11*t)))
   }
   for(const [j,{item,x,b,size,a,id}] of pieces.entries()){
    if(foil)continue
    const drop=ballSoup?ease(4*v-j):0
    item.visible=!ballSoup||4*v>=j
    const jump=is('saute')?.044*max(0,sin(cycles+a))**2:ballSoup?.2*(1-drop):0
    const lift=stew?-.013+.006*sin(t*4+a):is('wash')?-.02+.009*sin(cycles+a):is('grate')?.03:0
    item.position.set(x+(is('grate')?.031*wave:0),lift+jump,b+(is('grate')?.085*cos(cycles):0))
    item.rotation.set(is('dry')&&/返/.test(label)?PI*q:0,count>1&&!kebab?.54*sin(a):0,is('grate')?.35:0)
    const shrink=paste?1-.71*q:cuts&&is('cut','fillet')?1-.86*q:is('dry')?1-.26*q:1
    item.scale.set(size*shrink,size*(is('shape')?1-.54*q:shrink),size*shrink)
    if(is('shape')&&!ballSoup)item.position.y=-.003
    if(splitFish)item.scale.set(shrink,.95*shrink,1.13*shrink)
    if(cutsAt&&count>1){
     // Work on one piece at the centre. Leave the others to the side.
     item.position.set(j?-.23:0,0,j?(j-count/2)*.068:0)
     if(!j){item.rotation.y=0;item.scale.setScalar(1)}
     else item.scale.setScalar(min(.49,size))
    }
    if(sliceAway){
     const before=index?cutsAt[index-1].scale:1
     const width=before+(cutsAt[index].scale-before)*ease((stroke-index-.5)*5)
     item.position.x=item.geometry.boundingBox.max.x*(1-width)
     item.scale.set(width,splitFish?.95:1,splitFish?1.13:1)
    }
    if(kebab&&!fish)item.scale.multiplyScalar(.83)
    if(id===6&&is('open'))item.scale.setScalar(1)
   }
   for(const [j,bit] of crumbs.entries()){
    const done=ease((v*4-j-.46)*5)
    bit.visible=done>0
    bit.position.set((j-1.5)*.073,.006+(is('score')?.082:0),is('score')?0:.116-.015*sin(j))
    bit.scale.setScalar(done*(is('peel')?.23:paste?.47:.74))
   }
   if(skewer)skewer.position.x=is('skewer')?-.34*(1-q):0
   if(canLid)canLid.rotation.x=-q*2.04
   if(wrap){
    const fold=is('wrap','pack')?q:is('open')?1-q:1
    wrap.position.y=level+.004
    for(const [j,edge] of wrap.children.entries()){
     const sign=j?1:-1
     edge.position.set(0,.099*fold,sign*.092)
     edge.rotation.x=sign*fold*2.9
    }
   }
   if(marks){
    marks.position.y=(fish?.117:main===25?.133:main===5&&!chopped?.081:.057)
    marks.scale.setScalar(color)
    marks.visible=!wrapped&&color>.25&&!flip&&!small(main)
   }
   if(tool==='knife'){
    x=at('blade')
    h=.065+max(.115,at('height')-.034)*press
    b=-.153+.021*wave;rx=.09*press
    // Park the guiding knuckles while the blade is down. Lift the pads
    // just enough to replant them as the knife clears the food.
    left=[at('finger'),y+at('height')+.008*sin(shift*PI),z+at('offset')]
   }else if(tool==='pestle'){
    x=-.082+.06*wave;h=.245+.08*press;b=.039*cos(cycles);rz=.14
   }else if(flow||scatter){
    x=-.11+.16*q;h=level+.188+.071*arc;b=cook?-.145:-.044
    if(glaze){
     x=-.142+.28*q
     glaze.scale.x=max(.001,q)
     glaze.position.set(-.142*(1-q),level+(chopped?.036:.079),0)
    }
    rx=arc*(scatter?2.63:1.62)+.14*wave
    if(seed){seed.visible=arc>.42;seed.position.set(x,h-.038-.048*down,b+.041)}
    if(stream){
     stream.visible=arc>.41
     stream.position.set(x,h-.022,b+.056);stream.scale.y=h-level+.004
    }
   }else if(tool==='ladle'||tool==='spatula'||tool==='tongs'){
    const stir=sauté||is('simmer','boil','blanch','stir')
    x=-.064+(stir?.103*wave:.078*sin(v*PI*2)+.015*wave)
    b=stir?-.36+.073*cos(cycles):-.366+.043*arc
    h=level+.165+(stir?.021*cos(cycles):.07*arc)+(flip?.088*arc:0)
    if(!cook){b=-.295+.056*sin(cycles);h+=.04}
    rx=flip?-.25*arc:.03*cos(cycles)
    rz=flip?-.6*arc:0
   }else if(lid){
    h=.212;b=-.181
   }else if(is('grate')){
    x=-.032;h=.15;b=.085*cos(cycles)
   }else if(folding){
    // Lead with the fingertips. Follow the sheet up, bring the thumbs
    // together on the ridge, then run them out along the crimped seam.
    const close=ease((.135-edge.x)/.128)
    x=-max(.056,edge.x+.009+.032*close)
    h=level+edge.y+.061-.012*edge.pinch
    b=-.069-.05*edge.pinch
    left=[-x,y+h,z-.052+.055*edge.pinch]
   }else if(is('wrap','pack','shape','open')){
    x=-.18+.125*arc;h=.132-.054*down;b=-.124+.08*arc
    left=[-x,y+h,z-b*.54]
   }else if(is('skewer')){
    x=-.34+.18*q;h=.102;b=0
   }else{
    x=-.106+.052*wave;h=.104+.041*press;b=-.044+.05*cos(cycles)
    left=[.103,y+.095+.042*down,z-.067-.03*wave]
   }
   if(lid){
    const lift=is('cover')?1-q:.045*down
    lid.position.set(0,(pot==='pot'?.196:pot==='steam'?.12:.066)+lift*.158,-lift*.131)
    lid.rotation.x=lift*.52
    if(is('cover')){x=0;h=lid.position.y+.103;b=lid.position.z-.058}
   }
   // Keep both hands over this work surface between strokes. Only enter
   // or leave the stance once per station, matching the tray on a walk.
   const settle=cutsAt?span*.115:1
   const enter=ease((t-begin)/min(.67,settle)),leave=ease((begin+duration-t)/min(.71,settle))
   const stance=enter*leave,carry=firstStep>0&&enter<1||lastStep+1<steps.length&&leave<1
   const weight=carry?1:stance
   const mix=(a,b,r)=>a+(b-a)*r
   const crouch=p.sheltered?0:clamp((.91-boardY)*1.46)
   const ready=boardY+.211,near=min(.389,boardZ-.131)
   const hand=(j,a,h,b)=>[
    mix(.17*j,mix(.167*j,a,blend),carry?stance:1),
    mix(1.03,mix(ready,h,blend),carry?stance:1),
    mix(.384,mix(near,b,blend),carry?stance:1),weight]
   o.rightHand=hand(-1,x-(tool==='cup'?.106:0),y+h,min(.795,z+b))
   o.leftHand=hand(1,left[0],left[1],min(.68,left[2]))
   const using=stance*blend
   for(const pad of pads)pad.w=0
   o.rightGrip=tool?using:0
   o.kitchenHands={tool,amount:using,rx,rz,carry:carry?1-stance:0,brace:tool==='knife'?using:0}
   if(folding)o.kitchenHands.fold=using*ease((.21-edge.x)/.21)
   const longHandle=tool==='knife'||tool==='ladle'||tool==='spatula'||tool==='tongs'
   const pitch=longHandle?rx-PI/2+(tool==='knife'?0:.35):tool?rx:-.41
   o.rightPalm=[mix(carry?-.43:-.17,-.35,stance)+(pitch+.35)*using,0,
    mix(carry?.77:0,-.86,stance)+((tool?.86:0)+rz)*using]
   o.leftPalm=[mix(carry?-.43:-.17,-.35,stance),0,mix(carry?-.77:0,.86,stance)]
   o.bendDown=mix(crouch,p.sheltered?0:clamp((.91-y)*1.46),blend)*stance
   o.lean=stance*mix(.29,reach+.039*wave+.054*arc,blend)
   o.balance=using*(.105*x-.013+.011*wave)
   o.reachForward=stance*mix(.046,cook?.115:.068,blend)
   o.swivel=using*(.083+.135*x+.026*wave)
   o.slant=-o.balance*.61
   o.look=.17*x*using;o.focus=stance*(.426+.039*down*blend);o.gaze=-.69
   if(grip){
    grip.visible=using>(tool==='knife'?.65:.31)
    grip.position.set(o.rightHand[0],o.rightHand[1]-y,o.rightHand[2]-z)
    grip.rotation.set(rx,0,rz)
    grip.scale.setScalar(tool==='knife'?1:ease((using-.31)/.4))
    // The grip follows the solved wrist even at the far side of the pot.
    if(grip.visible)o.after=()=>{
     w.actor.right.getWorldPosition(grip.position)
     root.worldToLocal(grip.position)
     if(cutsAt){
      const hand=w.actor.left.getObjectByName('CookingLeft')
      if(hand?.visible)hand.userData.pads.forEach((p,i)=>{
       hand.localToWorld(padPoint.copy(p))
       pads[i].set(padPoint.x,padPoint.y,padPoint.z,ease((using-.72)/.28))
      })
     }
    }
   }
   steam(t,y+level+(foil?.108:.034),z,is('smoke'),foil&&is('open')?.43*arc:hot?is('smoke')?.46:lidOn?.18:stew?.283:.11:0)
   if(fill&&is('serve')){
    fill(.84+.15*q,t)
    serving.position.set(0,y+.044,z)
    const scale=.52+.47*q
    serving.scale.multiplyScalar(scale/(serving.userData.lastScale||1))
    serving.userData.lastScale=scale
   }else serving.visible=false
   // One short contact per stroke, no burst of missed sounds on resume.
   if(t>prior&&prior>=0&&t-prior<.32&&typeof CampAudio!=='undefined'&&!Tempo.paused&&!document.hidden){
    const last=(prior-step.from)/(step.to-step.from)
    const at=(a,name,gain)=>{if(last<a&&v>=a)CampAudio.cue(name,gain)}
    if(hot)CampAudio.bed(stew||lidOn?'simmer':'sizzle',.65*blend)
    if(cuts||paste||sauté||is('score')){
     for(let j=0;j<strokes;j++)at((j+.5)/strokes,cuts||paste||is('score')?'chop':'stir',.53)
    }else if(folding){at(.26,'rustle',.49);at(.72,'rustle',.58)}
    else at(.4,flow||is('wash')?'water':is('open','cover','flip','serve')?'clink':'rustle',.61)
   }
  }
  return {root,draw}
 }
 function pose(u){
  active.visible=u>0&&u<1
  if(!active.visible){
   // The walk needs both endpoints even before the first tool appears.
   const {y,z}=profile(steps[u<=0?firstStep:lastStep])
   site.localToWorld(focus.set(0,y+.112,z))
   prior=-1;serving.visible=false
   return (u<=0?firstStep>0:lastStep+1<steps.length)?
    {kitchenHands:{carry:true},rightHand:[-.17,1.03,.384],leftHand:[.17,1.03,.384],rightPalm:[-.43,0,.77],leftPalm:[-.43,0,-.77]}:{}
  }
  const t=begin+duration*u,{step,v}=score.at(t/score.duration)
  const o={hat:s.bag.includes(8),task:(step.k+1)+'/'+steps.length+'　'+KitchenLabel(step.op,step.label)}
  if(!scenes.has(step.k))scenes.set(step.k,create(step))
  const scene=scenes.get(step.k)
  if(lastPose&&lastPose!==scene)lastPose.root.visible=false
  scene.draw(v,t,o)
  lastPose=scene;prior=t
  focus.copy(scene.root.position)
  if(step.k>firstStep){
   const a=profile(steps[step.k-1])
   focus.lerp(new T.Vector3(0,a.y,a.z),1-ease(v*3))
  }
  focus.y+=.112
  site.localToWorld(focus)
  return o
 }
 let tray
 function carry(o,t){
  if(!o){if(tray)tray.visible=false;return}
  if(!tray){
   tray=group(w.actor.root,'PrepTray')
   const state=steps[firstStep].before
   const ids=allIds.filter(id=>state[id])
   part(tray,'plate')
   const closed=foilDish&&firstStep>wrapIndex&&firstStep<=openIndex
   if(closed){
    const packet=group(tray,'packet')
    packet.position.y=.018
    KitchenFoil(packet,materials,textures)(1)
   }
   if(!closed)for(const [n,id] of ids.entries()){
    const item=ingredient(tray,id,formOf(id,state),!!state[id].hot)
    const r=ids.length>1?.084:0
    item.position.set(r*sin(n*2.4),.017,r*cos(n*2.4))
    item.scale.setScalar(ids.length>1?.53:.76)
   }
  }
  const h=1.03+.012*(o.walk||0)*sin((o.step||0)*2)
  tray.visible=true;tray.position.set(0,h,.384)
  o.kitchenHands={carry:true}
  o.load='';o.leftHand=[.17,h,.384];o.rightHand=[-.17,h,.384]
  o.leftPalm=[-.43,0,-.77];o.rightPalm=[-.43,0,.77]
 }
 function dispose(){tray?.removeFromParent();steamGeo.dispose();textures.forEach(tex=>tex.dispose());site.removeFromParent()}
 return {pose,focus,duration,dispose,carry,prepare(meal){fill=meal.fillPan(serving)}}
}
