'use strict'
// Pieces made with the iron plates from scrap (user's ask, Dec 31). Local
// metres, front at +Z, drawn with the same helpers as the timber furniture.
const Ironwork=(()=>{
 const steel='#76848d',dark='#3b454c',edge='#9daab2',shade='#5b6870',rust='#9c6240',rivet='#cdd6da'
 const oak='#a9683a',walnut='#6f4326',pot='#2e3639',glow='#ff9a3d'
 const sides=[-1,1]
 // A worn plate: a bright rim, rivets in the corners and a little rust.
 function plate(w,x,y,z,width,depth,t=.03,c=steel){
  const {box}=w
  box(x,y,z,width,t,depth,c)
  for(const s of sides){
   box(x,y+.001,z+s*(depth/2-.012),width,t+.006,.022,edge)
   box(x+s*(width/2-.012),y+.001,z,.022,t+.006,depth,edge)
   for(const k of sides)box(x+s*(width/2-.05),y+t/2+.004,z+k*(depth/2-.05),.022,.008,.022,rivet)
  }
  box(x+width*.17,y+t/2+.001,z-depth*.23,width*.17,.002,depth*.09,rust)
  box(x-width*.27,y+t/2+.001,z+depth*.2,width*.08,.002,depth*.17,shade)
 }
 // The camp fire itself burns in the middle; this is what stands around it.
 function fireStove(w){
  const {box,rod,blob}=w,greys=['#8b8d84','#77786f','#9b9c92','#83857f','#6d706b']
  // A low hearth of stones on three sides, open to the cook.
  let n=0
  for(let row=0;row<2;row++){
   const y=.13+row*.21,r=.135
   for(let j=0;j<6;j++)blob(-.6+j*.24+(row?.09:0),y,-.64,r,r*.86,.125,greys[n++%5])
   for(const s of sides)for(let j=0;j<4;j++)blob(s*.66,y,-.44+j*.25+(row?.08:0),.12,r*.86,r,greys[n++%5])
  }
  for(const s of sides)box(s*.655,.475,-.07,.2,.045,1.03,'#a3a499')
  box(0,.475,-.64,1.3,.045,.2,'#a3a499')
  // Four posts and the iron roof, higher in front so the smoke gets out.
  const top=z=>1.86+.2*(z+.8)/1.6
  for(const s of sides)for(const z of [-.74,.74]){
   rod([s*.77,0,z],[s*.77,top(z)-.02,z],.043,walnut,.038,8)
   rod([s*.77,0,z],[s*.77,.07,z],.056,dark,.056,8)
   rod([s*.77,top(z)-.36,z],[s*.5,top(z)-.03,z],.022,oak,.022,6)
  }
  for(const z of [-.74,.74])rod([-.86,top(z)-.015,z],[.86,top(z)-.015,z],.033,oak,.033,8)
  const strips=9
  for(let i=0;i<strips;i++){
   const x=-.9+i*.2,y=i%2?.052:.03,c=i%3===1?shade:steel
   w.quad([x,top(-.85)+y,-.85],[x,top(.9)+y,.9],[x+.2,top(.9)+(i%2?.03:.052),.9],[x+.2,top(-.85)+(i%2?.03:.052),-.85],c)
   w.quad([x+.2,top(-.85)+(i%2?.018:.04),-.85],[x+.2,top(.9)+(i%2?.018:.04),.9],[x,top(.9)+y-.012,.9],[x,top(-.85)+y-.012,-.85],dark)
   if(i%2)for(const z of [-.7,.05,.72])box(x,top(z)+.058,z,.025,.012,.025,rivet)
  }
  for(const z of [-.85,.9])box(0,top(z)+.038,z,1.82,.035,.024,edge)
  for(const s of sides)rod([s*.9,top(-.85)+.04,-.85],[s*.9,top(.9)+.04,.9],.016,edge,.016,6)
  box(.33,top(.35)+.066,.35,.22,.004,.33,rust);box(-.5,top(-.4)+.066,-.4,.13,.004,.24,rust)
  // A ladle and a mitt on the post, within reach of the cook.
  rod([.77,1.32,.79],[.77,1.06,.8],.009,edge,.009,6);blob(.77,1.03,.8,.042,.026,.042,edge)
  box(-.77,1.17,.79,.1,.16,.028,'#c65a38')
 }
 function ironTable(w){
  const {box,rod}=w
  plate(w,0,.725,0,1.48,.86,.034)
  for(const s of sides)for(const z of sides){
   rod([s*.66,0,z*.36],[s*.6,.71,z*.32],.021,dark,.021,8)
   box(s*.66,.012,z*.36,.07,.022,.07,pot)
  }
  for(const s of sides)rod([s*.645,.2,-.345],[s*.645,.2,.345],.013,dark,.013,6)
  rod([-.645,.2,0],[.645,.2,0],.013,dark,.013,6)
  // Slats underneath hold firewood and pans; a hot pot stands on the plate.
  for(let i=-2;i<=2;i++)box(0,.222,i*.1,1.22,.018,.07,i%2?oak:'#b97a45')
  rod([-.42,.745,.02],[-.42,.875,.02],.13,pot,.145,18)
  rod([-.42,.875,.02],[-.42,.892,.02],.152,shade,.13,18)
  rod([-.42,.892,.02],[-.42,.915,.02],.022,rivet,.022,8)
  for(const s of sides)box(-.42+s*.165,.85,.02,.05,.022,.05,dark)
  box(.44,.745,.08,.3,.006,.36,'#c98f52')
  for(let i=0;i<3;i++)box(.44,.7495,.18-i*.05,.3,.003,.014,'#f3dfb6')
 }
 function ironGriddle(w){
  const {box,rod,blob}=w
  for(const s of sides)for(const z of sides){
   rod([s*.42,0,z*.27],[s*.42,.58,z*.27],.02,dark,.02,8)
   box(s*.42,.012,z*.27,.065,.022,.065,pot)
  }
  // The tray of coals, then the thick plate with a rim and two handles.
  box(0,.33,0,.86,.025,.56,dark)
  for(const s of sides){box(0,.375,s*.27,.86,.09,.02,shade);box(s*.42,.375,0,.02,.09,.56,shade)}
  for(let i=0;i<22;i++)blob(-.36+(i*.173)%.74,.372,-.2+(i*.127)%.42,.048,.034,.044,i%4===0?glow:i%3?'#2b2523':'#5a3a2b')
  box(0,.6,0,.98,.035,.68,'#434d53')
  box(0,.6185,0,.9,.003,.6,'#2f383d')
  for(const s of sides){
   box(0,.63,s*.335,.98,.035,.016,edge);box(s*.487,.63,0,.016,.035,.68,edge)
   rod([s*.49,.61,-.1],[s*.565,.63,-.1],.011,dark,.011,6);rod([s*.49,.61,.1],[s*.565,.63,.1],.011,dark,.011,6)
   rod([s*.565,.63,-.115],[s*.565,.63,.115],.016,walnut,.016,8)
  }
  box(.19,.621,-.11,.24,.002,.1,'#59646a');box(-.27,.621,.13,.2,.002,.07,'#59646a')
  // A turner rests on the rim.
  box(-.2,.637,-.05,.09,.006,.11,edge,0,0);rod([-.2,.64,0],[-.2,.67,.3],.01,walnut,.012,6)
 }
 function woodStove(w,p,lit){
  const {box,rod}=w
  for(const s of sides)for(const z of sides)rod([s*.25,0,z*.2],[s*.23,.17,z*.18],.021,dark,.026,8)
  box(0,.43,0,.6,.52,.5,steel)
  plate(w,0,.7,0,.68,.58,.032,shade)
  box(0,.175,0,.64,.02,.54,dark)
  for(const s of sides){box(s*.302,.43,0,.006,.4,.36,shade);for(const y of [.22,.64])for(const z of [-.2,.2])box(s*.304,y,z,.01,.02,.02,rivet)}
  // Hinged door with a small window, and the draught below it.
  box(0,.46,.256,.42,.34,.018,dark)
  box(0,.49,.267,.26,.16,.008,lit?glow:'#4a3a32')
  if(lit)box(0,.462,.272,.2,.06,.004,'#ffd56b')
  for(let i=-1;i<=1;i++)box(i*.075,.49,.273,.01,.16,.006,shade)
  rod([.18,.4,.28],[.18,.5,.28],.012,rivet,.012,6)
  box(0,.24,.258,.26,.05,.012,pot);for(let i=-2;i<=2;i++)box(i*.045,.24,.266,.016,.03,.004,lit?glow:'#1d2325')
  // Stovepipe with a cap, and a kettle keeping warm.
  rod([-.13,.71,-.1],[-.13,1.86,-.1],.062,dark,.062,14)
  for(const y of [.74,1.18,1.62])rod([-.13,y,-.1],[-.13,y+.035,-.1],.071,edge,.071,14)
  rod([-.13,1.92,-.1],[-.13,2,-.1],.125,shade,.02,14)
  for(const s of sides)rod([-.13+s*.05,1.85,-.1],[-.13+s*.05,1.93,-.1],.008,dark,.008,5)
  rod([.15,.717,.03],[.15,.83,.03],.092,'#3f7f86',.07,16);rod([.15,.83,.03],[.15,.852,.03],.05,'#58a0a5',.03,12)
  rod([.225,.76,.03],[.3,.84,.03],.02,'#3f7f86',.012,8)
  rod([.08,.84,.03],[.1,.93,.03],.008,dark,.008,5);rod([.22,.84,.03],[.2,.93,.03],.008,dark,.008,5);rod([.1,.93,.03],[.2,.93,.03],.011,walnut,.011,6)
 }
 function ironLantern(w){
  const {box,rod}=w
  plate(w,0,.02,0,.42,.42,.03)
  rod([0,.03,0],[0,2.16,0],.022,dark,.018,10)
  rod([0,.45,0],[.0,.49,0],.034,edge,.034,10)
  // Two curling arms, one lamp on each.
  for(const [s,h] of [[1,2.13],[-1,1.72]]){
   let a=[0,h-.16,0]
   for(let i=1;i<=9;i++){
    const t=i/9,b=[s*.34*Math.sin(t*Math.PI/2),h-.16+.2*Math.sin(t*Math.PI*.8),0]
    rod(a,b,.014,dark,.014,6);a=b
   }
   const x=a[0],y=a[1]
   rod([x,y,0],[x,y-.07,0],.007,edge,.007,5)
   rod([x,y-.13,0],[x,y-.06,0],.085,dark,.02,10)
   rod([x,y-.33,0],[x,y-.13,0],.06,'#ffe9a8',.06,10)
   for(let i=0;i<4;i++){const q=i*Math.PI/2+.78;rod([x+.066*Math.cos(q),y-.34,.066*Math.sin(q)],[x+.066*Math.cos(q),y-.13,.066*Math.sin(q)],.007,dark,.007,5)}
   rod([x,y-.375,0],[x,y-.33,0],.078,dark,.072,10)
  }
  rod([0,2.16,0],[0,2.22,0],.03,edge,.006,8)
 }
 // One 25 cm cell of an original design: a plate box with rims and rivets.
 function block(w,x,y,z,n){
  const {box}=w,h=.124
  box(x,y,z,.248,.248,.248,[steel,'#6f7d86','#7d8b94'][n%3])
  for(const s of sides){
   box(x,y+s*h,z,.25,.012,.25,shade)
   for(const k of sides)for(const v of sides){
    box(x+k*.088,y+v*.088,z+s*h,.022,.022,.006,rivet)
    box(x+s*h,y+v*.088,z+k*.088,.006,.022,.022,rivet)
   }
  }
  if(n%4===0)box(x+.03,y-.04,z+h,.07,.05,.003,rust)
 }
 const models={fireStove,ironTable,ironGriddle,woodStove,ironLantern}
 const draw=(w,p,s)=>models[p.type](w,p,!!s?.heat)
 // Where the two lamps hang, for the light they cast.
 const lamps=[[.34,1.86],[-.34,1.45]]
 const has=type=>Object.hasOwn(models,type)
 const isGrill=p=>p?.type==='ironGriddle'||p?.type==='custom'&&p.role==='grill'
 const grillTop=p=>p.type==='ironGriddle'?.55:StoneFurniture.top(p.blocks)
 return {block,draw,has,lamps,isGrill,grillTop}
})()
