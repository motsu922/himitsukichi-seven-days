// Camp-local metres. The outer cliff, the vaulted room and each passage meet
// at shared edges. Only the walls occupy ground, leaving the full plot free.
function CampCave(w,x,y,z,map){
 const T=THREE,{sin,cos,PI,abs,min,max,hypot,sqrt}=Math
 const root=new T.Group(),walls=[]
 root.name='CampCave';root.position.set(x,y,z)
 const rock=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:.94})
 // Project the site's rock and lichen in local metres, including the underside
 // of the arches. The triangulation can then follow the stone's actual breaks.
 if(w.granite)rock.onBeforeCompile=shader=>{
  shader.uniforms.stoneFace={value:w.granite}
  shader.uniforms.lichen={value:w.moss||w.granite}
  shader.vertexShader='varying vec3 vRock;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRock=position;')
  shader.fragmentShader=`varying vec3 vRock;
   uniform sampler2D stoneFace,lichen;
   `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 n=normalize(cross(dFdx(vRock),dFdy(vRock)));
    vec3 p=vRock*vec3(.218,.307,.218);
    vec3 a=pow(abs(n),vec3(4.));
    a/=max(.001,a.x+a.y+a.z);
    vec3 grit=texture2D(stoneFace,p.zy).rgb*a.x+texture2D(stoneFace,p.xz).rgb*a.y+texture2D(stoneFace,p.xy).rgb*a.z;
    vec3 moss=texture2D(lichen,.55*p.xz+vec2(.045,.28)*p.y).rgb;
    float height=dot(grit,vec3(.25,.60,.15));
    float layer=p.y*6.7+.74*sin(p.x*2.4+p.z*.9)+.85*height;
    float vein=pow(max(0.,sin(layer)),14.);
    float growth=smoothstep(.39,.81,n.y*.59+.92*moss.g-.30*height);
    diffuseColor.rgb*=mix(.32+grit*grit*3.52,vec3(.48,.72,.23)*(.58+2.4*moss),growth)*(1.-.22*vein);
    float relief=(height-.11*vein)*.072;`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 u=cross(dy,normal),v=cross(normal,dx);
    float area=dot(dx,u);
    normal=normalize(normal-clamp((u*dFdx(relief)+v*dFdy(relief))*sign(area)/max(1.e-6,abs(area)),vec3(-.36),vec3(.36)));`)
 }
 let seed=271+map*1721
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const field=(u,v)=>w.ground(x+u,z+v)-y
 const ripple=(u,v)=>.42*sin(.61*u+.41*v)+.28*cos(1.78*u-.79*v)+.30*sin(2.57*v+.713*u)
 const orient=(side,u,v)=>side===0?[u,v]:side===1?[v,-u]:side===2?[-u,-v]:[-v,u]
 const mix=(a,b,t)=>a+(b-a)*t
 const outside=new T.Color(['#a29682','#ac8867','#a6acb1','#a58b75'][map])
 const inside=new T.Color('#727776'),calcite=new T.Color('#aca08b'),lichen=new T.Color(map===2?'#d7e4e6':'#77834a')
 let positions=[],colors=[],indices=[]
 function point(u,h,v,col,amount=1){
  const n=positions.length/3
  positions.push(u,h,v)
  colors.push(col.r*amount,col.g*amount,col.b*amount)
  return n
 }
 const coord=(n,k)=>positions[n*3+k]
 function join(a,b){
  for(let j=1;j<a.length;j++)indices.push(a[j-1],a[j],b[j],a[j-1],b[j],b[j-1])
 }
 function finish(name){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,rock)
  mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=true
  root.add(mesh)
  positions=[];colors=[];indices=[]
  return mesh
 }
 // A broken ledge, fallen block or hanging calcite tooth, formed from a
 // small number of differently weathered elliptical sections.
 function outcrop(u,h,v,r,dy,tint,tooth=false){
  const n=tooth?6:8,angle=rand()*PI,lean=(rand()-.5)*r*.8
  const sides=Array.from({length:n},()=>.67+.42*rand())
  let prev
  for(const [t,size,shade] of tooth?[[0,1,.75],[.35,.63,.98],[.83,.2,.78],[1,0,1]]:[[0,.81,.39],[.44,1,.83],[.88,.73,1],[1,0,1.18]]){
   const row=[]
   for(let j=0;j<n;j++){
    const a=angle+j*2*PI/n,d=size*r*sides[j]
    row.push(point(u+cos(a)*d+t*lean,h+dy*t+size*dy*(rand()-.5)*.15,v+sin(a)*d*.83,tint,shade*(.86+rand()*.28)))
   }
   row.push(row[0])
   if(prev)join(prev,row)
   prev=row
  }
 }
 // The arch springs and crown stay above the local land even at a sloped
 // site. All quadrant corners use the same height and radius functions.
 let base=0
 for(let u=-12;u<=12;u+=4)for(let v=-12;v<=12;v+=4)base=max(base,field(u,v))
 const ceiling=base+8.35,edges=[[],[]],count=18
 for(let side=0;side<4;side++){
  const gap=CampCave.gaps[side],opening=side===0?8:5
  const lower=[],upper=[]
  for(let outer=0;outer<2;outer++){
   let prev
   for(let k=0;k<=10;k++){
    const t=k/10,row=[]
    for(let j=-count;j<=count;j++){
     const q=abs(j),a=min(1,q/opening),sign=Math.sign(j)
     const R=outer?17.25-3.65*t*t:11.52-.48*t*t
     const p=sign*mix(gap*a,R,max(0,(q-opening)/(count-opening)))
     const [U,V]=orient(side,p,R),s=ripple(U,V)
     const fracture=sin(k*2.68+.43*sin(.77*U)+.7*cos(.58*V))
     const radius=R+(outer?.62:.31)*s+(outer?.32:.19)*fracture
     const along=p+sign*(radius-R)*max(0,(q-opening)/(count-opening))
     const [u,v]=orient(side,along,radius)
     const spring=q<=opening
     const [fu,fv]=orient(side,p,outer?17.25:11.52)
     const ground=field(fu,fv)
     const bottom=spring?ground+3.35+(side===0?3.18:1.67)*sqrt(1-a*a)+.45*s:ground-1.8
     const top=ceiling+(outer?1.45:0)+.63*s+.37*cos(.57*U-.33*V)
     const h=mix(bottom,max(bottom+.6,top),t)+sin(t*PI)*.31*ripple(u+k,v)
     const tint=outer?outside:inside
     const shade=(.87+.12*s+.15*fracture)*(k||spring?1:.28)
     row.push(point(u,h,v,tint,shade))
     if(k===10&&j<count)edges[outer].push([u,h,v])
    }
    if(prev)join(prev,row)
    else lower.push(row)
    prev=row
   }
   upper.push(prev)
  }
  // The soffit is a continuous surface between both mouths of the passage.
  let previous=lower[0]
  for(let k=1;k<=6;k++){
   const t=k/6
   const ring=k===6?lower[1]:lower[0].map((n,j)=>{
    const at=i=>mix(coord(n,i),coord(lower[1][j],i),t)
    const u=at(0),v=at(2),h=at(1)+sin(PI*t)*(.32*ripple(u,v)-.11)
    if(k===2||k===5){
     if(abs(j-count)<opening&&rand()<.7){
      const length=min(1.96,h-field(u,v)-2.4)
      if(length>.3)for(let m=0;m<3;m++)outcrop(u+.18*m,h+.38,v-.1*m,.24+rand()*.16,-.38-length*(.4+.56*rand()),calcite,true)
     }
    }
    return point(u,h,v,inside,.58+.36*t+.15*rand())
   })
   join(previous,ring);previous=ring
  }
  join(upper[0],upper[1])
  for(const sign of [-1,1]){
   for(let i=0;i<20;i++){
    const outer=i>=8
    const r=.34+rand()*(outer?1.39:.64)
    const [u,v]=orient(side,sign*(gap+r+rand()*(10-gap)),outer?17.1:11.37+r*.53)
    outcrop(u,field(u,v)-r*.4,v,r,r*(.91+rand()*1.37),i%5?outer?outside:inside:lichen)
   }
  }
  walls.push(finish('Cave passage '+side))
 }
 // Two differently shaped shells leave a thick, irregular stone vault.
 for(let outer=0;outer<2;outer++){
  const tint=outer?outside:inside,steps=outer?15:9
  let prev
  for(let k=0;k<steps;k++){
   const t=k/steps
   const row=edges[outer].map(([a,b,c])=>{
    const u=mix(a,outer?-3.65:0,t),v=mix(c,outer?-2.8:0,t)
    const wave=ripple(u,v),blend=sin(PI*t)
    const h=mix(b,ceiling+(outer?11:2.7),t)+blend*(outer?2.9+.9*wave+1.25*sin(u*.87-v*.38):.65*wave)
    const cap=outer&&map===2&&t>.43+.14*wave
    return point(u,h,v,cap?lichen:tint,(outer?.97:.73)+wave*.15+.16*rand())
   })
   row.push(row[0])
   if(prev)join(prev,row)
   prev=row
  }
  const top=point(outer?-3.65:0,ceiling+(outer?11:2.7),outer?-2.8:0,outer&&map===2?lichen:tint)
  for(let i=1;i<prev.length;i++)indices.push(prev[i-1],prev[i],top)
 }
 const roof=finish('Cave vault')
 w.scene.add(root)
 function frame(t,within){
  const eye=w.cam.position,dx=eye.x-x,dz=eye.z-z
  // At eye level the player can inspect the ceiling. From above the camp,
  // remove only stone between the orbit camera and the interior.
  roof.visible=!within||eye.y-y<ceiling-1.25
  for(let i=0;i<4;i++){
   const [,distance]=orient((4-i)%4,dx,dz)
   walls[i].visible=!within||distance<10.4
  }
 }
 function dispose(){
  root.removeFromParent()
  for(const mesh of root.children)mesh.geometry.dispose()
  rock.dispose()
 }
 return {root,frame,dispose}
}
if(typeof module!=='undefined')module.exports=CampCave
CampCave.gaps=[6.1,3.25,3.25,3.25]
CampCave.obstacles=(x,z)=>CampCave.gaps.flatMap((gap,side)=>{
 const radius=17.6,inner=10.8,depth=radius-inner,width=radius-gap
 return [-1,1].map(sign=>{
  const near=(side<2?1:-1)*(inner+depth*.5),along=sign*(gap+width*.5)
  return side%2?{x:x+near,z:z+along,w:depth,d:width}:{x:x+along,z:z+near,w:width,d:depth}
 })
})
