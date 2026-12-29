'use strict'
// Recreate all three photographs with the game's renderer, site survey and
// collision checks. Use a temporary browser profile without a player save.
const {chromium}=require('playwright'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1360,height:850}})
  p.on('pageerror',err=>console.error(err))
  await p.addInitScript(()=>{localStorage.setItem('campAutonomy','false');localStorage.setItem('campQuality','ultra')})
  await p.goto(pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  for(const id of ['lodge','river','forest']){
   if(process.argv[2]&&!process.argv.slice(2).includes(id))continue
   const image=await p.evaluate(async id=>{
    const snow=id==='lodge',river=id==='river'
    const [map,x,z,turn]=snow?[2,481,-53,2]:river?[3,-1,-416,0]:[0,186,100,1]
    Field.configure(0)
    const site=Field.survey(map,x,z)
    if(site.err||Field.campError(map,site))throw Error('Invalid site')
    const camp=Object.assign(Game.start(map,site),{turn,eventSeed:21,pit:[1,2],serial:3,water:7,heat:true,wood:6})
    const pieces=[]
    function place(type,x,z,r=0){pieces.push({type,x,z,r})}
    function deck(x,z,cols,rows){for(let j=0;j<cols;j++)for(let k=0;k<rows;k++)place('deck',x+j*2,z+k*2)}
    if(snow){
     camp.built=[0,2,3,4,6];camp.tentAt=-1
     place('shelter',-1.25,-1.75);place('bed',0,0)
     place('fire',-.75,2.5)
     deck(2,-2.5,2,4)
     place('RFtub',3.75,-.75);place('RFscreen',3.75,-2)
     place('RFbonsai',2,-1.5);place('light',2,.25)
     place('RFrocker',2,2,1);place('RFcart',3.5,2);place('RFtelescope',4,3.75)
     place('armchair',-2.5,2,3);place('RFtrunk',-4.25,.5)
     place('light',-3.75,2.75);place('plant',-3.25,1)
    }else if(river){
     place('shelter',2.5,-2.5);place('fire',.25,2.25)
     deck(-4,-3,2,4)
     pieces.push(...RoomKits.build('tarpDining',-3,-2))
     place('light',-.75,-.25);place('chest',-4.25,.75)
     place('RFcart',-2,1);place('plant',-3.75,2.25);place('light',-4.5,3.5)
     place('RFhammock',2.75,1);place('stool',1.75,3);place('plant',-.75,4)
    }else{
     camp.built=[0,2,4];camp.tentAt=-1
     place('shelter',2,-2);place('bed',0,0);place('fire',1,2.5)
     deck(-4,-3,2,4)
     place('RFpiano',-3.5,-2.5);place('RFbookcase',-1.5,-3)
     place('plant',-4.5,-1);place('light',-1.25,-1)
     place('RFsofa',-3,0);place('lowTable',-3,1.25)
     place('RFegg',-4.25,2.75);place('RFcart',-1.5,2.5)
     place('RFhammock',3.75,1.25);place('light',4,3)
     place('RFbonsai',2.75,3.25);place('armchair',.25,4,2)
    }
    camp.layout=pieces
    for(const q of pieces){
     const err=Layout.check(pieces,q)
     if(err)throw Error(id+' '+JSON.stringify(q)+err)
    }
    saved=camp;area=map;begin(true)
    const photos=CampPhotos
    let rig
    try{CampPhotos=w=>w;rig=world.postcard()}finally{CampPhotos=photos}
    for(let j=0;j<6;j++)await new Promise(r=>requestAnimationFrame(r))
    const {scene,renderer,actor,ground}=rig
    const [px,pz,rot]=snow?[-.63,1,.32]:river?[.25,.5,.77]:[1.64,.87,-.4]
    actor.root.position.set(px,ground(px,pz)+.012,pz);actor.root.rotation.set(0,rot,0)
    if(snow)actor.pose(1,{tool:'cup',look:.1,focus:.12,rightHand:[-.22,1.23,.27]})
    else if(river)actor.pose(1,{look:.24,rightHand:[-.46,1.55,.24],focus:-.065})
    else{
     const sofa=pieces.find(p=>p.type==='RFsofa')
     actor.root.position.set(-2.73,Layout.base(site,sofa)+.235,.26)
     actor.root.rotation.y=.15
     actor.pose(1,{bendDown:1,chair:1,look:.33,tool:'cup',focus:.14,rightHand:[-.205,.743,.21],leftHand:[.177,.55,.27]})
    }
    const [cx,cy,cz,tx,ty,tz]=snow?[3.85,3.94,8.65,.36,1.32,.1]:river?[7.55,3.9,7.85,-.68,1.19,.05]:[-5.3,4.23,9,0,1.26,.1]
    const lens=new THREE.PerspectiveCamera(46,1.6,.055,150)
    lens.position.set(cx,cy,cz);lens.lookAt(tx,ty,tz)
    const d=lens.position.distanceTo(new THREE.Vector3(tx,ty,tz))
    scene.fog.near=d+2;scene.fog.far=d+39
    renderer.shadowMap.needsUpdate=true
    return SceneExposure(renderer,scene,lens,1440,900).toDataURL('image/jpeg',.925).split(',')[1]
   },id)
   fs.writeFileSync('assets/camp_'+id+'.jpg',Buffer.from(image,'base64'))
   console.log('Photographed',id)
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
