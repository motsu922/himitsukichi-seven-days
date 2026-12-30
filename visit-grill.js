// A pair of skewers from the same grill model used at home. Each camper
// takes their own browned skewer, with their own grip and bite timing.
function VisitGrill(w,state,spot,angle,actors,menu){
 const T=THREE,{sin,cos,PI,min,max}=Math
 const frame=new T.Group()
 frame.name='GuestGrill';frame.position.copy(spot);frame.rotation.y=angle
 w.scene.add(frame)
 function bar(x,y,z,a,b,c,color,heat=0){
  const g=new T.BoxGeometry(a,b,c),mat=new T.MeshStandardMaterial({color,emissive:heat,metalness:heat?0:.43,roughness:.67})
  const block=new T.Mesh(g,mat)
  block.position.set(x,y,z);block.castShadow=true;block.receiveShadow=true
  frame.add(block);return block
 }
 for(const sign of [-1,1]){
  for(const end of [-1,1])bar(sign*.28,.205,end*.32,.043,.44,.041,0x404947).rotation.z=sign*.18
  bar(.31*sign,.5,0,.033,.2,.77,0x55534b)
  bar(0,.5,sign*.38,.65,.2,.03,0x353736)
  bar(0,.537,sign*.425,.33,.036,.055,0x8f5131)
 }
 bar(0,.405,0,.63,.058,.74,0x242528)
 for(let j=-4;j<=4;j++)bar(0,.606,j*.082,.64,.014,.016,0xc5bca5)
 for(let i=0;i<20;i++)bar((i%4-1.5)*.14,.485,(Math.floor(i/4)-2)*.13,.126,.12+.03*cos(i),.13,0x331f16,i%3?0x7e2105:0xfb550b).rotation.y=sin(i)*.8
 const glow=new T.PointLight(0xff8130,1.1,2.7)
 frame.add(glow);glow.position.y=.69
 const dishes=[[5,22],[4,3],[21,5],[22,4]][menu]
 const servings=actors.map((actor,i)=>{
  const spit=CampGrill({...w,actor},state,[dishes[i]],spot)
  spit.root.rotation.y=angle
  spit.root.position.x+=(i?-.15:.15)*cos(angle)
  spit.root.position.z-=(i?-.15:.15)*sin(angle)
  return spit
 })
 const eating=[],smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
 function pose(i,t,dt,bend,p){
  const spit=servings[i],u=t-.72*i,flip=smooth((u-4.2)/.76)
  const eaten=smooth((u-9.1)/.35)*min(1,max(0,(u-9.1)/8))
  const motion=spit.frame(u,smooth(u/4.9)*.83,smooth((u-4.6)/4.9)*.84,flip,eaten)
  const reach=sin(flip*PI),bite=motion?.bite||0,carry=motion?.carry||0
  const grip=[-.235,.909-.447*bend+.185+.16*carry+.105*bite,.345+.29*reach-.06*bite,bend]
  p.bendDown=bend;p.lean=.21*bend+.23*reach-.1*(motion?.savor||0)
  p.focus+=.29*bend-.25*carry
  p.rightHand=grip;p.leftHand=[.224,.978-.412*bend,.31,bend]
  if(motion){
   p.mouth=motion.nibble+.19*motion.chew
   p.atMouth=lip=>spit.grip({...motion,eaten},grip,lip)
   p.rightPalm=[-.45,0,-.85]
  }
  if(bite>.85&&(eating[i]?.bite||0)<=.85)CampAudio.cue('bite',.72)
  eating[i]=motion&&{...motion,eaten}
  if(!i){
   frame.scale.setScalar(smooth(t/.8)*smooth((21.2-t)/.94))
   glow.intensity=frame.scale.x*(1.03+.14*cos(t*16)+.06*sin(t*7))
   if(t>.8&&t<9.8)CampAudio.bed('sizzle',.94)
  }
  if(u>=4.7&&u-dt<4.7)CampAudio.cue('clink',.6)
  spit.root.visible=t>.65&&eaten<1
 }
 return {pose,hold(i){if(eating[i])servings[i].hold(eating[i])},dispose(){
  for(const g of servings)g.dispose()
  frame.removeFromParent();VisitRelease(frame)
 }}
}
