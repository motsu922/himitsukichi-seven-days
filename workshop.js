'use strict'
// Models are built in local metres, with +Z on the working side. World and
// the catalog render the very same slats, braces, crockery and tools.
const Workshop=(()=>{
 function draw(w,type){
  const {box,rod,quad}=w
  const oak='#b97340',honey='#d99b54',dark='#704126',cut='#e3b46a',rope='#cfac72'
  const iron='#3a4946',linen='#f3dfb6',sage='#4a826c',rust='#c9663b',blue='#567b8b'
  const sides=[-1,1]
  function plank(x,y,z,width,depth,t=.055,c=oak){
   box(x,y,z,width,t,depth,c)
   for(const sign of sides)box(x+sign*(width/2-.025),y,z,.012,t+.002,depth*.96,sign===1?cut:dark)
   if(depth>.105)for(const d of [-.21,.23])box(x+d*.17,y+t/2+.0008,z+depth*d,width*.68,.001,.003,d<0?honey:dark)
  }
  function top(width,depth,height,rows,c=oak){
   const step=depth/rows
   for(let j=0;j<rows;j++)plank(0,height-.028,(j-(rows-1)/2)*step,width,step-.008,.056,j%2?honey:c)
  }
  function frame(width,depth,height,leg=.066){
   for(const a of sides){
    for(const b of sides){
     box(width*a/2,height/2,depth*b/2,leg,height,leg,dark)
     box(width*a/2,.049,depth*b/2,leg+.01,.08,leg+.01,iron)
    }
    box(0,height-.077,a*depth/2,width,.094,.05,oak)
    box(a*width/2,height-.077,0,.05,.094,depth,oak)
   }
  }
  const cylinder=(x,y,z,r,h,c,r2=r)=>rod([x,y,z],[x,y+h,z],r,c,r2,16)
  function jar(x,y,z,n,k=1){
   const r=.068*k,h=.14*k
   cylinder(x,y,z,r*.95,h,[sage,rust,blue,'#e1c081'][n%4])
   cylinder(x,y+h,z,r,.022,dark)
   cylinder(x,y+h+.02,z,r*.37,.014,cut)
   box(x,y+h*.49,z+r*.94,r*1.16,h*.44,.01,linen)
  }
  function bench(width,depth,height){
   frame(width-.21,depth-.19,height-.05,.082)
   top(width,depth,height,5)
   for(const sign of sides)box(sign*(width-.21)/2,.16,0,.056,.09,depth-.18,oak)
   box(0,.16,0,width-.2,.075,.075,dark)
  }
  function hanging(x,y,z,len,c){
   const p=[x,y,z]
   rod(p,[x,y-.15,z],.008,rope)
   for(let j=-3;j<=3;j++){
    rod([x,y-.09,z],[x+j*.018,y-len+Math.abs(j)*.024,z+.035*Math.sin(j)],.008,c,.022,6)
   }
   cylinder(x,y-.12,z,.046,.027,rope)
  }
  // Three collections in the same metre-scale frame as the standard pieces.
  const cranberry='#ac3033',wine='#76242b',cream='#fff0ce',pine='#643527',lake='#17798c',deep='#204656',ice='#91d4d0'
  const midnight='#243553',velvet='#405784',gold='#efbc59'
  function check(width,depth,y,z=0){
   const nx=Math.round(width/.11),nz=Math.round(depth/.11)
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    box(width*((i+.5)/nx-.5),y,z+depth*((j+.5)/nz-.5),width/nx,.008,depth/nz,
     [cream,'#df8471','#df8471',cranberry][i%2+2*(j%2)])
   }
  }
  function star(x,y,z,r,onTop=false){
   for(let j=0;j<4;j++){
    const a=j*Math.PI/2,at=(t,d)=>[x+Math.cos(t)*d,y+(onTop?0:Math.sin(t)*d),z+(onTop?Math.sin(t)*d:0)]
    quad([x,y,z],at(a+.785,r*.36),at(a,r),at(a-.785,r*.36),gold)
   }
  }
  if(type==='lodgeSettle'){
   frame(1.59,.58,.39,.092)
   box(0,.368,0,1.84,.088,.73,pine)
   for(const a of sides){
    box(.85*a,.65,-.31,.088,.74,.09,oak)
    box(.85*a,1.021,-.31,.117,.045,.114,honey)
    box(.453*a,.433,.027,.893,.05,.656,cranberry)
    box(.453*a,.427,.357,.878,.012,.007,cream)
   }
   for(let j=0;j<3;j++)box(0,.57+.15*j,-.314,1.67,.135,.06,j===1?pine:oak)
   for(let j=-3;j<=3;j++){
    const x=j*.222
    for(const a of sides)for(const b of sides)rod([x,.72+.051*a,-.275],[x+.085*b,.72,-.275],.009,cream,.009,5)
   }
   for(const x of [-.68,.68]){
    box(x,.626,-.218,.32,.323,.136,cranberry)
    for(const dx of [-.126,-.1,.1,.126])box(x+dx,.626,-.147,.013,.309,.009,cream)
    star(x,.626,-.146,.081)
   }
   check(.44,.664,.461)
   for(let j=-4;j<=4;j++)box(j*.049,.387,.372,.045,.15,.013,j%2?cranberry:'#e18d70')
   return
  }
  if(type==='lodgeTable'){
   for(const x of [-.724,.724]){
    for(const z of [-.34,.34])rod([x,.062,z],[x,.664,-z],.094,pine,.094,6)
    for(const y of [.06,.664])box(x,y,0,.195,.115,.88,oak)
    rod([x-.131,.361,0],[x+.131,.361,0],.054,honey)
   }
   box(0,.361,0,1.81,.124,.124,oak)
   top(2.04,.98,.78,5)
   check(.553,.997,.783)
   for(const a of sides){
    box(0,.66,a*.493,.553,.254,.014,cranberry)
    for(const y of [.57,.599])box(0,y,a*.503,.553,.014,.008,cream)
    for(let j=-5;j<=5;j++)box(j*.049,.522,a*.494,.019,.052,.018,linen)
   }
   return
  }
  if(type==='lodgeHutch'){
   for(const a of sides){
    box(.611*a,.709,0,.083,1.407,.578,pine)
    // Two pitched panels with a deep fascia at the front and rear.
    quad([0,1.86,-.342],[0,1.86,.342],[a*.71,1.392,.342],[a*.71,1.392,-.342],a>0?cranberry:wine)
    for(const z of [-.336,.336])rod([0,1.849,z],[a*.69,1.393,z],.036,pine)
    box(a*.29,.363,.257,.557,.497,.068,oak)
    box(a*.29,.363,.296,.435,.382,.022,honey)
    rod([a*.082,.365,.3],[a*.082,.365,.345],.031,gold)
   }
   box(0,.773,-.267,1.195,1.419,.04,pine)
   for(const y of [.1,.64,1.015,1.406])plank(0,y,0,1.31,.638,.065)
   for(let i=0;i<4;i++)jar(.264*(i-1.5),.675,0,i,1.6)
   for(let i=-2;i<=2;i++){
    const x=.209*i
    rod([x,1.224,-.102],[x,1.224,-.066],.15,cream)
    rod([x,1.224,-.066],[x,1.224,-.058],.117,lake)
    rod([x,1.224,-.058],[x,1.224,-.051],.096,cream)
   }
   for(let j=0;j<3;j++)cylinder(0,1.442+j*.069,0,.102,.105,j===1?cream:cranberry,.178)
   return
  }
  if(type==='lakeChair'){
   for(const a of sides){
    const x=.383*a
    rod([x,.026,.389],[x,1.151,-.467],.042,honey)
    rod([x,.026,-.36],[x,.44,.347],.04,oak)
    rod([x,.288,.183],[x,.638,.232],.025,oak)
    box(x,.636,-.048,.112,.058,.684,cream)
    rod([x-.056,.326,.133],[x+.056,.326,.133],.028,deep)
   }
   for(const [y,z] of [[.43,.345],[.43,-.145],[1.142,-.459]])rod([-.423,y,z],[.423,y,z],.035,dark)
   for(let j=-4;j<=4;j++){
    const x=.078*j,c=j%2?cream:lake
    box(x,.44,.098,.078,.021,.59,c)
    quad([x-.039,.438,-.194],[x+.039,.438,-.194],[x+.039,1.154,-.427],[x-.039,1.154,-.427],c)
    box(x,.399,.387,.078,.093,.015,c)
   }
   rod([-.314,1.055,-.354],[.314,1.055,-.354],.078,deep)
   for(const a of sides)rod([a*.24,1.055,-.354],[a*.265,1.055,-.354],.081,ice)
   return
  }
  if(type==='lakeBoat'){
   for(const x of [-.55,.55]){
    for(const a of sides)rod([x,.026,.38*a],[x,.427,-.241*a],.046,dark)
    box(x,.07,0,.106,.088,.83,oak)
   }
   // Flat-sided ribs with a straight centre and two bevelled ends.
   const hull=t=>Math.max(0,(Math.abs(t)-.5)*2)
   function at(t,a,k){
    const y=[.294,.499,.574,.661][k],d=[.197,.368,.404,.443][k]
    return [t*(k===0?.951:1.096),y,a*d*(1-hull(t)*.89)]
   }
   for(let i=-4;i<4;i++){
    const t=i/4,u=(i+1)/4
    for(const a of sides){
     for(let k=0;k<3;k++)quad(at(t,a,k),at(u,a,k),at(u,a,k+1),at(t,a,k+1),[deep,cream,lake][k])
     rod(at(t,a,3),at(u,a,3),.027,honey,.027,6)
     rod(at(t,a,0),at(t,a,3),.021,oak,.021,5)
    }
   }
   for(let i=-4;i<=4;i++)plank(0,.686,i*.096,2.15-Math.abs(i)*.259,.09,.048,i%2?honey:cut)
   for(const a of sides){
    box(a*1.037,.493,0,.077,.337,.123,oak)
    for(let j=-1;j<=1;j++)rod([a*.79+j*.026,.699,-.186],[a*.79+j*.026,.699,.186],.021,rope)
   }
   return
  }
  if(type==='lakeRack'){
   for(const a of sides){
    for(const d of sides){
     const x=.814*a
     rod([x,.025,.42*d],[x,1.72,-.308*d],.035,honey)
     rod([x,1.48,-.206*d],[x,1.865,-.37*d],.073,d===1?lake:cream,.113,6)
     rod([x,1.772,-.332*d],[x,1.817,-.351*d],.113,d===1?cream:lake,.114,6)
    }
    for(let j=-2;j<=2;j++)cylinder(a*.814,.99+j*.027,0,.084,.026,rope)
   }
   rod([-.96,1.249,0],[.96,1.249,0],.045,deep)
   for(let i=-1;i<=1;i++){
    const x=i*.467,c=i===0?ice:cream,h=i===0?.799:.564
    for(const a of sides){
     box(x,1.235-h/2,a*.058,.39,h,.022,c)
     for(let j=0;j<3;j++)box(x,1.28-h+j*.051,a*.071,.39,.026,.008,i===0?deep:lake)
     box(x+.13*a,1.269,0,.032,.152,.038,oak)
    }
    box(x,1.285,0,.39,.024,.121,c)
   }
   return
  }
  // Rough pine boards, lashings and a stencilled night sky. A handsaw
  // makes the same end cuts on each pair of planks. No turned pedestal.
  if(type==='astroChair'){
   frame(.651,.617,.39,.069)
   top(.788,.724,.423,5)
   box(0,.44,.043,.737,.042,.568,velvet)
   for(const a of sides){
    box(a*.325,.732,-.314,.069,.809,.069,dark)
    for(let j=0;j<4;j++)cylinder(a*.325,.774+j*.023,-.314,.059,.019,rope)
   }
   box(0,.805,-.29,.87,.087,.065,honey)
   box(0,.52,-.29,.712,.073,.065,oak)
   for(let j=-3;j<=3;j++){
    const x=j*.105,y=1.232-.023*j*j,h=y-.414,a=-j*.069
    box(x,(y+.414)/2,-.226,.096,h,.048,j%2?midnight:velvet,0,a)
    const tip=x-Math.sin(a)*(h/2-.063)
    star(tip,(y+.414)/2+Math.cos(a)*(h/2-.063),-.2,j===0?.053:.039)
    rod([x,.807,-.208],[x,.807,-.191],.011,iron)
   }
   return
  }
  if(type==='astroTable'){
   for(const x of [-.39,.39]){
    for(const a of sides)rod([x,.037,.498*a],[x,.674,-.46*a],.065,oak,.065,5)
    box(x,.661,0,.12,.088,1.014,oak)
    for(let j=-2;j<=2;j++)cylinder(x,.36+j*.023,0,.107,.019,rope)
   }
   box(0,.327,0,1.073,.066,.096,dark)
   for(let j=-4;j<=4;j++){
    const z=j*.155,l=1.415-.281*Math.max(0,Math.abs(j)-1)
    box(0,.729,z,l,.062,.15,j%2?midnight:velvet)
    for(const a of sides){
     box((l/2-.037)*a,.726,z,.047,.067,.15,honey)
     cylinder((l/2-.037)*a,.76,z,.011,.004,iron)
    }
   }
   const stars=[[-.42,.073],[-.309,-.122],[-.104,-.114],[.051,.026],[.256,.002],[.399,.174],[.126,.286],[.051,.026]]
   for(const [i,[x,z]] of stars.entries()){
    if(i)rod([stars[i-1][0],.763,stars[i-1][1]],[x,.763,z],.008,cream,.008,5)
    star(x,.774,z,i%3?.046:.073,true)
   }
   for(const [x,z] of [[-.1,-.502],[-.278,.27],[.217,.46],[.143,-.38],[-.115,.479],[.533,-.096],[.04,.607],[-.424,-.262]])star(x,.765,z,.033,true)
   return
  }
  if(type==='astroBed'){
   frame(2.118,1.076,.368,.088)
   for(let j=-6;j<=6;j++)box(j*.174,.356,0,.166,.065,1.219,j%2?oak:honey)
   box(0,.415,0,2.188,.074,1.141,cream)
   box(.263,.454,0,1.681,.052,1.18,velvet)
   box(-.796,.498,0,.424,.106,.886,cream)
   for(const a of sides){
    for(const b of sides){
     const h=b===1?.56:.971
     box(1.097*b,h/2,.592*a,.081,h,.086,oak)
     for(let j=1;j<=4;j++)cylinder(1.097*b,h-j*.025,.592*a,.062,.02,rope)
    }
    box(.263,.385,.596*a,1.674,.192,.021,midnight)
    box(.263,.309,.611*a,1.676,.025,.012,cream)
    for(let j=-2;j<=2;j++)star(.26+.298*j,.4,.612*a,j%2?.041:.066)
   }
   for(let j=0;j<4;j++)box(-1.096,.446+j*.136,0,.054,.121,1.169,j%2?oak:honey)
   box(1.099,.435,0,.053,.154,1.143,oak)
   for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++)star(.281+j*.284,.483,.319*k,(j+k)%2?.041:.091,true)
   for(const x of [-.521,.984])box(x,.483,0,.041,.009,1.172,cream)
   return
  }
  if(type==='spoolDesk'){
   for(const y of [.01,.49]){
    cylinder(0,y,0,.395,.06,oak)
    for(let j=-3;j<=3;j++)plank(0,y+.058,j*.103,Math.sqrt(.16-(j*.103)**2)*2,.096,.006,j%2?cut:honey)
   }
   cylinder(0,.065,0,.19,.429,dark)
   for(let j=0;j<13;j++)cylinder(0,.109+j*.026,0,.198,.021,rope)
   return
  }
  if(type==='campDiner'){
   for(const x of [-.7,.7])for(const s of sides){
    rod([x,.03,.34*s],[x,.69,-.32*s],.061,dark)
    rod([x-.07,.36,0],[x+.07,.36,0],.032,iron)
   }
   rod([-.82,.35,0],[.82,.35,0],.046,oak)
   for(let j=-1;j<=1;j++)plank(j*.021,.71,j*.288,1.93,.282,.08,j?honey:cut)
   for(const z of [-.43,.43])rod([-.97,.703,z],[.97,.703,z],.033,dark,.039,8)
   return
  }
  if(type==='canvasSeat'||type==='canopyBench'){
   const wide=type==='canopyBench',width=wide?1.78:.66
   frame(width,.56,.42)
   top(width+.08,.7,.45,6)
   const tall=wide?1.91:1.04
   for(const a of sides){
    rod([a*width*.5,.37,-.28],[a*width*.5,tall,-.38],.04,dark)
    box(a*width*.5,.64,-.015,.09,.045,.74,honey)
    box(a*width*.5,.507,.25,.055,.26,.052,dark)
   }
   for(let j=0;j<10;j++)box(0,.54+j*.051,-.299-j*.006,width-.04,.049,.04,wide?(j%2?oak:honey):(j===2||j===7?linen:sage))
   if(wide){
    for(const a of sides)rod([a*width*.5,1.25,-.34],[a*width*.5,1.81,.47],.03,oak)
    for(let j=-4;j<=4;j++)box(j*.226,1.94,0,.224,.03,1.08,j%2?sage:linen)
    for(let j=-4;j<=4;j++)box(j*.226,1.882,.526,.224,.117,.026,j%2?sage:linen)
   }else for(let j=-6;j<=6;j++)box(j*.046,.46,.02,.044,.025,.57,j%2?'#6e9a7c':sage)
   return
  }
  if(type==='clothesLine'||type==='herbRail'){
   const plants=type==='herbRail',a=plants?.7:1.07,H=plants?1.48:1.78
   for(const s of sides){
    for(const k of sides)rod([a*s,.02,k*(plants?.29:.4)],[a*s,H,0],.042,oak)
    for(let j=0;j<4;j++)cylinder(a*s,H-.11+j*.022,0,.072,.016,rope)
   }
   for(let i=0;i<16;i++){
    const at=k=>[a*(k/8-1),H-.072-.105*Math.sin(k*Math.PI/16),0]
    rod(at(i),at(i+1),.012,rope)
   }
   if(plants){
    for(let j=-3;j<=3;j++)hanging(j*.18,H-.185+.006*j*j,0,.47+.1*Math.cos(j),[sage,'#848548','#b6933e'][Math.abs(j)%3])
    plank(0,.32,0,1.52,.53)
    for(let j=-2;j<=2;j++)jar(j*.218,.35,0,j+2)
   }else for(let i=-1;i<=1;i++){
    const x=i*.57,y=H-.175+.039*i*i,len=i===1?.47:.74,c=[rust,linen,blue][i+1]
    for(let j=0;j<7;j++){
     const dx=x+(j-3)*.069,z=.053*Math.sin(j*1.8)
     box(dx,y-len/2,z,.071,len,.036,c)
     box(dx,y-len+.073,z+.019,.071,.027,.012,i?sage:rust)
    }
    for(const s of sides)box(x+s*.18,y+.015,0,.032,.107,.072,honey)
   }
   return
  }
  if(type==='bootStand'){
   const leather='#654738',cuff='#bf8a50'
   frame(.91,.48,.56,.056)
   for(const y of [.14,.58]){
    top(1.06,.62,y,5)
    for(const side of sides)for(const k of sides){
     const x=.224*side+.079*k,c=y<.2?leather:sage
     box(x,y+.053,.048,.137,.1,.31,c)
     box(x,y+.02,.048,.141,.039,.326,iron)
     cylinder(x,y+.075,-.04,.075,.169,c,.088)
     cylinder(x,y+.243,-.04,.088,.02,cuff)
     cylinder(x,y+.263,-.04,.066,.004,iron)
    }
   }
   return
  }
  if(type==='timberSink'){
   bench(1.27,.82,.66)
   for(let j=0;j<22;j++){
    const r=j*Math.PI/11
    box(-.15+.263*Math.sin(r),.762,.06+.263*Math.cos(r),.072,.203,.026,j%2?oak:honey,r)
   }
   cylinder(-.15,.68,.06,.25,.15,'#79bec0')
   for(let j=0;j<12;j++)rod([-.15+.28*Math.sin(j*.524),.77,.06+.28*Math.cos(j*.524)],[-.15+.28*Math.sin((j+1)*.524),.77,.06+.28*Math.cos((j+1)*.524)],.012,iron)
   box(-.15,.994,-.32,.071,.7,.072,dark)
   box(-.15,1.29,-.15,.083,.08,.386,oak)
   cylinder(-.15,1.22,.02,.03,.07,iron)
   jar(.433,.66,-.13,2);box(.4,.69,.17,.203,.067,.129,linen)
   return
  }
  if(type==='jarShelf'){
   frame(1.07,.43,1.57)
   for(let j=-4;j<=4;j++)box(j*.12,.81,-.23,.116,1.49,.035,dark)
   for(let j=0;j<5;j++){
    const y=.135+j*.366
    plank(0,y,0,1.18,.54)
    if(j<4)for(let k=-2;k<=2;k++)jar(k*.193,y+.032,.047,j+k+2,.95+.34*Math.cos(k+j)**2)
   }
   return
  }
  const kitchen=type==='slatCounter',tools=type==='gearBoard',W=kitchen?1.92:tools?1.48:1.77,H=kitchen?.82:tools?.84:.8
  bench(W,.78,H)
  if(kitchen||tools){
   for(const s of sides)box((W/2-.067)*s,1.25,-.325,.062,1.46,.06,dark)
   if(kitchen){
    for(let j=-4;j<=4;j++)box(j*.218,1.98,0,.215,.064,.94,j%2?rust:linen)
    rod([-.88,1.683,-.307],[.88,1.683,-.307],.022,iron)
    for(let j=0;j<3;j++)hanging(-.7+j*.22,1.683,-.3,.43,sage)
    for(let j=0;j<4;j++)jar(.17+j*.201,H,-.16,j,1.15)
    plank(-.394,H+.012,.091,.53,.328,.025,cut)
   }else{
    for(let j=0;j<7;j++)box(0,.995+j*.131,-.33,1.428,.125,.039,j%2?honey:oak)
    for(let j=-2;j<=2;j++){
     const x=j*.246,y=1.48+.045*Math.sin(j)
     cylinder(x,y-.337,-.249,.021,.477,dark)
     cylinder(x,y-.342,-.249,.036,.21,j%2?rust:sage)
     box(x,y+.142,-.242,j%2?.179:.106,j%2?.065:.138,.061,iron)
    }
   }
  }else{
   box(-.633,.825,.06,.265,.04,.39,iron)
   box(-.633,.864,.26,.265,.08,.041,iron)
   rod([-.633,.83,.286],[-.633,.83,.366],.02,dark)
   rod([-.713,.83,.366],[-.575,.83,.366],.014,iron)
   for(let j=0;j<3;j++)plank(.31,.821+j*.036,.03,.92,.13,.034,cut)
   box(.31,.99,-.185,.78,.149,.018,iron)
   box(.697,1.019,-.185,.107,.096,.049,oak)
   for(let j=0;j<20;j++)box(-.054+.036*j,.904,-.185,.027,.027,.016,iron,0,.785)
  }
 }
 // The saved frame remains a physical obstacle but has no finished use.
 function unfinished(w,p){
  const {box,rod}=w,[W,D]=Layout.dimensions({...p,r:0}),{done,days}=p.joinery
  const width=Math.min(2.25,W*.9),depth=Math.min(1.24,D*.83)
  const c='#b77746',cut='#ecc083',dark='#73482d'
  const h=done===1?.145:Math.min(1.1,(Game.furnitureHeight[p.type]||.86)-.08)
  const a=Math.max(.02,width*.43-.035),b=Math.max(.02,depth*.42-.035)
  for(const sign of [-1,1]){
   for(const z of [-b,b])box(a*sign,h/2,z,.066,h,.069,dark)
   box(sign*a,h,0,.081,.075,depth,c)
   box(0,h-.057,b*sign,width,.072,.046,c)
   if(done>1)rod([a*sign,.07,-b],[a*sign,h,b],.024,cut,.024,5)
  }
  const n=done===1?2:done===2?3:5,step=depth/6
  for(let j=0;j<n;j++){
   const x=done===1?0:.029*Math.sin(j*17)
   box(x,h+.06,-2.4*step+j*step,width,.042,step*.91,j%2?c:cut)
  }
  if(done===1)for(let j=0;j<2;j++)box(0,h+.06+.044*(j+1),-2*step,width*.88,.04,step*1.74,c)
  // Ochre ties and a red carpenter's pencil make unfinished pieces easy to pick out.
  if(days>1&&done===1)for(const x of [-a,a])box(x,h+.114,-2*step,.023,.166,step*2.05,'#526f62')
  if(width>.28)rod([-.1,h+(done===1?.18:.091),-2.34*step],[.096,h+(done===1?.18:.091),-1.82*step],.012,'#c94b2e',.012,6)
 }
 function clothPlace(plan){
  for(const role of ['desk','work','chair']){
   const index=plan.findIndex(p=>Game.furnitureRole(p)===role&&(Game.furnitureHeight[p.type]||p.blocks?.length))
   if(index>=0)return index
  }
  return -1
 }
 function unfinishedCloth(w,p,done){
  const {box,rod}=w,[width,depth]=Layout.dimensions({...p,r:0})
  const seat=Game.furnitureRole(p)==='chair',surface=p.blocks?Lounge.shape(p):null
  const x=surface?.x??(seat?0:Math.max(0,Math.min(.54,width*.5-.286))),y=(surface?.height??Game.furnitureHeight[p.type])+(p.type==='table'?.059:.022),z=surface?.z??(seat?.043:Math.max(0,Math.min(.12,depth*.5-.23)))
  const ink='#195e65',ivory='#ffebbc',amber='#ea9950'
  for(const a of [-1,1]){
   box(x+a*.206,y,z,.027,.031,.381,'#864d2e')
   box(x,y,z+a*.176,.446,.037,.028,'#d49b5a')
  }
  for(let j=-8;j<=8;j++)rod([x+j*.022,y,z-.17],[x+j*.022,y,z+.17],.0032,ivory,.0032,4)
  for(let j=0;j<done*5;j++)box(x,y+.01,z-.16+j*.017,.381,.02,.017,[ink,'#4ca39d',ivory,amber,ink][j%5])
  for(const a of [-1,1])rod([x+a*.132,y+.041,z-.167],[x+a*.132,y+.063,z-.157],.025,amber)
  rod([x-.113,y+.054,z+.066],[x+.108,y+.054,z+.139],.016,'#9c6237',.009,7)
  rod([x-.048,y+.054,z+.088],[x+.044,y+.054,z+.119],.032,ink)
 }
 return {draw,unfinished,clothPlace,unfinishedCloth}
})()
if(typeof module!=='undefined')module.exports=Workshop
