'use strict'
// Sample actual Three.js joints, including entering and leaving the stance.
// Inspect the closed-over joints only in this test, not in the shipped API.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const path=require('node:path'),THREE=require('../assets/three.min.js')
const src=['camper.js','care-action.js'].map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join('\n')
 .replace('return {root,pose,eyeView','return {body,limbs,tools,root,pose,eyeView')
const {Camper,FurnitureCare}=vm.runInNewContext(src+';({Camper,FurnitureCare})',{THREE})
const actor=Camper(),w={actor,scene:new THREE.Scene(),renderer:{shadowMap:{}}}
w.scene.add(actor.root)
const v=(...a)=>new THREE.Vector3(...a)
const totals={frames:0,hits:0,contact:0,palmAngle:0,handStep:0,elbowStep:0}
function check(height,reach,post=false,small=false,minutes=30,rebuild=true){
 const base={rebuild,reach,small,post,surface:height,y:0,x:0,z:0,minutes,angle:0}
 const job=FurnitureCare.activity(w,base),n=Math.ceil(job.duration*120)
 const footprint=[],last=[],hip=new THREE.Box3()
 const footing=(x,z)=>.09*x+.04*z
 for(let i=0;i<=n;i++){
  const u=i/n,t=u*job.duration,q=job.pose(u,t)
  actor.pose(t,{...q,footing})
  totals.frames++
  if(q.work===1)hip.expandByPoint(actor.body.position)
  for(const [k,l] of actor.limbs.entries()){
   const a=k?q.leftHand:q.rightHand
   const hand=l.hand.position,elbow=l.elbow.position,palm=l.palm.quaternion,foot=l.foot.position
   const old=last[k]
   const msg=JSON.stringify({height,reach,post,small,rebuild,minutes,u,k})
   if(old){
    totals.palmAngle=Math.max(totals.palmAngle,palm.angleTo(old.palm))
    totals.handStep=Math.max(totals.handStep,hand.distanceTo(old.hand))
    totals.elbowStep=Math.max(totals.elbowStep,elbow.distanceTo(old.elbow))
    assert(palm.angleTo(old.palm)<.21&&hand.distanceTo(old.hand)<.055&&elbow.distanceTo(old.elbow)<.06,msg)
   }
   last[k]={hand:hand.clone(),elbow:elbow.clone(),palm:palm.clone()}
   assert(l.joint.position.distanceTo(hand)<l.joint.scale.y,msg)
   assert(l.fore.position.distanceTo(hand.clone().lerp(elbow,.5))<1e-6,msg)
   if(q.work===1){
    assert(Math.abs(2*l.upper.position.distanceTo(elbow)-.309)<1e-6,msg)
    assert(Math.abs(elbow.distanceTo(hand)-.343)<1e-6,msg)
    if(a[3]===1)assert(hand.distanceTo(v(...a))<1e-5,msg)
    footprint[k]??=foot.clone()
    assert(foot.distanceTo(footprint[k])<1e-6,msg)
    assert(Math.abs(foot.y-.118-footing(foot.x,foot.z))<1e-6,msg)
   }
   if(!k&&q.tool==='hammer'){
    assert(actor.tools.hammer.parent===l.hand&&actor.tools.hammer.quaternion.angleTo(palm)<1e-6,msg)
   }
  }
 }
 if(rebuild){
  const delta=hip.getSize(v())
  assert(delta.x>.10&&delta.z>.035)
  const nails=w.scene.getObjectByName('CareJoint').children.filter(o=>o.scale.x===.027&&o.scale.y===.008)
  assert.equal(nails.length,2)
  const hits=Math.max(3,Math.round(job.duration/3))
  for(const [k,[a,b]] of [[.265,.497],[.66,.872]].entries()){
   for(let i=0;i<hits;i++){
    const u=a+(b-a)*i/(hits-1),t=u*job.duration
    actor.pose(t,job.pose(u,t))
    const strike=actor.tools.hammer.localToWorld(v(0,.27,.088))
    const gap=strike.distanceTo(nails[k].localToWorld(v(0,.5,0)))
    totals.hits++
    totals.contact=Math.max(totals.contact,gap)
    assert(gap<.001,'hammer missed by '+gap+'m at '+height)
   }
  }
 }
 job.dispose()
}
check(.1,.573)
check(.38,.573,false,true,15)
check(.45,.573)
check(.77,.573)
check(.863,.573,false,false,45)
check(.865,.659)
check(.82,.505,true)
check(.87,.6,true,true)
check(1.09,.62,true,false,90)
check(1.32,.573,false,false,180)
check(.43,.494,false,true,30,false)
check(.863,.494,false,false,30,false)
console.log('Craft stance and contact',JSON.stringify(totals))
