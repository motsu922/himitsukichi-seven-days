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
 return {draw}
})()
if(typeof module!=='undefined')module.exports=Workshop
