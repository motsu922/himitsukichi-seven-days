'use strict'
const assert=require('node:assert/strict')
const Game=require('../game'),Field=require('../field'),Layout=require('../layout')
const CampCamera=require('../camp-camera')
global.Field=Field
global.Resources=require('../resources')
global.CampCave=require('../cave')
Field.configure(0)
const camp=Game.start(0,Field.survey(0,210,114))
Object.assign(camp,{tentAt:-1,spotId:1,layout:[]})
const v=(x=0,y=1.15,z=0)=>({x,y,z})
const roots={},geo={},trees=[],rocks=[],actor={root:{position:v()}}
const terrain={treeSubjects:()=>trees,cameraRocks:()=>rocks,earth:()=>0}
const guard=CampCamera({geo,actor,roots:()=>roots},terrain,()=>camp)
const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<.0001,msg+' '+a+' '+b)
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)
const eye=v(),desired=v(0,1.67,5)
function frame(pos=desired,from=eye,fixed=false){
 const out={...pos}
 guard.correct(from,out,1/60,fixed)
 if(fixed)near(dist(out,from),dist(pos,from),'Locked radius')
 assert(Object.values(out).every(Number.isFinite))
 return out
}
function place(...list){
 camp.layout=list;guard.reset()
}
assert.deepEqual(frame(),desired)
const wall={x:0,z:2,r:0,type:'wall'}
place(wall)
const raised=frame()
assert(raised.y>desired.y)
assert(eye.y+(raised.y-eye.y)*wall.z/raised.z>Layout.base(camp.site,wall)+1.61)
guard.reset()
assert.deepEqual(frame(v(0,2,-5)),v(0,2,-5),'Opposite direction should not inherit a wall after reset')
// Damping is independent of game tempo and returns to the actual orbit.
place()
frame()
camp.layout=[wall]
const entering=frame()
assert(entering.y>desired.y&&entering.y<raised.y)
for(let j=0;j<90;j++)frame()
near(frame().y,raised.y,'Settle')
camp.layout=[]
const leaving=frame()
assert(leaving.y>desired.y&&leaving.y<raised.y)
for(let j=0;j<120;j++)frame()
assert.deepEqual(frame(),desired)
assert(!guard.moving)
place({...wall,r:1,x:2,z:0})
assert(frame(v(5,1.4,0),eye,true).y>2)
place({type:'tarp',r:0,x:0,z:3})
assert.deepEqual(frame(),desired,'Below the fabric, between poles')
assert(frame(v(1.92,1.32,4.92)).z<4.92,'Corner post')
assert(frame(v(0,3,5),eye,true).y>3,'Fly')
guard.reset()
geo.extra0={material:{transparent:true,opacity:.22}}
assert.deepEqual(frame(v(0,3,5)),v(0,3,5),'Faded fabric')
delete geo.extra0
actor.root.position=v(0,0,3)
guard.reset()
assert.deepEqual(frame(v(0,3,5)),v(0,3,5),'Roof already cut away')
actor.root.position=eye
place({type:'cottage',r:0,x:0,z:3})
assert(frame().y>2,'Rear wall')
geo.cottageRoof0={visible:false}
guard.reset()
assert.deepEqual(frame(v(0,4,8),v(0,1.2,3)),v(0,4,8),'Open cottage')
place()
assert(frame(v(-5,1.19,-5),eye,true).y>3,'Loft boulder')
place()
trees.push({x:0,z:5,baseY:0,radius:4})
assert(frame().z<4.7)
assert(frame(desired,eye,true).y>desired.y)
trees.length=0
guard.reset()
rocks.push({x:0,z:5,y:0,r:1.3,h:2.1})
assert(frame().z<4)
rocks.length=0
const cave=Field.landmarks(0).find(p=>p.kind==='cave')
const x=cave.x-camp.site.x,z=cave.z-camp.site.z
guard.reset()
actor.root.position=v(x+8,0,z+21)
const outside=v(x+8,1.4,z+21),rock=v(x+8,2,z+14)
assert(frame(rock,outside,true).y>2,'Cliff')
actor.root.position=v(x,0,z)
guard.reset()
const inside=v(x,1,z),above=v(x,13,z+6)
assert.deepEqual(frame(above,inside),above,'Existing cave cutaway must take precedence')
// The default target can be under the roof while the camper is outside.
// Test the actual ray, including when the camera distance is locked.
const aim=v(0,1.32,.43),pitch=p=>Math.atan2(p.y-aim.y,Math.hypot(p.x,p.z-aim.z))
function orbit(a,e,r=11.65){
 return v(r*Math.cos(e)*Math.sin(a),aim.y+r*Math.sin(e),aim.z+r*Math.cos(e)*Math.cos(a))
}
actor.root.position=v(0,0,4)
for(const [built,list] of [
 [[0],[]],[[],[{type:'tarp',x:0,z:1,r:0}]],[[],[{type:'cottage',x:0,z:0,r:0}]]
]){
 camp.built=built
 place(...list)
 for(const fixed of [true,false]){
  for(let j=0;j<16;j++){
   const a=j*Math.PI/8
   for(const e of [.09,.325,.5,.95,1.3]){
    guard.reset()
    const actual=pitch(frame(orbit(a,e),aim,fixed))
    assert(actual<=Math.max(e,.84)+1e-6&&actual<=e+.34001,'Unexpected overhead correction')
    if(e>.84)near(actual,e,'Manual high orbit')
   }
  }
 }
}
place({type:'tarp',x:0,z:1,r:0})
const front=orbit(0,.325),back=orbit(Math.PI,.325)
assert.deepEqual(frame(front,aim),front)
assert.equal(guard.cutaways.size,0,'Camper is in front of the tarp')
assert.deepEqual(frame(back,aim),back)
assert(guard.cutaways.has('extra0'),'Only the obstructing cover should fade')
frame(front,aim)
assert.equal(guard.cutaways.size,0,'Turn away to restore fabric')
place({type:'tarp',x:0,z:3,r:0})
const low=pitch(frame(orbit(0,.22),aim,true))
const high=pitch(frame(orbit(0,.7),aim,true))
assert(high>low+.15,'Near an edge manual tilt must still be effective')
near(pitch(frame(orbit(0,1.15),aim,true)),1.15,'No residual lift when manually looking down')
console.log('Camera clearance, locked radius, smooth return, poles, cottage, rocky terrain and cave OK')
