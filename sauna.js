// +Z faces the entrance. Keep the same seat, doorway and waterline for the
// world, editor, thumbnails, shared camps and first-person bathing animation.
const Sauna=(()=>{
 const {sin,cos,PI,hypot}=Math
 const ink='#242e31',bronze='#af6237',clay='#914527',edge='#f4c785',slate='#30464b',deep='#25383e'
 const fir=['#a2623a','#b77b46','#c98a53','#b7723e','#bd7e51','#ad663b']
 const cedar=['#693821','#80472c','#70422a','#593326','#804425','#603824']
 const straw=['#d49c5a','#efbe7b','#dda767','#e6b77a']
 const stoneSize=id=>Stones.profile(id).slice(1)
 // Build drystone courses from the collected stones themselves. Choose a
 // level ledge that fits the unchanged footprint of each individual stone.
 function masonry(w,stones,rows){
  const bays=rows.map(([x,z,r,count,start,weight=1])=>({x,z,r,weight,tops:Array(count).fill(start)}))
  for(const id of stones){
   const [width,h,d]=stoneSize(id)
   let best=Infinity,seat
   for(const {x,z,r,weight,tops} of bays){
    for(let i=0;i<=tops.length-width;i++){
     const levels=tops.slice(i,i+width),y=Math.max(...levels)
     const score=(y+.125*h)*weight+(y-Math.min(...levels))*.7
     if(score>=best)continue
     const [dx,dz]=Layout.rotate((i+width/2-tops.length/2)/4,-d/8,r)
     seat={x:x+dx,z:z+dz,r,y,tops,i};best=score
    }
   }
   const {x,z,r,y,tops,i}=seat
   w.stoneMesh(id,x,y+h/8,z,r)
   tops.fill(y+h/4,i,i+width)
  }
 }
 function vessel(w,x,y,z,r,h,count,metal){
  const width=2*r*Math.tan(PI/count)
  for(let j=0;j<count;j++){
   const a=j*PI*2/count
   w.box(x+r*sin(a),y+h/2,z+r*cos(a),width+.004,h,.057,fir[(j*5)%6],a)
   w.box(x+r*sin(a),y+h+.008,z+r*cos(a),width+.009,.018,.073,straw[j%4],a)
   for(const dy of [.15,.79]){
    const ring=r+.036
    w.box(x+ring*sin(a),y+dy*h,z+ring*cos(a),width*ring/r+.009,h*.057,.017,metal,a)
   }
  }
 }
 function sauna(w,p,state,split,cutaway){
  const {box,rod,quad,tri}=w
  const ids=inventory(p,48)
  const glow=state?.turn%4===3?8:state?.turn%4===2?3.1:1.16
  // Sill, raised floor, vestibule and two full-width treads.
  for(const x of [-1.57,-.8,0,.8,1.57])box(x,.069,-.12,.147,.139,3.35,cedar[3])
  for(let j=0;j<21;j++)box((j-10)*.168,.17,-.128,.164,.06,3.384,fir[j%6])
  box(0,.087,1.5,3.57,.161,.081,cedar[2])
  for(let i=0;i<3;i++)box(0,.076,1.619+.13*i,1.39,.058,.128,fir[i+1])
  for(const x of [-.588,.588])box(x,.029,1.75,.122,.058,.388,cedar[0])

  // Long benches, a linden backrest and a spare folded towel.
  for(const x of [-1.24,-.5,.5,1.24]){
   for(const z of [-1.21,-.748])box(x,.407,z,.088,.414,.088,cedar[1])
   box(x,.574,-.97,.108,.083,.646,fir[2])
   box(x,1.052,-1.373,.064,.841,.065,cedar[3])
  }
  for(let i=0;i<6;i++)box(0,.636,-1.267+i*.104,2.82,.048,.095,straw[i%4])
  for(let i=0;i<3;i++){
   box(0,.925+i*.172,-1.316,2.81,.144,.055,straw[i%4])
   box(1.034,.685+i*.049,-.945,.45-i*.011,.047,.36,['#e9ded0','#628690','#e9ded0'][i])
  }
  // The heater firebox sits behind a sturdy guard, with open gaps around
  // the flue. The upper stones occupy a 75 by 50 cm cast metal basket.
  box(-1,.558,.5,.685,.681,.587,ink)
  box(-.649,.548,.5,.022,.361,.411,'#391d18')
  for(let j=0;j<4;j++){
   const h=[.14,.23,.183,.079][j],z=.376+j*.086
   tri([-.635,.389,z-.063],[-.635,.393+h,z+.022],[-.635,.39,z+.051],'#ff7d28',4)
   rod([-.628,.37,z-.037],[-.628,.713,z-.037],.012,ink,.012,5)
  }
  for(const y of [.318,.736,.876,1.012]){
   box(-1,y,.5,.782,.045,.606,slate)
   box(-1,y+.008,.805,.743,.014,.017,bronze)
  }
  rod([-1.235,.762,.284],[-1.235,2.94,.284],.111,ink,.111,16)
  for(const y of [1.532,1.584,2.213])rod([-1.235,y,.284],[-1.235,y+.037,.284],.123,bronze,.123,16)
  // Pull uncut heater stones from the inventory before building the base.
  let left=3
  for(let i=ids.length-1;i>=0&&left>0;i--){
   const [width,h]=stoneSize(ids[i])
   if(width>left||h>1)continue
   w.stoneMesh(ids.splice(i,1)[0],-.625-left/4+width/8,1.095,.537)
   left-=width
  }
  if(left===3){
   const id=ids.pop(),[,h]=stoneSize(id)
   w.stoneMesh(id,-1,1.22-h/8,.54)
  }
  for(const z of [.164,.874])box(-.497,.546,z,.073,.7,.073,cedar[1])
  for(const y of [.526,.84])box(-.492,y,.515,.085,.065,.844,straw[1])
  masonry(w,ids,[
   [-1.906,-.24,1,11,.015,.56],[1.906,-.24,3,11,.012],
   [0,-1.942,2,12,.012],[1.237,1.661,0,5,.008],[-1.237,1.661,0,5,.008]
  ])

  // Ladle, pail and pale wood spoon handle.
  vessel(w,.995,.2,.53,.226,.34,14,ink)
  rod([.995,.417,.53],[.995,.445,.53],.206,'#49777b',.206,18)
  rod([.925,.438,.484],[.652,.816,.555],.021,straw[2])
  rod([.955,.43,.469],[.955,.487,.469],.087,bronze,.088)
  rod([.955,.476,.469],[.955,.488,.469],.071,cedar[0])
  split('extra')
  if(cutaway)return
  // Rear panelling and thermometer.
  for(let i=0;i<20;i++)box((i-9.5)*.17,1.518,-1.506,.167,2.739,.101,fir[(3*i+i%5)%6])
  for(const y of [.32,1.629,2.419])box(0,y,-1.433,3.46,.109,.116,cedar[3])
  for(const [z,r,c] of [[-1.445,.19,ink],[-1.4,.165,bronze],[-1.379,.147,'#e5cda0']])
   rod([.984,1.967,z],[.984,1.967,z+.047],r,c,r,22)
  for(let i=0;i<=10;i++){
   const a=PI*(.78+i*.144)
   box(.984+.122*cos(a),1.967-.122*sin(a),-1.328,.022,.013,.008,ink,0,-a)
  }
  rod([.984,1.967,-1.326],[1.036,2.069,-1.326],.008,clay)
  // Hide this wall separately when the camera is at the rear of the cabin.
  split('saunaBack')
  function window(x,z,a,width,y,h){
   const point=(u,b,d)=>[x+u*cos(a)+d*sin(a),b,z-u*sin(a)+d*cos(a)]
   const piece=(u,b,d,l,m,n,c)=>box(...point(u,b,d),l,m,n,c,a)
   const warm=glow>1.5,shine=warm?'#ffd886':'#b7dad4'
   piece(0,y,0,width,h,.119,ink)
   const n=width>1.1?4:2
   for(let i=0;i<n;i++){
    const l=width*(i/n-.5)+.022,r=l+width/n-.044,b=y-h/2+.029,t=y+h/2-.029
    quad(point(l,b,.065),point(r,b,.065),point(r,t,.065),point(l,t,.065),warm?'#ff9f36':'#40616a',glow)
    tri(point(l,t,.066),point(l,y-.087,.066),point(r,t,.066),shine,glow*.8)
    quad(point(l,b,-.066),point(l,t,-.066),point(r,t,-.066),point(r,b,-.066),'#ffbf65',glow)
   }
   for(const sign of [-1,1]){
    piece(sign*width/2,y,0,.064,h+.121,.17,straw[0])
    piece(0,y+sign*h/2,0,width+.147,.081,.192,cedar[1])
   }
  }
  // Charred cedar outside, lighter boards inside.
  for(const side of [-1,1]){
   for(let j=0;j<17;j++){
    const z=-1.427+.166*j,high=2.688-.137*z
    box(side*1.681,(high+.198)/2,z,.117,high-.198,.162,cedar[(j+3)%6])
    box(side*1.614,(high+.198)/2,z,.021,high-.198,.163,fir[j%6])
   }
   for(const z of [-1.531,1.306])box(side*1.67,1.35,z,.172,2.39,.168,cedar[3])
   window(side*1.744,-.124,side*PI/2,1.81,1.57,.692)
   for(const y of [.78,2.26])box(side*1.769,y,-.123,.094,.111,2.865,ink)
   for(let i=0;i<8;i++)box(side*(.566+i*.149),1.35,1.308,.144,2.32,.106,cedar[(i+3)%6])
   window(side*1.086,1.349,0,.893,1.536,.877)
   const x=side*1.086
   box(x,1.54,1.238,.917,.929,.03,cedar[3])
   for(const k of [-1,1]){
    quad([x+k*.017,1.123,1.22],[x+k*.407,1.123,1.22],[x+k*.407,1.951,1.22],[x+k*.017,1.951,1.22],
     glow>1.5?'#fbab42':'#e6d5a8',glow)
    box(x,1.54+k*.448,1.177,1.083,.073,.156,fir[2])
   }
   for(const y of [1.331,1.753])box(side*1.086,y,1.428,.91,.017,.024,ink)
   for(let i=0;i<6;i++)box(side*(.654+i*.163),.827,1.412,.066,.441,.066,fir[2])
   box(side*.477,1.26,1.339,.096,2.128,.19,straw[0])
   box(side*1.725,1.301,1.603,.098,2.322,.124,cedar[1])
  }
  box(0,2.379,1.339,3.393,.254,.18,ink)
  box(0,2.297,1.44,3.521,.036,.047,bronze)
  // Single-pitch standing seam roof, higher at the back.
  for(let j=0;j<18;j++){
   const z=.007+(j-8.5)*.211,h=2.683-.137*z
   box(0,h,z,3.851,.121,.225,j%3?deep:slate)
   for(const side of [-1,1])box(side*1.929,h-.026,z,.055,.133,.224,bronze)
  }
  for(let j=0;j<11;j++){
   const x=(j-5)*.374
   rod([x,3.016,-1.889],[x,2.503,1.893],.026,slate,.026,7)
  }
  box(0,2.411,1.898,3.894,.169,.101,ink)
  box(0,2.469,1.953,3.912,.045,.028,bronze)
  box(0,2.317,1.892,3.806,.041,.041,edge)
  // Stainless flue with rain cap, collars and ventilation slots.
  const vent=(a,b,r,c,q=r)=>rod([-1.235,a,.284],[-1.235,b,.284],r,c,q,18)
  vent(2.706,2.791,.242,ink,.152)
  vent(2.77,3.475,.123,slate)
  for(const y of [2.813,3.375])vent(y,y+.032,.137,bronze)
  for(const side of [-1,1])box(-1.235+side*.094,3.505,.284,.024,.165,.09,ink)
  vent(3.549,3.637,.22,bronze,.037)
  split('saunaShell')
  // Trimmed cedar door with a strip of smoked glass and solid pull.
  for(let i=0;i<6;i++)box((i-2.5)*.141,1.206,1.319,.137,1.989,.089,fir[(i+2)%6])
  window(0,1.33,0,.55,1.591,.765)
  for(const y of [.326,1.815])box(-.36,y,1.392,.131,.067,.04,ink)
  for(const y of [.869,1.171])rod([.309,y,1.361],[.309,y,1.506],.023,ink)
  rod([.309,.79,1.506],[.309,1.248,1.506],.034,straw[2])
  split('saunaDoor')
 }
 function inventory(p,count){
  const ids=p.stoneIds?.length?[...p.stoneIds]:Array.from({length:count},(_,i)=>i+1)
  return ids.sort((a,b)=>stoneSize(b)[0]-stoneSize(a)[0])
 }
 function coldBath(w,p,split){
  const {rod,box,tri}=w
  masonry(w,inventory(p,36),[
   [0,-1.241,2,10,0,.63],[-1.241,-.006,1,8,0],[1.241,-.006,3,8,0],
   [-.847,1.239,0,3,0,1.39],[.847,1.239,0,3,0,1.39]
  ])
  rod([0,.022,0],[0,.101,0],.91,cedar[2],.91,32)
  vessel(w,0,.033,0,.898,.791,36,slate)
  for(let j=0;j<11;j++){
   const z=(j-5)*.149
   box(0,.103,z,2*Math.sqrt(.75-z*z),.031,.145,straw[j%4])
  }
  for(const x of [-.35,.35])box(x,.16,-.15,.083,.122,.438,cedar[1])
  for(let j=0;j<4;j++)box(0,.218,-.339+j*.124,.89,.044,.117,fir[j+1])
  for(let i=0;i<3;i++){
   const z=1.175-i*.113
   box(0,.113+i*.191,z,.854,.21,.14,cedar[1])
   box(0,.203+i*.191,z,.89,.052,.142,fir[2+i])
  }
  for(const side of [-1,1]){
   const x=side*.482
   rod([x,.075,1.055],[x,.945,1.055],.037,cedar[2])
   rod([x,.962,1.132],[x,.903,.767],.041,straw[2])
   rod([x,.846,1.055],[x,.878,1.055],.043,bronze)
  }
  // Split culm, bound with two turns of rope. A short drop lands on
  // the left of the bather rather than crossing the entrance.
  const cane='#8a9b51',node='#b4b66b',x=-.57
  rod([x,0,-1.083],[x,1.472,-1.083],.089,cane,.084,15)
  for(const y of [.418,.897,1.441])rod([x,y,-1.083],[x,y+.03,-1.083],.095,node,.095,15)
  const spout=t=>[x,1.284-t*.093,-1.144+t*.728]
  rod(spout(0),spout(1),.071,cane,.061,15)
  rod(spout(1),spout(1.004),.048,cedar[3],.048,15)
  for(const t of [.023,.166,.203,.576,.977])rod(spout(t),spout(t+.022),.075,t<.3?cedar[3]:node,.075,15)
  const stream=t=>[x,1.176-.438*t*t,-.414+.128*t]
  for(let i=0;i<8;i++)rod(stream(i/8),stream((i+1)/8),.024-i*.0014,i%2?'#95dcd5':'#c4f4ec',.023-i*.0014,7)
  split('extra')
  // Winding faces upwards. The thumbnail shares this geometry.
  const rim=a=>[.865*Math.cos(a),.75,.865*Math.sin(a)]
  for(let j=0;j<48;j++)tri([0,.75,0],rim((j+1)*PI/24),rim(j*PI/24),'#3ba39e')
  split('bathWater')
 }
 function goemon(w,p,split){
  const {rod,box,quad,tri}=w
  // Curved cast-iron kettle, with a flared rim and riveted lifting lugs.
  const ring=(r,y,t)=>[sin(t)*r,y,cos(t)*r]
  const profile=[[.526,.294],[.621,.346],[.738,.498],[.799,.733],[.826,.937],[.868,.972],[.864,1.016],[.814,1.032],[.767,1.014],[.752,.943],[.732,.666],[.649,.404]]
  for(let j=0;j<40;j++){
   const a=PI*j/20,b=PI*(j+1)/20
   for(let k=1;k<profile.length;k++){
    const tint=k===5?'#66513d':k===6||k===7?'#666b67':k===2?'#282b2b':k>=9?'#264046':'#343b3d'
    quad(ring(...profile[k-1],a),ring(...profile[k-1],b),ring(...profile[k],b),ring(...profile[k],a),tint)
   }
   if(j%2===0)rod(ring(.826,.93,a),ring(.84,.93,a),.014,bronze,.013,6)
  }
  // A floating cedar board sinks under the bather's weight.
  for(let i=-4;i<=4;i++)box(0,.399,i*.128,2*Math.sqrt(.411-i*i*.128**2),.061,.122,fir[(i+6)%6])
  for(const side of [-1,1]){
   rod([side*.641,.938,.531],[side*.716,1.114,.562],.028,ink)
   rod([side*.641,.938,.316],[side*.716,1.114,.302],.028,ink)
   rod([side*.716,1.114,.294],[side*.716,1.114,.581],.039,straw[0])
  }
  rod([0,.007,0],[0,.358,0],.747,'#3c3431',.676,28)
  masonry(w,inventory(p,24),[
   [0,-1.219,2,9,.009],[-1.218,-.109,1,8,.009],[1.218,-.446,3,5,.009],[0,1.218,0,8,.003,2.29]
  ])
  // Stoking hatch on the right, clear of the entry steps.
  const out=[.85,.524]
  const point=(d,y,t)=>[out[0]*d-out[1]*t,y,out[1]*d+out[0]*t]
  const angle=Math.atan2(out[0],out[1])
  box(...point(.858,.177,0),.652,.342,.56,'#514237',angle)
  box(...point(1.154,.176,0),.546,.308,.058,ink,angle)
  box(...point(1.186,.173,0),.48,.251,.018,'#1f1e20',angle)
  for(let j=-2;j<=2;j++)rod(point(1.221,.066,j*.074),point(1.221,.295,j*.074),.009,slate,.009,6)
  for(let i=0;i<4;i++){
   const z=1.177-.089*i
   box(0,.187*(i+1),z,.715,.065,.145,fir[(i+2)%6])
   for(const x of [-.3,.3])box(x,.0935*(i+1),z,.079,.187*(i+1),.076,cedar[3])
  }
  const flue=(y,r,h,c)=>rod([.715,y,-.783],[.715,y+h,-.783],r,c,r,16)
  flue(.021,.164,.769,ink);flue(.66,.108,1.205,deep)
  for(const y of [.733,1.107,1.8])flue(y,.127,.041,bronze)
  for(const x of [.634,.796])box(x,1.894,-.783,.022,.154,.059,ink)
  rod([.715,1.968,-.783],[.715,2.022,-.783],.174,bronze,.04,16)
  split('extra')
  for(let j=0;j<48;j++)tri([0,.94,0],ring(.756,.94,j*PI/24),ring(.756,.94,(j+1)*PI/24),'#5fa9a4')
  split('bathWater')
  for(let i=-3;i<=3;i++){
   const t=i*.061
   tri(point(1.201,.061,t-.046),point(1.201,.061,t+.047),point(1.201,.217+.066*cos(i*7.9),t+.021),'#ff6928',3.1)
   tri(point(1.205,.061,t-.029),point(1.205,.061,t+.029),point(1.205,.171+.05*sin(i*9),t-.017),'#ffce57',5)
  }
  split('goemonFire')
 }
 const weave=['#b59250','#daa967','#e4b879','#f9db98','#9d6943','#cc8e56']
 const moss=['#375b4c','#4c806a','#355d58','#335350']
 function pillow(w,x,y,z,width,depth,slope=0){
  const {quad,rod}=w
  const point=(i,j,top)=>{
   const dy=.012+.082*(1-i*i)*(1-j*j)
   return [x+i*width*.5,y+top*dy+i*width*.5*slope,z+j*depth*.5*(1-.047*i*i)]
  }
  for(let i=0;i<7;i++)for(let j=0;j<9;j++){
   const a=2*i/7-1,b=2*j/9-1,d=2/7,e=2/9
   for(const side of [-1,1])quad(point(a,b,side),point(a+d,b,side),point(a+d,b+e,side),point(a,b+e,side),j===1||j===7?'#d9a057':'#f2e3ba')
  }
  for(const side of [-1,1]){
   rod(point(-1,side,0),point(1,side,0),.013,straw[1],.013,6)
   rod(point(side,-1,0),point(side,1,0),.013,straw[1],.013,6)
  }
 }
 function hammock(w,split){
  const {box,rod,quad}=w
  for(const side of [-1,1]){
   const x=side*1.094
   box(x,.079,0,.171,.123,1.393,cedar[2])
   for(const k of [-1,1]){
    box(x,.156,k*.325,.192,.069,.161,ink)
    rod([x,.171,k*.326],[side*1.407,1.06,0],.044,fir[3],.046,8)
   }
   const arm=t=>[side*(.908+.767*t),.128+1.386*t,0]
   rod(arm(0),arm(1),.084,cedar[1],.068,10)
   for(let j=0;j<5;j++)rod(arm(.846+.023*j),arm(.866+.023*j),.084,j%2?straw[0]:weave[2],.083,10)
   rod([side*1.637,1.407,0],[side*1.507,1.407,0],.034,bronze,.031)
  }
  for(const k of [-1,1])box(0,.162,k*.089,2.374,.12,.089,cedar[2])
  split('extra')
  // Bias-woven vines under tension between two spreader sticks. The
  // whole sling, ties and cushion pivot around the stationary end pins.
  const point=(x,t)=>[x,.57+.258*x*x+.108*t*t,t*(.424+.068*x*x)]
  for(let i=0;i<36;i++)for(let j=0;j<16;j++){
   const x=(i-18)*.06,t=(j-8)/8
   const c=j===0||j===15?cedar[4]:j===2||j===13?straw[1]:
    ((i+Math.abs(j-7.5))%10<5?moss[(i+j)%4]:weave[(i+j)%4])
   quad(point(x,t),point(x+.06,t),point(x+.06,t+.119),point(x,t+.119),c)
  }
  for(const side of [-1,1]){
   const x=side*1.08
   rod(point(x,-1.13),point(x,1.13),.031,cedar[1],.031,9)
   for(let j=-6;j<=6;j++){
    const grip=[side*1.547,1.407,0],knot=point(x,j/6)
    rod(knot,grip,.009,weave[(j+6)%5],.01,6)
    rod(knot,[knot[0],knot[1]+.072,knot[2]],.018,fir[3],.014,6)
   }
   for(let j=0;j<24;j++){
    const a=(j-12)*.09
    rod(point(a,side),point(a+.09,side),.014,straw[j%4],.014,6)
    if(j===0||j===23)continue
    const knot=point(a+.045,side);knot[1]-=.069
    rod(point(a,side),knot,.006,weave[0],.006,5)
    rod(knot,point(a+.09,side),.006,weave[0],.006,5)
    if(!(j%2))rod(knot,[knot[0],knot[1]-.109,knot[2]],.008,straw[1],.021,6)
   }
  }
  pillow(w,-.837,.796,0,.351,.644,-.416)
  split('hammockWeave')
 }
 function sway(w,index,offset){
  const net=w.geo['hammockWeave'+index]
  if(!net)return
  const pin=1.407,angle=-Math.asin(Math.max(-.08,Math.min(.08,offset))/(pin-.57))
  net.rotation.x=angle
  net.position.set(0,pin*(1-cos(angle)),-pin*sin(angle))
 }
 function wicker(w,type){
  const {rod,box,quad}=w,chair=type==='vineChair'
  const cane=(a,b,r=.024,c=weave[0])=>rod(a,b,r,c,r,7)
  // Alternate the raised strand of each cell to create a shallow basket weave.
  function plait(at,n,m){
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=i/n,b=j/m,side=(i+j)%2
    const u=(1-.056*side)/n,v=(1-.056*(1-side))/m
    quad(at(a,b),at(a+u,b),at(a+u,b+v),at(a,b+v),weave[(i%3+side*3)%6])
   }
  }
  if(type==='vineShelf'){
   for(const s of [-1,1]){
    const x=s*.747
    box(x,.698,-.258,.086,1.393,.089,cedar[0])
    box(x,.066,0,.128,.115,.707,fir[3])
    cane([x,.111,.287],[x,.554,-.264],.031,cedar[1])
    for(const k of [-1,1]){
     const z=.235*k
     cane([x,.264,z],[x,1.349,z],.016)
     cane([x,1.349,z],[x,1.581,-.113],.017)
     for(const y of [.285,.801,1.32]){
      for(let j=0;j<3;j++)cane([x,y+j*.022,z],[x,y+(j+1)*.022,z],.034,weave[j*2])
     }
    }
    cane([x,1.594,-.26],[x,1.594,.101],.032,cedar[0])
    cane([x,1.393,-.26],[x,1.584,-.26],.036,cedar[0])
   }
   cane([-.785,1.599,-.092],[.785,1.599,-.092],.044,fir[0])
   for(const y of [.285,.801,1.32]){
    for(let i=0;i<4;i++)box(0,y,.134*(i-1.5),1.704,.046,.125,fir[i+2])
    plait((u,v)=>[1.622*(u-.5),y+.029,.476*(v-.5)],32,7)
    for(const z of [-.25,.25])cane([-.851,y+.047,z],[.851,y+.047,z],.018)
   }
   return
  }
  const h=chair?.45:.48,x=chair?.456:1.042,z=.487
  for(const side of [-1,1]){
   for(const k of [-1,1]){
    const leg=t=>[side*(x+.038-.066*t),.019+h*t,k*(z+.026-.056*t)]
    cane(leg(0),leg(1),.044,cedar[1])
    for(const t of [.156,.22,.79,.86])cane(leg(t),leg(t+.058),.048,weave[2])
   }
   cane([-x,h-.018,z*side],[x,h-.018,z*side],.035,fir[3])
   cane([x*side,h-.018,-z],[x*side,h-.018,z],.035,cedar[4])
   for(const y of [-.124,-.086,-.054])cane([-x,h+y,z*side],[x,h+y,z*side],.017,straw[1])
   plait((u,v)=>[x*side*(.945+.055*v),h-.114+v*.107,z*(u*2-1)],12,3)
  }
  plait((u,v)=>[x*(2*u-1),h+.016*(2*v-1)**2,z*(2*v-1)],chair?17:33,17)
  if(chair){
   const at=(u,t)=>[x*(2*u-1)*(1+.065*t),h+.716*t+.043*(1-(2*u-1)**2)*t,-.378-.171*t]
   plait(at,17,13)
   for(let i=0;i<10;i++)cane(at(i/10,1),at((i+1)/10,1),.035,cedar[4])
   for(const side of [-1,1]){
    const end=(1+side)/2
    cane(at(end,0),at(end,1),.034,fir[1])
    cane([side*x,h,.393],[side*x,.721,.374],.033,fir[3])
    cane([side*x,.721,.411],at(end,.412),.042,cedar[1])
    for(let i=0;i<6;i++)cane([side*x,.722,.244-.068*i],[side*x,.722,.214-.068*i],.044,straw[i%4])
   }
  }else{
   pillow(w,-.8,.541,0,.396,.772)
   // Woven throw hanging over both ends of the foot rail.
   for(let i=0;i<11;i++){
    const c=i%4===1?straw[1]:moss[i%4],a=.414+i*.041
    box(a,h+.025,0,.041,.025,1.046,c)
    for(const side of [-1,1])box(a,h-.084,side*.52,.041,.23,.026,c)
    cane([a,h-.197,.52],[a,h-.282,.521],.008,straw[1])
   }
  }
 }
 function draw(w,p,state,cutaway=false,split=()=>{}){
  if(p.type==='sauna')sauna(w,p,state,split,cutaway)
  else if(p.type==='coldBath')coldBath(w,p,split)
  else if(p.type==='goemon')goemon(w,p,split)
  else if(p.type==='hammock')hammock(w,split)
  else if(Ironwork.has(p.type)){Ironwork.draw(w,p,state);if(p.type==='fireStove')split('extra')}
  else if(ClothCraft.has(p.type))ClothCraft.draw(w,p)
  else if(p.type==='bucket'){RainBucket.draw(w,p);split('extra')}
  else if(Layout.workshopTypes.includes(p.type))Workshop.draw(w,p.type)
  else wicker(w,p.type)
 }
 // Where uneven ground calls for supports, finish the platform like a pier.
 function plinth(w,type){
  const [,width,depth]=Layout.catalog[type]
  const n=Math.ceil(depth/.157),step=depth/n
  for(let j=0;j<n;j++)w.box(0,-.019,(j-(n-1)/2)*step,width-.009,.038,step-.004,cedar[(j*5)%6])
  for(const sign of [-1,1]){
   w.box(sign*(width/2-.091),-.084,0,.112,.104,depth-.045,cedar[3])
   w.box(0,-.078,sign*(depth/2-.044),width-.058,.086,.074,fir[0])
  }
 }
 // The river reflection pass already contains the sunlit canopy. Sample
 // that view with a rippling normal, and use reflected sky in standard mode.
 function surface(breeze,fx){
  return new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{breeze,reflection:fx.reflection,mirrorVP:fx.mirrorVP,reflecting:fx.reflecting,
    riverSky:fx.riverSky,sunAxis:fx.sunAxis,radiance:fx.radiance},
   vertexShader:`
    attribute float surfaceKind;
    varying float occupied,heated;
    varying vec2 p;
    varying vec3 world;
    void main(){
     p=position.xz;
     heated=step(1.5,surfaceKind);
     occupied=surfaceKind-2.*heated;
     world=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
   fragmentShader:`
    uniform vec2 breeze;
    uniform vec3 riverSky,sunAxis,radiance;
    uniform sampler2D reflection;
    uniform mat4 mirrorVP;
    uniform float reflecting;
    varying float occupied,heated;
    varying vec2 p;
    varying vec3 world;
    void main(){
     if(reflecting<-.5)discard;
     float t=breeze.x;
     vec2 jet=p+vec2(.57,.286);
     float d=length(jet),r=length(p);
     vec2 wave=.023*vec2(sin(21.*p.x+2.7*t),cos(17.*p.y+3.1*t));
     wave+=(1.-heated)*.117*jet/max(d,.01)*cos(59.*d-7.2*t)*exp(-3.*d);
     wave+=occupied*.071*p/max(.01,r)*sin(20.*r-4.3*t);
     vec3 n=normalize(vec3(wave.x,1.,wave.y));
     vec3 ray=reflect(normalize(world-cameraPosition),n);
     float reflectance=.35+.5*pow(1.-clamp(ray.y,0.,1.),3.);
     vec3 sky=riverSky;
     if(reflecting>.5){
      vec4 projected=mirrorVP*vec4(world,1.);
      vec2 uv=projected.xy/projected.w*.5+.5+wave*.21;
      vec2 border=min(uv,1.-uv);
      sky=mix(sky,texture2D(reflection,clamp(uv,.002,.998)).rgb,
          smoothstep(.001,.08,min(border.x,border.y)));
     }
     float daylight=max(.1,riverSky.g);
     vec3 deep=vec3(.012,.213,.181)*daylight*(1.-.58*smoothstep(.57,.85,r));
     deep+=heated*vec3(.103,.058,.002)*(.41+daylight);
     vec3 c=mix(deep,sky,reflectance)+radiance*pow(max(0.,dot(ray,sunAxis)),181.);
     float ring=1.-smoothstep(.02,.084,d);
     ring+=smoothstep(.9,1.,sin(56.*d-7.2*t))*exp(-3.3*d);
     ring=ring*(1.-heated)+occupied*.34*smoothstep(.916,1.,sin(24.*r-4.3*t));
     gl_FragColor=vec4(c+.57*ring*daylight,.83+.16*ring);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
  })
 }
 function open(w,index,active,first=false){
  const part=w.geo['extra'+index]
  if(!part)return
  const water=w.geo['bathWater'+index]
  if(water){
   const attr=water.geometry.attributes.surfaceKind
   const flame=w.geo['goemonFire'+index],value=(flame?2:0)+Number(active)
   if(flame)flame.visible=active
   if(attr.array[0]!==value){attr.array.fill(value);attr.needsUpdate=true}
   return
  }
  const shell=w.geo['saunaShell'+index]
  if(!shell)return
  const group=part.parent,door=w.geo['saunaDoor'+index],rear=w.geo['saunaBack'+index]
  const exterior=!active||first,back=exterior||group.worldToLocal(w.cam.position.clone()).z>0
  if(shell.visible!==exterior||door.visible===active||rear.visible!==back)w.renderer.shadowMap.needsUpdate=true
  shell.visible=exterior;door.visible=!active;rear.visible=back
  let light=group.userData.stove
  if(active&&!light){
   light=group.userData.stove=new THREE.PointLight(0xffa750,4.6,4.8,1.51)
   light.position.set(-.516,1.462,.43)
   group.add(light)
  }
  if(light)light.visible=active
 }
 return {draw,surface,open,sway,plinth}
})()
