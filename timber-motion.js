// Metres and seconds in the local frame of a single 14 s logging action.
// Record the short trajectories once. Sampling never integrates a render
// delta or consults the world, so a seek, a pause and a reload agree.
function TimberMotion({ground,hinge,foot,d,run,radius,length,lift,cuts,blocked}){
 const {sin,cos,atan2,sqrt,abs,min,max,floor,PI,sign}=Math
 const dt=1/60,g=9.81,span=run*3
 const clamp=(x,lo=0,hi=1)=>max(lo,min(hi,x))
 const mix=(a,b,q)=>a+(b-a)*q
 const ease=t=>clamp(t)**2*(3-2*clamp(t))
 // Terrain sampling includes soil, terraces and platforms. Cache only cells
 // touched by the three short rolls, not a second copy of the field.
 const patch=new Map(),cell=.085
 function sample(i,j){
  const key=i*256+j
  if(!patch.has(key))patch.set(key,ground(foot+i*cell,d+j*cell))
  return patch.get(key)
 }
 function height(x,z){
  const a=(x-foot)/cell,b=(z-d)/cell,i=floor(a),j=floor(b)
  return mix(mix(sample(i,j),sample(i+1,j),a-i),mix(sample(i,j+1),sample(i+1,j+1),a-i),b-j)
 }
 const cross=(x,z)=>(height(x,z+cell)-height(x,z-cell))/(2*cell)
 // A sharp ledge can span one or two samples. Do not extrapolate its
 // near-vertical face as an infinite inclined plane under the cylinder.
 const normal=(pitch,side)=>min(1.6,sqrt(1/cos(pitch)**2+side**2))
 // Fit the intact, tapered shaft to a supporting line. The four joints
 // stay exactly one cut length apart even on a steep bank.
 function support(z){
  let pitch=-1.12
  const bottom=height(foot,z)
  for(let j=1;j<=12;j++){
   const dx=span*j/12
   const rise=height(foot+dx,z)-bottom+(radius[3]-radius[0])*j/12
   pitch=max(pitch,min(1.12,atan2(rise,dx)))
  }
  const dx=run*cos(pitch),dy=run*sin(pitch)
  let y=-Infinity
  for(let j=0;j<=12;j++){
   const f=j/12,x=foot+span*f*cos(pitch),side=cross(x,z)
   const r=mix(radius[0],radius[3],f)
   y=max(y,height(x,z)+r*normal(pitch,side)-3*f*dy)
  }
  return {y,pitch,dx,dy}
 }
 const contact=support(d),mid=foot+1.5*contact.dx
 const slip=clamp(-cross(mid,d)*.31,-.095,.095)
 const shift=blocked&&[0,1,2,3].some(i=>blocked(foot+i*contact.dx,d+slip,radius[i]))?0:slip
 const rest=shift?support(d+shift):contact
 const at=i=>foot+rest.dx*i,cutY=i=>rest.y+rest.dy*i
 const averageRadius=(radius[0]+radius[3])*.5
 // The foliage bends on impact. Estimate the first point of contact along
 // the whole crown, including a ridge between its base and its tip.
 const reach=max(.25,length-span)
 let crownPitch=rest.pitch
 for(let i=1;i<=4;i++){
  const dist=reach*i/4
  const y=ground(at(3)+dist*cos(rest.pitch),d+shift)-cutY(3)
  crownPitch=max(crownPitch,atan2(y,dist*cos(rest.pitch))+lift)
 }
 const flex=clamp(crownPitch-rest.pitch,0,.46)
 // The hinge carries a tapered rod and the upper crown. The gravitational
 // torque about it grows as the centre of mass moves out over the cut.
 const moment=.31*length**2+averageRadius**2/4,centre=length*.46
 const angularG=g*centre/moment,target=PI/2-contact.pitch
 const angles=[0]
 let angularSpeed=.235
 for(let n=0;n<300&&angles[n]<target;n++){
  angularSpeed+=angularG*sin(angles[n])*dt
  angles.push(min(target,angles[n]+angularSpeed*dt))
 }
 const flight=(angles.length-1)*dt
 // Keep the original window for walking up to the log, while allowing a
 // heavier crown and a downhill fall to take longer.
 const impact=clamp(.435+.023*(flight-2),.418,.444)
 const drop=max(0,hinge+radius[1]*sin(target)-contact.y)
 const release=max(.24,sqrt(2*drop/g))
 const rebound=[[0,0]]
 let dy=0,vy=sqrt(2*g*drop)*.19,tilt=0,spin=min(.31,angularSpeed*.17)
 for(let i=0;i<42;i++){
  vy-=g*dt;dy+=vy*dt
  if(dy<=0){dy=0;vy=vy<-.35?-vy*.17:0}
  spin-=angularG*cos(contact.pitch+tilt)*dt;tilt+=spin*dt
  if(tilt<=0){tilt=0;spin=spin<-.11?-spin*.14:0}
  rebound.push([dy,tilt])
 }
 // Each released cylinder receives a small impulse away from the axe.
 // Static friction acts along its axis. Across it, the factor 2/3 includes
 // the moment of inertia of a solid cylinder. Rotation follows travel.
 const slow=(speed,loss)=>sign(speed)*max(0,abs(speed)-loss)
 const rolls=[]
 for(let i=0;i<3;i++){
  const r=(radius[i]+radius[i+1])/2,start=at(i+.5),z0=d+shift
  let x=start,y=cutY(i+.5),z=z0,pitch=rest.pitch,roll=shift/averageRadius,yaw=0
  const path=[[x,y,z,pitch,roll,yaw]]
  // Uneven bark and a glancing blow give the two ends different speeds.
  let vx=0,vz=.81+.17*i,vy=.13,turn=.94*sin(i*2.4+radius[i]*6),touching=true
  for(let n=1;n<=90;n++){
   const grade=clamp(cross(x,z)*cos(yaw)-sin(yaw)*sin(pitch),-1,1)
   const accel=-(2/3)*g*grade/(1+grade*grade)
   const drag=.42+5.7*(z-z0)**2
   if(touching){
    vx=slow(vx-g*sin(pitch)*cos(pitch)*dt,.29*g*dt)*.96
    const differential=cross(x-run*.42,z)-cross(x+run*.42,z)
    turn=slow(turn+clamp(differential,-.3,.3)*g/run*dt,.16*dt)*.927
    // Increasing rolling resistance as the log leaves the cleared strip.
    vz=slow(vz+accel*dt,drag*dt)*.985
   }
   // The next cut is still joined. A previous block may have rolled
   // clear, but the new one cannot slide through it or into the stump.
   const heading=clamp(yaw+turn*dt,-.25,.25),half=run*cos(pitch)/2
   const dx=half*cos(heading),dz=half*sin(heading)
   const prior=rolls[i-1]?.at(-1)
   const close=prior&&abs(z-dz-prior[2]-half*sin(prior[5]))<2*radius[i]
   const low=close?prior[0]+run/2*cos(prior[3])*cos(prior[5])+dx:start-.14
   const high=abs(z+dz-z0)<2*radius[i+1]?at(i+1)-dx:start+.14
   const nextX=clamp(x+(vx*cos(heading)-vz*sin(heading))*dt,min(start,max(start-.14,low)),max(start,high))
   const nextZ=clamp(z+(vz*cos(heading)+vx*sin(heading))*dt,max(z0-.38,.3+r),z0+.95)
   if(nextX===x)vx=0
   if(nextZ===z)vz=0
   const step=height(nextX,nextZ+sign(vz)*r*.68)-height(nextX,nextZ)
   const hit=step>r*.75||blocked&&(blocked(nextX-dx,nextZ-dz,r)||blocked(nextX,nextZ,r)||blocked(nextX+dx,nextZ+dz,r))
   if(hit){vx=0;vz=0;turn=0}
   else{
    roll+=((nextZ-z)*cos(heading)-(nextX-x)*sin(heading))*sqrt(1+grade*grade)/r
    x=nextX;z=nextZ;yaw=heading
   }
   const a=height(x-dx,z-dz),b=height(x+dx,z+dz)
   pitch=clamp(atan2(b-a+radius[i+1]-radius[i],2*half),-1.12,1.12)
   const floorY=max((a+b)/2,height(x,z))+r*normal(pitch,grade)
   vy-=g*dt;y+=vy*dt
   touching=y<=floorY
   if(touching){
    y=floorY
    vy=vy<-.65?-vy*.17:0
   }
   path.push([x,y,z,pitch,roll,yaw])
   if(touching&&!vy&&!vz&&!vx&&!turn&&(hit||abs(accel)<=drag))break
  }
  rolls.push(path)
 }
 // Fixed-rate keyframes are read by absolute action progress. Reuse the
 // output objects for every frame of the action, including slow motion.
 const logs=radius.slice(0,3).map(()=>({})),crown={},frame={logs,crown}
 function pose(u){
  const f=clamp((u-.30)/(impact-.30)),t=f*(angles.length-1),k=floor(t)
  const a=mix(angles[k],angles[k+1]??target,t-k)
  const elapsed=max(0,u-impact)*14,j=min(elapsed/dt,rebound.length-1),n=floor(j)
  const p=rebound[n],q=rebound[n+1]||p,settle=1-(1-clamp(elapsed/.46))**2
  const falling=clamp(1-(1-f)*flight/release)
  const pitch=PI/2-a+(rest.pitch-contact.pitch)*settle+mix(p[1],q[1],j-n)
  const x=mix(radius[1]*(1-cos(a)),foot,ease(falling))
  const y=mix(hinge+radius[1]*sin(a),contact.y,falling*falling)+(rest.y-contact.y)*settle+mix(p[0],q[0],j-n)
  const z=d+shift*settle,roll=shift*settle/averageRadius
  const dx=run*cos(pitch),dy=run*sin(pitch)
  crown.x=x+3*dx;crown.y=y+3*dy;crown.z=z;crown.roll=roll
  crown.pitch=pitch+flex*ease((f-.83)/.17)
  for(let i=0;i<3;i++){
   const piece=logs[i],path=rolls[i],clock=clamp((u-cuts[i+1][1])*14/dt,0,path.length-1)
   if(clock===0){
    piece.x=x+i*dx;piece.y=y+i*dy;piece.z=z;piece.pitch=pitch;piece.roll=roll;piece.yaw=0
   }else{
    const index=floor(clock),lo=path[index],hi=path[index+1]||lo,ratio=clock-index
    piece.pitch=mix(lo[3],hi[3],ratio)
    piece.yaw=mix(lo[5],hi[5],ratio)
    const half=run*.5*cos(piece.pitch)
    piece.x=mix(lo[0],hi[0],ratio)-half*cos(piece.yaw)
    piece.y=mix(lo[1],hi[1],ratio)-run*.5*sin(piece.pitch)
    piece.z=mix(lo[2],hi[2],ratio)-half*sin(piece.yaw)
    piece.roll=mix(lo[4],hi[4],ratio)
   }
  }
  return frame
 }
 return {pose,impact,at,cutY,shift}
}
if(typeof module!=='undefined')module.exports=TimberMotion
