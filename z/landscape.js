// YAEIwithZ / forest. The original ForestTrees models are built once per
// species. Everything, including collision, uses the same seeded stand map.
window.ZLandscape = (() => {
  'use strict'
  const T=THREE, {sin,cos,abs,min,max,hypot,PI}=Math, tau=PI*2
  const V=(...p)=>new T.Vector3(...p)
  const clamp=x=>min(1,max(0,x))
  function sequence(seed){
    return (a=0,b=1)=>a+(b-a)*((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  }
  // YAEI world.js branch texture. The transparent edges break up the
  // silhouette of every whorl of pine needles, even when viewed from below.
  function makeFir(){
    const cvs=document.createElement('canvas');cvs.width=cvs.height=512
    const ctx=cvs.getContext('2d')
    let n=104
    const random=()=>{n=(n*16807)%2147483647;return n/2147483647}
    function stroke(x,y,X,Y,w,tone){
      ctx.strokeStyle='rgb('+tone+','+tone+','+tone+')';ctx.lineWidth=w
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
    }
    function stem(x,y,X,Y,size,level){
      stroke(x,y,X,Y,size,level===2?95:153)
      const dx=X-x,dy=Y-y,a=Math.atan2(dy,dx)
      const count=level===2?34:level===1?18:12
      for(let i=0;i<count;i++){
        const f=(i+.5)/count,theta=a+(i%2?1:-1)*(.36+random()*.82)
        const u=x+f*dx,v=y+f*dy,l=(level===2?179:level===1?58:18)*(.76+random()*.51)*(1-f*.75)
        if(level)stem(u,v,u+Math.cos(theta)*l,v+Math.sin(theta)*l,size*.42,level-1)
        else stroke(u,v,u+Math.cos(theta)*l,v+Math.sin(theta)*l,1.7+random()*2.3,110+Math.floor(random()*144))
      }
    }
    stem(256,511,249,54,13,2)
    const tex=new T.CanvasTexture(cvs);tex.anisotropy=2;return tex
  }
  // Adapt ForestTrees' immediate-mode branches and blades to shared meshes.
  function batch(){
    const xyz=[],uv=[],rgb=[],indices=[],tint=new T.Color()
    function vertex(p,u,v,c,light=1){
      tint.set(c).multiplyScalar(light)
      xyz.push(...p);uv.push(u,v);rgb.push(tint.r,tint.g,tint.b)
      return xyz.length/3-1
    }
    function tri(a,b,c,color,k=1){
      indices.push(vertex(a,0,0,color,k),vertex(b,1,0,color,k),vertex(c,.5,1,color,k))
    }
    function quad(a,b,c,d,color,k=1){
      const i=vertex(a,0,0,color,k)
      vertex(b,1,0,color,k);vertex(c,1,1,color,k);vertex(d,0,1,color,k)
      indices.push(i,i+1,i+2,i,i+2,i+3)
    }
    function rod(a,b,r,color,r2=r,n=6){
      const axis=V(...b).sub(V(...a)),len=axis.length()
      const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.normalize())
      const base=xyz.length/3, point=V()
      for(let i=0;i<=n;i++){
        const a0=i*tau/n
        point.set(cos(a0),0,sin(a0)).applyQuaternion(q)
        vertex(a.map((v,j)=>v+point.getComponent(j)*r),i/n,0,color,.81)
        vertex(b.map((v,j)=>v+point.getComponent(j)*r2),i/n,len*.44,color,1.2)
        const k=base+i*2
        if(i<n)indices.push(k,k+1,k+2,k+2,k+1,k+3)
        if(i>0&&i<n-1)indices.push(base+1,k+3,k+1)
      }
    }
    function finish(){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setIndex(indices);g.computeVertexNormals()
      return g
    }
    return {vertex,triangle:(a,b,c)=>indices.push(a,b,c),tri,quad,rod,finish}
  }

  const clearings=[[19,0],[-19,0],[0,19],[0,-19],[26,26],[-26,26],[26,-26],[-26,-26]]
  function verge(x,z){
    const dx=abs(x-2.4*sin(z*.325)-.72*sin(z*.69)),dz=abs(z+1.8*sin(x*.336)+.8*sin(x*.62))
    let f=min(dx-1.3,dz-1.2,hypot(x,z)-5.9)
    for(const [a,b] of clearings)f=min(f,hypot(x-a,z-b)-2.6)
    return f
  }
  function hill(x,z){
    const d=max(0,max(abs(x),abs(z))-33)
    return d*(.23+.105*cos(.19*x+.06*z)+.08*sin(.23*z-.07*x)+.042*cos(.56*x+.53*z))
  }
  function create(scene,texture,reserved=[]){
    const rand=sequence(28071996),obstacles=[]
    const objects=new Map()
    // A collision primitive and a render instance need not be one-to-one.
    // Keep the seeded placement sequence independent of gameplay and effects.
    function object(kind,x,z,height){
      const id=objects.size+1
      const o={objectId:'forest-'+id,kind,x,z,height,parts:[],shadows:[],state:null,
        axis:V(-1,0,sin(id*3.71)).normalize(),damage:0,fall:0,flash:0}
      objects.set(o.objectId,o)
      return o
    }
    function collider(o,x,z,r){
      const {kind,objectId,height}=o
      const hit={x,z,r,kind,objectId,height}
      if(kind==='log'){hit.objectX=o.x;hit.objectZ=o.z}
      obstacles.push(hit)
    }
    const root=new T.Group()
    root.name='YAEI · 夜の林道'
    scene.add(root)
    function tile(name){
      const map=texture(name)
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=2
      return map
    }
    const barkMap=tile('bark_brown_01.jpg'),stoneMap=tile('rock_face_03.jpg')
    const plain=(opt={})=>new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,...opt})
    const time={value:0},player={value:V()},facing={value:new T.Vector2(0,1)}
    // Cut a sightline only in front of the action camera. A low collar remains
    // visible on every clipped trunk, so its collision is never invisible.
    function plant(opt,sway,cut=false){
      const mat=plain(opt)
      mat.customProgramCacheKey=()=>String(sway)+'/'+cut
      mat.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,{zTime:time,zPlayer:player,zView:facing})
        shader.vertexShader='uniform float zTime; uniform vec3 zPlayer; uniform vec2 zView; varying float conceal;\n'+shader.vertexShader
        shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vec2 base = instanceMatrix[3].xz;
          float wind = sin(zTime*1.48+base.x*.5+base.y*.47)+.32*sin(zTime*3.1+base.y);
          transformed.x += ${sway.toFixed(3)}*max(0.,position.y)*wind;
          ${cut?`
          vec2 rel = base-zPlayer.xz;
          float front = dot(rel,zView);
          float edge = abs(dot(rel,vec2(zView.y,-zView.x)));
          float reach = smoothstep(-5.4,-3.1,front)*(1.-smoothstep(5.5,9.5,edge));
          conceal = reach*zPlayer.y;
          if(conceal>=1.) transformed.y=-2.;
          `:''}
        `)
        if(cut){
          // Screen-door fade keeps the full crown silhouette during motion.
          // It never stretches a branch down into the ground plane.
          shader.fragmentShader='varying float conceal;\n'+shader.fragmentShader.replace(
            '#include <clipping_planes_fragment>',`
            #include <clipping_planes_fragment>
            if(conceal>0. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))) < conceal) discard;
          `)
        }
      }
      return mat
    }
    const trunks=plant({map:barkMap,color:0xffedda},0,true)
    const fir=plant({map:makeFir(),alphaTest:.39},.009,true)
    const leaves=ForestTrees.leafTexture(T)
    const canopy=plant({map:leaves,alphaTest:.35},.012,true)
    const herbs=plant({map:leaves,alphaTest:.36},.045)
    const grass=plant({},.13)
    const rough=plain({map:stoneMap,vertexColors:false})
    const wood=plain({map:barkMap,vertexColors:false})
    const mats=plain()
    const placements=[]
    function createBatch(geo,material,cast=false,range=29){
      const batch={geo,material,cast,range,entries:[]}
      placements.push(batch)
      return batch
    }
    const add=(group,x,y,z,angle,sx,sy=sx,sz=sx,tone=1,owner=null)=>{
      const m=new T.Matrix4().makeRotationY(angle).scale(V(sx,sy,sz)).setPosition(x,y,z)
      const p={x,z,m,tone,owner,slot:-1}
      group.entries.push(p)
      if(owner)owner.parts.push({g:group,p})
    }
    const leafShadows=typeof matchMedia==='function'&&!matchMedia('(pointer:coarse)').matches
    function forestModel(v){
      const body=batch(),crown=batch(),conifer=v===5||v===7
      ForestTrees.draw({...body,needles:crown.quad,leaves:crown.quad},0,v,false)
      // Bark albedo already supplies a mid brown: lift the model's tint
      // before multiplying it by the map.
      const g=body.finish(),c=g.attributes.color
      for(let i=0;i<c.count*3;i++)c.array[i]=min(1.5,.29+c.array[i]*4)
      const radius=ForestTrees.wood(0,v).r
      // The cut cap and root flare remain when the crown is out of sight.
      const collar=batch()
      collar.rod([0,-.08,0],[0,.52,0],radius*1.5,0xe0c9b4,radius*.86,9)
      const stump=createBatch(collar.finish(),wood,true,27)
      return {radius,stump,stem:createBatch(g,trunks,true,45),top:createBatch(crown.finish(),conifer?fir:canopy,leafShadows,45)}
    }
    const models=[7,5,1,6].map(forestModel)
    const stains=[]
    const free=(x,z,r)=>reserved.every(a=>(x-a.x)**2+(z-a.z)**2>(a.r+r)**2)
    const open=(x,z,r)=>free(x,z,r)&&obstacles.every(a=>(x-a.x)**2+(z-a.z)**2>(a.r+r)**2)
    function tree(x,z,outside=false){
      const t=rand()+.16*sin(x*.37+z*.21)
      const m=models[t<.43?0:t<.74?1:t<.91?2:3]
      const scale=rand(.81,1.38)*(outside?1.13:1),w=scale*rand(.9,1.2),r=m.radius*w
      const angle=rand(0,tau),y=hill(x,z)
      const owner=outside?null:object('tree',x,z,1.3+.5*scale)
      add(m.stump,x,y,z,angle,w,scale,w,1,owner)
      add(m.stem,x,y,z,angle,w,scale,w,rand(.8,1.1),owner)
      add(m.top,x,y,z,angle,w,scale,w,rand(.76,1.35),owner)
      if(owner)collider(owner,x,z,r+.09)
      stains.push([x,z,2.2*w,.63,owner],[x,z,.85*w,.65,owner])
    }
    // Leave a clear eastern approach for the low, oblique camp view.
    for(let i=0;i<112;i++){
      for(let attempt=0;attempt<25;attempt++){
        let x=rand(-31,31),z=rand(-31,31)
        // Leave a notch in the first stand behind the camp. In the low
        // camera this separates the camper's silhouette from the trunks.
        if(z < -5 && z > -10 && abs(x-.62*z+1.5)<1.35){
          x+=2.45
          z-=1
        }
        if(verge(x,z)<.82||!open(x,z,2.32)||z>0&&z<11&&x>-1&&x<8)continue
        tree(x,z);break
      }
    }
    for(let i=0;i<200;i++){
      const x=rand(-46,46),z=rand(33.4,46)*(i%2===0?-1:1)
      if(i%4<2)tree(x,z,true)
      else tree(z,x,true)
    }
    // Granite outcrops, flaking stones and fallen limbs.
    const rocks=[0,1].map(d=>{
      const geom=new T.DodecahedronGeometry(1,d)
      const p=geom.attributes.position
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        const k=1+.095*sin(x*4+z*7)+.074*cos(y*5-x*3)
        p.setXYZ(i,(x+y*.17)*k,y*k,z*k)
      }
      geom.computeVertexNormals()
      return createBatch(geom,rough,!!d)
    })
    function stone(x,z,r,h,big){
      const owner=big?object('rock',x,z,h*1.2+.12):null
      add(rocks[big?1:0],x,h*.1,z,rand(0,tau),r,h,rand(.72,1)*r,rand(.72,1.45),owner)
      if(owner)collider(owner,x,z,r*.92)
      if(r>.075)stains.push([x,z,r*1.48+.3,.74,owner])
    }
    for(let i=0;i<41;i++){
      const x=rand(-30,30),z=rand(-30,30),r=rand(.52,1.42)
      if(verge(x,z)<r||!open(x,z,r+1.2))continue
      stone(x,z,r,r*rand(.58,1.1),true)
      for(let j=0;j<8;j++){
        const a=j*2.4,d=r*rand(.88,1.65),s=rand(.09,.34)
        stone(x+d*cos(a),z+d*sin(a),s,s*.62,false)
      }
    }
    const timber=batch()
    timber.rod([-1.38,.23,0],[1.38,.19,0],.24,0xe5cfbb,.184,9)
    timber.rod([-.74,.23,0],[-.47,.62,.22],.079,0xc9b5a5,.047)
    timber.rod([.41,.21,0],[.65,.44,-.24],.061,0xd5c0aa,.038)
    const log=createBatch(timber.finish(),plain({map:barkMap}),true)
    for(let i=0;i<70;i++){
      const x=rand(-30,30),z=rand(-30,30),a=rand(0,tau)
      if(verge(x,z)<1.8||!open(x,z,1.86))continue
      const owner=object('log',x,z,.7)
      add(log,x,0,z,a,1,1,1,1,owner)
      for(const k of [-1,-.5,0,.5,1]){
        const u=x+k*cos(a),v=z-k*sin(a)
        stains.push([u,v,.72,.47,owner])
        if(Number.isInteger(k))collider(owner,u,v,.43)
      }
      if(log.entries.length>=7)break
    }
    const low=batch(),high=batch(),spray=batch()
    ForestTrees.understory(low,0,1,0)
    ForestTrees.understory({...high,leaves:spray.quad},0,0,0)
    const fern=createBatch(low.finish(),grass,false,15)
    const bush=createBatch(high.finish(),mats,false,23)
    const bushLeaves=createBatch(spray.finish(),herbs,false,23)
    const blades=batch()
    for(let j=0;j<15;j++){
      const a=j*2.4,r=rand(.02,.34),h=rand(.13,.39)
      const x=r*cos(a),z=r*sin(a),w=rand(.012,.035)
      const k=blades.vertex([x-w*sin(a),-.025,z+w*cos(a)],0,0,0x3b4829)
      blades.vertex([x+w*sin(a),-.025,z-w*cos(a)],0,0,0x445331)
      blades.vertex([x+.19*cos(a),h,z+.19*sin(a)],0,1,j%5?0x9fb655:0xba9f5e,rand(.65,1.15))
      // One triangular spear, with a darker root.
      blades.triangle(k,k+1,k+2)
    }
    const clump=createBatch(blades.finish(),grass,false,17)
    const litter=batch()
    for(let j=0;j<7;j++){
      const x=rand(-.41,.43),z=rand(-.48,.41),a=rand(0,tau),w=rand(.02,.05)
      const p=(i,k,y)=>[x+w*(i*cos(a)-k*sin(a)),y,z+w*(k*cos(a)+i*sin(a))]
      litter.quad(p(-2,0,.026),p(0,.8,.006),p(2,0,.019),p(0,-1,.018),j%2?0x988954:0x775032)
    }
    const twigs=createBatch(litter.finish(),mats,false,14)
    for(let i=0;i<5100;i++){
      const x=rand(-33,33),z=rand(-33,33),a=rand(0,tau),edge=verge(x,z)
      if(!free(x,z,.1))continue
      if(i%7===0)add(twigs,x,0,z,a,rand(.53,1.32))
      if(i%11===0)stone(x,z,rand(.035,.108),rand(.02,.071),false)
      if(edge<rand(-1,.58))continue
      const patch=sin(x*1.2+cos(z*.54)*2)+sin(z*.94)+.8*sin(x*.36+z*.2)
      if(patch<-.75&&rand()<.9)continue
      const s=rand(.47,1.28)*(edge<0?.64:1)
      add(clump,x,0,z,a,s,s*rand(.68,1.13),s,rand(.52,1.13))
      if(i%12===0&&edge>.12){
        const size=.65*s
        add(fern,x,0,z,a,size)
        stains.push([x,z,.62*size,.46])
      }else if(i%14===0&&edge>.43){
        const size=.48*s
        add(bush,x,0,z,a,size)
        add(bushLeaves,x,0,z,a,size)
        stains.push([x,z,.96*size,.56])
      }
    }
    // A low, cordoned forest boundary explains where the playable area
    // ends. Posts stand one character radius beyond the movement limit.
    const fence=batch(),side=31.97,count=20
    for(let j=0;j<4;j++){
      const a=j*PI/2
      const point=(u,y,inset=0)=>[u*cos(a)+(side-inset)*sin(a),y,(side-inset)*cos(a)-u*sin(a)]
      const tip=i=>.85+.05*cos(i*5)+.04*sin(i*2.1)
      for(let i=0;i<count;i++){
        const u=side*(2*i/count-1),dx=2*side/count,h=tip(i)
        const foot=point(u,-.07)
        const axis=y=>point(u+.035*y*sin(4*i),y,.036*y*cos(i*7))
        fence.rod(foot,axis(h),.085,0x75533d,.069,6)
        fence.rod(axis(h-.21),axis(h-.14),.078,0xe18b46,.076,6)
        fence.rod(axis(h-.13),axis(h-.095),.075,0xe0cf92,.074,6)
        stains.push([foot[0],foot[2],.46,.67])
        const rope=(f,d)=>point(u+dx*f,h+(tip(i+1)-h)*f-.22-.14*sin(f*PI)+d,.025+d*.65)
        for(let k=0;k<6;k++){
          const l=k/6,r=(k+1)/6
          fence.quad(rope(l,.052),rope(r,.052),rope(r,-.02),rope(l,-.02),k%2?0xffc45b:0x302c23)
        }
        if(i%5===2){
          const tag=(x,y)=>point(u+x,h-.28+y,.087)
          fence.quad(tag(-.16,-.14),tag(.16,-.14),tag(.16,.14),tag(-.16,.14),0x453e32)
          fence.tri(point(u-.13,h-.38,.094),point(u+.13,h-.38,.094),point(u,h-.17,.094),0xe09936)
        }
      }
    }
    const boundary=new T.Mesh(fence.finish(),mats)
    boundary.receiveShadow=true
    root.add(boundary)
    // Ground tint stores two independent fields: red is the underbrush
    // coverage, green is occlusion baked around the roots and stones.
    // A tight grid where feet and rocks meet the ground, coarse hills outside.
    const width=82,steps=144,step=width/steps
    const ground=new T.PlaneGeometry(width,width,steps,steps).rotateX(-PI/2)
    const gp=ground.attributes.position,shade=new Float32Array(gp.count*3)
    const slope=v=>v+Math.sign(v)*max(0,abs(v)-33)**2*.22
    for(let i=0;i<gp.count;i++){
      const x=slope(gp.getX(i)),z=slope(gp.getZ(i))
      gp.setXYZ(i,x,hill(x,z),z)
      ground.attributes.uv.setXY(i,x/108+.5,.5-z/108)
      shade[3*i]=clamp(.53+verge(x,z)*.55+rand(-.29,.29)+.24*sin(3*x-z))
      shade[3*i+1]=rand(.87,1.08)+.15*cos(.91*x+.83*z)+.09*sin(.43*x-.32*z)
    }
    // Bake a clean ground layer under dynamic shadows so retries also restore
    // overlapping shadows exactly, without cumulative colour loss.
    const shadows=new Map()
    for(const [x,z,r,amount,owner] of stains){
      const u=(x+width*.5)/step,v=(z+width*.5)/step,d=r/step
      for(let j=max(Math.ceil(v-d),0);j<=min(v+d,steps);j++)
      for(let i=max(Math.ceil(u-d),0);i<=min(u+d,steps);i++){
        const f=max(0,1-((i-u)**2+(j-v)**2)/(d*d))
        const key=(j*(steps+1)+i)*3+1,weight=1-amount*f*f
        if(!owner)shade[key]*=weight
        else if(f>0){
          if(!shadows.has(key))shadows.set(key,{key,spots:[]})
          const mask=shadows.get(key)
          mask.spots.push({owner,weight})
          owner.shadows.push(mask)
        }
      }
    }
    ground.setAttribute('color',new T.BufferAttribute(shade,3))
    // A hit and a camera move can update the same buffer before it renders.
    // Merge pending writes until Three has uploaded and cleared the range.
    function upload(attr,first,last){
      const start=first*attr.itemSize,end=(last+1)*attr.itemSize
      const pending=attr.updateRanges[0]
      if(pending){
        const hi=max(pending.start+pending.count,end)
        pending.start=min(pending.start,start)
        pending.count=hi-pending.start
      }else if(attr.version)attr.addUpdateRange(start,end-start)
      attr.needsUpdate=true
    }
    for(const [key,mask] of shadows)mask.base=shade[key]
    function shadeGround(masks){
      let first=Infinity,last=-1
      for(const mask of masks){
        let value=mask.base
        for(const s of mask.spots)if(s.owner.fall<1)value*=s.weight
        shade[mask.key]=value
        first=min(first,mask.key);last=max(last,mask.key)
      }
      if(last>=0)upload(ground.attributes.color,(first-1)/3,(last-1)/3)
    }
    shadeGround(shadows.values())
    ground.computeVertexNormals()
    const soil=plain({map:tile('forest_ground_04.jpg'),side:T.FrontSide})
    const moss=tile('aerial_grass_rock.jpg')
    soil.onBeforeCompile=shader=>{
      shader.uniforms.moss={value:moss}
      shader.fragmentShader='uniform sampler2D moss;\n'+shader.fragmentShader
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 dirt=texture2D(map,vMapUv*25.).rgb;
        vec3 mossy=texture2D(moss,vMapUv*13.).rgb;
        float mixValue = smoothstep(.03,.97,vColor.r + (mossy.g-.14)*1.2);
        diffuseColor.rgb *= mix(dirt*vec3(1.68,1.53,1.36),
            mossy*vec3(.78,.93,.72),mixValue)*max(.12,vColor.g);
      `).replace('#include <color_fragment>','')
    }
    const floor=new T.Mesh(ground,soil)
    floor.receiveShadow=true
    root.add(floor)
    // Overlapping ridgelines frame the moon. Keep most sky visible.
    const ridge=batch()
    for(let layer=0;layer<2;layer++){
      const r=layer?91:56,n=290
      const point=i=>{
        const a=i*tau/n
        const h=(layer?11:5)+(layer?4:2)*sin(8*a+layer*5)+1.7*sin(3*a+.7)+.64*cos(24*a)+.48*sin(i*13)
        return [r*cos(a),h,r*sin(a)]
      }
      for(let i=0;i<n;i++){
        const p=point(i),q=point(i+1)
        ridge.quad([p[0],-3,p[2]],[q[0],-3,q[2]],q,p,layer?0x456071:0x203c3c,rand(.89,1.05))
      }
    }
    root.add(new T.Mesh(ridge.finish(),mats))
    const pools=placements.filter(group=>group.entries.length)
    for(const g of pools){
      const mesh=g.mesh=new T.InstancedMesh(g.geo,g.material,g.entries.length)
      mesh.frustumCulled=false;mesh.castShadow=g.cast;mesh.receiveShadow=true
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(g.entries.length*3),3).setUsage(T.DynamicDrawUsage)
      mesh.count=0;mesh.visible=false
      g.slots=[];g.first=Infinity;g.last=-1
      root.add(mesh)
    }
    // All impacts share one bounded pool. Chips and rubble are visual only.
    const chips=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),plain({vertexColors:false}),48)
    chips.visible=chips.frustumCulled=false;chips.count=0
    chips.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(chips)
    const tint=new T.Color(),piece=new T.Object3D(),matrix=new T.Matrix4(),scale=V()
    let lastX=NaN,lastZ=NaN,lastLow=false,budget=0
    function scatter(o,elapsed){
      const stone=o.kind==='rock',life=elapsed/.67
      if(life>=1||abs(o.x-lastX)+abs(o.z-lastZ)>23)return
      for(let i=0;i<8&&chips.count<48;i++){
        const a=i*2.4+o.x,r=(.8+.45*sin(i*3.1+1))*life
        const h=stone?o.height*.55:o.kind==='tree'?.5:.24
        const y=max(.03,h+elapsed*(1.25+.22*i)-7.5*elapsed*elapsed)
        const k=(stone?.145:.06)*(1+.34*sin(i))*(1-life**3)
        piece.position.set(o.x+r*cos(a),y,o.z+r*sin(a))
        piece.rotation.set(7*life+a,9*life,a+4*life)
        piece.scale.set(k*(stone?1.3:2.4),k*(stone?.82:.44),k)
        piece.updateMatrix()
        chips.setMatrixAt(chips.count,piece.matrix)
        chips.setColorAt(chips.count++,tint.setHex(stone?0x98968a:0xe1a564).multiplyScalar(.7+.045*i))
      }
    }
    function writeSlot(g,p){
        const m=g.mesh,o=p.owner,i=p.slot
        let pose=p.m
        tint.setScalar(p.tone)
        if(o&&(o.damage||o.flash||o.fall)){
          const f=o.fall,w=o.flash*sin((1-o.flash)*PI*3)
          const tree=o.kind==='tree',rock=o.kind==='rock',stump=tree&&g===o.parts[0].g
          // Pivot around the foot of the tree. Its low collar stays on the
          // ground when the camera masks the canopy or the trunk falls.
          const tilt=tree?(stump?0:o.damage*.035+w*.055+min(1,f*f*1.9)*1.49):w*.12+f*.46
          const loss=tree?clamp((f-.71)/.29):f
          const sink=loss*loss*(tree?1.45:rock?o.height*.7:.43)
          pose=matrix.makeRotationAxis(o.axis,tilt).multiply(p.m)
          pose.setPosition(p.x,p.m.elements[13]-sink+.044*w,p.z)
          pose.scale(scale.setScalar(max(.01,1-loss*loss)))
          tint.multiplyScalar(1-.37*o.damage-.35*loss)
          tint.r+=o.flash*1.32;tint.g+=o.flash*.53;tint.b+=o.flash*.12
        }
        m.setMatrixAt(i,pose)
        m.setColorAt(i,tint)
        g.first=min(g.first,i);g.last=max(g.last,i)
    }
    // Keep a compact draw list. Losing one instance only moves the last
    // member into its slot, never renumbering an entire stand or grass patch.
    function check(g,p,changed=false){
      const dx=p.x-lastX,dz=p.z-lastZ
      const margin=p.slot<0?0:.42
      // Limit only the draw list, never the shared layout or colliders.
      // Keep full-sized trees farther out than the undergrowth.
      const reach=budget===2?20:budget===1?24:34
      const detail=budget===2&&g.range<=23?.8:1
      const radius=(lastLow?min(g.range+4,budget?33:Infinity):min(reach,g.range*detail))+margin
      if(dx*dx+dz*dz>radius*radius||dz>14+margin||p.owner?.fall===1){
        if(p.slot<0)return
        const last=g.slots.pop()
        g.mesh.count=g.slots.length
        g.mesh.visible=g.mesh.count>0
        if(last!==p){
          g.slots[p.slot]=last
          last.slot=p.slot
          writeSlot(g,last)
        }
        p.slot=-1
        return
      }
      if(p.slot<0){
        p.slot=g.slots.length
        g.mesh.count=g.slots.push(p)
        g.mesh.visible=true
        changed=true
      }
      if(changed)writeSlot(g,p)
    }
    function flush(){
      for(const g of pools){
        if(g.last<0)continue
        upload(g.mesh.instanceMatrix,g.first,g.last)
        upload(g.mesh.instanceColor,g.first,g.last)
        g.first=Infinity;g.last=-1
      }
    }
    const damaged=new Set()
    function syncObjects(states,t){
      for(const s of states){
        if(s.hp===s.max&&!s.flash)continue
        const o=objects.get(s.objectId)
        if(o){o.state=s;damaged.add(o)}
      }
      chips.count=0
      for(const o of damaged){
        const s=o.state
        o.state=null
        if(!s)damaged.delete(o)
        const damage=s?.max?clamp(1-s.hp/s.max):0
        const flash=clamp((s?.flash||0)/.24)
        const elapsed=s?.hp===0?s.broken||0:0
        const fall=clamp(elapsed/(o.kind==='tree'?1.2:.72))
        if(elapsed>0&&fall<1)scatter(o,elapsed)
        if(o.damage===damage&&o.flash===flash&&o.fall===fall)continue
        const relight=(o.fall===1)!==(fall===1)
        o.damage=damage;o.flash=flash;o.fall=fall
        if(relight)shadeGround(o.shadows)
        for(const part of o.parts)check(part.g,part.p,true)
      }
      chips.visible=chips.count>0
      if(chips.visible){
        upload(chips.instanceMatrix,0,chips.count-1)
        upload(chips.instanceColor,0,chips.count-1)
      }
      flush()
    }
    let stripe=0
    function update(px,pz,cx,cy,cz,t,quality=0){
      time.value=t
      const low=cy<4.2
      player.value.set(px,clamp((cy-4.2)/3),pz)
      facing.value.set(cx-px,cz-pz).normalize()
      const travel=abs(px-lastX)+abs(pz-lastZ)
      const changed=budget!==quality||low!==lastLow
      budget=quality
      if(!changed&&travel<.08)return
      // Spread the old 0.65 m sweep over four smaller passes. Tree parts
      // share their insertion index so the trunk and leaves change together.
      const passes=changed||!Number.isFinite(travel)?4:min(4,Math.ceil(travel/.16))
      lastX=px;lastZ=pz;lastLow=low
      if(passes===4){
        for(const g of pools)for(const p of g.entries)check(g,p)
      }else for(let k=0;k<passes;k++){
        stripe=(stripe+1)&3
        for(const g of pools)for(let i=stripe;i<g.entries.length;i+=4)check(g,g.entries[i])
      }
      flush()
    }
    update(0,0,4,2.3,9,0)
    return {obstacles,update,syncObjects}
  }
  return {create}
})()
