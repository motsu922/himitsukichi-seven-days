'use strict'
// Ways to unwind. A stay is not one fixed animation: it is put together from
// the place, a posture, something to do, a drink and today's weather, and it
// drifts from one to the next for as long as the camper stays. What stands
// nearby (nearby.js, combos.js) decides most of it.
//
// A pose is a "rig": plain numbers that can be blended, so any posture can
// flow into any other. Hands are given in the torso's own frame [x, up from
// the hips, forward], feet in the camper's frame from the ground up.
// +x is the camper's left.
const Lounge=(()=>{
 const {min,max,sin,cos,abs,atan2,hypot,PI,round,floor}=Math
 const clamp=(x,a=0,b=1)=>max(a,min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)}
 const mix=(a,b,k)=>a+(b-a)*k,turnTo=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k
 const pulse=(u,a,b,r=.7)=>ease((u-a)/r)*ease((b-u)/r)
 function dice(seed){
  let n=seed>>>0||1
  return ()=>{n=n+0x6D2B79F5>>>0;let x=Math.imul(n^n>>>15,1|n);x=x+Math.imul(x^x>>>7,61|x)^x;return ((x^x>>>14)>>>0)/4294967296}
 }

 // --- where the camper can settle -------------------------------------
 const lounger={RFsofa:.54,RFegg:.57,RFthrone:.55,RFrocker:.47,RFswing:.55,massager:.52}
 const tops={fire:.3,RFstove:.92,light:1.35,radio:.3,boombox:.3,turntable:.24,logs:.6,chest:.68,RFtrunk:.62,RFchess:.72,RFshogi:.34,RFglobe:.95,RFbookcase:1.1,RFdesk:.78,plant:.62,RFbonsai:.85,
  RFeasel:1.1,RFfountain:.72,RFcart:.8,RFtea:.36,RFwine:.9,tank:1,stump:.42,farm:.25,footBath:.24,phone:.2,camera:.2,clock:.2,RFterrarium:.75,RFchimes:1.4,RFtelescope:1.2,RFsailboat:.9,herbRail:1.3,clothesLine:1.4,jarShelf:1.2,coffeeMaker:.36,kettle:.28,fan:.7,bench:.4925,wall:1.6}
 function shape(p){
  if(!p.blocks)return {height:Game.furnitureHeight[p.type]||lounger[p.type]||tops[p.type]||.87}
  // A player-built chair may have a full-height back. Find a low, exposed
  // support near the front edge, taking the original blocks into account.
  const {cx,cz,size}=Layout.bounds(p.blocks)
  const blocks=p.blocks.map(b=>{
   const [a,h,d]=Stones.size(b)
   return {x:(b[0]+(a-1)/2-cx)/4,z:(b[2]+(d-1)/2-cz)/4,y:(b[1]+h)/4,w:a/8,d:d/8}
  })
  const top=(x,z)=>blocks.reduce((height,b)=>abs(x-b.x)<=b.w&&abs(z-b.z)<=b.d?max(height,b.y):height,0)
  const height=top(0,size[1]/2-.08)||max(...blocks.map(b=>b.y))
  if(p.role!=='chair')return {height}
  for(const x of [0,-.125,.125,-.25,.25]){
   const z=size[1]/2-min(size[1]/2,.18),y=top(x,z)
   if(y<.2||y>.76)continue
   if(blocks.some(b=>b.y>y&&abs(b.x-x)<b.w+.166&&b.z+b.d>z-.14))continue
   return {height:y,x,back:blocks.some(b=>b.y>y+.25&&b.z<z-.1)}
  }
  return null
 }
 const isSeat=p=>p.type==='custom'?p.role==='chair':Nearby.is(p,'seat')
 // The sitting place on a piece: camper's root position, how far to bend.
 function seat(s,plan,p,floorAt){
  const form=shape(p)
  if(!form)return null
  const size=Layout.dimensions({...p,r:0}),r=p.r||0
  const inset={lodgeSettle:.34,lakeChair:.4,astroChair:.42,stool:.25,campChair:.24,armchair:.27,RFsofa:.23,RFrocker:.42,RFthrone:.24,RFegg:.4,vineChair:.36,massager:.3,canopyBench:.3,RFswing:.6}[p.type]||.19
  const [nx,nz]=Layout.rotate(0,1,r),[sx,sz]=Layout.rotate(form.x||0,size[1]/2-min(inset,size[1]/2),r)
  const lift=Layout.options.includes(p.type)&&plan.some(q=>q.type==='deck'&&Layout.overlap(q,p))?.035:0
  const surface=Layout.support(s.site,plan,p)+lift+form.height
  const x=p.x+sx,z=p.z+sz,y=floorAt(x+.42*nx,z+.42*nz),drop=.909-(surface+.106-y)
  if(drop<.02||drop>.71)return null
  const low=max(0,(drop-.447)/.786),bend=min(1,drop/.447),shift=.15*bend+.175*low
  return {kind:'chair',piece:p,x:x+nx*shift,z:z+nz*shift,y,yaw:atan2(nx,nz),bend,low,surface,
   back:Nearby.is(p,'back')||!!form.back,soft:Nearby.is(p,'soft'),wide:Nearby.is(p,'wide')||size[0]>=1.45,roomy:Nearby.is(p,'roomy')||size[0]>=1.2&&size[1]>=.7,
   arms:Nearby.is(p,'arms'),rocking:Nearby.is(p,'rocking'),swing:Nearby.is(p,'swing'),span:size[0]}
 }
 function bed(s,plan,p){
  const size=Layout.dimensions({...p,r:0}),along=size[0]>size[1],hang=Nearby.is(p,'hammock')
  const base=Layout.support(s.site,plan,p),height=hang?(p.type==='hammock'?.69:.5):({astroBed:.48,vineBed:.48,RFcanopy:.64,bed:.22}[p.type]||shape(p)?.height||.45)
  return {kind:hang?'hammock':'bed',piece:p,x:p.x,z:p.z,y:base+height,yaw:-(p.r||0)*PI/2+(along?PI/2:PI),bend:0,low:0,surface:base+height,base}
 }
 const spotOf=(x,z,y,yaw)=>({kind:'ground',x,z,y,yaw,bend:0,low:1,surface:y})

 // Describe the surroundings from where the camper sits.
 function survey(s,place,plan){
  const anchor=place.piece||{x:place.x,z:place.z}
  const near=Nearby.around(s,anchor,plan),c=cos(place.yaw),k=sin(place.yaw)
  const local=n=>{
   const p=n.p,[w,d]=Layout.dimensions(p),dx=p.x-place.x,dz=p.z-place.z
   // Quarter turns only: half extents along the camper's own axes.
   const side=abs(k)>.7,hw=(side?d:w)/2,hd=(side?w:d)/2
   const x=dx*c-dz*k,z=dx*k+dz*c
   return {...n,x,z,hw,hd,top:Layout.support(s.site,plan,p)+(shape(p)?.height||.5)-place.y}
  }
  const items=near.map(local),solid=items.filter(n=>!n.over&&!n.deck&&!n.inside)
  // How far the legs can go, and how much room there is behind and beside.
  const clear=(test,edge)=>min(3,...solid.filter(test).map(edge))
  const front=clear(n=>abs(n.x)<n.hw+.17&&n.z+n.hd>.25&&!Nearby.is(n.p,'table'),n=>max(0,n.z-n.hd))
  const back=clear(n=>abs(n.x)<n.hw+.3&&n.z<0,n=>max(0,-n.z-n.hd))
  if(place.tight)return {items,front:min(front,.72),back:min(back,.6),cover:true}
  return {items,front,back,cover:items.some(n=>n.over)||!!place.piece&&Nearby.is(place.piece,'shade')}
 }
 const at=(items,tag,test)=>items.find(n=>Nearby.is(n.p,tag)&&(!test||test(n)))

 // --- postures ----------------------------------------------------------
 // Each returns a rig. H is the hip height, B how far back the hips sit.
 const hips=(bend,low)=>[.909-.447*bend-.786*low,-.15*bend-.175*low]
 function rig(place,over={}){
  const bend=place.bend,low=place.low,[H,B]=hips(bend,low)
  return {bend,low,lie:0,dx:0,dy:0,dz:0,yaw:0,lean:.05,slant:0,swivel:0,look:0,focus:.04,cock:0,eyes:0,mouth:0,bliss:0,
   rh:[-.13,.11,.29],lh:[.13,.11,.29],re:[-.55,-.66,-1],le:[.55,-.66,-1],
   rf:[-.11,.118,.31,0],lf:[.11,.118,.31,0],rk:[-.19,.2,1],lk:[.19,.2,1],H,B,...over}
 }
 const chairs={
  flat:{w:1,ok:()=>true,make:(p,c)=>{const z=c.front<.6?.14:.31;return rig(p,{rf:[-.11,.118,z-.03,0],lf:[.11,.118,z+.02,0]})}},
  out:{w:1.3,ok:(p,c)=>c.front>.95,make:p=>rig(p,{lean:p.back?-.12:.02,rf:[-.12,.1,.53,-.5],lf:[.1,.1,.57,-.55],rk:[-.1,1,.4],lk:[.1,1,.4]})},
  ankles:{w:1.2,ok:(p,c)=>c.front>.95,make:p=>rig(p,{lean:p.back?-.14:0,rf:[.05,.165,.52,-.55],lf:[-.02,.1,.55,-.5],rk:[-.25,1,.4],lk:[.25,1,.4]})},
  crossed:{w:1.2,ok:(p,c)=>c.front>.55,make:p=>rig(p,{lean:p.back?-.08:.03,lf:[.11,.118,.27,0],rf:[.1,p.H?0:hips(p.bend,p.low)[0]+.07,.2,-.35],rk:[-1,.25,.35],lh:[.1,.13,.27],rh:[-.2,.12,.24]})},
  hunch:{w:.8,ok:(p,c)=>c.front>.7,make:p=>rig(p,{lean:.52,focus:-.2,rf:[-.17,.118,.26,0],lf:[.17,.118,.3,0],rh:[-.035,.02,.44],lh:[.035,.03,.45],re:[-1,-.7,-.2],le:[1,-.7,-.2]})},
  recline:{w:1.3,ok:(p,c)=>p.back&&c.front>.95,make:p=>rig(p,{lean:-.3,focus:.14,rf:[-.13,.1,.55,-.6],lf:[.13,.1,.52,-.55],rk:[-.2,1,.3],lk:[.2,1,.3],rh:[-.11,.72,-.07],lh:[.11,.72,-.07],re:[-1,.35,.15],le:[1,.35,.15]})},
  tailor:{w:1.2,ok:p=>p.roomy||p.wide&&p.soft,make:p=>{const y=hips(p.bend,p.low)[0]-.045;return rig(p,{dz:-.17,rf:[.1,y,.1,.2],lf:[-.12,y+.03,.17,.2],rk:[-1,.3,.35],lk:[1,.3,.35],rh:[-.24,.09,.2],lh:[.24,.09,.2]})}},
  sprawl:{w:.9,ok:p=>p.wide,make:p=>rig(p,{lean:-.18,rf:[-.24,.1,.45,-.3],lf:[.2,.1,.5,-.4],rk:[-.7,.7,.4],lk:[.7,.7,.4],rh:[-.6,.42,-.1],lh:[.6,.42,-.1],re:[-.3,-1,-.2],le:[.3,-1,-.2]})},
  table:{w:0,ok:(p,c)=>!!c.table,make:(p,c)=>rig(p,{lean:.2,focus:.12,rf:[-.1,.118,.22,0],lf:[.1,.118,.26,0],...desk(p,c)})},
  feetup:{w:0,ok:(p,c)=>!!c.rest,make:(p,c)=>{const n=c.rest,z=clamp(.56,n.z-n.hd+.07,n.z+n.hd-.05),x=clamp(0,n.x-n.hw+.1,n.x+n.hw-.1),y=n.top+.07
   return rig(p,{lean:p.back?-.2:-.04,focus:.1,lf:[x-.03,y,z,-1.2],rf:[x+.05,y+.1,z+.02,-1.25],rk:[-.2,1,0],lk:[.2,1,0]})}},
  onefoot:{w:0,ok:(p,c)=>!!c.rest,make:(p,c)=>{const n=c.rest,z=clamp(.5,n.z-n.hd+.08,n.z+n.hd-.05),m=n.x>=0?1:-1,x=clamp(m*.1,n.x-n.hw+.09,n.x+n.hw-.09),y=n.top+.115
   const up=[x,y,z,-.1],down=[-m*.12,.118,.2,0]
   return rig(p,{lean:.1,rf:m<0?up:down,lf:m>0?up:down,rk:[-.3,1,.5],lk:[.3,1,.5],[m>0?'lh':'rh']:[m*.12,.3,.36]})}},
  dip:{w:0,ok:(p,c)=>!!c.bath,make:(p,c)=>{const n=c.bath,z=clamp(.4,n.z-n.hd+.1,n.z+n.hd-.1),x=clamp(0,n.x-.12,n.x+.12);return rig(p,{lean:.12,focus:.25,rf:[x-.08,.16,z,0],lf:[x+.08,.16,z,0]})}},
  along:{w:.5,ok:p=>p.wide&&p.span>=1.45,make:p=>lying(p,{yaw:p.flip?-PI/2:PI/2,dx:0,dy:p.surface-p.y-.03,dz:-.2})}
 }
 function desk(p,c){
  const n=c.table,[H,B]=hips(p.bend,p.low),y=n.top+.045-H,z=clamp(n.z-n.hd+.13,.2,.56)-B
  return {rh:[-.17,y,z],lh:[.17,y,z+.02],re:[-1,-.4,-.3],le:[1,-.4,-.3]}
 }
 const lying=(p,over={})=>({...rig(p),bend:0,low:0,H:.137,B:-.015,lie:1,lean:-1.55,focus:.14,eyes:0,
  rf:[-.12,.1,.78,-1.3],lf:[.12,.1,.775,-1.3],rk:[-.15,.3,.2],lk:[.15,.3,.2],
  rh:[-.13,.2,.13],lh:[.13,.17,.14],re:[-1,.1,.1],le:[1,.1,.1],...over})
 const behind={rh:[-.1,.69,-.045],lh:[.1,.69,-.045],re:[-1,.1,-.3],le:[1,.1,-.3]}
 const grounds={
  tailor:{w:1.2,ok:()=>true,make:p=>rig(p,{lean:.09,rf:[.11,.075,.05,.3],lf:[-.12,.085,.13,.3],rk:[-1,.45,.3],lk:[1,.45,.3],rh:[-.25,.1,.24],lh:[.25,.1,.24]})},
  hug:{w:1.1,ok:()=>true,make:p=>rig(p,{lean:.2,rf:[-.075,.118,.17,0],lf:[.075,.118,.18,0],rk:[-.1,1,.1],lk:[.1,1,.1],rh:[-.03,.13,.41],lh:[.04,.15,.42],re:[-1,-.3,0],le:[1,-.3,0]})},
  lean:{w:1.1,ok:(p,c)=>c.front>.8&&c.back>.75,make:p=>rig(p,{lean:-.4,focus:.2,rf:[-.1,.1,.58,-1.1],lf:[.09,.1,.6,-1.15],rk:[-.15,1,0],lk:[.15,1,0],rh:[-.26,.1,-.4],lh:[.26,.1,-.4],re:[-.6,.1,-1],le:[.6,.1,-1]})},
  knee:{w:1.2,ok:(p,c)=>c.front>.8,make:p=>rig(p,{lean:.02,lf:[.1,.118,.17,0],lk:[.15,1,.1],rf:[-.12,.1,.57,-1.1],rk:[-.2,1,0],lh:[.13,.4,.36],le:[1,-.4,-.3],rh:[-.3,-.04,-.16],re:[-.7,0,-1]})},
  lieleg:{w:.9,ok:(p,c)=>c.front>1&&c.back>.95,make:p=>lying(p,{...behind,rf:[-.1,.118,.36,0],rk:[-.1,1,.2]})},
  flatout:{w:.6,ok:(p,c)=>c.front>1&&c.back>.95,make:p=>lying(p,{rh:[-.6,.42,0],lh:[.6,.45,0],rf:[-.2,.1,.74,-1],lf:[.2,.1,.75,-1]})},
  gback:{w:0,ok:(p,c)=>c.back<.55,make:p=>rig(p,{lean:-.16,rf:[-.1,.1,.6,-1.1],lf:[.05,.17,.58,-1.15],rk:[-.15,1,0],lk:[.15,1,0]})}
 }
 const beds={
  behind:{w:1.3,ok:()=>true,make:p=>lying(p,behind)},
  calm:{w:1,ok:()=>true,make:p=>lying(p)},
  leg:{w:1.1,ok:()=>true,make:p=>lying(p,{...behind,lh:[.15,.15,.13],rf:[-.1,.118,.38,0],rk:[-.1,1,.2]})},
  crossup:{w:.9,ok:()=>true,make:p=>lying(p,{...behind,lf:[.09,.118,.34,0],lk:[.05,1,.1],rf:[.12,.46,.33,-.5],rk:[-1,.6,.2]})},
  drop:{w:.7,ok:p=>p.kind==='hammock',make:p=>lying(p,{lf:[.36,-.12,.48,-.3],lk:[1,.4,.1],lh:[.1,.7,-.04],le:[1,.1,-.3]})}
 }
 // On the feet: at a kitchen, a sink or a workbench.
 const foot=(p,over)=>rig(p,{lean:.03,focus:.1,rf:[-.1,.118,-.02,0],lf:[.1,.118,.05,0],rk:[-.1,0,1],lk:[.1,0,1],rh:[-.22,-.1,.12],lh:[.22,-.1,.12],...over})
 const stands={
  still:{w:1,ok:()=>true,make:p=>foot(p)},
  hip:{w:1,ok:()=>true,make:p=>foot(p,{lh:[.2,.12,.03],le:[1,0,-.5],slant:.05,cock:-.04,rf:[-.15,.118,.08,0]})},
  hips:{w:.8,ok:()=>true,make:p=>foot(p,{lh:[.2,.12,.03],rh:[-.2,.12,.03],le:[1,0,-.5],re:[-1,0,-.5],lean:-.03})}
 }
 const standOf=(x,z,y,yaw)=>({kind:'stand',x,z,y,yaw,bend:0,low:0,surface:y})
 const posturesOf=p=>p.kind==='chair'?chairs:p.kind==='ground'?grounds:p.kind==='stand'?stands:beds

 // --- things to do --------------------------------------------------------
 // run(r,c): r is the posture's rig to change, c the moment:
 // u seconds into it, D its length, t the clock, item(tag) a nearby piece.
 // post lists the postures it needs. hands: which hands it keeps busy.
 const hand=(r,m,v,e)=>{r[m<0?'rh':'lh']=[m*v[0],v[1],v[2]];if(e)r[m<0?'re':'le']=[m*e[0],e[1],e[2]]}
 const hold=(c,name,m,o={})=>c.props.push({name,hand:m,...o})
 const setdown=(c,name,p,o={})=>c.props.push({name,at:p,...o})
 function face(r,n,k=1,rise=.25){
  if(!n)return
  const a=clamp(atan2(n.x,max(.05,n.z)),-1.5,1.5),d=max(.4,hypot(n.x,n.z))
  r.look+=clamp(a*.72,-.95,.95)*k;r.swivel+=clamp(a*.24,-.3,.3)*k
  r.focus+=k*(clamp(atan2(r.H+.66-(n.top??.5)-rise*0,d)*.62,-.5,.6)-r.focus)
 }
 // The closest point of a piece within an arm's length, as a hand target in
 // the torso frame, and the hand on that side.
 function touch(r,n,lift=.05){
  const m=n.x>=0?1:-1,x=clamp(m*.3,n.x-n.hw+.05,n.x+n.hw-.05),z=clamp(.25,n.z-n.hd+.06,n.z+n.hd-.06)
  return {m,v:[abs(x)<.05?.05:m*x,n.top+lift-r.H,z-r.B]}
 }
 // Lift to the mouth: k 0 at rest, 1 drinking.
 function drinkTo(r,m,k,rest=[.13,.2,.31]){hand(r,m,[mix(rest[0],.045,k),mix(rest[1],.585,k),mix(rest[2],.225,k)]);r.focus-=.2*k}
 const sips=(u,D)=>max(pulse(u,1.3,3.4,.8),pulse(u,D-3.6,D-1.3,.8))
 const cupName=c=>c.drink.vessel
 const acts={
  // plain rests
  gaze:{w:1.6,run(r,c){r.look+=.5*sin(c.t*.42+c.ph);r.focus-=.06+.05*sin(c.t*.3)}},
  breathe:{w:.9,run(r,c){const b=.5-.5*cos(c.t*1.25);r.lean-=.07*b;r.focus-=.2*b;r.eyes=max(r.eyes,.95*pulse(c.u,1,c.D-1,1));r.mouth=.12*b}},
  sip:{w:1.7,run(r,c){const k=sips(c.u,c.D);drinkTo(r,c.m,k);hold(c,cupName(c),c.m,{tip:k});r.look+=.25*sin(c.t*.5+c.ph)*(1-k)}},
  holdcup:{w:1.2,run(r,c){const k=.8*sips(c.u,c.D);for(const m of [-1,1])hand(r,m,[mix(.075,.055,k),mix(.29,.57,k),mix(.27,.225,k)],[.9,-.8,-.2]);r.lean+=.06;r.focus+=.1-.25*k;hold(c,cupName(c),-1,{tip:k*.8,steam:c.drink.hot?1:0,mid:1})}},
  yawn:{w:.6,run(r,c){const k=pulse(c.u,1,4.4,.9);hand(r,-1,mixv([.13,.11,.29],[.04,.66,.2],k));r.mouth=.9*pulse(c.u,1.6,4,.7);r.eyes=.9*k;r.focus-=.25*k;const s=pulse(c.u,5,c.D-.6,.8);stretchUp(r,s)}},
  stretch:{w:.8,run(r,c){stretchUp(r,pulse(c.u,.8,c.D-1.6,1.1));r.slant=.13*sin(c.t*1.1)*pulse(c.u,1.6,c.D-2,.8)}},
  nod:{w:.7,run(r,c){const f=c.u/c.D,sink=ease(f*2.2),jerk=pulse(c.u,c.D*.62,c.D*.62+.9,.18);r.eyes=.98*sink*(1-jerk);r.focus+=(.34+.05*sin(c.t*1.2))*sink*(1-jerk);r.lean+=(.06+.02*sin(c.t*1.2))*sink;r.cock+=.2*sink*(1-jerk);r.look*=1-sink}},
  neck:{w:.6,run(r,c){r.cock+=.34*sin(c.u*1.5);r.focus+=.2*cos(c.u*1.5);r.eyes=.7;hand(r,1,[.09,.6,-.03],[1,.1,-.1])}},
  chinup:{w:.9,run(r,c){const m=c.m;r.lean+=.2;hand(r,m,[.06,.545,.155],[.6,-1,.5]);r.cock+=m*.12;r.look+=.3*sin(c.t*.35+c.ph)}},
  // today's sky and weather
  clouds:{w:0,run(r,c){r.focus-=.5;r.lean-=.05;const k=pulse(c.u,2,c.D-2);hand(r,-1,mixv(vec(r.rh,-1),[.08+.12*sin(c.t*.8),.92,.36],k));r.look+=.3*sin(c.t*.8)*k}},
  stars:{w:0,run(r,c){r.focus-=.52;r.lean-=.06;const k=pulse(c.u,1.2,c.D-1.5),a=c.t*.9;hand(r,-1,mixv(vec(r.rh,-1),[.12+.13*sin(a),.93+.07*cos(a*1.7),.34],k));r.look+=.25*sin(a)*k}},
  shade:{w:0,run(r,c){hand(r,c.m,[.07,.76,.17],[1,-.1,.2]);r.focus-=.12;r.look+=.55*sin(c.t*.4+c.ph)}},
  sunset:{w:0,run(r,c){r.lean-=.04;r.cock+=.1*sin(c.t*.3);r.bliss=.8;r.eyes=.25;r.focus-=.1}},
  listen:{w:0,run(r,c){const n=c.item('chimes'),m=n?n.x>=0?1:-1:c.m;hand(r,m,[.13,.7,.05],[1,-.1,-.1]);r.cock-=m*.2;r.look+=m*.35;r.eyes=.92*pulse(c.u,1.5,c.D-1.5,1);r.bliss=.5}},
  catchrain:{w:0,run(r,c){const m=c.m,k=pulse(c.u,.6,c.D-1);hand(r,m,mixv(vec(m<0?r.rh:r.lh,m),[.42,.42+.02*sin(c.t*3),.45],k),[.5,-1,0]);r.look+=m*.45*k;r.slant-=m*.06*k;c.props.push({name:'splash',hand:m,k});r.focus+=.1}},
  catchsnow:{w:0,run(r,c){const m=c.m,k=pulse(c.u,.6,c.D-1);hand(r,m,mixv(vec(m<0?r.rh:r.lh,m),[.13,.42,.42],k));hold(c,'flake',m,{k});r.focus+=.18*k}},
  petal:{w:0,run(r,c){const m=c.m,k=pulse(c.u,.6,c.D-1);hand(r,m,mixv(vec(m<0?r.rh:r.lh,m),[.12,.4,.4],k));c.props.push({name:'petal',hand:m,fall:1-ease(c.u/2.6),k:1});r.focus+=.34*ease(c.u/2.6)-.25*(1-ease(c.u/2));r.bliss=.6*k}},
  leaf:{w:0,run(r,c){const m=c.m;hand(r,m,[.09,.44,.33]);hand(r,-m,[.12,.12,.28]);hold(c,'leaf',m,{spin:c.t*3.2});r.focus+=.2;r.cock+=.1*sin(c.t*.8)}},
  rub:{w:0,run(r,c){const a=.05*sin(c.t*7);hand(r,-1,[-.1,.33+a,.2],[1,-.6,.1]);hand(r,1,[-.1,.38-a,.23],[1,-.6,.1]);r.lean+=.12;r.focus+=.1;r.slant=.01*sin(c.t*14)}},
  blow:{w:0,run(r,c){const k=pulse(c.u,.8,c.D-.8),b=.5+.5*sin(c.t*2);for(const m of [-1,1])hand(r,m,mixv(vec(m<0?r.rh:r.lh,m),[.035,.56,.24],k),[1,-.8,0]);r.mouth=.35*b*k;r.focus+=.06;c.props.push({name:'steam',at:'mouth',k:k*b})}},
  cocoon:{w:0,post:['tailor','flat'],blanket:1,run(r,c){for(const m of [-1,1])hand(r,m,[.05,.34,.22],[1,-.6,.1]);r.lean+=.08;r.cock+=.1;r.eyes=.5+.4*sin(c.t*.5);r.bliss=.7}},
  fanface:{w:0,run(r,c){const n=c.item('breeze');if(n){face(r,n);r.eyes=.6;r.mouth=.5*pulse(c.u,2.5,5.5);r.focus-=.08;r.lean+=.08}else{hand(r,c.m,[.2,.52+.02*sin(c.t*9),.27],[.8,-.9,.1]);hold(c,'fan',c.m,{wag:.42*sin(c.t*9)});r.focus-=.1;r.eyes=.35}}},
  wipe:{w:0,run(r,c){const k=pulse(c.u,1,4.5);hand(r,-1,mixv([.13,.11,.29],[.09*cos(c.t*2),.77,.13],k),[1,.1,.1]);r.focus-=.1*k;r.mouth=.25*(1-k)}},
  hathold:{w:0,run(r,c){hand(r,c.m,[.07,.86,.04],[1,.2,.1]);r.focus+=.12;r.cock+=.08*sin(c.t*2.2);r.slant+=.03*sin(c.t*1.7)}},
  // feet
  feetup:{w:0,post:['feetup'],run(r,c){c.side.run(r,c);const w=.05*sin(c.t*1.4);r.rf[3]+=w*2;r.lf[3]-=w}},
  onefoot:{w:0,post:['onefoot'],run(r,c){const m=c.rest&&c.rest.x<0?-1:1,f=m<0?r.rf:r.lf,k=m<0?r.rk:r.lk;k[0]+=.35*sin(c.t*1.2);f[3]+=.12*sin(c.t*2.4);r.look+=.3*sin(c.t*.4)}},
  toes:{w:0,post:['feetup'],run(r,c){r.rf[3]+=.3*sin(c.t*2.6);r.lf[3]+=.3*sin(c.t*2.6+1.4);r.rf[0]-=.07;r.rf[1]-=.1;r.lf[0]+=.05;face(r,c.item('fire'),.7);for(const m of [-1,1])hand(r,m,[.12,.12,.26])}},
  airfeet:{w:0,post:['feetup'],run(r,c){r.rf[0]-=.13;r.rf[1]-=.09;r.lf[0]+=.11;r.rf[3]+=.2*sin(c.t*4);r.lf[3]+=.2*sin(c.t*4+2);face(r,c.item('breeze'),.6);r.bliss=.7;r.eyes=.5;hand(r,-1,[.1,.7,-.06],[1,.3,.1]);hand(r,1,[.1,.7,-.06],[1,.3,.1])}},
  dip:{w:0,post:['dip'],run(r,c){r.rf[1]+=.05*max(0,sin(c.t*3));r.lf[1]+=.05*max(0,sin(c.t*3+PI));c.props.push({name:'steam',at:[.0,.3,.42],k:.8});r.bliss=.6;c.side.run(r,c)}},
  almost:{w:0,run(r,c){
   // Not quite within reach: stretch a foot or a hand to it, then give up.
   const n=c.miss;if(!n)return
   const m=n.x>=0?1:-1,k=pulse(c.u,1,c.D*.62,1),foot=n.z>.45&&abs(n.x)<n.hw+.35&&!r.lie
   face(r,n,.8)
   if(foot){const f=m<0?r.rf:r.lf,to=[clamp(n.x,-.25,.25),clamp(n.top+.1,.14,.5),.62,-.5];(m<0?r.rf=mixv(f,to,k):r.lf=mixv(f,to,k));const g=m<0?r.rf:r.lf;g[3]+=.35*sin(c.t*5)*k;r.lean-=.12*k}
   else{hand(r,m,mixv(vec(m<0?r.rh:r.lh,m),[abs(n.x)>.2?.62:.12,.3,abs(n.x)>.2?.2:.58],k));r.slant-=m*.2*k;r.lean+=(abs(n.x)>.2?0:.25)*k}
   const sigh=ease((c.u-c.D*.66)/.8);r.focus+=.22*sigh;r.cock+=.14*sigh*sin(c.u)
  }},
  // cups and things on tables
  setcup:{w:0,run(r,c){
   const n=c.ledge||c.table;if(!n)return acts.sip.run(r,c)
   const p=touch(r,n,.03),m=p.m,away=pulse(c.u,2.3,c.D-2.6,.6),drink=max(pulse(c.u,.3,1.9,.55),pulse(c.u,c.D-2,c.D-.3,.55))
   const held=away<.55,rest=vec(m<0?r.rh:r.lh,m)
   // Down onto the top, let go, sit a while, take it up again.
   const v=p.v.slice();v[0]=abs(v[0]);const go=ease((c.u-1.8)/.55)*ease((c.D-2-c.u)/.55),off=pulse(c.u,2.9,c.D-3.2,.55)
   hand(r,m,mixv(mixv([.14,.22,.31],v,go),rest,off));if(drink>.01)hand(r,m,mixv(vec(m<0?r.rh:r.lh,m),[.045,.585,.225],drink))
   r.slant-=m*.1*go*(1-off);r.look+=m*.5*go*(1-off)+.4*sin(c.t*.4+c.ph)*off;r.focus-=.2*drink
   if(go>.96&&off>.02||off>.02)setdown(c,cupName(c),[m*v[0],n.top+.005,v[2]+r.B])
   else hold(c,cupName(c),m,{tip:drink})
  }},
  chin:{w:0,post:['table'],run(r,c){const y=c.table.top+.02-r.H;hand(r,-1,[.055,.55,.13],[.5,-1,.6]);hand(r,1,[.14,y,.42],[1,-.4,-.2]);r.lean=.3;r.cock-=.16;r.look+=.4*sin(c.t*.33+c.ph);r.eyes=.2}},
  sniffcup:{w:0,run(r,c){const k=pulse(c.u,.8,c.D-3),d=pulse(c.u,c.D-2.6,c.D-.5,.6);drinkTo(r,c.m,max(.82*k,d));r.focus+=.2*k;r.eyes=.95*k;r.lean+=.05*sin(c.t*2)*k;hold(c,cupName(c),c.m,{tip:d,steam:1})}},
  rainsip:{w:0,run(r,c){acts.holdcup.run(r,c);r.look+=c.m*.45*pulse(c.u,1.5,c.D-1.5);r.cock-=c.m*.16;r.eyes=.85*pulse(c.u,3.2,c.D-2,1)}},
  bowl:{w:0,run(r,c){const k=pulse(c.u,c.D*.45,c.D-1),spin=c.t*1.5*(1-k);for(const m of [-1,1])hand(r,m,[.075+.01*sin(c.t*3)*m,mix(.32,.56,k),mix(.3,.22,k)],[1,-.7,-.1]);r.focus+=.24-.3*k;hold(c,'bowl',-1,{mid:1,spin,tip:k*.8,steam:1})}},
  swirl:{w:0,run(r,c){const d=pulse(c.u,c.D-3.2,c.D-1,.7);hand(r,c.m,[mix(.1+.02*cos(c.t*4.5),.05,d),mix(.52,.6,d),mix(.33+.02*sin(c.t*4.5),.23,d)]);r.focus-=.03+.1*d;r.look-=c.m*.15;r.cock+=.08;hold(c,'glass',c.m,{tip:d*.8,sway:.18*(1-d)*sin(c.t*4.5)})}},
  iced:{w:0,run(r,c){const a=pulse(c.u,.6,3.6),d=pulse(c.u,4,c.D-1.2);hand(r,c.m,[mix(mix(.14,.125,a),.045,d),mix(mix(.2,.62,a),.6,d),mix(mix(.31,.1,a),.23,d)],[1,-.4,.1]);r.cock+=c.m*.16*a;r.eyes=.8*a;r.bliss=a;r.focus-=.3*d;r.mouth=.5*pulse(c.u,c.D-1.2,c.D-.2,.3);hold(c,'iceglass',c.m,{tip:d})}},
  icecone:{w:0,run(r,c){const bite=.5-.5*cos(c.u*2.6),ache=pulse(c.u,c.D-3.6,c.D-.6,.4),k=bite*(1-ache);hand(r,1,[.07,.3,.29]);hand(r,-1,mixv([.05,mix(.38,.6,k),mix(.29,.215,k)],[.09,.76,.12],ache),[1,-.3,.1]);r.eyes=.98*ache;r.cock+=.14*sin(c.t*9)*ache;r.mouth=.4*k;r.focus+=.2-.2*k;hold(c,'cone',1);if(ache<.4)hold(c,'spoon',-1)}},
  snackbite:{w:0,run(r,c){nibble(r,c,'nut')}},
  popcorn:{w:0,run(r,c){const n=c.item('screen');face(r,n,1);const q=c.ledge;const p=q?touch(r,q,.06):{m:c.m,v:[.2,.14,.3]};const a=.5-.5*cos(c.u*1.9),v=[abs(p.v[0]),p.v[1],p.v[2]];hand(r,p.m,mixv(v,[.04,.6,.21],a));if(q)setdown(c,'snackbowl',[p.m*abs(v[0]),q.top,v[2]+r.B]);if(a>.35&&a<.93)hold(c,'nut',p.m);r.mouth=.3*pulse(a,.8,1.1,.1)}},
  toast:{w:0,run(r,c){const n=c.item('fire')||c.item('partner'),k=pulse(c.u,1,4,.7),d=pulse(c.u,4.6,c.D-.8,.7);face(r,n,k);hand(r,c.m,mixv(mixv([.14,.2,.31],[.13,.62,.52],k),[.045,.585,.225],d));r.mouth=.4*k;r.focus-=.2*d;hold(c,cupName(c),c.m,{tip:d})}},
  // fire
  warm:{w:0,run(r,c){const n=c.item('fire')||c.item('warm');face(r,n,.8);const a=.04*sin(c.t*2.2);for(const m of [-1,1])hand(r,m,[.13+a*m,.26+a,.5],[1,-.7,-.2]);r.lean+=.13;c.turnTo=n}},
  roast:{w:0,run(r,c){const n=c.item('fire'),k=pulse(c.u,c.D-2.8,c.D-.4,.5);face(r,n,.8*(1-k));hand(r,-1,mixv([.1,.2,.42],[.08,.5,.3],k));hold(c,'skewer',-1,{aim:n,lift:.15+.8*k,spin:c.t*2});r.lean+=.1;if(k>.3){r.mouth=.5*pulse(c.u,c.D-1.6,c.D-.6,.3)}c.turnTo=n}},
  poke:{w:0,run(r,c){const n=c.item('fire');face(r,n,.9);hand(r,-1,[.1+.04*sin(c.t*3),.18+.03*sin(c.t*4.4),.46]);hold(c,'stick',-1,{aim:n,lift:-.1+.08*sin(c.t*4.4)});r.lean+=.18;c.turnTo=n}},
  moth:{w:0,run(r,c){const n=c.item('light'),a=c.t*1.7;const x=(n?n.x*.6:.3)+.3*sin(a),y=r.H+.75+.2*sin(a*1.6),z=.5+.25*cos(a*.8);setdown(c,'moth',[x,y,z],{flap:c.t*28});r.look+=clamp(atan2(x,z),-1,1)*.8;r.focus-=.2+.12*sin(a*1.6);const k=pulse(c.u,c.D-3.4,c.D-1.2,.4);hand(r,-1,mixv(vec(r.rh,-1),[clamp(-x,-.05,.3),y-r.H-.05,.42],k))}},
  whittle:{w:0,run(r,c){const a=(c.t*1.1)%1,s=a<.7?ease(a/.7):1-ease((a-.7)/.3);hand(r,1,[.06,.17,.28],[1,-.6,-.2]);hand(r,-1,[.03,.2+.015*s,.27+.14*s],[1,-.6,-.2]);hold(c,'twig',1);hold(c,'knife',-1);if(s>.6&&a<.7)c.props.push({name:'chip',at:[0,r.H+.18-.3*(s-.6),.36+.2*(s-.6)],k:1});r.lean+=.14;r.focus+=.36;r.cock+=.05*sin(c.t*.6)}},
  // sound
  beat:{w:0,run(r,c){const b=abs(sin(c.t*3.1));r.focus+=.09*b;r.cock+=.09*sin(c.t*3.1);r.rf[3]-=.32*b;hand(r,1,[.13,.11+.025*b,.3]);r.bliss=.5;face(r,c.item('music'),.35)}},
  sway:{w:0,run(r,c){r.slant+=.13*sin(c.t*1.3);r.cock-=.12*sin(c.t*1.3);r.eyes=.95*pulse(c.u,.8,c.D-1,1);r.bliss=.9}},
  conduct:{w:0,run(r,c){const a=c.t*2.2;hand(r,-1,[.24+.13*sin(a),.55+.12*abs(cos(a)),.4],[.8,-1,0]);hand(r,1,[.2-.1*sin(a),.46+.1*abs(cos(a)),.36],[.8,-1,0]);r.focus-=.1;r.cock+=.1*sin(a*.5);r.eyes=.6;hold(c,'baton',-1)}},
  drum:{w:0,run(r,c){const a=c.t*6;hand(r,-1,[.14,.13+.1*max(0,sin(a)),.3]);hand(r,1,[.14,.13+.1*max(0,-sin(a)),.3]);r.focus+=.08*abs(sin(a*.5));r.slant=.03*sin(a);face(r,c.item('drums'),.3)}},
  airplay:{w:0,run(r,c){face(r,c.item('instrument'),.6);const a=c.t*5;hand(r,-1,[.12+.07*sin(c.t*1.1),.2+.03*sin(a),.38]);hand(r,1,[.12+.07*cos(c.t*.9),.2+.03*sin(a+2),.38]);r.lean+=.06*sin(c.t*1.1);r.eyes=.5}},
  clap:{w:0,run(r,c){face(r,c.item('instrument'),.7);const g=pulse(c.u,1.2,c.D-1.2,.4),a=abs(sin(c.t*7));for(const m of [-1,1])hand(r,m,[mix(.13,.02+.1*a,g),mix(.12,.42,g),.34],[1,-.8,-.1]);r.bliss=.7;r.mouth=.25*g}},
  call:{w:0,run(r,c){const m=c.item('phone')?.x>=0?1:-1;hand(r,m,[.12,.62,.07],[1,-.7,.1]);hold(c,'receiver',m);r.cock+=m*.12;const n=pulse(c.u%2.6,.9,2,.25);r.focus+=.16*n;r.mouth=.35*(1-n)*abs(sin(c.t*6));r.look-=m*.2}},
  // green and water
  sniff:{w:0,run(r,c){const n=c.item('flower'),k=pulse(c.u,.8,c.D-1.4),m=n&&n.x<0?-1:1;face(r,n,1-.3*k);r.slant-=m*.17*k;r.lean+=.2*k;r.eyes=.95*pulse(c.u,2,c.D-2,.6);r.bliss=k;if(n){const p=touch(r,n,.1);hand(r,p.m,mixv(vec(p.m<0?r.rh:r.lh,p.m),[abs(p.v[0]),p.v[1],p.v[2]],k))}}},
  sniffleaf:{w:0,run(r,c){const k=pulse(c.u,2.2,c.D-1.5);hand(r,c.m,[mix(.12,.05,k),mix(.3,.58,k),mix(.33,.23,k)]);hold(c,'herb',c.m);r.eyes=.95*k;r.focus+=.15-.2*k}},
  frame:{w:0,run(r,c){const n=c.item('bonsai')||c.item('ship')||c.item('easel')||c.item('light');face(r,n,.9);const k=pulse(c.u,.9,c.D-1.2);for(const m of [-1,1])hand(r,m,mixv(vec(m<0?r.rh:r.lh,m),[.09,.66+.02*sin(c.t),.4],k),[1,-.7,0]);r.focus-=.05;r.cock+=.14*sin(c.t*.9)*k;r.eyes=.3*k}},
  proud:{w:0,run(r,c){const n=c.item('field')||c.item('logs');face(r,n,.8);hand(r,-1,[-.09,.3,.2],[1,-.4,.3]);hand(r,1,[-.1,.34,.24],[1,-.4,.3]);r.lean-=.07;const a=pulse(c.u%3.4,1,2.2,.3);r.focus+=.18*a;r.bliss=.6}},
  pour:{w:0,run(r,c){const n=c.item('field');face(r,n,.9);hand(r,-1,[.14,.3,.42]);hold(c,'can',-1,{tip:.5+.1*sin(c.t*2)});c.props.push({name:'splash',at:[-.14,.2,.72],k:.9});r.lean+=.14;c.turnTo=n}},
  soil:{w:0,run(r,c){const k=pulse(c.u%5,.8,4.2,.7);for(const m of [-1,1])hand(r,m,[.045,mix(-.02,.26,k),mix(.44,.36,k)]);if(k>.5)c.props.push({name:'crumbs',at:[0,r.H+.2-.18*((c.t*1.2)%1),.24],k});r.lean+=.25-.1*k;r.focus+=.3;c.turnTo=c.item('field')}},
  splash:{w:0,run(r,c){const n=c.item('fountain')||c.item('water');face(r,n,.9);if(n){const p=touch(r,n,.14),k=pulse(c.u,.7,c.D-1);hand(r,p.m,mixv(vec(p.m<0?r.rh:r.lh,p.m),[abs(p.v[0])+.03*sin(c.t*4),p.v[1],p.v[2]],k));c.props.push({name:'splash',hand:p.m,k});r.slant-=p.m*.1*k;r.bliss=.6*k}}},
  loupe:{w:0,run(r,c){const n=c.item('glasshouse')||c.item('moss');if(n)face(r,n,.8);else r.focus+=.4;hand(r,-1,[.05,.55+.02*sin(c.t),.33],[1,-.8,0]);r.tool='loupe';r.lean+=.18+.04*sin(c.t*.7);r.eyes=.25}},
  sketch:{w:0,post:['table'],run(r,c){scribble(r,c);face(r,c.item('flower'),pulse(c.u%4.4,2.2,4.2,.4)*.8)}},
  // books, crafts
  read:{w:0,run(r,c){book(r,c)}},
  readclose:{w:0,run(r,c){book(r,c,.09);r.lean+=.07;const n=c.item('fire');if(n)face(r,n,pulse(c.u%6,4,5.8,.4)*.7)}},
  readnod:{w:0,run(r,c){const k=ease((c.u-c.D*.35)/2.2);book(r,c,-.05*k);r.eyes=max(r.eyes,k);r.focus+=.12*k;r.cock+=.2*k;r.mouth=.2*k*(.5+.5*sin(c.t*1.5))}},
  readfeet:{w:0,post:['feetup'],run(r,c){book(r,c,-.02);r.rf[3]+=.12*sin(c.t*1.6)}},
  sipread:{w:0,run(r,c){const k=pulse(c.u%5.2,2.6,4.8,.6);book(r,c,0,1);drinkTo(r,-1,k*.93,[.2,.16,.26]);hold(c,cupName(c),-1,{tip:k*.8,steam:1})}},
  write:{w:0,run(r,c){if(c.table)scribble(r,c);else{hand(r,1,[.08,.2,.29]);hand(r,-1,[.03+.03*sin(c.t*2.1),.25+.008*sin(c.t*13),.3]);hold(c,'notebook',1,{lap:1});hold(c,'pen',-1);r.focus+=.4;r.lean+=.1;think(r,c)}}},
  globe:{w:0,run(r,c){const n=c.item('globe');face(r,n,.9);if(n){const p=touch(r,n,-.12),a=sin(c.t*1.6);hand(r,p.m,[abs(p.v[0])+.07*a,p.v[1],p.v[2]])}}},
  spyglass:{w:0,run(r,c){hand(r,-1,[.045,.7,.2],[1,-.6,0]);hand(r,1,[-.03,.7,.38],[1,-.7,0]);r.look+=.6*sin(c.t*.5);r.swivel+=.2*sin(c.t*.5);r.eyes=.3;r.focus-=.05}},
  paint:{w:0,run(r,c){const n=c.item('easel'),l=c.item('flower');face(r,n,.7);if(l)face(r,l,pulse(c.u%5,3,4.8,.4)*.7);const a=c.t*2;hand(r,-1,[.1+.07*sin(a),.5+.06*cos(a*1.3),.5]);hold(c,'brush',-1);hand(r,1,[.14,.22,.28]);hold(c,'palette',1);r.lean+=.08}},
  yarn:{w:0,run(r,c){const a=c.t*5;hand(r,1,[.08,.26,.3],[1,-.6,-.2]);hand(r,-1,[.02+.05*cos(a),.27+.06*sin(a),.3],[1,-.6,-.2]);hold(c,'yarnball',1,{spin:a*.5});r.focus+=.36;r.lean+=.06}},
  knead:{w:0,run(r,c){const a=c.t*2.6;for(const m of [-1,1])hand(r,m,[.055+.012*sin(a+m),.17+.02*sin(a+m*1.4),.32],[1,-.6,-.2]);hold(c,'clay',-1,{mid:1,squash:.12*sin(a)});r.focus+=.42;r.lean+=.18}},
  groom:{w:0,run(r,c){const n=c.item('mirror');face(r,n,.9);const a=sin(c.t*2);hand(r,-1,[.09+.02*a,.78+.03*a,.12],[1,.1,.1]);const k=pulse(c.u,c.D-3,c.D-.5,.4);hand(r,1,mixv(vec(r.lh,1),[.12,.5,.2],k));r.cock+=.16*sin(c.t*.9);r.bliss=k}},
  polish:{w:0,post:['crossed'],run(r,c){const a=.05*sin(c.t*6);hand(r,1,[.02,.1,.36]);hand(r,-1,[-.06+a,.14,.36]);hold(c,'cloth',-1);r.lean+=.22;r.focus+=.3}},
  snap:{w:0,run(r,c){const n=c.item('flower');if(n)face(r,n,.8);const k=pulse(c.u,.8,c.D-.8);for(const m of [-1,1])hand(r,m,mixv(vec(m<0?r.rh:r.lh,m),[.075,.66,.27],k),[1,-.7,0]);if(k>.4)hold(c,'camera',-1,{mid:1});r.eyes=.3*k+.6*pulse(c.u%3,2.4,2.7,.1);r.cock+=.12*sin(c.t*.7)}},
  fold:{w:0,run(r,c){const a=ease((c.u%5)/1.6)-ease(((c.u%5)-3)/1.4),bury=pulse(c.u,c.D-2.6,c.D-.4,.6);for(const m of [-1,1])hand(r,m,mixv([mix(.24,.09,a),.2+.1*a*(1-a)*4,.3],[.07,.6,.23],bury));hold(c,'cloth2',-1,{mid:1,fold:a});r.focus+=.3;r.eyes=.95*bury;r.bliss=bury}},
  count:{w:0,run(r,c){const a=c.u%1.7,f=pulse(a,.2,1.3,.2);hand(r,-1,[.1,.3,.34]);c.props.push({name:'coin',at:[-.1,r.H+.36+.32*f,.2],spin:c.t*14});r.focus+=.1-.25*f}},
  // play
  ponder:{w:0,run(r,c){const n=c.item('boardgame'),k=pulse(c.u,c.D-3.4,c.D-.7,.6);face(r,n,.9);hand(r,-1,mixv([.045,.55,.16],n?absv(touch(r,n,.1).v):[.1,.2,.5],k),[.6,-1,.4]);if(k>.05&&c.u<c.D-1.6)hold(c,'piece',-1);r.lean+=.16;r.cock+=.12*sin(c.t*.6)*(1-k)}},
  gloat:{w:0,run(r,c){if(c.u<c.D*.45){const q={...c,D:c.D*.45+1.2};return acts.ponder.run(r,q)}face(r,c.item('partner'),.5);hand(r,-1,[-.09,.3,.2],[1,-.4,.3]);hand(r,1,[-.1,.34,.24],[1,-.4,.3]);r.lean-=.12;r.focus-=.08;r.bliss=1;r.cock+=.08*sin(c.t*4)}},
  cheer:{w:0,run(r,c){face(r,c.item('play'),.8);const k=pulse(c.u%4.6,2.6,4,.22);hand(r,-1,mixv(vec(r.rh,-1),[.2,.62,.28],k),[1,-1,0]);hand(r,1,mixv(vec(r.lh,1),[.2,.4,.3],k));r.mouth=.6*k;r.lean+=.12*(1-k);r.bliss=k}},
  watchtv:{w:0,run(r,c){face(r,c.item('screen'),1);const k=pulse(c.u,c.D*.55,c.D*.55+1.2,.12);r.lean+=.1-.25*k;r.mouth=.5*k+.1;for(const m of [-1,1])hand(r,m,mixv(vec(m<0?r.rh:r.lh,m),[.14,.42,.26],k))}},
  liewatch:{w:0,post:['along'],run(r,c){r.look+=(c.item('screen')?.x||0)>0?.5:-.5;hand(r,-1,[.1,.69,-.045],[1,.1,-.3]);r.lf=[.09,.118,.4,0];r.lk=[.05,1,.1]}},
  gamepad:{w:0,run(r,c){const a=sin(c.t*1.4);for(const m of [-1,1])hand(r,m,[.075,.24+.006*sin(c.t*17+m),.32],[1,-.6,-.2]);hold(c,'pad',-1,{mid:1});r.slant+=.16*a;r.swivel+=.14*a;r.cock-=.1*a;face(r,c.item('videogame'),.5);r.focus+=.1;r.mouth=.12}},
  pat:{w:0,run(r,c){const n=c.item('partner'),m=n&&n.x<0?-1:1,k=pulse(c.u,1,c.D-2.4,.6);face(r,n,.7*k);hand(r,m,mixv(vec(m<0?r.rh:r.lh,m),[.55,.1+.05*abs(sin(c.t*4)),.1],k));r.slant-=m*.1*k;r.bliss=.6*k}},
  sprawl:{w:0,post:['sprawl'],run(r,c){r.look+=.4*sin(c.t*.35+c.ph);r.rk[0]-=.2*sin(c.t*1.3);r.bliss=.4}},
  rockfast:{w:0,rock:2.1,run(r,c){r.look+=(c.item('partner')?.x>0?1:-1)*.35;r.bliss=.8}},
  gback:{w:0,post:['gback'],run(r,c){c.side.run(r,c)}},
  lieleg:{w:0,post:['lieleg','flatout','leg'],run(r,c){r.rk[0]+=.4*sin(c.t*.9);r.eyes=.6+.35*sin(c.t*.35);r.bliss=.7}},
  // lying down: beds, hammocks and long seats
  liegaze:{w:1.3,lie:1,run(r,c){r.look+=.35*sin(c.t*.35+c.ph)}},
  liedoze:{w:1.3,lie:1,run(r,c){r.eyes=.98*ease((c.u-1)/1.5);r.look+=.2;r.mouth=.12*(.5+.5*sin(c.t*1.4))}},
  liebook:{w:0,lie:1,run(r,c){const k=ease((c.u-c.D*.55)/1.4);for(const m of [-1,1])hand(r,m,mixv([.11,.6,.4],[.13,.2,.13],k),[1,-.2,.2]);if(k<.5)hold(c,'book',-1,{mid:1,over:1,page:c.t});else c.props.push({name:'book',face:1});r.eyes=.98*k}},
  lieshadow:{w:0,lie:1,run(r,c){const f=.05*sin(c.t*5);hand(r,-1,[.02,.62,.5+f*.3],[1,.2,.2]);hand(r,1,[-.02+f,.64,.5],[1,.2,.2]);r.look+=.1*sin(c.t)}},
  liebeat:{w:0,lie:1,run(r,c){const b=sin(c.t*3.1);r.rf[3]+=.35*b;r.lf[3]-=.35*b;r.look+=.12*b;r.eyes=.8;r.bliss=.7}},
  liewarm:{w:0,lie:1,blanket:1,run(r,c){r.rf[0]-=.06+.04*sin(c.t*2);r.lf[0]+=.06;r.rf[3]+=.25*sin(c.t*2);r.eyes=.9;r.bliss=.8}},
  liesmile:{w:0,lie:1,run(r,c){Object.assign(r,JSON.parse(JSON.stringify(behind)));r.eyes=.95;r.bliss=1;r.look+=.15*sin(c.t*.4)}},
  lieclock:{w:0,lie:1,run(r,c){const m=c.item('clock')?.x>=0?1:-1,k=pulse(c.u,1.6,3.6,.5);hand(r,m,mixv(vec(m<0?r.rh:r.lh,m),[.6,.62,.1],k));r.look+=m*.5*k;r.eyes=1-.6*k}},
  liedangle:{w:0,lie:1,run(r,c){const m=c.ledge&&c.ledge.x<0?-1:1;hand(r,m,[.42,.38+.05*sin(c.t*1.7),-.38],[1,0,-.5]);r.eyes=.7;r.look+=m*.35*pulse(c.u,2,c.D-2);hand(r,-m,[.1,.69,-.045],[1,.1,-.3])}},
  liestars:{w:0,lie:1,run(r,c){const a=c.t*.9;hand(r,-1,[.1+.12*sin(a),.72,.5+.05*cos(a*1.6)],[1,-.2,.1]);r.look+=.2*sin(a)}}
 }
 const mixv=(a,b,k)=>a.map((v,i)=>v+((b[i]??v)-v)*k)
 const vec=(v,m)=>[m*v[0],v[1],v[2]],absv=v=>[abs(v[0]),v[1],v[2]]
 function stretchUp(r,k){for(const m of [-1,1])hand(r,m,mixv(vec(m<0?r.rh:r.lh,m),[.12,1.03,.02],k),[.55+.6*k,-.66*(1-k),-1+k]);r.lean-=.12*k;r.focus-=.28*k;r.eyes=max(r.eyes,.9*k)}
 function book(r,c,near=0,one=0){
  const y=.3+near*1.4,z=.33-near*.6
  hand(r,1,[one?.05:.11,y,z],[1,-.6,-.2]);if(!one)hand(r,-1,[.11,y,z],[1,-.6,-.2])
  const turn=pulse(c.u%5.5,4.2,5.2,.35);if(!one)hand(r,-1,[.11-.13*turn,y+.05*turn,z],[1,-.6,-.2])
  hold(c,'book',one?1:-1,{mid:!one,page:c.t,turn});r.focus+=.34;r.look+=.05*sin(c.t*1.4)
 }
 function scribble(r,c){
  const n=c.table,y=n.top+.04-r.H,z=clamp(n.z-n.hd+.17,.2,.52)-r.B
  hand(r,1,[.16,y,z],[1,-.4,-.3]);hand(r,-1,[.02+.04*sin(c.t*1.3),y+.02+.006*sin(c.t*14),z+.03],[1,-.4,-.3])
  setdown(c,'notebook',[-.02,n.top+.008,z+r.B+.05]);hold(c,'pen',-1);r.lean=.3;r.focus+=.36;think(r,c)
 }
 function think(r,c){const k=pulse(c.u%7,4.6,6.8,.4);r.focus-=.4*k;r.look+=.3*k;hand(r,-1,mixv(vec(r.rh,-1),[.06,.56,.2],k))}
 function nibble(r,c,name){const a=.5-.5*cos(c.u*1.7);hand(r,-1,[mix(.12,.03,a),mix(.18,.61,a),mix(.3,.215,a)]);hand(r,1,[.08,.17,.28]);hold(c,'snackbowl',1);if(a>.12&&a<.95)hold(c,name,-1);r.mouth=.4*pulse(a,.8,1.2,.12);r.look+=.2*sin(c.t*.5)}

 // --- choosing ------------------------------------------------------------
 let recent=[],seenPlace={}
 function reset(){recent=[];seenPlace={}}
 function conditions(s){
  const w=Game.weather(s),phase=s.turn%4,temp=w.temp??Game.climate(s).t,k=Game.season(s)
  return {phase,morning:phase===0,noon:phase===1,evening:phase===2,night:phase===3,rain:w.rain>0&&s.map!==2,snow:w.rain>0&&s.map===2||!!w.blizzard,clear:w.w===0,cloudy:w.w===1,
   temp,cold:temp<9,hot:temp>=26,windy:w.wind>=6,spring:s.map===0&&k===0,summer:s.map===0&&k===1,autumn:s.map===0&&k===2,winter:s.map===0&&k===3||s.map===2,tired:s.hp<45||s.full<20,season:k,map:s.map}
 }
 // Something the camper really has: what is brewed nearby, in the stores,
 // or just water. Only the look; nothing is used up.
 const drinks={coffee:['mug','#3b2114',1],tea:['mug','#b07a2c',1],herb:['mug','#93a04a',1],hot:['mug','#cfe0dd',1],milk:['mug','#f0e3cb',1],wine:['glass','#7c1f38',0],iced:['iceglass','#c98f45',0],water:['tin','#9fc9d8',0]}
 function pour(s,env,items,roll){
  const list=[],add=(k,n)=>{for(let i=0;i<n;i++)list.push(k)},near=t=>items.some(n=>Nearby.is(n.p,t))
  if(near('coffee')||s.cellar?.coffee?.stage==='roast'||s.cellar?.coffee?.servings>0)add('coffee',near('coffee')?6:2)
  if(near('tea')||s.food?.[1]>0)add(near('tea')?'tea':'herb',3)
  if((env.evening||env.night)&&(near('wine')||s.cellar?.wine?.stage==='bottle'))add('wine',near('wine')?5:1)
  if(near('kettle')||s.heat||env.cold)add('hot',env.hot?0:2)
  if(env.hot||near('fridge'))add('iced',env.hot?3:1)
  if(!list.length||!env.cold)add('water',1)
  const kind=list[floor(roll()*list.length)],[vessel,color,hot]=drinks[kind]
  const drink={kind,vessel,color,hot:!!hot}
  if(vessel==='mug'&&typeof CampScore!=='undefined'&&CampScore.owns(s,'mug'))drink.titanium=true
  return drink
 }
 function almostThere(place,view){
  if(place.kind!=='chair')return null
  return view.items.find(n=>!n.over&&!n.deck&&(Nearby.is(n.p,'=stool')||Nearby.is(n.p,'footrest')||Nearby.is(n.p,'books')||Nearby.is(n.p,'flower'))&&
   n.gap>Nearby.far(Nearby.is(n.p,'footrest')?'footrest':Nearby.is(n.p,'books')?'books':'flower')&&n.gap<1.2+(Nearby.is(n.p,'books')?.9:0))||null
 }
 // Which postures suit an act: nobody drinks flat on their back, and leaning
 // back on both hands leaves only one of them free.
 const flat=new Set(['along','lieleg','flatout']),inBed=new Set(['gaze','breathe','clouds','stars','stretch','yawn','nod','sunset','read','readnod','beat','petal','catchsnow','listen','sway','lieleg','liewatch'])
 const twoHands=new Set(['holdcup','rub','blow','drum','airplay','clap','bowl','rainsip','sniffcup','read','readclose','readnod','sipread','write','yarn','knead','whittle','fold','gamepad','paint','snap','frame','icecone','snackbite','soil','warm','proud','spyglass','conduct','watchtv','cheer','gloat','polish','groom','pour','count','cocoon'])
 // On the feet for a moment only: no dozing off, no blankets.
 const onFeet=new Set(['gaze','breathe','stretch','neck','sip','rub','blow','wipe','shade','petal','leaf','clouds'])
 function fitting(place,view,name){
  const a=acts[name],sheet=posturesOf(place)
  return (a.post||Object.keys(sheet)).filter(k=>sheet[k]&&sheet[k].ok(place,view)&&(a.post||sheet[k].w>0&&(!flat.has(k)||inBed.has(name))&&(k!=='lean'&&k!=='sprawl'||!twoHands.has(name))))
 }
 // Everything that could happen here now, with how likely it is.
 function choices(s,place,view,env,combos){
  const list=[],sheet=posturesOf(place),lying=place.kind==='bed'||place.kind==='hammock'
  const add=(name,w,combo)=>{const a=acts[name];if(place.kind==='stand'&&!combo&&!onFeet.has(name))return;if(a&&w>0&&(lying?a.lie:!a.lie||a.post)&&postures(a,name).length)list.push({name,w,combo})}
  const postures=(a,name)=>fitting(place,view,name)
  for(const c of combos)if(!(c.id.startsWith('tarp')&&['catchrain','rainsip','listen','sway'].includes(c.act)&&!env.rain)&&!(['moth','stars','liestars','lieshadow'].includes(c.act)&&!env.night)&&!(['icecone','iced'].includes(c.act)&&env.cold)&&!(['petal','clouds'].includes(c.act)&&env.rain&&!view.cover))add(c.act,4,c)
  for(const [k,a] of Object.entries(acts))if(a.w)add(k,a.w)
  const open=!view.cover||place.kind==='ground'
  if(env.rain){add('listen',2.5);if(view.cover)add('catchrain',3);add('rainsip',3)}
  if(env.snow){add('catchsnow',3);add('blow',2.5)}
  if(env.cold){add('rub',2);add('blow',2);add('holdcup',2);if(place.kind!=='bed')add('cocoon',1.6)}
  if(env.hot&&!env.night){add('fanface',2.4);add('wipe',2);add('iced',1.6)}
  if(!env.rain&&!env.snow&&open){
   if(env.clear||env.cloudy){if(env.noon||env.morning)add('clouds',1.8);if(env.clear&&env.noon)add('shade',1.6)}
   if(env.evening)add('sunset',2.6)
   if(env.night&&env.clear)add(lying?'liestars':'stars',3.2)
   if(env.spring)add('petal',2.2)
   if(env.autumn)add('leaf',2.4)
   if(env.windy)add('hathold',1.6)
  }
  if(env.morning){add('yawn',1.4);add('stretch',1)}
  if(env.night||env.tired)add('nod',1.6)
  if(view.ledge||view.table)add('setcup',2)
  if(view.table)add('chin',1.2)
  if(view.rest){add('feetup',2.4);add('onefoot',1.5)}
  if(view.miss)add('almost',2.2)
  const taste={cook:'write',bug:'loupe',fish:'yarn',gem:'loupe',plant:'loupe',shroom:'loupe',hunt:'whittle',diy:'whittle'}[typeof Hobby!=='undefined'&&Hobby.of?.(s)]
  if(taste)add(taste,1.6)
  // What was done lately steps back, longest-ago first.
  for(const c of list){
   const n=recent.indexOf(c.name)
   if(n>=0)c.w*=[.02,.06,.15,.3,.5,.7][n]??.85
   c.postures=postures(acts[c.name],c.name)
  }
  return list
 }
 // A spot on the ground beside a piece, turned the way that suits what can be
 // done there: towards it, along it to lie down, or with the back against it.
 function beside(s,plan,x,z,y,a,ways=[]){
  let best=null,score=-1
  for(const turn of [0,PI/2,-PI/2,PI]){
   const place=spotOf(x,z,y,a+turn),view=survey(s,place,plan),n=ways.filter(c=>fitting(place,view,c.act).length&&(c.act==='gback')===(turn===PI)).length
   if(n>score){score=n;best=place}
  }
  return best
 }
 const weigh=(list,roll)=>{let n=roll()*list.reduce((a,c)=>a+c.w,0);for(const c of list){n-=c.w;if(n<=0)return c}return list.at(-1)}
 const signature=place=>place.piece?[place.piece.type,place.piece.x,place.piece.z].join('/'):'ground'

 // One stay. Works for any length: moments are added as time goes on.
 // ways: pairings already worked out for a place that is not a seat.
 function session(s,place,{seed,total=14,theme,ways,dedicated=false}={}){
  const roll=dice(seed??floor(Math.random()*2**31)),plan=Nearby.plan(s),env=conditions(s)
  place={...place,flip:roll()<.5}
  const view=survey(s,place,plan)
  const inFront=n=>n.z>.2&&abs(n.x)<n.hw+.18
  if(place.kind==='chair'){
   const H=hips(place.bend,place.low)[0]
   view.rest=view.items.find(n=>Nearby.is(n.p,'footrest')&&inFront(n)&&n.z-n.hd<.62&&n.z+n.hd>.36&&n.top>.12&&n.top<H+.25)
   view.bath=view.items.find(n=>Nearby.is(n.p,'footbath')&&inFront(n)&&n.z-n.hd<.5)
   view.table=view.items.find(n=>(Nearby.is(n.p,'table')||Nearby.is(n.p,'desk')||Nearby.is(n.p,'sidetable')||Nearby.is(n.p,'lowtable'))&&inFront(n)&&n.z-n.hd<.62&&n.top>H-.12&&n.top<H+.5)
  }else if(place.kind==='ground')view.table=view.items.find(n=>Nearby.is(n.p,'lowtable')&&inFront(n)&&n.z-n.hd<.5)
  const [H]=hips(place.bend,place.low)
  view.ledge=view.items.find(n=>Nearby.is(n.p,'ledge')&&n!==view.rest&&abs(n.x)>n.hw+.1&&abs(n.x)-n.hw<.62&&n.z-n.hd<.45&&n.z+n.hd>-.15&&n.top<H+.5&&n.top>H-.35)
  view.miss=almostThere(place,view)
  const combos=ways?ways.map(c=>c):place.kind==='ground'?view.items.slice(0,4).flatMap(n=>Combos.beside(s,n.p,plan)).filter((c,i,a)=>a.findIndex(q=>q.id===c.id)===i):Combos.at(s,place.piece,plan)
  // A lone piece in front counts as the footrest only when it is reachable.
  const usable=combos.filter(c=>fitting(place,view,c.act).length)
  const drink=pour(s,env,view.items,roll),beats=[]
  const key=signature(place),mark=usable.map(c=>c.id).join(),changed=seenPlace[key]!=null&&seenPlace[key]!==mark
  seenPlace[key]=mark
  let posture=null,postureLeft=0
  function next(){
   const first=!beats.length,list=choices(s,place,view,env,usable)
   // A newly arranged corner shows what it is good for straight away.
   for(const c of list){if(c.combo&&(first||changed))c.w*=changed?12:4;if(theme===c.name)c.w=first?1e3:max(c.w,4)}
   if(theme&&!list.some(c=>c.name===theme)&&first&&acts[theme]){const names=fitting(place,view,theme);if(names.length)list.push({name:theme,w:1e3,postures:names})}
   // A deliberate reading or movie session keeps its activity through
   // posture changes. Ordinary idle time can still wander between hobbies.
   const fixed=dedicated&&fitting(place,view,theme)
   const c=fixed?.length?{name:theme,postures:fixed}:weigh(list,roll),begin=first?0:beats.at(-1).end
   const left=total-begin,D=total<20?max(5.5,total/2):left<14?max(5,left):7+roll()*4.5
   if(!c.postures.includes(posture)||postureLeft<=0){
    const sheet=posturesOf(place),names=c.postures.filter(k=>k!==posture||c.postures.length===1)
    posture=weigh(names.map(k=>({k,w:(sheet[k].w||1)*(recent.includes('p:'+k)?.35:1)})),roll).k
    postureLeft=1+floor(roll()*2.2)
   }
   postureLeft--
   recent=[c.name,...recent.filter(v=>v!==c.name)].slice(0,10)
   const other=weigh(['gaze','sip','breathe','holdcup'].map(k=>({k,w:1})),roll).k
   beats.push({name:c.name,combo:c.combo,posture,begin,end:begin+D,m:roll()<.62?-1:1,ph:roll()*6.3,side:other})
  }
  function moment(b,elapsed,t){
   const r=JSON.parse(JSON.stringify(posturesOf(place)[b.posture].make(place,view))),a=acts[b.name]
   const used=b.combo?.used?.map(n=>view.items.find(q=>q.p===n.p)).filter(Boolean)||[]
   const c={u:max(0,elapsed-b.begin),D:b.end-b.begin,t,m:b.m,ph:b.ph,drink,props:[],side:acts[b.side],table:view.table,ledge:view.ledge,rest:view.rest,miss:view.miss,env,
    item:tag=>used.find(n=>Nearby.is(n.p,tag))||view.items.find(n=>Nearby.is(n.p,tag)&&(n.over||n.gap<=Nearby.far(tag)*1.7))}
   a.run(r,c)
   if(a.blanket||env.cold&&b.ph>3.4&&['flat','out','ankles','feetup'].includes(b.posture))c.props.push({name:r.lie?'quilt':'blanket',lap:1})
   if(c.drink.hot&&env.cold)for(const p of c.props)if(p.name==='mug')p.steam=1
   r.props=c.props;r.turn=c.turnTo?clamp(atan2(c.turnTo.x,max(.01,c.turnTo.z)),-.6,.6)*(place.kind==='ground'?1:0):0
   r.rock=a.rock||1
   return r
  }
  const smooth=['bend','low','lie','dx','dy','dz','yaw','lean','slant','swivel','look','focus','cock','eyes','mouth','bliss','turn','rock'],vecs=['rh','lh','re','le','rf','lf','rk','lk']
  // The torso frame of a rig, for hands and things held.
  function torso(r,v){
   const h=mix(.909-.447*r.bend-.786*r.low,.137,r.lie),b=mix(-.15*r.bend-.175*r.low,-.015,r.lie)
   const cx=cos(r.lean),sx=sin(r.lean),cy=cos(r.swivel*(1-r.lie)),sy=sin(r.swivel*(1-r.lie)),cz=cos(r.slant*(1-r.lie)),sz=sin(r.slant*(1-r.lie))
   let [x,y,z]=v;[x,y]=[x*cz-y*sz,x*sz+y*cz];[x,z]=[x*cy+z*sy,-x*sy+z*cy];[y,z]=[y*cx-z*sx,y*sx+z*cx]
   return [x,y+h,z+b]
  }
  function blend(a,b,k){
   const o={}
   for(const n of smooth)o[n]=mix(a[n]||0,b[n]||0,k)
   for(const n of vecs)o[n]=mixv(a[n],b[n],k)
   const p=torso(a,a.rh),q=torso(b,b.rh),x=torso(a,a.lh),y=torso(b,b.lh)
   o.right=mixv(p,q,k);o.left=mixv(x,y,k);o.props=k>.5?b.props:a.props;o.show=abs(2*k-1);o.tool=k>.6?b.tool:''
   return o
  }
  function pose(elapsed,t){
   while(!beats.length||beats.at(-1).end<=elapsed)next()
   while(beats.length>6)beats.shift()
   const i=max(0,beats.findIndex(b=>elapsed<b.end)),b=beats[i],now=moment(b,elapsed,t),before=beats[i-1]
   const long=before&&posturesOf(place)[before.posture].make(place,view).lie!==now.lie?1.9:1.15
   const k=before?ease((elapsed-b.begin)/long):1
   const o=k<1?blend(moment(before,before.end+(elapsed-b.begin),t),now,k):blend(now,now,1)
   o.act=b.name;o.posture=b.posture;o.combo=b.combo?.id||''
   // Swinging and rocking carry the whole body.
   if(place.rocking){const w=.06*o.rock*sin(t*1.7*min(1.35,o.rock));o.lean+=w;o.right[2]+=w*.4;o.left[2]+=w*.4}
   if(place.swing){const w=.16*sin(t*1.9);o.dz+=w;o.dy+=abs(w)*.12}
   return o
  }
  return {place,view,env,drink,combos:usable,pose,beats,theme,setTotal(n){total=n}}
 }

 // --- into the scene ------------------------------------------------------
 // Bring the camper from the standing point into the pose and back.
 // k: 0 standing at `stop`, 1 settled. Returns the camper's position and pose.
 function settle(o,place,stop,k,t){
  const lieIn=place.kind==='bed'||place.kind==='hammock',sit=lieIn?ease(k*2):ease(k),lie=lieIn?ease(k*2-1):1
  const yaw=place.yaw+o.yaw+o.turn
  const cy=cos(place.yaw),sy=sin(place.yaw)
  let x=place.x+o.dx*cy+o.dz*sy,z=place.z-o.dx*sy+o.dz*cy,y=place.y+o.dy,face=yaw,edge=0
  if(lieIn){
   // Sit on the edge first, then swing the legs up and lie back.
   const h=clamp((.909-(place.surface-stop.y+.09))/.447,0,1),e=[mix(stop.x,place.x,.55),mix(stop.z,place.z,.55)],out=atan2(stop.x-place.x,stop.z-place.z)
   edge=h*(1-lie)*sit;x=mix(mix(stop.x,e[0],sit),x,lie);z=mix(mix(stop.z,e[1],sit),z,lie);y=mix(stop.y,y,lie);face=turnTo(turnTo(stop.yaw,out,ease(k*2.6)),yaw,lie)
  }else{x=mix(stop.x,x,sit);z=mix(stop.z,z,sit);y=mix(stop.y,y,sit);face=turnTo(stop.yaw,yaw,ease(k*1.3))}
  const w=lieIn?lie:sit,lean=o.lean+1.55*o.lie
  const foot=(f,g)=>[f[0],f[1],f[2],w,f[3],g[0],g[1],g[2]]
  const pose={bendDown:o.bend*w+edge,seated:o.low*w,lean:lean*w,slant:o.slant*w,swivel:o.swivel*w,look:o.look*w,focus:o.focus*w,cock:o.cock*w,
   eyesClosed:o.eyes*w,mouth:o.mouth*w,bliss:o.bliss*w,tool:w>.8?o.tool:'',angle:-.3,
   leftHand:[...o.left,w],rightHand:[...o.right,w],elbows:{left:[...o.le,w],right:[...o.re,w]},
   legs:{left:foot(o.lf,o.lk),right:foot(o.rf,o.rk)}}
  if(o.lie>0)pose.slumber={lie:o.lie*w,stretch:0,settle:0,closed:0,free:true}
  return {x,y,z,yaw:face,pose,props:w>.75?o.props:[],show:o.show*ease((w-.75)*4)}
 }
// The net and the camper swing together. Returns how far to shift the camper.
 function swing(w,index,t,k){
  const off=.076*sin(t*1.93)*k
  if(typeof Sauna!=='undefined'&&w.geo)Sauna.sway(w,index,off)
  return off
 }
 // Which seat to take: arrangements worth enjoying and those not used lately
 // come first. Only for show, so the choice may differ every time.
 let lately=[]
 function prefer(s,test=()=>true){
  const plan=Nearby.plan(s),list=[]
  for(const p of plan)if(isSeat(p)&&!p.within&&(p.wear||0)<60&&test(p)){
   const key=[p.type,p.x,p.z].join('/'),n=lately.indexOf(key)
   list.push({p,key,w:(1+min(6,Combos.at(s,p,plan).length)*.6)*(n===0?.15:n===1?.5:1)})
  }
  if(!list.length)return null
  const c=weigh(list,Math.random);lately=[c.key,...lately.filter(k=>k!==c.key)].slice(0,3)
  return s.layout.find(p=>p.type===c.p.type&&p.x===c.p.x&&p.z===c.p.z)||c.p
 }
 // The same stay as an action of its own (expedition.js), in a chair, on the
 // ground, in bed or under the roof while it rains.
 const themes={0:'holdcup',1:'toast',2:'stars',4:null,5:'listen',8:'clouds',9:'warm',11:'snackbite'}
 function activity(w,s,p,kind,i){
  const plan=Nearby.plan(s),floor=(x,z)=>p.ground(x,z)+.009
  let place
  const piece=p.seat&&plan.find(q=>q.type===p.seat.type&&q.x===p.seat.x&&q.z===p.seat.z)
  if(piece)place=Nearby.is(piece,'daybed')||Nearby.is(piece,'hammock')?bed(s,plan,piece):seat(s,plan,piece,floor)
  if(p.seat&&!place)return null
  if(!place&&p.sheltered)place={...spotOf(p.x,p.z,w.refuge.height??p.y,w.refuge.current?.yaw??p.angle),tight:w.refuge.current?.cover.type==='shelter'}
  if(!place)place=spotOf(p.x,p.z,p.y,p.angle)
  let theme=kind==='moment'?themes[i]:p.theme
  if(theme&&(place.kind==='bed'||place.kind==='hammock'))theme={stars:'liestars',listen:'liesmile',clouds:'liegaze'}[theme]||null
  const tea=theme==='holdcup'&&kind==='moment'&&i===0&&typeof CampScore!=='undefined'&&CampScore.owns(s,'mug')
  const stay=session(s,place,{theme,dedicated:!!p.theme||tea}),props=w.lounge??=LoungeProps(w.actor),slow=place.kind==='bed'||place.kind==='hammock'?2.8:1.35
  if(tea){
   Object.assign(stay.drink,{kind:'herb',vessel:'mug',color:drinks.herb[1],hot:true,titanium:true})
  }
  const stop={x:p.x,y:p.y,z:p.z,yaw:p.angle}
  let total=14
  function pose(u,t){
   const elapsed=u*total,k=p.sheltered?1:min(1,elapsed/slow,(total-elapsed)/slow),o=stay.pose(elapsed,t),q=settle(o,place,stop,max(0,k),t)
   q.pose.hat=p.hat;q.pose.gaze=clamp(-.12-o.focus*1.1+(o.lie?1.1*k:0),-1.1,1.2)
   q.pose.spa={x:q.x,y:q.y,z:q.z,face:q.yaw,lie:o.lie*k,label:kind==='moment'?Memories.jobs(s)[i].name:kind==='device'?Appliances.name(i):Journey.kinds[kind][1]}
   // The hands are placed by the camper first; the props follow a moment later.
   q.pose.after=body=>props.frame(q.props,q.show,t,stay.drink,body)
   return q.pose
  }
  return {pose,stay,setTotal(n){total=n;stay.setTotal(n)},dispose(){props.hide()}}
 }
 return {prefer,beside,activity,acts,chairs,grounds,beds,seat,bed,spotOf,standOf,stands,shape,isSeat,survey,session,settle,swing,conditions,choices,posturesOf,drinks,reset,lounger,ease,get recent(){return recent}}
})()
if(typeof module!=='undefined')module.exports=Lounge
