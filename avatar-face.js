// Contours use millimetres in the head joint's space, +Z forward.
// A small number of indexed surfaces handles the whole expression. The face
// and its animation targets are built once per profile, including visitors.
const AvatarFace=(()=>{
 const {sin,cos,PI,exp,abs,min,max,pow,sqrt}=Math
 const clamp=x=>max(0,min(1,x)),mix=(a,b,x)=>a+(b-a)*x
 function smooth(lo,hi,x){const t=clamp((x-lo)/(hi-lo));return t*t*(3-2*t)}
 const bell=x=>exp(-x*x)
 const gauss=(u,y,c,h,w,d)=>bell((u-c)/w)*bell((y-h)/d)
 const builds=new Map()
 let detailBytes
 function randomStream(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 }
 function patch(T){
  const p=[],rgb=[],indices=[],blink=[],chew=[],smile=[]
  function surface(nx,ny,vertex,reverse=false){
   const start=p.length/3
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const [x,y,z,color,closed,open,grin]=vertex(i/nx,j/ny,i,j)
    p.push(x*.001,y*.001,z*.001)
    rgb.push(...color)
    // Lift the corners of the lips into the cheeks with the surrounding skin.
    const cheek=y<95?gauss(abs(x),y,26,51,13,12)*smooth(48,77,z):0
    if(grin)smile.push(...grin.map(q=>q*.001))
    else smile.push(.0022*cheek*Math.sign(x),(.0037+.0006*Math.sign(x))*cheek,-.0009*cheek)
    for(const [dst,v] of [[blink,closed],[chew,open]]){
     if(v)dst.push((v[0]-x)*.001,(v[1]-y)*.001,(v[2]-z)*.001)
     else dst.push(0,0,0)
    }
    if(i&&j){
     const a=start+j*(nx+1)+i,b=a-nx-1
     if(reverse)indices.push(b-1,a,b,b-1,a-1,a)
     else indices.push(b-1,b,a,b-1,a,a-1)
    }
   }
  }
  function build(targets=0){
   const g=new T.BufferGeometry(),attr=a=>new T.Float32BufferAttribute(a,3)
   g.setAttribute('position',attr(p));g.setAttribute('color',attr(rgb))
   g.setIndex(indices);g.computeVertexNormals()
   if(targets){
    g.morphTargetsRelative=true
    g.morphAttributes.position=[blink,chew,smile].slice(0,targets).map(attr)
   }
   g.computeBoundingSphere()
   return g
  }
  return {surface,build}
 }
 // Prototype looks, chosen with globalThis.YAEI_FACE. 0 is the shipped face.
 const LOOKS=[
  {},
  {id:'tidy',real:true,eye:1.36,arch:.66,iris:1.12,detail:.12,nose:.8,shade:.36,blush:.42,jaw:.55},
  {id:'drawn',lids:true,eye:2,arch:.5,iris:1.42,detail:0,jaw:.72,nose:.4},
  {id:'dots',detail:0,jaw:.7,puff:.5,nose:.34},
  {id:'doll',detail:0,jaw:.55,puff:1,nose:.6},
  {id:'facet',detail:0,jaw:.8,nose:1,flat:true},
  // Grown-up versions of the dots and the doll: eyes at mid-face, a longer
  // nose and jaw, a steadier brow and only a hint of a smile.
  {id:'dots-adult',kind:'dots',adult:true,detail:0,jaw:.62,eye:[30,103,5.3,7.1],brow:[18,25,116.5,2.6,2.3,1.8],mouth:[14.5,50,1.5]},
  {id:'doll-adult',kind:'doll',adult:true,detail:0,jaw:.5,puff:.22,eye:[30.5,102.5,7.2,8],lid:true,brow:[17,27,118,3,2.4,1.8],mouth:[15.5,50,1.7]},
  {id:'calm-adult',kind:'calm',adult:true,detail:0,jaw:.6,eye:[30.5,103,8.4,5.5],lid:true,brow:[17,28,116.5,2.4,2.5,1.8],mouth:[16.5,49,1.2]}
 ]
 function skinTone(look,female){
  return look.real?(female?[.76,.40,.262]:[.73,.372,.234]):look.id?(female?[.79,.43,.28]:[.755,.392,.243]):female?[.743,.377,.241]:[.687,.326,.193]
 }
 function sculpt(T,female,look=LOOKS[0]){
  const drawn=!!look.id&&!look.real,E=look.adult?1:look.eye||1
  const skin=patch(T),eyes=patch(T),brows=patch(T),rand=randomStream(90723)
  // Chin to crown. The second and third columns describe the width of
  // the mandible, the last two the facial plane and the rear of the skull.
  const rows=[
   [-4,3,3,72,69],[0,23,19,86,48],[7,36,31,92,22],[16,48,42,93,3],
   [29,60,53,91,-19],[42,66,59,92,-40],[55,69,65,92,-56],
   [72,73,71,91,-74],[88,78,77,93,-88],[105,79,78,91,-98],
   [123,78,77,96,-103],[135,78,77,95,-105],[157,80,80,96,-108],
   [177,78,78,94,-104],[201,72,72,83,-95],[224,48,48,52,-68],
   [235,20,20,16,-32],[237,1,1,-8,-10]]
  if(look.jaw){
   // Narrow the mandible into a softer oval; the skull under the hat stays put.
   const soft=[2,19,28,37,49,58,65,72,77]
   for(let i=0;i<soft.length;i++)for(const k of [1,2])rows[i][k]=mix(rows[i][k],soft[i]+(k===1?2:0),look.jaw)
  }
  if(look.puff)for(const [i,w] of [[1,24],[2,38],[3,50],[4,63],[5,71],[6,76],[7,79],[8,80]])for(const k of [1,2])rows[i][k]=mix(rows[i][k],w,look.puff)
  // Tuck the chin under, so the profile stays round without a bony jaw.
  if(drawn)for(const [i,z] of [[0,56],[1,71],[2,82],[3,86],[4,89],[5,91],[6,92]])rows[i][3]=z
  const profile=new Map()
  function section(y){
   if(profile.has(y))return profile.get(y)
   let i=0
   while(i<rows.length-2&&rows[i+1][0]<y)i++
   const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(rows.length-1,i+2)]
   const dy=c[0]-b[0],t=clamp((y-b[0])/dy)
   function cubic(k){
    const m=(c[k]-a[k])*dy/(c[0]-a[0]),n=(d[k]-b[k])*dy/(d[0]-b[0])
    return mix(b[k],c[k],t*t*(3-2*t))+t*(1-t)*((1-t)*m-t*n)
   }
   const s=[cubic(female?2:1),cubic(3),cubic(4)]
   if(Number.isInteger(y))profile.set(y,s)
   return s
  }
  function shape(x,y){
   const u=abs(x),g=(cx,cy,w,h)=>gauss(u,y,cx,cy,w,h)
   if(drawn){
    if(look.adult)return 11.5*g(0,80,7.4,8.4)+6*g(0,93,7,15)+3*g(41,76,22,18)-1.5*g(31,104,18,10)+1.6*g(0,47,20,12)+1.6*g(0,14,18,9)
    if(look.id==='facet')return 17*g(0,75,7,9)+3*g(0,100,7,8)+3*g(40,75,16,16)-3*g(31,100,15,10)+2*g(0,48,24,14)
    if(look.id==='doll')return 12*g(0,79,9.5,8)+7*g(42,66,24,20)
    if(look.id==='dots')return 9*g(0,80,7.5,7.5)+3*g(40,68,24,20)
    return 9.5*g(0,80,7,7.5)+4.4*g(0,93,7,15)+3.6*g(41,74,24,20)-1.6*g(31,105,19,11)+1.6*g(0,48,22,14)
   }
   const nasal=mix(.78,1,smooth(69,78,y))
   const nose=(female?.91:1)*(11*g(0,94,9.3,23)+13.6*g(0,81,10,8.9)+
    6*g(0,77.5,6.3,5.4)+9.1*g(11,77.4,5.1,5.6)+4*g(0,73.1,3.6,4.8)-
    2.4*g(7.6,73.4,3.5,1.8)-2.5*g(15.4,76,2.5,6.3))*nasal*(look.nose||1)
   const cheeks=(female?6.4:5.2)*g(43,85,23,17)+3*g(27,76,21,20)
   const eyes=-3.2*g(32,106,18,10.5)+5.65*g(32,105,15,9)+(female?2.7:4.1)*g(28,120,24,7.2)
     -.71*g(27,96,16,3.4)-1.8*g(62,115,10,16)
   const mouth=5.4*g(0,51,23,17)+1.25*g(4.2,63,2.1,6.6)-1.3*g(0,62,2.8,7.2)
    -1.7*g(0,34,16,4)+1.3*g(0,17,22,10)-1.6*g(24,48,4.5,5.6)
    -1.27*g(19+.44*(70-y),62,2.9,13)
   return nose+cheeks+eyes+mouth
  }
  function front(x,y){
   const [width,back,base]=section(y)
   const r=sqrt(max(0,1-(x/width)**2))
   return (base+back)*.5+(back-base)*.5*r+shape(x,y)*smooth(.05,.58,r)
  }
  const natural=skinTone(look,female)
  const shade=(c,f)=>[c[0]*f,c[1]*f,c[2]*f]
  const blend=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u))
  function tone(x,y){
   const u=abs(x),g=(cx,cy,w,h)=>gauss(u,y,cx,cy,w,h)
   if(drawn){
    const cheek=look.adult?.17*g(46,77,16,11):look.id==='doll'?.5*g(47,74,14,11):look.id==='facet'?.1*g(44,78,20,15):.24*g(46,76,17,12)
    const light=1-.13*smooth(62,82,u)-.12*(1-smooth(-1,22,y))-.12*g(0,69,9,4)-(look.adult?.34*(1-smooth(-4,4,y)):0)
    return natural.map((c,i)=>c*light*(1+[.1,-.42,-.3][i]*(cheek+.12*g(0,80,9,7))))
   }
   const K=look.shade??1,B=look.blush??1
   const blush=B*(.27*g(46,80,20,16)+.34*g(2,80,15,8)+.16*g(21,105,9,9))
   const orbit=g(31,108,20,11),under=g(31,96,21,5)
   const alar=g(14.8,77,2.8,6.2)
   const shadeNose=.26*g(0,71,15,4)+.24*alar+.21*g(10,85,4.1,17)
   const nostril=g(8.3,73.7+.15*(u-8.3),3.58,1.46)
   const light=1-K*(.23*orbit+.13*under+shadeNose+.24*g(0,34,20,4)+.16*g(24,47,5,4)
    +.08*g(19+.44*(70-y),62,2.9,13)+.12*smooth(60,82,u)+.24*(1-smooth(-1,20,y))
    +.11*g(55,126,18,14)+.21*g(32,117,23,5)+.18*g(33,122,19,3)-.047*g(22,139,25,12))
   const skin=natural.map((c,i)=>c*light*(1+[.14,-.67,-.44][i]*blush-[.05,.15,.07][i]*under))
   return blend(skin,[.036,.007,.004],smooth(.14,.74,nostril)*(look.real?.6:1))
  }
  const jaw=(x,y,z)=>{
   const k=(1-smooth(35,60,y))*smooth(-20,82,z)
   return [x,y-10*k,z-3.3*k]
  }
  const angles=[0],heights=[]
  for(let i=1;i<=32;i++)angles.push(.86*(i/32)**1.48)
  for(let i=1;i<=18;i++)angles.push(.86+(PI-.86)*i/18)
  angles.unshift(...angles.slice(1).reverse().map(a=>-a))
  for(let y=-4;y<235;y+=y>=68&&y<=85?1:y>=32&&y<=130?2:y<32?3:5)heights.push(y)
  heights.push(235,237)
  if(look.flat){
   angles.length=0;heights.length=0
   for(const a of [.17,.5,.92,1.4,2.2,PI])angles.push(a)
   angles.unshift(...angles.map(a=>-a).reverse(),0)
   heights.push(-4,12,36,64,75,100,122,150,190,220,237)
  }
  skin.surface(angles.length-1,heights.length-1,(_,v,i,j)=>{
   const a=angles[i],y=heights[j],r=cos(a)
   const [width,f,b]=section(y),x=width*sin(a)
   const z=(f+b)*.5+(f-b)*.5*r+(r>0?shape(x,y)*smooth(.05,.58,r):0)
   const c=r>0?tone(x,y):shade(natural,look.id?.86:.72)
   return [x,y,z,c,null,jaw(x,y,z)]
  })
  // The folded rim of each ear turns forward towards the cheek.
  for(const side of [-1,1]){
   const ear=[[0,-2,.55],[.32,-2,.5],[.53,1,.76],[.65,3.5,.86],[.71,-.5,.55],[.81,1,.77],[.92,5,1],[1,2.7,.9],[.97,-3,.68],[.74,-6,.59],[0,-7,.5]]
   skin.surface(24,ear.length-1,(u,v,i,j)=>{
    const [rad,h,lit]=ear[j],a=u*PI*2
    const y=86+sin(a)*28.5*rad
    const x=79+cos(a)*rad*(11+2*sin(a))+(y-84)*.14
    const z=1+h-.52*(x-78)+.045*(y-83)
    return [x*side,y,z,look.id?shade(natural,mix(lit,.9,drawn?.72:.4)):shade([.686,.257,.174],lit)]
   },side===1)
  }
  // Almond-shaped openings over a curved cornea. The iris is sampled
  // from the deformed local position so it is masked, never squashed.
  if(!drawn||look.lids)for(const side of [-1,1]){
   const arch=u=>pow(max(0,sin(u*PI)),look.arch||.78)
   const corner=u=>104.1+1.83*u+.22*side
   function eye(u,v){
    const x=side*(16.65+30.45*u),h=arch(u)
    const line=corner(u)-(E-1)*1.1,bottom=line-h*(2.72+1.1*u)*(1+(E-1)*.75)
    const top=line+h*((female?6.14:5.61)-(E>1.5?1.2:1.95)*u+.18*side)*(1+(E-1)*.85)
    const y=mix(bottom,top,v),closed=line-1.84*h
    const z=front(x,line)+.25+4.49*h
    return [x,y,z-2.04*h*(v-.5)**2,closed]
   }
   eyes.surface(24,8,(u,v)=>{
    const [x,y,z,cy]=eye(u,v)
    const color=look.lids?[.86,.83,.78]:blend(look.real?[.72,.66,.58]:[.59,.50,.414],[.43,.135,.096],(bell(u/.127)*.96+bell((1-u)/.13)*.48)*(look.real?.5:1))
    return [x,y,z,shade(color,(1-.67*v**2.4)*(.67+.33*arch(u))),[x,cy,z-.12]]
   },side<0)
   for(const top of [false,true]){
    const edge=top?[0,.079,.129,.19,.31,.46,.54,.69,.84,1]:[0,.05,.14,.27,.48,.76,1]
    const tones=look.lids?(top?[.02,.02,.025,.05,.5,.93,.97,.93,1,1]:[.42,.8,.96,1,1,1,1]):top?[.026,.047,.38,.74,1,.89,.55,.83,.97,1]:[.49,.81,1,.94,.91,.98,1]
    skin.surface(24,edge.length-1,(u,_,i,j)=>{
     const [x,y,z,cy]=eye(u,top?1:0),h=arch(u),v=edge[j]
     const outer=y+(top?(look.lids?13:11):-9)*(.33+.67*h)
     const width=x+side*(u-.5)*v*5
     function position(a){
      const y=mix(a,outer,v)
      const height=mix(z+.065,front(width,y)-.29,smooth(.03,1,v))
       +h*(top?1.07:.62)*sin(v*PI)-h*(top?.59:.12)*bell((v-.54)/.09)
      return [width,y,height]
     }
     const p=position(y),closed=position(cy)
     // A drawn lash line keeps its weight as the lid comes down.
     if(look.lids&&top)closed[1]=v<.13?cy+v*7:mix(cy+.91,outer,(v-.13)/.87)
     const color=shade(tone(p[0],p[1]),tones[j])
     return [...p,color,closed]
    },(side<0)===top)
   }
   // Sweep fine lashes out from the upper margin. Each root and tip
   // follow the closing lid, not the stationary iris.
   for(let j=0;j<(look.lids?(female?9:0):47);j++){
    const f=look.lids?.72+.24*j/9:.14+.81*(j+rand())/47
    const [x,y,z,cy]=eye(f,1)
    const l=(look.lids?2.6:1.2+rand()*1.47)*(female?1.52:1)*sqrt(f)
    const spread=(f-.16)*l*side
    skin.surface(3,1,(u,v)=>{
     const width=(look.lids?.6:.135)*(1-u*.96)*(2*v-1)
     const xx=x+u*spread+width*side,zz=z+u*l*(1-.35*f)+.12
     const top=y+.24+u*u*l*.68,low=cy-u*l*.41
     return [xx,top,zz,[.043,.017,.009],[xx,low,zz-.16]]
    },side>0)
   }
   // Separate hairs taper to both ends of the brow and follow its arch.
   if(!drawn)for(let k=0;k<144;k++){
    const t=(k+rand())/144,m=sin(PI*t)**.54
    const thick=(female?1.95:2.48)*m
    const rootY=115.6+3.7*sin(3.03*t)-t*.9+(female?2.38:0)+(rand()-.58)*thick*1.77
    const sweep=2.6+rand()*4.4,weight=.27+rand()*.35,light=.55+rand()*.89
    brows.surface(4,1,(u,v)=>{
     const x=side*(14+t*39+u*sweep)
     const y=rootY+u*(3.6-5.4*t)+sin(PI*u)*1.04+(2*v-1)*weight*(1-u**2)
     const depth=.37+k*.00087
     return [x,y,front(x,y)+depth,[light,light*.91,light*.87],[x,y+1.26,front(x,y+1.26)+depth]]
    },side<0)
   }
  }
  if(drawn){
   features()
   return {skin:skin.build(3),eyes:eyes.build(1),brows:brows.build(1)}
  }
  // Drawn features float just above the head and keep the same three morphs.
  function features(){
   const id=look.kind||look.id,ink=[.05,.018,.012]
   const lift=(x,y,d)=>(look.flat?plate(x,y)+.6:front(x,y))+d
   // Height of the coarse facets, so the features sit on the flat planes.
   function plate(x,y){
    let j=0
    while(j<heights.length-2&&heights[j+1]<y)j++
    const row=yy=>{
     const w=section(yy)[0],q=angles.filter(v=>abs(v)<=1.41)
     let i=0
     while(i<q.length-2&&w*sin(q[i+1])<x)i++
     const x0=w*sin(q[i]),x1=w*sin(q[i+1]),z=v=>front(w*sin(v),yy)
     return mix(z(q[i]),z(q[i+1]),clamp((x-x0)/(x1-x0)))
    }
    return mix(row(heights[j]),row(heights[j+1]),(y-heights[j])/(heights[j+1]-heights[j]))
   }
   function disc(p,cx,cy,rx,ry,d,dome,color,shut,seg=22,turn=0){
    p.surface(seg,5,(u,v)=>{
     const a=u*2*PI+turn,x=cx+cos(a)*v*rx,y=cy+sin(a)*v*ry
     const z=lift(x,y,d)+dome*(1-v*v)
     const c=typeof color==='function'?color(cos(a)*v,sin(a)*v):color
     return [x,y,z,c,shut?shut(x,y,z):null]
    })
   }
   for(const side of [-1,1]){
    if(id!=='drawn'){
     const own=look.adult&&look.eye,cx=side*(own?own[0]:id==='doll'?31:30),cy=own?own[1]:id==='doll'?97:id==='facet'?101:98
     const rx=own?own[2]*(female?1.04:1):id==='doll'?8.8:id==='facet'?8.8:female?6.2:5.9,ry=own?own[3]*(female?1.08:1):id==='doll'?10.8:id==='facet'?6.6:female?9:8.3
     // Closing folds the bead into a short downward curve.
     const shut=(x,y)=>{
      const q=(x-cx)/rx,yy=cy-2.6+2.4*q*q+(y-cy)*.11,xx=cx+(x-cx)*1.18
      return [xx,yy,lift(xx,yy,1.1)]
     }
     if(id==='facet'){
      disc(eyes,cx,cy,rx,ry,.9,.5,[.78,.74,.68],()=>[cx,cy-2.6,lift(cx,cy-2.6,-3)],6)
      disc(eyes,cx-side*.6,cy,5.2,6.2,1.9,.4,ink,(x,y)=>[cx+(x-cx)*1.7,cy-2.6+(y-cy)*.16,lift(cx+(x-cx)*1.7,cy-2.6,1.2)],6,PI/6)
     }else{
      disc(eyes,cx,cy,rx,ry,.7,id==='doll'?3.4:id==='calm'?2.2:1.7,id!=='dots'?(a,b)=>blend([.028,.012,.009],[.17,.066,.026],smooth(-.15,-.8,b)*.9):ink,shut)
      const hide=()=>[cx,cy-2.6,lift(cx,cy-2.6,-.6)]
      if(own&&id!=='dots')disc(eyes,cx-rx*.27,cy+ry*.36,rx*.24,rx*.26,id==='doll'?3.8:2.7,.3,[1.5,1.45,1.36],hide,14)
      else if(id==='doll'){
       disc(eyes,cx-2.4,cy+4,2.7,3,4,.4,[1.6,1.55,1.45],hide,14)
       disc(eyes,cx+2.8,cy-4.2,1.3,1.4,4,.3,[1.1,1,.9],hide,10)
      }else disc(eyes,cx-1.3,cy+2.6,1.4,1.7,2.4,.2,[1.2,1.15,1.08],hide,10)
     }
     // The upper lid gives the bead a grown-up gaze and folds down with it.
     if(look.lid)eyes.surface(14,2,(u,v)=>{
      const a=PI*(1.02-1.04*u),k=side*cos(a),x=cx+cos(a)*rx*1.13,th=(2*v-1)*.85*sin(PI*(.08+.84*u))**.6
      const y=cy+max(0,sin(a))*ry*1.03+k*(id==='calm'?-.5:.2)+th,q=(x-cx)/rx
      const yy=cy-2.6+2.4*q*q+th*.8
      return [x,y,lift(x,y,1.5+(v===.5?.5:0)),ink,[x,yy,lift(x,yy,1.4)]]
     })
     if(female&&id!=='facet')for(const k of [0,1]){
      // Two short outer lashes tell the profiles apart from a distance.
      eyes.surface(3,1,(u,v)=>{
       const a=.35+k*.5,b=1+u*(id==='doll'?.42:.62),x=cx+side*cos(a)*rx*b,y=cy+sin(a)*ry*b+(2*v-1)*.9*(1-u)
       const yy=cy-1.2+k*.7-u*2,xx=cx+side*rx*(1.1+.45*u)
       return [x,y,lift(x,y,1.1),ink,[xx,yy+(2*v-1)*.5*(1-u),lift(xx,yy,1.1)]]
      })
     }
    }
    const [bx,bw,by,bend,thick]=look.adult?[...look.brow.slice(0,4),look.brow[female?5:4]]:id==='dots'?[21,19,117,2.6,female?1.35:1.9]:id==='doll'?[21,18,119,3.4,female?1.5:2.1]:
     id==='facet'?[17,27,115.5,2,female?2:3]:[17,31,121,3.8,female?1.35:2.1]
    brows.surface(id==='facet'?3:14,2,(u,v)=>{
     const m=id==='facet'?1:sin(PI*(.06+.88*u))**.5*(1.1-.35*u)
     const x=side*(bx+bw*u),y=by+bend*sin(PI*(.12+.8*u))-1.6*u+(2*v-1)*thick*m
     const z=lift(x,y,.55+(v===.5?.9:0))
     return [x,y,z,[1,1,1],[x,y+2.6,lift(x,y+2.6,.55+(v===.5?.9:0))]]
    })
   }
   // One line for the mouth. Eating opens it into a small dark oval and a
   // smile draws the corners up and out.
   const half=look.adult?look.mouth[0]:id==='doll'?12:id==='facet'?16:id==='dots'?10.5:16.5,my=look.adult?look.mouth[1]:id==='doll'?54:id==='dots'?55:49
   const curve=look.adult?look.mouth[2]:2.5
   const w=look.adult?1.05:id==='drawn'?.95:id==='facet'?1.3:1.25,lip=female&&(id==='drawn'||look.adult)?[.42,.09,.07]:[.2,.045,.032]
   skin.surface(id==='facet'?4:26,4,(u,v)=>{
    const t=2*u-1,k=id==='facet'?1:sqrt(max(0,1-t*t*.96)),x=t*half
    const y=my+curve*t*t+(1-2*v)*w*(.35+.65*k),z=lift(x,y,.75)
    const xx=x*.82,oy=my+1.5+(1-2*v)*(5.4*k+.3)-1.8
    const gx=x*1.2,gy=y+4.2*t*t-1.1*(1-t*t)
    return [x,y,z,blend(lip,[.09,.018,.014],bell((v-.5)/.3)*.6),null,[xx-x,0,0].map((_,i)=>i?i===1?oy:lift(xx,oy,1):xx),
     [gx-x,gy-y,lift(gx,gy,.75)-z]]
   })
   if(id==='drawn'||look.adult){
    // A short shadow stands in for sculpted lips.
    skin.surface(12,2,(u,v)=>{
     const t=2*u-1,x=t*8,y=my-9.5+.9*t*t+(1-2*v)*.8*(1-t*t)
     return [x,y,lift(x,y,.4),shade(tone(x,y),mix(.8,1,abs(2*v-1))),null,[x,y-8,lift(x,y-8,.4)]]
    })
   }
  }
  // Lip rolls join the philtrum and chin on the same moving surface.
  // A recessed, dark opening follows both lips during each bite.
  const half=female?22.7:24.4
  function contour(u){
   const x=half*(u*2-1),a=abs(x/half),w=max(0,1-a*a)**.74
   const y=46.4+2.25*a**3+1.02*bell((a-.34)/.2)-.28*a+.48*x/half
   return {x,y,a,w,z:front(x,y)+w*3.3+.25}
  }
  skin.surface(40,2,(u,v)=>{
   const {x,y,z,w}=contour(u)
   return [x,y+(.5-v)*1.6*w,z-.22,[.061,.012,.009],null,[x,y-12.7*v*w+.73*w,z-.48-v*1.2*w]]
  },true)
  // The lip covers the teeth at rest. As it parts, a sliver of the
  // upper incisors catches light and the tongue rises behind the lower lip.
  for(const teeth of [false,true]){
   skin.surface(42,4,(u,v)=>{
    const t=(u-.5)*(teeth?.61:.69)+.5
    const {x,y,z,w}=contour(t)
    const k=pow(sin(PI*u),.54)
    const c=teeth?shade([.54,.47,.38],(.98-.38*v)*k*(.94-.15*pow(cos(PI*x/7.4),20))):shade([.28,.065,.046],.46+.52*k)
    const gap=teeth?(-.84+(1-v)*(2.27+.25*cos(x*PI/3.7))*k):(-10+3.84*v*k)
    return [x,y+.3*v,z-1.6,c,null,[x,y+gap*w,z-(teeth?.56:1.12)+.82*k]]
   })
  }
  for(const top of [false,true]){
   const rows=[0,.1,.32,.55,.74,.86,1]
   skin.surface(40,rows.length-1,(u,_,i,j)=>{
    const {x,y,z,a,w}=contour(u),v=rows[j],d=top?1:-1
    const height=top?7.2+1.38*bell((a-.3)/.22)-.86*bell(a/.17):8.87-.9*a
    const gap=.55+v*height
    const py=y+d*gap*w,pz=mix(z,front(x,py)-.59,smooth(.12,1,v))+(top?.73:1.47)*w*sin(v*PI)
    const toneLip=look.real?(female?[.66,.24,.18]:[.62,.26,.175]):female?[.594,.166,.128]:[.495,.161,.111]
    const color=blend(shade(toneLip,(top?.64:.94)*(.68+.43*sin(v*PI))),tone(x,py),max(smooth(.88,1,a),smooth(.48,.94,v)))
    return [x,py,pz,color,null,[x,py+(top?.1:-11.4)*w,pz-(top?0:1.18)*w]]
   },!top)
  }
  return {skin:skin.build(3),eyes:eyes.build(1),brows:brows.build(1)}
 }
 // Shared pore normals, mottling and individual follicle marks. Local
 // coordinates and mipmaps keep fine marks still as the character moves.
 function poreMap(T){
  const size=256,n=size*size
  if(!detailBytes){
   const rand=randomStream(8011),h=new Float32Array(n),data=new Uint8Array(n*4)
   const id=(x,y)=>(x&255)+((y&255)<<8)
   for(let i=0;i<n;i++)h[i]=(rand()-.5)*.52
   for(let i=0;i<9700;i++){
    const x=rand()*size,y=rand()*size,r=.43+rand()**3*1.14,s=rand()
    for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
     const j=id(Math.floor(x)+a,Math.floor(y)+b)
     const dx=(x%1-a)/r,dy=(y%1-b)/r
     const p=exp(-(dx*dx+dy*dy))
     h[j]-=s*p
     data[4*j+3]=max(data[4*j+3],255*p*s)
    }
   }
   for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++,i++){
    const u=x*PI/128,v=y*PI/128
    data[4*i]=max(0,min(255,128+93*(h[id(x-1,y)]-h[id(x+1,y)])))
    data[4*i+1]=max(0,min(255,128+93*(h[id(x,y-1)]-h[id(x,y+1)])))
    data[4*i+2]=max(0,min(255,128+27*sin(6*u+3*cos(v*4))+16*sin(13*v-9*u)+14*sin(16*u+15*v)+62*h[i]))
   }
   detailBytes=data
  }
  const tex=new T.DataTexture(detailBytes,size,size)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
 }
 function attach(shader,eye=false){
  shader.vertexShader='varying vec3 faceMM;\n'+shader.vertexShader.replace('#include <project_vertex>',
   'faceMM='+(eye?'transformed':'position')+'*1000.;\n#include <project_vertex>')
  shader.fragmentShader='varying vec3 faceMM;\n'+shader.fragmentShader
 }
 function finish(T,profile,look=LOOKS[0]){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:look.id?look.real?.6:.74:.54,flatShading:!!look.flat,side:look.id?T.DoubleSide:T.FrontSide})
  m.roughnessMap=poreMap(T)
  m.customProgramCacheKey=()=>'skin-'+(look.id||'')
  m.onBeforeCompile=shader=>{
   attach(shader)
   shader.uniforms.stubble=profile
   shader.uniforms.detail={value:look.detail??1}
   shader.fragmentShader='uniform float stubble,detail;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    vec3 p=faceMM;
    vec2 uv=vec2(atan(p.x,p.z+4.)*87.,p.y+.062*p.z)/67.;
    vec4 pores=texture2D(roughnessMap,uv);
    float side=abs(p.x);
    float cheek=smoothstep(72.,85.,p.y)*(1.-smoothstep(88.,100.,p.y))*smoothstep(14.,33.,side);
    float upper=smoothstep(51.,57.,p.y)*(1.-smoothstep(58.,66.,p.y))*(1.-smoothstep(15.,25.,side));
    float jaw=1.-smoothstep(21.,38.,p.y-.38*side-smoothstep(45.,78.,side)*31.);
    float growth=stubble*max(jaw,.68*upper)*smoothstep(2.,53.,p.z);
    float nose=(1.-smoothstep(9.,19.,side))*smoothstep(67.,79.,p.y)*(1.-smoothstep(98.,116.,p.y));
    float lip=(1.-smoothstep(12.,24.,side))*(1.-smoothstep(4.,9.,abs(p.y-46.)));
    vec4 grain=texture2D(roughnessMap,uv.yx*.56+.31);
    float melanin=.138*(pores.b-.5)+.092*(grain.b-.5)-pores.a*.16;
    diffuseColor.rgb*=1.+detail*(melanin-cheek*.41*smoothstep(.33,.76,grain.a));
    float shade=smoothstep(54.,79.,side)*.19+.26*smoothstep(126.,163.,p.y);
    float crowsFoot=smoothstep(45.,49.,side)*(1.-smoothstep(49.,61.,side));
    float crease=(1.-smoothstep(.12,.82,abs((p.y-104.)+.21*(side-46.)+.51*(grain.b-.5))));
    shade+=.142*crease*crowsFoot;
    float furrow=sin(p.x*2.73+1.36*grain.b+.28*p.y);
    shade+=lip*.083*furrow;
    diffuseColor.rgb*=1.-shade*max(detail,.22);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.73,.85)*(1.-.40*smoothstep(.035,.59,pores.a)),growth);
    float roughnessFactor=clamp(roughness+.08*(pores.b-.5)+.09*growth-detail*(.13*nose+.15*lip),.32,.8);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 dir=normalize(vViewPosition);
    vec3 tangent=cross(normal,vec3(0.,1.,.001));
    vec3 bitangent=cross(tangent,normal);
    vec2 bumps=detail*(pores.rg-.5)*(.25+.07*nose+.11*growth);
    normal=normalize(normal+bumps.x*tangent+bumps.y*bitangent);
   `).replace('#include <opaque_fragment>',`
    float edge=pow(1.-clamp(dot(dir,normal),0.,1.),2.);
    float ear=smoothstep(74.,86.,side);
    // Approximate the warm diffuse return at thin edges. This term uses
    // incident light, so the skin darkens with the rest of the body at night.
    outgoingLight+=reflectedLight.indirectDiffuse*vec3(.24,.118,.091)*(.43+edge+1.55*ear)*${look.id?look.real?'1.7':'2.9':'1.'};
    #include <opaque_fragment>`)
  }
  return m
 }
 function sclera(T,gaze,look=LOOKS[0]){
  if(look.id&&!look.real&&!look.lids)return new T.MeshStandardMaterial({vertexColors:true,roughness:(look.kind||look.id)==='dots'?.5:.22,side:T.DoubleSide,flatShading:!!look.flat})
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.29})
  m.customProgramCacheKey=()=>'eyes-'+(look.id||'')
  m.onBeforeCompile=shader=>{
   attach(shader,true)
   shader.uniforms.gaze=gaze
   shader.fragmentShader='uniform vec2 gaze;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 q=(faceMM.xy-vec2(sign(faceMM.x)*31.45,106.1)-gaze)/vec2(5.86,6.12)/${(look.iris||1).toFixed(2)};
    float radius=length(q),a=atan(q.y,q.x);
    float lines=.21*sin(37.*a+2.*radius)+.18*cos(62.*a-1.7*radius)+.15*sin(25.*a+radius);
    vec3 iris=${look.lids?'mix(vec3(.25,.105,.04),vec3(.075,.028,.012),smoothstep(-.7,.6,q.y))':look.real?'vec3(.2,.09,.036)*(1.+lines*.6-.55*q.y)':'vec3(.124,.055,.023)*(1.+lines-.55*q.y)'};
    iris=mix(iris,vec3(.03,.013,.008),smoothstep(.75,.98,radius));
    iris=mix(vec3(.006,.004,.003),iris,smoothstep(.45,.54,radius));
    diffuseColor.rgb=mix(iris,diffuseColor.rgb,smoothstep(.98,1.08,radius));
    float glint=1.-smoothstep(${look.lids?'.2,.26':'.083,.178'},length(q-vec2(-.34,${look.id?'.32':'.26'})));
    glint+=.33*(1.-smoothstep(.025,.096,length(q-vec2(.43,.22))));
   `).replace('#include <opaque_fragment>',`
    outgoingLight+=vec3(.97,.96,.90)*glint*min(1.,.014+35.*length(outgoingLight));
    #include <opaque_fragment>`)
  }
  return m
 }
 return function AvatarFace(T,head){
  const group=new T.Group()
  group.name='CamperFace';head.add(group)
  const gaze={value:new T.Vector2()},profile={value:1}
  const kits=new Map(),kit=look=>{
   if(!kits.has(look))kits.set(look,[finish(T,profile,look),sclera(T,gaze,look)])
   return kits.get(look)
  }
  const mats=[null,null,new T.MeshStandardMaterial({color:'#412a20',vertexColors:true,roughness:.81})]
  const parts=[]
  let female,look
  function outfit(style,hair){
   const b=mats[2].color
   b.set('#37251f')
   if(/^#[0-9a-f]{6}$/i.test(hair))b.lerp(new T.Color(hair),.34)
   const next=LOOKS[globalThis.YAEI_FACE|0]||LOOKS[0]
   if(female===style&&look===next)return
   female=style;look=next;profile.value=female||look.id?0:1
   ;[mats[0],mats[1]]=kit(look)
   mats[2].side=look.id?T.DoubleSide:T.FrontSide;mats[2].needsUpdate=true
   const key=female+':'+(look.id||'')
   if(!builds.has(key))builds.set(key,sculpt(T,female,look))
   const model=builds.get(key)
   const names=['CamperSkin','CamperEyes','CamperBrows']
   for(const [i,g] of [model.skin,model.eyes,model.brows].entries()){
    if(parts[i]){parts[i].geometry=g;parts[i].material=mats[i];parts[i].updateMorphTargets()}
    else{
     const m=parts[i]=new T.Mesh(g,mats[i])
     m.name=names[i];m.castShadow=i===0;m.receiveShadow=true
     group.add(m)
    }
   }
  }
  function pose(t,openness,open,look,focus,work,bliss=0){
   const blink=clamp((1-openness)/.95)
   parts[0].morphTargetInfluences[0]=parts[1].morphTargetInfluences[0]=blink
   parts[0].morphTargetInfluences[1]=clamp(open)
   const lift=(.49+.28*sin(.78*t)+.13*sin(t*1.7))*(1-work)*(1-clamp(open))
   parts[0].morphTargetInfluences[2]=lift+(1-lift)*bliss
   parts[2].morphTargetInfluences[0]=clamp(.23+.22*sin(t*1.41)+lift*.51-work*.32+.21*bliss)
   // Both irises turn together; settle on the workpiece while crafting.
   gaze.value.set(1.37*Math.tanh(look*2.2)+.62*Math.tanh(8*sin(t*1.15))*(1-work),
    -.25-1.1*Math.tanh(focus*2)-1.21*work+.13*sin(2*t))
   // Beads have no iris: slide the whole pair a little instead.
   const bead=look.id&&!look.real&&!look.lids
   parts[1].position.set(bead?gaze.value.x*.0011:0,bead?gaze.value.y*.0006:0,0)
  }
  outfit(false)
  // Paint a separate neck mesh with the current face's skin and finish.
  const necks=new Map()
  function neck(mesh){
   if(!necks.has(look))necks.set(look,finish(T,{value:0},look))
   mesh.material=necks.get(look)
   const p=mesh.geometry.attributes.position,c=[]
   const base=skinTone(look,female)
   for(let i=0;i<p.count;i++){
    const y=p.getY(i)*1000,z=p.getZ(i)*1000
    // Meets the shaded underside of the jaw above and the collar below.
    const v=.97-.17*smooth(632,662,y)-.22*(1-smooth(585,618,y))-.05*(1-smooth(-30,30,z))
    c.push(...base.map((q,k)=>q*v*(1-(1-v)*[0,.25,.3][k])))
   }
   mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))
  }
  return {pose,outfit,neck}
 }
})()
