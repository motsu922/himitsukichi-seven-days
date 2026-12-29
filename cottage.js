// Local metres. The porch faces +Z. The rear wall and floor stay in the
// cutaway so the camper, bed and contents still have a room around them.
function Cottage(w,s,open,split,width=4.5,depth=4){
 const {sin,cos,PI,hypot,atan2,min,max,round}=Math
 const room=width!==4.5||depth!==4,X=room?width/2-.31:1.925,Z=depth/2
 const dz=Z-2,dy=room?-.095:0
 // Shift entire bays to the ends of a longer room. The joinery, entryway
 // and stairs keep their real dimensions instead of stretching with it.
 let origin=0
 const point=([x,y,z])=>[x,y+dy,z+origin]
 const box=(x,y,z,...args)=>w.box(x,y+dy,z+origin,...args)
 const rod=(a,b,...args)=>w.rod(point(a),point(b),...args)
 const quad=(a,b,c,d,...args)=>w.quad(point(a),point(b),point(c),point(d),...args)
 const tri=(a,b,c,...args)=>w.tri(point(a),point(b),point(c),...args)
 const oak='#67432f',bark='#49362b',heart='#935634',pine='#cc8b50',trim='#ecc487'
 const iron='#30393a',copper='#b56536',brass='#e7b661',fir='#245353'
 const lumber=['#b77440','#bf8248','#ad6939','#be7842','#b97843','#aa683c']
 const stone=['#807d73','#77726a','#a19782','#7e817d','#918773','#676862']
 const night=s?.turn%4===3,dusk=s?.turn%4===2
 const light=night?11:dusk?3.6:1
 const beam=(x,y,z,a,b,t,d,c)=>box((x+a)/2,(y+b)/2,z,hypot(a-x,b-y),t,d,c,0,atan2(b-y,a-x))
 // Work in the plane of a wall. The third local coordinate is outwards.
 function wall(x,z,angle){
  const u=cos(angle),v=sin(angle)
  const at=(a,b,c)=>[x+u*a+v*c,b,z-v*a+u*c]
  const piece=(a,b,c,width,h,d,color,tilt=0)=>box(...at(a,b,c),width,h,d,color,angle,tilt)
  function siding(left,right,base,top){
   const n=Math.max(1,Math.round((top-base)/.166)),dy=(top-base)/n
   const centre=(left+right)/2,width=right-left
   for(let i=0;i<n;i++){
    const y=base+i*dy
    piece(centre,y+dy*.5,0,width,dy-.004,.105,lumber[(i*5+round(34+left*3))%6])
    // The lower lip of each clapboard throws a fine line of shadow.
    quad(at(left,y,.079),at(right,y,.079),at(right,y+dy,.053),at(left,y+dy,.053),lumber[(i+2)%6])
    quad(at(left,y,.052),at(right,y,.052),at(right,y,.079),at(left,y,.079),oak)
   }
  }
  function window(a,y,width,h,cols,rows){
   const l=a-width/2,b=y-h/2
   piece(a,y,-.018,width+.035,h+.035,.036,bark)
   for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const x0=l+i*width/cols,x1=x0+width/cols,y0=b+j*h/rows,y1=y0+h/rows
    const A=at(x0,y0,.025),B=at(x1,y0,.025),C=at(x1,y1,.025),D=at(x0,y1,.025)
    const warm=night||dusk
    const color=warm?(j?'#ffbe59':'#ff9236'):(j?'#749392':'#38585a')
    quad(A,B,C,D,color,light*(.93+.06*((i+j)%3)))
    const shine=warm?'#ffdd85':'#c0d7ce'
    tri(at(x0,y1,.026),at(x0,y0+.36*(y1-y0),.026),at(x0+(x1-x0)*.62,y1,.026),shine,light*.79)
    // A warm diffuser on the inside is visible through the open doorway.
    quad(at(x0,y0,-.038),at(x0,y1,-.038),at(x1,y1,-.038),at(x1,y0,-.038),warm?'#ffab4b':'#eed8ac',light*.93)
   }
   for(let i=0;i<=cols;i++)piece(l+i*width/cols,y,.022,i&&i<cols?.029:.068,h+.065,.166,trim)
   for(let j=0;j<=rows;j++)piece(a,b+j*h/rows,.023,width+.025,j&&j<rows?.028:.068,.172,trim)
   for(const side of [-1,1])piece(a+side*(width/2+.072),y,.09,.078,h+.19,.114,fir)
   piece(a,b+h+.084,.118,width+.29,.092,.167,oak)
   piece(a,b+h+.133,.126,width+.34,.025,.19,pine)
   piece(a,b-.069,.106,width+.29,.085,.213,heart)
  }
  return {piece,at,siding,window}
 }
 // Mortised base frame and staggered floorboards with a distinct end grain.
 const boardWidth=width-.44,nBoards=round(boardWidth/.203),step=boardWidth/nBoards
 for(const x of [.41-width/2,0,width/2-.41])box(x,.012,0,.18,.16,depth-.27,bark)
 for(const z of [-Z+.24,Z-.145])box(0,.031,z,width-.38,.165,.14,oak)
 for(let i=0;i<nBoards;i++){
  const x=(i-(nBoards-1)/2)*step,joint=-1.12+(i*7%13)*.185
  for(const [a,b] of [[-Z+.18,joint],[joint,Z-.083]])box(x,.089,(a+b)/2,step-.002,.092,b-a-.004,lumber[(i+3)%6])
  box(x,.095,Z-.077,step-.004,.079,.01,pine)
 }
 for(const side of [-1,1]){
  box(side*(width/2-.204),.077,.04,.077,.116,depth-.22,heart)
  box(side*(X+.005),1.19,-Z+.318,.176,2.19,.18,oak)
 }
 origin=-dz
 const rear=wall(0,-1.684,PI)
 rear.siding(-X,X,.135,2.26)
 rear.piece(0,.22,-.072,2*X-.05,.16,.086,oak)
 rear.piece(0,2.23,0,width-.42,.162,.185,heart)
 // Inset timber panelling, with hooks and a shelf along the back wall.
 for(const side of [-1,1]){
  box(side*.93,1.16,-1.588,.084,2.05,.076,heart)
  const bays=Math.ceil((X-1.075)/1.65)
  for(let j=1;j<=bays;j++)box(side*(.93+(X-1.075)*j/bays),1.16,-1.588,.084,2.05,.076,heart)
 }
 box(0,1.68,-1.5,1.72,.063,.257,pine)
 for(const x of [-.69,.69])rod([x,1.448,-1.619],[x,1.65,-1.404],.03,iron,.03,6)
 for(let j=0;j<5;j++){
  const h=.206+.038*(j%3)
  box(-.661+j*.085,1.713+h/2,-1.495,.082,h,.16,[fir,heart,'#995433','#835339',fir][j])
  box(-.661+j*.085,1.747,-1.413,.08,.016,.01,brass)
 }
 for(const x of [1.1,1.35,1.6]){
  rod([x,1.49,-1.642],[x,1.51,-1.512],.02,iron,.02,7)
  rod([x,1.51,-1.518],[x,1.558,-1.506],.02,brass,.02,7)
 }
 split()
 if(open)return

 // Boarded facade, a recessed porch and an unobstructed central doorway.
 origin=dz
 const front=wall(0,1.36,0)
 const span=width/2-.06,pitch=min(.6,1.86/span),ridge=2.276+span*pitch,eave=2.29
 front.siding(-.74,.74,2.15,eave)
 for(const side of [-1,1]){
  const end=min(X,1.92),x=(end+.72)/2*side,half=(end-.72)/2
  front.siding(x-half,x+half,.135,.913)
  front.siding(x-half,x+half,1.887,eave)
  for(const k of [-1,1])front.siding(x+k*(half-.11)-.11,x+k*(half-.11)+.11,.913,1.887)
  front.window(x,1.4,half*2-.444,.974,2,3)
  if(X>2){
   const n=max(1,round((X-end)/1.78)),bay=(X-end)/n
   for(let i=0;i<n;i++){
    const centre=side*(end+(i+.5)*bay),left=centre-bay/2,right=centre+bay/2
    if(bay<1.04)front.siding(left,right,.135,eave)
    else{
     front.siding(left,right,.135,.913)
     front.siding(left,right,1.887,eave)
     const opening=min(1.22,bay-.46)
     front.siding(left,centre-opening/2,.913,1.887)
     front.siding(centre+opening/2,right,.913,1.887)
     front.window(centre,1.4,opening,.974,3,3)
    }
    front.piece(side*(end+i*bay),1.18,.073,.13,2.12,.145,oak)
   }
  }
  box(side*.73,1.145,1.386,.136,2.075,.217,oak)
  box(side*.675,1.146,1.503,.033,2.025,.049,trim)
  for(const y of [.306,1.903])box(side*.731,y,1.506,.127,.083,.028,iron)
  for(const z of [1.357,1.764]){
   box(side*(X+.007),1.193,z,.165,2.18,.17,oak)
   box(side*(X+.007),.242,z,.195,.213,.201,bark)
   box(side*(X+.007),2.099,z,.199,.091,.21,pine)
  }
  beam(side*X,1.727,1.765,side*(X-.505),2.241,.107,.105,heart)
  if(X>3){
   for(let i=0;i<Math.floor(X/2.5);i++){
    const a=side*(1.92+i*2.5)
    box(a,1.193,1.764,.149,2.18,.154,oak)
    for(const k of [-1,1])beam(a,1.807,1.764,a+k*.433,2.241,.088,.088,heart)
   }
  }
  // A short rail along each edge leaves room for the supply cases.
  box(side*X,.758,1.571,.097,.087,.483,pine)
  // Window box with individual leaves and red and golden alpine blooms.
  front.piece(x,.752,.178,.901,.172,.202,oak)
  for(const y of [.704,.792])front.piece(x,y,.289,.93,.062,.019,heart)
  for(const k of [-1,1])front.piece(x+k*.32,.75,.306,.04,.198,.03,iron)
  for(let j=0;j<10;j++){
   const a=x-.385+j*.085,h=.862+.045*sin(j*5),t=.217+.038*cos(j*6.7)
   for(const dir of [-1,1]){
    const tip=front.at(a+dir*.063,h+.078,t+.05)
    tri(front.at(a-.04,.829,t),front.at(a+.043,.829,t),tip,j%2?'#537d40':'#3e6834')
    tri(front.at(a,.84,t+.08),front.at(a+dir*.051,.893,t+.052),front.at(a+dir*.08,.813,t+.102),'#759344')
   }
   if(j%3!==1)rod(front.at(a,h+.03,t+.045),front.at(a,h+.088,t+.055),.035,j%2?'#ef6944':'#ffc343',.046,6)
  }
  // Additional side bays have the same opening size and shutter hardware.
  origin=0
  const wallSide=wall(side*X,-.16,side*PI/2)
  const halfWall=Z-.49,n=max(1,round(halfWall/1.5)),bay=halfWall*2/n
  wallSide.siding(-halfWall,halfWall,.135,.858)
  wallSide.siding(-halfWall,halfWall,1.849,eave)
  for(let i=0;i<n;i++){
   const a=-halfWall+(i+.5)*bay
   wallSide.siding(a-bay/2,a-.607,.858,1.849)
   wallSide.siding(a+.607,a+bay/2,.858,1.849)
   wallSide.window(a,1.3535,1.214,.991,3,3)
   for(const k of [-1,1]){
    const hinge=a+k*1.019
    for(let j=-1;j<=1;j++)wallSide.piece(hinge+j*.152,1.351,.107,.148,1.051,.051,j?'#28504a':'#35665c')
    for(const y of [.997,1.704])wallSide.piece(hinge,y,.149,.471,.078,.037,'#598275')
    wallSide.piece(hinge,1.35,.15,.068,.762,.039,'#4d7866',-.433*k)
   }
   if(i)wallSide.piece(a-bay/2,1.2,.062,.119,2.05,.125,heart)
  }
  for(const y of [.208,2.231])wallSide.piece(0,y,.047,depth-.71,.149,.171,oak)
  for(const k of [-1,1])wallSide.piece(k*(Z-.644),1.2,.062,.119,2.05,.125,heart)
  origin=dz
 }
 box(0,2.166,1.399,1.629,.134,.234,oak)
 box(0,2.169,1.523,1.263,.044,.032,pine)
 box(0,.146,1.367,1.326,.021,.154,trim)
 box(0,.054,1.94,1.536,.099,.114,heart)
 // Two true gables with vertical boards and a king-post truss. The upper
 // front truss carries the porch lantern on the centre line.
 origin=0
 for(const z of [Z-.64,-Z+.316]){
  const out=z>0?1:-1
  const boards=round(X/.18)-1
  for(let j=-boards;j<=boards;j++){
   const x=j*.18,y=eave-.044
   const top=a=>[a,ridge-.073-Math.abs(a)*pitch,z]
   quad([x-.089,y,z],[x+.089,y,z],top(x+.089),top(x-.089),lumber[(j+65)%6])
   box(x-.089,(y+top(x-.089)[1])/2,z,.016,top(x-.089)[1]-y,.037,heart)
  }
  box(0,eave,z+.03*out,width-.354,.16,.191,oak)
  box(0,(2.298+ridge-.128)/2,z+.05*out,.142,ridge-2.426,.128,oak)
  for(const side of [-1,1]){
   beam(side*1.175,2.287,z+.057*out,side*.057,3.058,.109,.12,heart)
   if(X>2.9){
    for(let x=1.76;x<X-1;x+=1.8){
     const top=ridge-.128-x*pitch
     box(side*x,(eave+top)/2,z+.05*out,.105,top-eave,.096,oak)
     beam(side*(x+1.05),eave,z+.05*out,side*x,top,.079,.092,heart)
    }
   }
  }
 }
 origin=dz
 box(0,eave,1.779,width-.355,.136,.161,oak)
 for(const side of [-1,1]){
  beam(side*.792,2.298,1.771,side*.067,ridge-.177,.083,.09,pine)
  for(const x of [.94,X-.06]){
   rod([side*x,2.29,1.849],[side*x,2.29,1.889],.038,iron,.036,8)
  }
 }
 box(0,ridge-.367,1.801,.117,.554,.135,oak)
 if(room){
  rod([0,ridge-.5,1.86],[0,2.769,1.86],.017,iron,.017,6)
  for(const y of [2.477,2.761])rod([0,y,1.86],[0,y+.037,1.86],.112,iron,.112,6)
  const corner=(j,y)=>[.09*cos(j*PI/3),y,1.86+.09*sin(j*PI/3)]
  for(let j=0;j<6;j++){
   quad(corner(j,2.508),corner(j,2.761),corner(j+1,2.761),corner(j+1,2.508),'#ffd67c',light*1.8)
   rod(corner(j,2.508),corner(j,2.761),.009,iron,.009,5)
  }
 }
 origin=0
 // Overlapping standing seams and thin highlights follow the pitch of
 // the roof. The dark fascia sits below the copper drip edge.
 const angle=Math.atan(pitch),length=span/cos(angle),mid=ridge-span*pitch/2
 for(const side of [-1,1]){
  const slope=-side*angle,x=span*side/2
  box(x,mid-.093,0,length,.136,depth-.086,oak,0,slope)
  const n=round(depth*3),panel=(depth-.106)/n
  for(let i=0;i<n;i++){
   const z=.053-Z+(i+.5)*panel
   box(x,mid,z,length,.048,panel,['#285552','#285452','#2a5955','#2f5c57'][i%4],0,slope)
   box(x,mid+.035,z-panel/2+.005,length,.052,.027,'#467872',0,slope)
  }
  for(const k of [-1,1]){
   beam(0,ridge-.092,k*(Z-.059),side*span,ridge-.092-span*pitch,.183,.095,bark)
   beam(0,ridge+.004,k*(Z-.025),side*span,ridge+.004-span*pitch,.052,.045,copper)
   beam(0,ridge-.123,k*(Z-.008),side*span,ridge-.123-span*pitch,.036,.014,pine)
  }
  for(let j=0;j<=depth*1.5;j++)
   box(side*(span-.168),2.187,.3-Z+j*(depth-.51)/(depth*1.5),.38,.131,.088,heart,0,slope)
  box(side*(span-.048),2.147,0,.098,.11,depth-.077,bark)
  box(side*(span-.012),2.227,0,.107,.064,depth-.053,copper)
 }
 rod([0,ridge+.029,.022-Z],[0,ridge+.029,Z-.022],.078,'#41675c',.078,10)
 // A stone chimney above the far roof slope, with offset mortar courses,
 // a flashing collar and a vented copper cap.
 const cx=span*.57,cz=.244*-depth
 box(cx,ridge-pitch*cx+.032,cz,.697,.09,.787,iron,0,-angle)
 box(cx,3.29,cz,.484,1.318,.541,'#574e44')
 for(let j=0;j<9;j++){
  const y=2.701+j*.15
  for(let k=0;k<2;k++){
   const x=(k-.5)*.254,z=(k-.5)*.289
   if(j%2)box(cx+x,y,cz,.242,.139,.589,stone[(j+3*k)%6])
   else box(cx,y,cz+z,.523,.139,.276,stone[(j+3*k)%6])
  }
 }
 box(cx,3.987,cz,.64,.102,.718,'#79766a')
 box(cx,4.053,cz,.513,.045,.579,iron)
 for(const a of [-1,1])for(const b of [-1,1])box(cx+a*.221,4.147,cz+b*.243,.037,.17,.037,iron)
 box(cx,4.243,cz,.63,.043,.69,iron)
 for(const side of [-1,1])box(cx+side*.15,4.31,cz,.346,.036,.703,copper,0,-side*.366)
}
