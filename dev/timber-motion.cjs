'use strict'
const assert=require('node:assert/strict')
const TimberMotion=require('../timber-motion')
const {cos,sin,hypot,abs}=Math
const cuts=[[0,.3],[.529,.613],[.664,.747],[.797,.881]]
const config={run:.69,d:.85,foot:.415,hinge:.565,radius:[.19,.18,.17,.16],lift:.23,length:6.83,cuts}
const close=(a,b,eps=1e-7)=>assert(abs(a-b)<eps,a+' vs '+b)
const snapshot=(motion,u)=>structuredClone(motion.pose(u))
const centerZ=p=>p.z+config.run*.5*cos(p.pitch)*sin(p.yaw)
function motion(gx=0,gz=0,props={}){
 const ground=(x,z)=>x*gx+gz*(z-config.d)
 return TimberMotion({...config,ground,...props})
}
const level=motion(),up=motion(.42),down=motion(-.42)
assert(up.impact<level.impact&&level.impact<down.impact)
assert(motion(0,0,{length:4}).impact<level.impact)
assert(motion(0,0,{length:9}).impact>level.impact)
// Initial hinge, gravity-driven acceleration and damped bounce.
const upright=snapshot(level,.30)
close(upright.logs[0].y,config.hinge)
close(upright.crown.y,config.hinge+3*config.run)
const angle=u=>snapshot(level,u).logs[0].pitch
assert(angle(.30)-angle(.33)<angle(.38)-angle(.41))
const base=snapshot(level,level.impact).logs[0]
assert(snapshot(level,level.impact+.005).logs[0].y>base.y)
assert(angle(level.impact+.005)>base.pitch)
assert.deepEqual(snapshot(level,.5),snapshot(level,.529))
// A broad set of grades must keep the attached sections rigid and joined.
for(const gx of [-.58,-.23,0,.25,.54])for(const gz of [-.4,-.1,0,.11,.4]){
 const m=motion(gx,gz)
 for(const u of [0,.37,m.impact-.003,m.impact,m.impact+.011,.515,.613,.63,.747,.815,.881,.918,1]){
  const {logs,crown}=m.pose(u)
  for(const part of [...logs,crown])assert(Object.values(part).every(Number.isFinite))
  for(let i=0;i<3;i++){
   const p=logs[i],q=logs[i+1]||crown
   if(u<=cuts[i+1][1]){
    close(hypot(p.x-q.x,p.y-q.y,p.z-q.z),config.run)
    close(p.roll,q.roll)
   }
   if(u===1){
    const gap=p.y-gx*p.x-gz*(p.z-config.d)-config.radius[i]*hypot(1,gx,gz)
    assert(abs(gap)<.02,'log contacts grade within 2 cm: '+gap)
   }
  }
 }
 const shot=snapshot(m,.812)
 m.pose(1);m.pose(.41)
 assert.deepEqual(snapshot(m,.812),shot)
 assert.deepEqual(snapshot(motion(gx,gz),.812),shot)
 assert.deepEqual(snapshot(m,.995),snapshot(m,1))
}
const travel=m=>centerZ(snapshot(m,1).logs[0])-centerZ(snapshot(m,.52).logs[0])
assert(travel(motion(0,-.18))>travel(level)+.15)
assert(travel(motion(0,.42))<0)
assert(snapshot(motion(0,.42),1).logs[0].roll<0)
assert(snapshot(motion(0,-.18),1).logs[0].roll>snapshot(level,1).logs[0].roll)
assert(snapshot(motion(.48,0),1).logs[0].x<config.foot-.08)
const wall=motion(0,-.18,{blocked:(x,z,r)=>z+r>1.29})
assert(travel(wall)>.02&&travel(wall)<travel(motion(0,-.18))*.6)
assert.deepEqual(snapshot(wall,.92).logs[0],snapshot(wall,1).logs[0])
// A vertical terrace edge must stop the roll instead of projecting the
// cliff's gradient into a spurious launch up the wall.
const ledge=motion(0,0,{ground:(x,z)=>z>1?2:0})
for(let t=0;t<=60;t++)for(const log of ledge.pose(.5+t/120).logs){
 assert(log.y<.32&&centerZ(log)<1)
}
let samples=0
const mound=motion(0,0,{ground:(x,z)=>{samples++;return .16*sin(x*2)+.06*cos(z*6)}})
assert(samples<700)
const cost=samples
for(let tick=0;tick<1200;tick++)mound.pose(tick/1200)
assert.equal(samples,cost,'animation reads only precomputed contact data')
console.log('Timber: 25 grades, rigid cuts, gravity, impact, roll, obstacle stop, sleep and seek OK;',cost,'terrain samples at setup')
