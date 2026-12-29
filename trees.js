// A variant identifies both the tree in the field guide and its instanced mesh.
const ForestTrees=(()=>{
 const catalog=[
  {id:'tree-pine',name:'マツ',description:'まっすぐな幹に、針のような深緑の葉が幾重にも重なる。',rare:false},
  {id:'tree-palm',name:'ヤシ',description:'潮風に傾いた長い幹の先で、大きな羽のような葉を広げる。',rare:false},
  {id:'tree-birch',name:'シラカバ',description:'白い樹皮に黒い横筋。細い枝先はしなやかに垂れ下がる。',rare:false},
  {id:'tree-beech',name:'ブナ',description:'なめらかな灰色の幹。横に伸びた枝が大きな木陰をつくる。',rare:false},
  {id:'tree-maple',name:'ヤマモミジ',description:'低いところで枝分かれし、手のひら形の葉が赤く色づく。',rare:true}
 ]
 const forest=[4,3,2,3,2,0],mountain=[2,0,2,0,2,0]
 // A stand follows the nearest of several irregularly spaced seed trees.
 // Use world metres so the species do not change when a neighbour tile streams in.
 function variant(x,z,state){
  const varied=Math.floor(Math.abs(Math.sin(x*47.7+z*19.9))*5.99)
  if(!state||state.map===1)return varied
  const wx=x+(state.site?.x||0),wz=z+(state.site?.z||0),seed=state.site?.seed||0
  function hash(a,b,c){
   let n=Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791)^seed
   n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b)
   return ((n^(n>>>16))>>>0)/4294967296
  }
  const gx=Math.floor(wx/23),gz=Math.floor(wz/23)
  let d=Infinity,r=0
  for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){
   const dx=wx-23*(i+.12+.76*hash(i,j,1)),dz=wz-23*(j+.12+.76*hash(i,j,2))
   const distance=dx*dx+dz*dz
   if(distance<d){d=distance;r=hash(i,j,3)}
  }
  // A few scattered trees soften the boundaries between stands.
  if(hash(Math.round(wx*4),Math.round(wz*4),4)<.09)return varied
  if(state.map===2)return r<.46?2:5
  if(r<.079)return 0
  if(r<.40)return varied%2?1:3
  return r<.69?(varied%2?2:4):5
 }
 const timber=[
  {r:.19,bark:'#553b2b',grain:'#3c281d',root:'#63422a'},
  {r:.25,bark:'#89583a',grain:'#583921',root:'#67422b'},
  {r:.137,bark:'#dfdcd0',grain:'#4e453e',root:'#827466'},
  {r:.223,bark:'#897f70',grain:'#625b50',root:'#6d6051'},
  {r:.17,bark:'#664331',grain:'#3c241c',root:'#593729'}
 ]
 function kind(area,variant=0){
  return catalog[area===1?1:(area===2?mountain:forest)[variant%6]??0]
 }
 const wood=(area,v)=>timber[catalog.indexOf(kind(area,v))]
 // In the logging scene the cut sections supply the lower trunk. Keep the
 // top at its original height and fan low limbs out from the last crosscut.
 function draw(w,area,variant=0,detail=false,cut=0){
  const species=kind(area,variant)
  if(species===catalog[0]||species===catalog[1])return false
  const birch=species===catalog[2],maple=species===catalog[4],snow=area===2
  const {sin,cos,PI}=Math,{rod,tri,quad}=w
  // The same crown, colour and branch positions at both detail levels.
  // No draws from the world RNG or per-instance textures/materials.
  let seed=32451+variant*419+area*12971
  const random=(a,b)=>a+(b-a)*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const h=(birch?6.9:maple?4.6:6.35)*random(.95,1.12)
  const {r,bark,root:branch}=wood(area,variant)
  const leaf=snow?['#61706b','#aabcc1','#f2f6ff']:maple?['#92252d','#c43d24','#ec7327']:
   birch?['#53763a','#709437','#a2b948']:['#2e5735','#427537','#739733']
  const shift=([x,y,z],a,d,lift)=>[x+d*cos(a),y+lift,z+d*sin(a)]
  const turn=random(0,PI*2),lean=birch?.21:maple?.39:.25
  const root=[0,cut||-.42,0],forkHeight=h*(maple?.29:.39)
  const fork=shift([0,0,0],turn,lean,forkHeight)
  const tip=shift(fork,turn+1.95,lean*1.4,h*.91-fork[1])
  const stem=f=>fork.map((v,i)=>v+f*(tip[i]-v))
  const arms=[]
  for(let i=0;i<9;i++){
   const f=i/9,a=turn+i*2.4+random(-.14,.14)
   const start=stem(f*.95),length=(birch?.85:maple?1.44:1.38)*(1-f*f*.74)*random(.83,1.14)
   const spread=(birch?.75:maple?1.02:1.19)*(1-f*.23)*random(.92,1.16)
   const up=h*(birch?.118:.093)*random(.75,1.19)
   const joint=shift(start,a-.14,length*.53,up*.23)
   arms.push({a,start,joint,end:shift(start,a,length,up),spread})
  }
  if(forkHeight>cut)rod(root,fork,r*(1-.26*cut/forkHeight),bark,r*.74,detail?12:7)
  rod(forkHeight>cut?fork:root,tip,r*.77,bark,r*.12,detail?8:5)
  if(detail){
   for(let j=0;j<6;j++){
    const a=turn+j*2.4
    const width=r*random(1.55,2.85)
    if(!cut)rod(shift(root,turn,lean*.22,.63),shift([0,-.095,0],a,width,0),r*.52,branch,r*.09,5)
   }
  }
  if(birch){
   // Horizontal black lenticels wrapping around the pale tapered trunk.
   for(let j=0;j<(detail?52:15);j++){
    const f=random(.13,.99),p=root.map((v,i)=>v+(fork[i]-v)*f)
    const a=j*2.4,d=r*(1-.26*f)+.004,u=random(.15,.45),k=random(.011,.046)
    const on=(t,y)=>shift(p,a+t,d,y)
    if(forkHeight>cut)quad(on(-u,0),on(0,k),on(u*.87,k*.37),on(.08,-k*.48),j%3?'#4e453e':'#958576')
   }
  }
  // Uneven, overlapping sprays rather than a single solid crown. Only the
  // close mesh has forked twigs, hanging tips and pairs of individual leaves.
  function spray(p,a,size,light){
   const height=size*(birch?.89:maple?.44:.66)
   const top=shift(p,a,-.14*size,height*.91),bottom=shift(p,a,.12*size,-height*.54)
   const small=size<.68,n=detail?(small?5:8):4,edge=[],crown=[]
   for(let j=0;j<n;j++){
    const angle=a+j*2*PI/n
    edge.push(shift(p,angle,size*random(.67,1.04),height*random(-.32,.45)))
    crown.push(shift(p,angle+.36,size*random(.37,.82),height*random(.39,1.12)))
   }
   for(let j=0;j<n;j++){
    const from=edge[j],to=edge[(j+1)%n],high=crown[j],prev=crown[(j+n-1)%n]
    tri(top,high,prev,leaf[snow||j%3?2:1],light*random(.79,1.19))
    tri(prev,high,from,leaf[snow||j%4===0?2:1],light*random(.79,1.16))
    tri(high,to,from,leaf[snow?1:0],light*random(.88,1.29))
    tri(bottom,from,to,leaf[j%3?0:1],light*random(.68,.96))
    if(!detail)continue
    const angle=a+j*2*PI/n
    for(let k=small?1:0;k<2;k++){
     const start=k?from:high
     const d=size*random(.18,.4),theta=angle+random(-.37,.42)
     const end=shift(start,theta,d,height*random(k?(birch?-.57:-.33):-.17,k?.16:.26))
     const left=shift(start,theta+1.57,d*.73,height*.06)
     const right=shift(start,theta-1.57,d*.59,-height*.12)
     tri(left,start,end,leaf[k?1:2],light)
     tri(right,end,start,leaf[k?0:1],light)
     const tip=shift(end,theta-.47,.11*size,-size*(birch?.22:.093))
     tri(start,tip,shift(end,theta+.96,size*.093,0),leaf[k?1:2],light*random(.83,1.25))
    }
   }
  }
  for(const [i,{a,start,joint,end,spread}] of arms.entries()){
   const radius=r*(.47-i*.029)
   const origin=start[1]<cut?root:start
   if(detail){
    if(joint[1]<cut)joint[1]=cut+.015
    rod(origin,joint,radius,bark,radius*.67,5)
    rod(joint,end,radius*.7,branch,radius*.19,4)
    const twin=shift(joint,a+.93,spread*.57,spread*.32)
    rod(joint,twin,radius*.46,branch,radius*.08,3)
    spray(twin,a+.93,spread*.57,.77+i*.027)
   }else rod(origin,end,radius,branch,radius*.18,3)
   spray(end,a,spread,.85+i*.035)
  }
  spray(tip,turn,birch?.77:1,1.16)
  return true
 }
 return {kind,draw,catalog,variant,wood}
})()
if(typeof module!=='undefined')module.exports=ForestTrees
