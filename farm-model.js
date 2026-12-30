// 1.75 × 1.25 m. All geometry is local and batched with the surrounding camp.
function FarmModel(w,p){
 const {sin,cos,PI}=Math,{box,tri,rod}=w
 const crop=p.crop,stage=p.growth||0,wet=p.wet
 const colors={1:'#458956',2:'#996329',10:'#cf4433',19:'#2e8044',20:'#ed355d',21:'#add94b',22:'#e23e20',23:'#f78c27',24:'#95c82e',25:'#f3c238',26:'#326636',[Farm.coffee]:'#bb2931'}
 const earth=wet?'#483226':'#805335',ridge=wet?'#60412f':'#a36e45'
 const quad=(a,b,c,d,color)=>{tri(a,b,c,color);tri(a,c,d,color)}
 box(0,.042,0,1.6,.084,1.1,earth)
 // Faceted fieldstones, without advancing the world's random stream.
 function stone(x,z,i,side){
  const color=['#83786a','#998c77','#726c61','#a79783'][i%4]
  const rim=[],top=[],h=.125+.024*sin(i*4)
  for(let j=0;j<5;j++){
   const a=j*PI*.4+.38*sin(i),dx=cos(a)*(side?.069:.099),dz=sin(a)*(side?.104:.068)
   rim.push([x+dx,.012,z+dz])
   top.push([x+dx*.8,h+.018*cos(i+j),z+dz*.76])
  }
  for(let j=0;j<5;j++){
   const k=(j+1)%5
   quad(rim[j],top[j],top[k],rim[k],color)
   tri([x,h+.021,z],top[k],top[j],color)
  }
 }
 for(const s of [-1,1]){
  for(let i=0;i<9;i++)stone((i-4)*.19,s*.553,i+2+s,false)
  for(let i=0;i<5;i++)stone(s*.802,(i-2)*.192,i+6+s,true)
 }
 function leaf(x,y,z,a,len,width,lift,color){
  const dx=cos(a),dz=sin(a),origin=[x,y,z],tip=[x+dx*len,y+lift,z+dz*len]
  const mid=s=>[x+dx*len*.48-dz*width*s,y+lift*.61+.014,z+dz*len*.48+dx*width*s]
  quad(origin,mid(1),tip,mid(-1),color)
 }
 // Two compact coffee shrubs with paired glossy leaves. Ivory blossoms
 // along the wood give way to scarlet fruit at the same nodes.
 function coffee(x,z,angle){
  const scale=[.25,.53,.84,1][stage],height=.91*scale
  const apex=.13+height
  rod([x,.125,z],[x,apex,z],.022*scale,'#715136',.009*scale,6)
  for(let k=0;k<=stage;k++){
   const y=.13+height*(.33+.175*k),a=angle+k*1.56
   const len=(.237-.018*k)*scale
   for(const dir of [1,-1]){
    const dx=dir*cos(a),dz=dir*sin(a),heading=a+(dir<0?PI:0)
    const pt=(u,offset=0)=>[x+dx*len*u-dz*offset,y+u*.103*scale,z+dz*len*u+dx*offset]
    rod(pt(0),pt(1),.009*scale,'#61743b',.005*scale,4)
    for(const side of [-1,1]){
     leaf(...pt(.60),heading+side*1.16,.179*scale,.056*scale,-.022*scale,side===1?'#195032':'#33783f')
     leaf(...pt(1),heading+side*.45,.145*scale,.042*scale,.014*scale,k===stage?'#74a84d':'#276139')
    }
    if(stage<2||k>2)continue
    for(let t=0;t<3;t++){
     const [bx,by,bz]=pt(.29+.19*t,(t%2?.026:-.026)*scale)
     if(stage===2){
      for(let j=0;j<5;j++)leaf(bx,by,bz,a+j*PI*.4,.036,.013,.012,'#fff4d1')
     }else{
      const shade=['#be1929','#e84b2b','#a6182d'][t],ring=[]
      for(let j=0;j<5;j++)ring.push([bx+.031*cos(j*PI*.4),by-.018,bz+.031*sin(j*PI*.4)])
      for(let j=0;j<5;j++){
       const m=(j+1)%5
       tri([bx,by+.022,bz],ring[m],ring[j],shade)
       tri([bx,by-.055,bz],ring[j],ring[m],shade)
      }
     }
    }
   }
  }
  for(const dir of [-1,1])leaf(x,apex,z,angle+dir*PI/2,.13*scale,.04*scale,.073*scale,'#8cbb58')
 }
 function vegetable(x,b,a,size){
  const scale=size*(stage===1?.65:1),height=[.23,.09,.15,.55,.18,.32,.92,.11][crop-19]*scale
  const top=.13+height,ripe=stage===3
  const sprout=crop===19||crop===20||crop===21||crop===23
  const leafy=crop===21,stem=crop===25?.021:.009
  if(!sprout)rod([x,.127,b],[x,top,b],stem,'#65823d',stem*.65,5)
  const n=stage*3+1
  for(let i=0;i<n;i++){
   const theta=a+i*2.4,frac=i/n
   const y=sprout?.13:top-height*(.83-.8*frac)
   const lift=sprout?height*(.6+frac*.56):crop===25?.138*scale:.036*scale
   const span=(crop===25?.24:crop===26?.193:.149)*scale*(1-frac*.49)
   const width=(leafy?.097:crop===19||crop===26?.072:crop===23?.016:.039)*scale
   const color=(leafy?['#78ac37','#b8dd59','#cae979']:crop===19?['#277345','#499d45','#5aaf62']:['#3a712b','#659432','#83ab46'])[i%3]
   leaf(x,y,b,theta,span,width,lift,color)
   if(crop===19){
    leaf(x,y+.002,b,theta,span*.59,.009*scale,lift*.69,'#c2db71')
   }else if(leafy||crop===23){
    leaf(x,y,b,theta+.21,span*.91,width*.79,lift*.85,'#95c840')
   }
  }
  if(stage===1||crop===19||crop===21)return
  if(crop===20||crop===23){
   const r=(crop===20?.064:.043)*scale
   rod([x,.125,b],[x,.13+r,b],r,colors[crop],r*.68,8)
  }else if(crop===22){
   rod([x-.025,.1,b],[x-.025,.76,b],.011,'#a47747',.01,5)
   for(let j=0;j<3;j++){
    const dx=x+(j===1?-.081:.08),z=b+.053,y=top-(.08+j*.11)*scale
    const r=(ripe?.046:.027)*scale,c=ripe?j===1?'#f86e19':'#e5311e':'#a5ca3b'
    rod([x,y+.067,b],[dx,y+r,z],.005,'#6a8234',.004,4)
    rod([dx,y-r,z],[dx,y,z],.46*r,c,r,6)
    rod([dx,y,z],[dx,y+r,z],r,c,.45*r,6)
   }
  }else if(crop===24){
   for(let j=0;j<4;j++){
    const y=top-(.041+j*.038)*scale,d=j%2?.056:-.056
    rod([x,y,b],[x+d,y-.091*scale,b+.034],ripe?.023:.012,j%2?'#bad948':'#94ca36',.009,5)
   }
  }else if(crop===25){
   const y=top-height*.41,c=ripe?'#ffc929':'#99bc38'
   rod([x,y,b],[x+.097,y+.233*scale,b+.048],.052*scale,c,.036*scale,8)
   for(const dir of [-1,1])leaf(x,y,b,dir*.68,.111*scale,.048*scale,.15*scale,'#95bb3b')
   if(ripe)for(const d of [-1,0,1])rod([x,top,b],[x+d*.052,top+.114,b],.012,'#e3bd70',.003,4)
  }else if(crop===26){
   const r=ripe?.102:.052,y=.132+r*.71,z=b+.053
   for(let i=0;i<6;i++){
    const dx=x+r*.48*cos(i*PI/3),dz=z+r*.48*sin(i*PI/3)
    rod([dx,.13,dz],[dx,y+r*.62,dz],r*.57,i%2?'#386638':'#60872b',r*.4,5)
   }
   rod([x,y,z],[x+.013,y+r,b+.053],.016,'#c0993f',.012,4)
  }
 }
 for(let row=-1;row<=1;row++){
  const z=row*.329
  // Ridge profiles leave a narrow irrigation channel on either side.
  const profile=[[-.153,.081],[-.072,.129],[.072,.129],[.153,.081]]
  const left=profile.map(([d,y])=>[-.748,y,z+d])
  const right=left.map(([,y,v])=>[.748,y,v])
  for(let i=0;i<3;i++)quad(left[i],left[i+1],right[i+1],right[i],i===1?ridge:earth)
  quad(...left,earth);quad(...right,earth)
  if(wet)box(0,.086,z+.158,1.445,.005,.024,'#635c50')
  if(!colors[crop])continue
  if(crop===Farm.coffee){
   if(!row){coffee(-.36,-.05,.64);coffee(.36,.04,-.26)}
   continue
  }
  for(let col=0;col<4;col++){
   if((crop===22||crop===25||crop===26)&&(!row||crop===26&&col%2))continue
   const a=col*2.4+row*1.31,x=(col-(crop===26?1:1.5))*.344+.012*cos(a),b=z+.019*sin(a)
   if(!stage){
    box(x,.131,b,.057,.009,.037,'#39271b',a)
    box(x,.136,b,.021,.008,.012,'#dcbd75',a)
    continue
   }
   const size=[0,.39,.73,1][stage]*(.94+.06*sin(a))
   if(crop>=19){vegetable(x,b,a,size);continue}
   const tall=crop===1?.265:crop===2?.18:.094,y=.128+tall*size
   rod([x,.125,b],[x,y,b],.009,'#648038',.005,4)
   const count=stage===1?3:stage===2?5:8
   for(let j=0;j<count;j++){
    const h=.129+(y-.129)*(.18+j/count*.79)
    const color=crop===1?['#317352','#57914c','#8bb955']:crop===2?['#41632b','#62913c','#9eb749']:['#265d31','#368047','#73a944']
    leaf(x,h,b,a+j*2.4,(.164-j*.008)*size,(crop===1?.038:.059)*size,(.014+j*.011)*size,color[j%3])
   }
   if(stage!==3)continue
   if(crop===10){
    for(const s of [-1,1]){
     const dx=x+.082*s,dz=b+.063
     rod([dx,.141,dz],[dx,.206,dz],.011,s===1?'#df291c':'#fc5830',.039,6)
     leaf(dx,.206,dz,a,.043,.025,.016,'#629b3e')
    }
   }else if(crop===2){
    rod([x+.088,.129,b+.05],[x+.101,.167,b+.05],.045,'#be9250',.029,7)
    for(let j=0;j<5;j++)leaf(x,y,b,j*PI*.4,.046,.018,.018,'#e3c9f1')
   }else{
    rod([x,y-.01,b],[x,y+.101,b],.021,'#d9b7f3',.005,5)
   }
  }
 }
 // Slatted marker with a crop-coloured inset and two dark pegs.
 box(-.676,.25,-.476,.038,.458,.036,'#81512e')
 box(-.676,.442,-.459,.276,.13,.035,'#dba261')
 box(-.676,.442,-.439,.162,.086,.009,colors[crop]||'#916541')
 for(const x of [-.78,-.572])box(x,.442,-.438,.014,.014,.008,'#60462f')
}
