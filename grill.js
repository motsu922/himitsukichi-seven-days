// A removable greenwood spit. Its +Z axis points away from the seated camper.
function CampGrill(w,s,ingredients,stand){
 const T=THREE,{cos,sin,PI,min,max,abs}=Math,tau=2*PI,V=(...a)=>new T.Vector3(...a)
 const clamp=x=>min(1,max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
 const root=new T.Group(),fire=w.roots().fire
 root.name='camp-grill'
 if(stand)root.position.copy(stand)
 else if(fire)root.position.copy(fire.position)
 else{
  const p=Layout.initial(s).find(o=>o.type==='fire')
  if(p)root.position.set(p.x,Layout.base(s.site,p),p.z)
 }
 w.scene.add(root)
 const wood=new T.MeshStandardMaterial({vertexColors:true,roughness:.92})
 const food=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,side:T.DoubleSide,emissive:0x160b04})
 const heat={value:new T.Vector2()}
 // Browning follows local skin coordinates. The initially downward face is
 // front and keeps its marks when the cook turns the skewer over.
 food.onBeforeCompile=shader=>{
  shader.uniforms.bbqHeat=heat
  const vary='varying vec3 vSkin; varying vec3 vRoast;\n'
  shader.vertexShader=vary+'attribute vec3 roast;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vSkin=position; vRoast=roast;')
  shader.fragmentShader=vary+'uniform vec2 bbqHeat;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float side=smoothstep(-.036,.036,vSkin.y);
   float degree=mix(bbqHeat.x,bbqHeat.y,side);
   float grain=fract(sin(dot(floor(vSkin*530.),vec3(43.1,17.4,61.2)))*1949.2);
   float uneven=sin(vSkin.x*140.+sin(vSkin.y*80.))*cos(vSkin.z*122.)*.055;
   float sear=degree*(1.+uneven+.086*(grain-.5));
   float line=abs(sin(49.*vSkin.z+14.*vSkin.x+uneven*3.1));
   float stripe=(1.-smoothstep(.04,.38,line))*smoothstep(.42,1.07,sear)*(.6+grain*.4);
   vec3 cooked=mix(diffuseColor.rgb,vRoast,smoothstep(.04,.98,sear));
   cooked*=1.+(grain-.5)*.17+uneven;
   float edge=sin(vSkin.x*93.+cos(vSkin.z*122.))*sin(vSkin.y*72.);
   cooked*=1.-stripe*.72;
   float burn=smoothstep(.97,1.58,sear+.06*sin(vSkin.z*72.)+.13*edge);
   diffuseColor.rgb=mix(cooked,vec3(.014,.007,.004)*(.6+grain),burn);
  `)
 }
 const skewer=[],pieces=[],geo=[],shapes={
  ball:new T.SphereGeometry(1,18,12),small:new T.SphereGeometry(1,9,6),
  tube:new T.CylinderGeometry(1,1,1,10),cone:new T.CylinderGeometry(1,1,1,20)
 }
 // Merge each bite into a single draw call, including the individual kernels,
 // herbs, cap gills and markings on the fish.
 let xyz=[],colors=[],roasted=[],indices=[]
 const up=V(0,1,0),point=V(),q=new T.Quaternion(),euler=new T.Euler()
 const power=(x,n)=>Math.sign(x)*abs(x)**n
 function shape(g,color,brown,x,y,z,a,b,c,taper=0,curve=1){
  const raw=new T.Color(color),baked=new T.Color(brown||color),start=xyz.length/3
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i)
   if(curve!==1)point.set(power(point.x,curve),power(point.y,curve),power(point.z,curve))
   const r=1+taper*(point.y+.5),light=.96+.04*point.y
   point.set(point.x*a*r,point.y*b,point.z*c*r).applyQuaternion(q)
   xyz.push(x+point.x,y+point.y,z+point.z)
   colors.push(raw.r*light,raw.g*light,raw.b*light)
   roasted.push(baked.r,baked.g,baked.b)
  }
  for(const i of g.index.array)indices.push(start+i)
 }
 function oval(color,brown,x,y,z,a,b,c,rx=0,ry=0,rz=0,curve=1){
  q.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
  shape(max(a,b,c)<.041?shapes.small:shapes.ball,color,brown,x,y,z,a,b,c,0,curve)
 }
 function stick(color,brown,from,to,r,end=r,detail=false){
  const a=V(...from),d=V(...to).sub(a),length=d.length()
  a.addScaledVector(d,.5);q.setFromUnitVectors(up,d.normalize())
  shape(detail?shapes.cone:shapes.tube,color,brown,a.x,a.y,a.z,r,length,r,end/r-1)
 }
 function finish(parent,material=wood){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(material===food)g.setAttribute('roast',new T.Float32BufferAttribute(roasted,3))
  g.setIndex(indices);g.computeVertexNormals();geo.push(g)
  const m=new T.Mesh(g,material)
  m.receiveShadow=m.castShadow=true;parent.add(m)
  xyz=[];indices=[];colors=[];roasted=[]
  return m
 }
 // Four forked supports, two crossbars and lashings clear the existing logs.
 if(stand){
  for(const z of [-.355,.355]){
   stick('#353c39',null,[-.43,.607,z],[.43,.607,z],.016)
   for(const x of [-.414,.414])stick('#394644',null,[x,.372,z],[x,.62,z],.018)
  }
 }else for(const j of [-1,1]){
  const z=.385*j
  stick('#694129',null,[-.48,.603,z],[.48,.603,z],.024,.022)
  for(const k of [-1,1]){
   const a=.422*k
   stick('#55311e',null,[a+k*.093,-.022,z+.07*j],[a,.683,z],.035,.021)
   stick('#805133',null,[a+k*.037,.414,z+.019*j],[a-k*.073,.671,z],.022,.014)
   stick('#f0c589',null,[.48*k,.603,z],[.484*k,.603,z],.02)
   stick('#e6bf88',null,[a,.681,z],[a,.685,z],.02)
   for(let l=0;l<4;l++)stick(l%2?'#bc884a':'#d8a663',null,[a-.066*k,.513+l*.013,z],[a+.05*k,.51+l*.013,z],.0068)
   for(let l=0;l<6;l++){
    const f=tau*l/6
    stick('#3f291b',null,[a+.087*k+.033*cos(f),.028,z+.063*j+.033*sin(f)],
     [a+.012*k+.021*cos(f+.32),.603,z+.009*j+.021*sin(f+.32)],.003,.0018)
   }
  }
 }
 finish(root)
 const light='#ffe6b7',toast='#ce8032',dark='#602a11',gold='#df921f'
 function fish(){
  const silver='#adc0b0',skin='#786f48'
  oval(silver,'#c8883d',0,0,.022,.095,.065,.253)
  oval('#516754','#714223',-.046,0,.01,.054,.057,.222)
  oval('#eee4c6','#e7af5a',.056,0,.046,.049,.051,.202)
  oval('#859586','#bd7635',0,0,.209,.082,.055,.105)
  oval('#211f1a','#3b1b0a',0,0,.301,.041,.022,.011)
  oval(skin,dark,0,0,-.211,.048,.027,.09)
  for(const j of [-1,1]){
   oval('#7b8560','#95511f',.041*j,0,-.279,.036,.012,.079,0,-j*.6)
   oval('#fff7bb','#eac999',-.028,.049*j,.244,.021,.009,.02)
   oval('#192528','#2b190c',-.028,.056*j,.244,.013,.005,.014)
   oval('#f6f7e2','#faf0bc',-.023,.061*j,.246,.004,.002,.004)
   oval('#98553e','#7a3c17',.019,.056*j,.169,.054,.006,.009,0,.29)
   for(let i=0;i<22;i++){
    const x=-.058+.023*sin(i*2.71),z=-.155+i*.014
    const y=.058*Math.sqrt(max(.07,1-((x+.046)/.054)**2-((z-.01)/.222)**2))
    oval('#314537','#522f16',x,y*j,z,.005,.006,.005)
   }
   for(let i=0;i<3;i++)oval('#edd7b7','#874721',.014,.064*j,.103-.07*i,.047,.004,.006,0,.48)
  }
  oval(skin,dark,-.104,0,.005,.022,.012,.064,0,.45)
  oval('#bd8a59','#834918',.093,0,.115,.021,.01,.051,0,-.4)
 }
 function corn(n){
  stick('#f9d273','#bd6b22',[0,0,-.087],[0,0,.087],.055,.055,true)
  for(let j=0;j<8;j++)for(let i=0;i<16;i++){
   const a=tau*(i+.03*j)/16,x=.062*cos(a),y=.062*sin(a)
   oval((j*13+i+n)%5?'#ffd743':'#ffe87e',(j*6+i)%9?gold:'#9c5113',x,y,-.075+j*.0215,.0165,.012,.0108,0,0,a,.54)
  }
 }
 // Oyster and maitake caps grow outwards from a short, off-centre stem.
 // Each fan has a rippled edge and a paler, ridged underside for the flip.
 function fan(x,y,z,angle,size,arc,frill){
  const slices=32,rows=5,step=(rows+1)*2
  const cap=new T.Color(frill?'#624035':'#737485'),edge=new T.Color('#fff1ce')
  const gills=new T.Color(frill?'#e7cdb1':'#fcf0da'),baked=new T.Color('#8c4518'),rim=new T.Color('#d89044')
  const raw=new T.Color(),brown=new T.Color(),start=xyz.length/3
  function quad(a,b,c,d){indices.push(a,b,c,a,c,d)}
  for(let j=0;j<=slices;j++){
   const u=2*j/slices-1,a=angle+u*arc
   const wave=sin(u*12+angle)+.56*sin(u*19)
   const len=size*(1-.24*u*u+wave*(frill?.072:.023))
   for(let k=0;k<=rows;k++){
    const t=k/rows,r=len*(.045+.955*t)
    const h=y+.022*t+.009*sin(PI*t)+wave*t*t*(frill?.011:.005)
    for(const bottom of [0,1]){
     xyz.push(x+r*sin(a),h+(bottom?-.005-.005*(1-t)-j%2*t*.002:.003),z+r*cos(a))
     const tone=bottom?(j%2?.87:.69):k===rows?.71:.02+.075*t
     raw.copy(bottom?gills:cap).lerp(edge,tone)
     brown.copy(baked).lerp(rim,tone)
     colors.push(raw.r,raw.g,raw.b);roasted.push(brown.r,brown.g,brown.b)
    }
    const n=start+j*step+k*2
    if(j&&k){
     quad(n-step-2,n-step,n,n-2)
     quad(n-step-1,n-1,n+1,n-step+1)
    }
    if(j&&(k===0||k===rows))quad(n-step,n-step+1,n+1,n)
    if(k&&(j===0||j===slices))quad(n-2,n,n+1,n-1)
   }
  }
 }
 function mushroom(id,n){
  if(id===29){
   stick('#fff2d8',toast,[-.053,-.028,.015],[.024,.017,.017],.021,.012)
   fan(-.034,-.004,-.012,1.27,.129,.65,false)
   fan(.022,.022,.026,-2.08,.103,.81,false)
   return
  }
  if(id===30){
   oval('#ead1ae',toast,0,-.014,0,.047,.029,.041)
   for(let j=0;j<9;j++){
    const a=tau*j/4+.63*n+.21*cos(j)+(j<4?0:.72)
    fan(-.01*sin(a),j<4?-.022+.004*j:.011+.006*(j-4),-.012*cos(a),a,(j<4?.096:.07)+.008*sin(j),.98,true)
   }
   return
  }
  if(id===32){
   for(let j=0;j<5;j++){
    const a=tau*j/4+n,r=j===4?0:.053,x=r*sin(a),z=r*cos(a),h=j===4?.061:.014+.009*sin(a)
    stick('#fff6dc',toast,[x*.37,-.044,z*.37],[x,h,z],.018,.011)
    oval('#f8e2b8',toast,x,h,z,.031,.008,.031)
    oval('#ac6932','#713310',x,h+.014,z,.033,.023,.032)
    for(let i=0;i<5;i++){
     const b=tau*i/5+j
     oval('#d5975f','#a45221',x+.016*sin(b),h+.033,z+.015*cos(b),.004,.002,.004)
    }
   }
   return
  }
  if(id===15){
   stick('#fff0d0','#df9b4e',[-.077,0,0],[.049,0,0],.043,.026,true)
   for(let j=0;j<18;j++){
    const a=tau*j/18,b=a+.15
    stick('#d3ab74','#844321',[-.077,.042*cos(a),.042*sin(a)],[.037,.028*cos(b),.028*sin(b)],.003,.0006)
   }
   oval('#ba793b','#80330f',.052,0,0,.044,.065,.067)
   for(let j=0;j<17;j++)oval('#97633e','#552711',.057,.064*cos(j*2.4),.066*sin(j*2.4),.017,.003,.004)
   return
  }
  const shiitake=id===27,w=shiitake?1.11:.89
  stick('#eadab9',toast,[0,-.065,0],[0,.028,0],shiitake?.031:.022,.025)
  oval('#ffedc9',gold,0,.016,0,.079*w,.011,.071*w)
  for(let n=0;n<20;n++){
   const a=tau*n/20
   stick('#cba270','#804616',[0,.006,0],[.076*w*sin(a),.01,.07*w*cos(a)],.002)
  }
  oval(shiitake?'#784025':'#bf7644','#713310',0,.047,0,.092*w,.04,.083*w)
  if(shiitake){
   for(let j=0;j<3;j++)oval('#fff0c9','#da9441',0,.079,0,.067,.011,.007,0,j*PI/3+.17*n)
  }
 }
 function vegetable(id,n){
  if(id===25){corn(n);return}
  if(id===2){
   oval('#c58a4d','#864214',0,0,0,.067,.06,.072,0,.22*n)
   for(const j of [-1,1])oval('#ffe8a0','#e9a530',0,j*.053,0,.061,.012,.016,0,.54*n)
   for(let i=0;i<5;i++)oval('#91502b',dark,.058*cos(i),.033,.058*sin(i),.006,.004,.005)
  }else if(id===17||id===23){
   const carrot=id===23
   stick(carrot?'#fc7925':'#b89061',carrot?'#c54814':'#be7330',[0,-.036,0],[0,.036,0],.062,.061,true)
   for(const j of [-1,1]){
    oval(carrot?'#ff9830':'#fff8d6',carrot?'#da721d':'#e2aa62',0,.036*j,0,.059,.004,.059)
    if(carrot){
     oval('#ffc340',gold,0,.041*j,0,.027,.002,.027)
     for(let k=0;k<9;k++){
      const a=tau*k/9
      stick('#ffb641',gold,[.026*sin(a),.04*j,.026*cos(a)],[.052*sin(a),.038*j,.052*cos(a)],.0016,.0005)
     }
    }
   }
  }else if(id===22||id===20){
   const red=id===22?'#e9371b':'#ca2450'
   oval(red,'#ab2412',0,0,0,.055,.057,.058)
   if(id===20){
    oval('#fff2d7',toast,-.042,0,0,.021,.029,.023)
    stick(light,toast,[-.056,0,0],[-.089,.006,.008],.007,.001)
   }
   for(let i=0;i<5;i++){
    const a=tau*i/5
    stick('#49762b','#4a4312',[.067,0,0],[.045,.036*sin(a),.036*cos(a)],.009,.001)
   }
  }else if(id===26){
   // Crescent wedges with a narrow strip of green rind along the curved edge.
   for(const rind of [false,true]){
    const raw=new T.Color(rind?'#326232':'#fcac20'),cooked=new T.Color(rind?'#35451e':'#d36d18')
    const start=xyz.length/3
    for(let i=0;i<=18;i++){
     const a=(i-9)*.107
     for(const [outer,y] of [[0,-1],[1,-1],[1,1],[0,1]]){
      const r=rind?(outer?.116:.105):(outer?.105:.052)
      xyz.push(r*sin(a),.029*y,.079-r*cos(a))
      colors.push(raw.r,raw.g,raw.b);roasted.push(cooked.r,cooked.g,cooked.b)
     }
     if(!i)continue
     for(let j=0;j<4;j++){
      const p=start+(i-1)*4+j,q=start+(i-1)*4+(j+1)%4
      indices.push(p,q,q+4,p,q+4,p+4)
     }
    }
    const end=start+72
    indices.push(start,start+2,start+1,start,start+3,start+2,end,end+1,end+2,end,end+2,end+3)
   }
  }else if(id===9){
   for(let j=0;j<4;j++)stick(j%2?'#f5dc8d':'#ffedb5',toast,[0,0,j*.044-.087],[0,0,j*.044-.039],.075-j*.014,.053-j*.014,true)
  }else if(id===24){
   for(let j of [-1,1]){
    oval('#598825','#52601d',0,.019*j,0,.098,.023,.03,0,.23*j)
    for(let k=-1;k<=1;k++)oval('#84ab38','#71711f',k*.05,.034*j,-.012*j*k,.024,.019,.024)
   }
  }else if(id===7){
   for(const j of [-1,1]){
    stick('#588a32','#536124',[-.083,j*.018,.044],[.048,j*.018,.044],.012)
    for(let i=0;i<27;i++){
     const a=i*.37,r=.045-i*.0014
     oval('#739e32','#74591d',.035+r*sin(a),j*.018,r*cos(a),.011,.013,.011)
    }
   }
  }else{
   const bud=id===18,lettuce=id===21
   for(let i=0;i<10;i++){
    const a=tau*i/10,r=bud?.034:lettuce?.055:.044
    oval(i%2?'#79ac37':lettuce?'#aed951':'#44792b','#556124',r*cos(a),r*sin(a),0,.012,lettuce?.046:.031,bud?.047:.066,.15*sin(i),.18*cos(i),a)
    if(lettuce)oval('#c3de62','#697922',r*cos(a)*1.24,r*sin(a)*1.24,.049+.012*sin(i),.019,.031,.03,.55,.31,a)
    if(bud)oval('#e1df7c','#bfa338',r*cos(a)*.63,r*sin(a)*.63,.043,.013,.012,.017)
   }
   stick(bud?'#efe881':'#e1edb3','#a89b48',[0,0,-.052],[0,0,.052],.026,.041,true)
  }
 }
 ingredients.forEach((id,i)=>{
  const spit=new T.Group()
  spit.position.set((i-(ingredients.length-1)/2)*.25,.64,0)
  root.add(spit);skewer.push(spit);pieces.push([])
  stick('#c69752',null,[0,0,-.735],[0,0,.46],.014,.011)
  stick('#f6d38d',null,[0,0,.46],[0,0,.522],.011,.001)
  stick('#73432a',null,[0,0,-.731],[0,0,-.486],.026,.022)
  for(let j=0;j<5;j++)stick('#dba05e',null,[0,0,-.537+j*.008],[0,0,-.53+j*.008],.024)
  finish(spit)
  const fungi=[3,15,27,29,30,32].includes(id)
  const count=id===4?1:fungi||[9,21,25].includes(id)?3:[20,22,24].includes(id)?5:4
  for(let n=0;n<count;n++){
   if(id===4)fish()
   else if(id===5){
    const fat=n%2?'#ffc69c':'#e89a7a'
    oval(n%2?'#c54c45':'#b63739','#a44820',0,0,0,.083,.061,.069,.14*sin(n),.18*cos(n),.12*sin(n),.47)
    for(const j of [-1,1]){
     oval(fat,'#d88d49',j*.079,.009,.016*j,.009,.041,.014,.54*n,.13,0,.76)
     for(let l=-5;l<=5;l++){
      const z=.013*l
      oval(fat,'#cf8b49',z,j*.06,.016*cos(n)-.44*z+.004*sin(l),.014,.0045,.003+.002*cos(l),0,.44)
     }
    }
   }else if(fungi)mushroom(id,n)
   else vegetable(id,n)
   const bite=finish(spit,food)
   bite.position.z=((count-1)*.5-n)*(.573/count)
   if(id!==4)bite.rotation.set(.11*cos(5*n),.113*sin(n*4.1),.25*sin(i*6+n*4))
   pieces[i].push(bite)
  }
 })
 for(const g of Object.values(shapes))g.dispose()
 const hazeGeo=new T.BufferGeometry(),plume=new Float32Array(3*30)
 hazeGeo.setAttribute('position',new T.BufferAttribute(plume,3))
 const vapour=new T.PointsMaterial({color:'#fff6dc',size:.074,transparent:true,opacity:.09,depthWrite:false})
 vapour.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\n diffuseColor.a*=1.-smoothstep(.01,.5,length(gl_PointCoord-.5));')
 }
 const steam=new T.Points(hazeGeo,vapour)
 steam.frustumCulled=false;root.add(steam)
 const seconds=8,duration=seconds*skewer.length
 // Take short bites at the actual pieces, with a longer pause to chew and
 // look up from the fire after the last one. A whole fish takes three bites.
 function taste(i,time){
  const fish=ingredients[i]===4,count=fish?3:pieces[i].length
  const at=j=>1.42+4.38*j/(count-1)+.083*sin(PI*j/(count-1))*cos(j+i)
  const bell=(a,b,c,d)=>smooth((time-a)/(b-a))*smooth((d-time)/(d-c))
  let bite=0,nibble=0,chew=0,swallowed=0,offset=0
  for(let j=0;j<count;j++){
   const stop=at(j),next=j+1<count?at(j+1):7.56
   bite+=bell(stop-.47,stop-.07,stop+.16,stop+.56)
   nibble+=bell(stop-.23,stop-.035,stop+.07,stop+.23)
   const jaw=bell(stop+.18,stop+.37,next-.43,next-.15)
   chew+=jaw*(.5+.5*cos((time-stop)*PI*3.6))
   const taken=smooth((time-stop+.015)/.18)
   if(fish)swallowed+=taken*(j===2?.46:.27)
   else{
    const piece=pieces[i][j]
    piece.scale.setScalar(1-taken)
    piece.visible=taken<1
    if(j+1<count)offset+=smooth((time-stop-.19)/(next-stop-.4))
   }
  }
  if(fish){
   const body=pieces[i][0]
   body.visible=swallowed<1
   body.scale.setScalar(max(0,1-swallowed))
  }
  const savor=bell(6.09,6.65,7.04,7.67)
  const carry=bell(.54,1.05,6.71,7.54)
  const serve=smooth((time+i*seconds)/1.08)*smooth((duration-i*seconds-time)/1.12)
  return {bite,nibble,chew,savor,carry,serve,offset,time}
 }
 function frame(t,front,back,flip,eaten=0){
  heat.value.set(front,back)
  const current=eaten*skewer.length
  let pose
  for(const [i,spit] of skewer.entries()){
   const roll=smooth((flip-.04*i)/.92)
   spit.rotation.set(0,0,PI*roll)
   spit.position.y=.64+.098*sin(PI*roll)
   const u=current-i
   spit.visible=u<1
   if(eaten&&u>=0&&u<1)pose=taste(i,u*seconds)
  }
  steam.visible=eaten===0&&max(front,back)>.06
  if(!steam.visible)return pose
  vapour.opacity=.04+.12*min(1,(front+back)*.56)
  for(let i=0;i<30;i++){
   const u=(t*(.85+.16*sin(i))+i*.618)%1,spit=skewer[i%skewer.length]
   plume[i*3]=spit.position.x+.058*sin(i*4+u*5)+.094*u*u
   plume[i*3+1]=spit.position.y+.05+.33*u
   plume[i*3+2]=.26*cos(i*7)+.045*sin(t+u*8+i)
  }
  hazeGeo.attributes.position.needsUpdate=true
 }
 // Move the actual skewer, including its browned food, from the grate to
 // the camper's lips. The handle pivots around the animated right hand.
 const palm=V(),lips=V(),axis=V(),forward=V(0,0,1),rot=new T.Quaternion()
 function grip({eaten,bite,offset},hand,mouth){
  if(!bite||eaten===1)return
  const bites=pieces[Math.floor(eaten*skewer.length)]
  const reach=(bites[0].position.z-.573*offset/bites.length+.53)*.58
  // Approach sideways, keeping the tip and the serving clear of the face.
  hand[0]+=(mouth.x-.89*reach-hand[0])*bite
  hand[1]+=(mouth.y-.45*reach-hand[1])*bite
  hand[2]+=(mouth.z+.069-hand[2])*bite
 }
 function hold({eaten,time,bite}){
  if(!(eaten>0&&eaten<1))return
  const k=Math.floor(eaten*skewer.length),spit=skewer[k]
  const reach=smooth((time-.28)/.61)
  if(!reach)return
  const hand=w.actor.right,mouth=w.actor.mouth
  hand.getWorldPosition(palm);root.worldToLocal(palm)
  mouth.getWorldPosition(lips);root.worldToLocal(lips)
  lips.z+=.066
  const handle=.53
  // While chewing, hold the hot tip clear of the face and lower the wrist.
  axis.set(.87,.43,.1).lerp(lips.sub(palm).normalize(),bite).normalize()
  const scale=1-reach*.42
  rot.setFromUnitVectors(forward,axis)
  const roll=spit.rotation.z
  rot.multiply(new T.Quaternion().setFromAxisAngle(forward,roll))
  spit.quaternion.slerp(rot,reach)
  spit.scale.setScalar(scale)
  const base=V((k-(skewer.length-1)/2)*.25,.64,0)
  spit.position.copy(base).lerp(palm.addScaledVector(axis,handle*scale),reach)
  if(time>6.96)spit.scale.multiplyScalar(1-smooth((time-6.96)/.67))
 }
 function dispose(){
  root.removeFromParent()
  for(const g of geo)g.dispose()
  wood.dispose();food.dispose();hazeGeo.dispose();vapour.dispose()
 }
 return {frame,grip,hold,dispose,root,duration}
}
