// Z-07 · mountain rescue. Metres, Y up and +Z forward. Rigid details are
// baked into material batches, leaving only the two rotor hubs and lamp live.
window.ZRescue=(()=>{
  'use strict'
  const T=THREE,{sin,cos,PI,abs,sign,max,min}=Math, tau=PI*2
  const V=(...p)=>new T.Vector3(...p)
  const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u)
  const sides=[-1,1], orange=0xfc471c, amber=0xffb321, cream=0xffefcf
  const black=0x14232d, gasket=0x10191f, steel=0x788690, silver=0xc9d0cd
  const angle=(x,y)=>new T.Quaternion().setFromUnitVectors(x,y)
  function create(){
    const root=new T.Group(),templates=new Map(),batches=new Map()
    root.name='Z-07 · Mountain Rescue'
    const mk=(roughness,metalness)=>new T.MeshStandardMaterial({
      vertexColors:true,roughness,metalness,side:T.DoubleSide
    })
    const paint=mk(.31,.19),metal=mk(.31,.51),rubber=mk(.72,.11),glass=mk(.12,.22)
    // The world uses a procedural sky. Reflect an amber horizon in the
    // windshield so the canopy reads as curved glass without a cubemap.
    glass.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 rd = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float sky = smoothstep(-.15,.54,rd.y);
        float gleam = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        vec3 c = mix(vec3(.004,.013,.021),vec3(.065,.185,.265),sky);
        c += vec3(.42,.245,.126)*exp(-abs(rd.y-.105)*8.);
        c += vec3(.55,.69,.8)*gleam*.38;
        outgoingLight = c+outgoingLight*.28;
        #include <opaque_fragment>
      `)
    }
    function group(parent,p){
      const g=new T.Group()
      g.position.set(...p);parent.add(g);return g
    }
    function getBatch(g,m){
      if(!batches.has(g))batches.set(g,new Map())
      const byMat=batches.get(g)
      if(!byMat.has(m))byMat.set(m,{pos:[],tint:[],idx:[]})
      return byMat.get(m)
    }
    const tint=new T.Color()
    function vertex(b,p,c,k=1){
      tint.set(c).multiplyScalar(k)
      b.pos.push(...p);b.tint.push(tint.r,tint.g,tint.b)
      return b.pos.length/3-1
    }
    // Loft and overlay patches keep the panels, stripes and windows on
    // the same curved surface, including the angular shoulder of the nose.
    function patch(g,m,c,nu,nv,point){
      const b=getBatch(g,m)
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
        const k=vertex(b,point(i/nu,j/nv),c)
        if(j&&i)b.idx.push(k-nu-2,k-nu-1,k,k-nu-2,k,k-1)
      }
    }
    function face(g,m,c,a,b,d,e){
      const dst=getBatch(g,m),i=vertex(dst,a,c)
      vertex(dst,b,c);vertex(dst,d,c)
      dst.idx.push(i,i+1,i+2)
      if(e){vertex(dst,e,c);dst.idx.push(i,i+2,i+3)}
    }
    function geom(g,m,c,key,make,center,scale,q){
      if(!templates.has(key))templates.set(key,make())
      const geo=templates.get(key),b=getBatch(g,m),base=b.pos.length/3
      const p=geo.attributes.position,v=V()
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).multiply(scale)
        if(q)v.applyQuaternion(q)
        vertex(b,v.add(center).toArray(),c)
      }
      for(const i of geo.index.array)b.idx.push(i+base)
    }
    function box(g,m,c,p,size,rot){
      geom(g,m,c,'box',()=>new T.BoxGeometry(),V(...p),V(...size),
        rot&&new T.Quaternion().setFromEuler(new T.Euler(...rot)))
    }
    function ball(g,m,c,p,size){
      geom(g,m,c,'oval',()=>new T.SphereGeometry(1,14,9),V(...p),V(...size))
    }
    function rod(g,m,c,a,b,r,s=r,n=8){
      const axis=V(...b).sub(V(...a)),ratio=s/r
      geom(g,m,c,'cyl'+n+'/'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n),
        V(...mix(a,b,.5)),V(r,axis.length(),r),angle(V(0,1,0),axis.normalize()))
    }
    function line(g,m,c,path,r){
      for(let i=1;i<path.length;i++)rod(g,m,c,path[i-1],path[i],r,r,6)
    }
    function flush(){
      for(const [g,packs] of batches)for(const [mat,b] of packs){
        const geo=new T.BufferGeometry()
        geo.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
        geo.setAttribute('color',new T.Float32BufferAttribute(b.tint,3))
        geo.setIndex(b.idx);geo.computeVertexNormals()
        const mesh=new T.Mesh(geo,mat)
        mesh.castShadow=mesh.receiveShadow=true
        g.add(mesh)
      }
      for(const geo of templates.values())geo.dispose()
      batches.clear();templates.clear()
    }

    // z, half-beam, roof height, keel. Station interpolation has zero slope
    // at a local extremum to keep the broad central cabin almost cylindrical.
    const section=[
      [-3.23,.03,.36,.29],[-2.78,.5,.62,-.08],[-2.25,.88,.89,-.56],
      [-1.65,1.08,1.02,-.91],[-1.25,1.15,1.07,-1.09],[-.6,1.18,1.08,-1.14],
      [.67,1.18,1.07,-1.14],[1.55,1.12,1.05,-1.08],[2.1,1.035,.918,-1.01],
      [2.58,.935,.643,-.906],[3.02,.726,.203,-.72],[3.26,.428,-.046,-.538],[3.35,.02,-.257,-.289]
    ]
    function at(z){
      let i=0
      while(i<section.length-2&&section[i+1][0]<z)i++
      const x=section[i],y=section[i+1],p=section[max(0,i-1)],q=section[min(section.length-1,i+2)]
      const d=y[0]-x[0],u=(z-x[0])/d,h=u*u*(3-2*u)
      function coordinate(j){
        const a=(y[j]-x[j])*(x[j]-p[j])>0?(y[j]-p[j])/(y[0]-p[0]):0
        const b=(y[j]-x[j])*(q[j]-y[j])>0?(q[j]-x[j])/(q[0]-x[0]):0
        return x[j]+(y[j]-x[j])*h+d*u*(1-u)*(a*(1-u)-b*u)
      }
      return [coordinate(1),coordinate(2),coordinate(3)]
    }
    const round=x=>sign(x)*abs(x)**.8
    function hull(z,a,offset=0){
      const [w,hi,lo]=at(z)
      return [(w+offset)*round(sin(a)),(hi+lo)*.5+((hi-lo)*.5+offset)*round(cos(a)),z]
    }
    for(const [a,b,c] of [[0,.68,orange],[.68,1.63,cream],[1.63,2.1,orange],
      [2.1,2.17,amber],[2.17,2.39,cream],[2.39,2.63,orange],[2.63,PI,black]]){
      for(const side of sides)patch(root,paint,c,58,8,(u,v)=>hull(-3.23+6.392*u,side*(a+(b-a)*v)))
    }
    // Let the trim bands die into a separate rounded nose fairing.
    patch(root,paint,0x273843,9,50,(u,v)=>hull(3.162+.188*u,v*tau))
    ball(root,metal,black,[0,-.272,3.346],[.058,.053,.017])
    // Curved laminated glazing with rubber surrounds. A separate cockpit
    // quarterlight lets the pilot see the skid when landing on uneven ground.
    function pane(s,p,q,r,w,thickness=.032){
      const pt=(u,v)=>{
        const [z,a]=mix(mix(p,q,u),mix(w,r,u),v)
        return hull(z,s*a,.024)
      }
      patch(root,glass,0x1f5066,13,10,pt)
      for(const side of [0,1]){
        line(root,rubber,gasket,Array.from({length:11},(_,i)=>pt(i/10,side)),thickness)
        line(root,rubber,gasket,Array.from({length:11},(_,i)=>pt(side,i/10)),thickness)
      }
      return pt
    }
    for(const s of sides){
      const wind=pane(s,[1.71,.016],[2.1,.678],[3.135,1.19],[3.17,.031],.038)
      pane(s,[.77,.698],[2.008,.702],[2.717,1.562],[.775,1.56])
      pane(s,[-.36,.756],[.549,.756],[.549,1.504],[-.36,1.504])
      pane(s,[-1.37,.82],[-.542,.76],[-.542,1.504],[-1.37,1.49])
      pane(s,[2.17,1.76],[2.825,1.737],[2.916,2.25],[2.32,2.312],.027)
      for(const [u,v,w,t,r] of [[.15,.91,.54,.58,.016],[.39,.43,.78,.82,.023]]){
        line(root,rubber,black,Array.from({length:10},(_,i)=>{
          const f=i/9,point=wind(u+(w-u)*f,v+(t-v)*f)
          point[1]+=.012;point[2]+=.009
          return point
        }),r)
      }
      for(const z of [-1.58,.661,2.025]){
        line(root,metal,0x4e4341,Array.from({length:17},(_,j)=>hull(z+(z>2?.01*j:0),s*(.65+j*.105),.012)),.009)
      }
      for(const a of [.598,2.363]){
        line(root,metal,steel,Array.from({length:10},(_,i)=>hull(-1.76+.275*i,s*a,.018)),.022)
      }
      for(const z of [.414,1.015])box(root,metal,black,hull(z,s*1.708,.041),[.052,.046,.2])
      for(let j=0;j<14;j++)ball(root,metal,silver,hull(-1.48+.245*j,s*2.298,.025),[.012,.014,.016])
    }
    // Twin engine pods, intakes, louvers, exhaust bells and service rails.
    for(const s of sides){
      const pod=s*.525
      ball(root,paint,orange,[pod,1.035,-.47],[.477,.43,1.52])
      ball(root,metal,steel,[pod,1.137,.727],[.337,.286,.229])
      ball(root,rubber,gasket,[pod,1.151,.756],[.316,.262,.217])
      for(let j=-2;j<=2;j++){
        const x=pod+.092*j
        rod(root,metal,steel,[x,1.02,.915],[x,1.335,.888],.012)
      }
      rod(root,metal,steel,[pod,1.204,-1.35],[pod*1.32,1.283,-2.142],.228,.205,14)
      rod(root,metal,black,[pod*1.32,1.283,-2.143],[pod*1.34,1.288,-2.177],.184,.184,14)
      for(let j=0;j<7;j++){
        box(root,rubber,gasket,[s*.994,1.127,-.83+.125*j],[.037,.214,.068],[.15,0,s*.15])
      }
      // Runner feet are bent upward and tied to the belly by two cross tubes.
      const x=s*1.32
      const skid=[[x,-1.49,-1.948],[x,-1.583,-1.62],[x,-1.583,2.033],[x,-1.51,2.341],[x,-1.34,2.577]]
      line(root,metal,black,skid,.068)
      for(const p of skid)ball(root,metal,black,p,[.067,.068,.068])
      for(const z of [-1.14,1.31]){
        line(root,metal,steel,[[0,-.96,z],[s*.75,-1.035,z],[x,-1.558,z]],.067)
        rod(root,metal,silver,[x,-1.585,z-.17],[x,-1.585,z+.17],.078)
      }
      box(root,metal,steel,[x,-1.3,-.59],[.192,.039,1.596])
      for(const z of [-1.25,.053])rod(root,metal,black,[x,-1.3,z],[x,-1.54,z],.028)
      // Streamlined side pods and warning lamps.
      ball(root,paint,orange,[s*.99,-.658,-1.795],[.226,.278,.506])
      box(root,metal,black,[s*1.191,-.615,-1.814],[.114,.111,.234])
      box(root,metal,cream,[s*.82,-.816,.091],[.14,.132,.51])
    }
    // Starboard rescue winch, guide, cable and dangling hook.
    rod(root,metal,steel,[.759,.943,.288],[1.446,.943,.288],.067)
    rod(root,metal,orange,[1.368,.936,.135],[1.368,.936,.516],.154,.154,14)
    rod(root,metal,black,[1.368,.936,.515],[1.368,.936,.549],.119)
    rod(root,metal,black,[1.368,.821,.36],[1.368,.456,.36],.023)
    ball(root,paint,amber,[1.368,.462,.36],[.051,.071,.051])
    line(root,metal,steel,[[1.368,.43,.36],[1.368,.32,.34],[1.368,.302,.43],[1.368,.384,.454]],.017)
    rod(root,rubber,black,[0,1.03,1.33],[0,1.488,1.063],.026,.007)
    rod(root,rubber,black,[0,-1.074,-.79],[0,-1.499,-1.065],.024,.012)

    // Tapered tail boom and swept vertical fin with a two-tone tip.
    const tailPoint=(u,a,extra=0)=>{
      const r=.543-.388*u+extra
      return [sin(a)*r,.269+.546*u+cos(a)*r*.982,-2.44-5.493*u]
    }
    for(const [a,b,c] of [[0,.656,orange],[.656,.713,cream],[.713,.762,orange],
        [.762,.81,cream],[.81,.907,orange],[.907,1,black]]){
      patch(root,paint,c,4,24,(u,v)=>tailPoint(a+(b-a)*u,tau*v))
    }
    for(const s of sides){
      patch(root,paint,cream,8,3,(u,v)=>tailPoint(.024+.584*u,s*(1.17+v*.78),.009))
      rod(root,metal,steel,[s*.17,.626,-2.47],[s*.129,.968,-6.47],.021)
    }
    function fin(y0,y1,left0,left1,right0,right1,c){
      for(const s of sides)face(root,paint,c,[s*.074,y0,left0],[s*.074,y1,left1],
        [s*.074,y1,right1],[s*.074,y0,right0])
      for(const [a,b] of [[left0,left1],[right0,right1]]){
        face(root,paint,c,[-.074,y0,a],[-.074,y1,b],[.074,y1,b],[.074,y0,a])
      }
      face(root,paint,c,[-.074,y1,left1],[.074,y1,left1],[.074,y1,right1],[-.074,y1,right1])
    }
    fin(-.007,.806,-7.868,-8.028,-7.476,-7.02,black)
    fin(.806,1.979,-8.028,-8.492,-7.02,-7.829,orange)
    fin(1.979,2.209,-8.492,-8.573,-7.829,-7.982,cream)
    fin(2.209,2.407,-8.573,-8.652,-7.982,-8.123,orange)
    for(const s of sides){
      box(root,paint,orange,[s*.806,.62,-6.25],[1.54,.088,.537],[0,s*.097,0])
      box(root,paint,cream,[s*1.488,.624,-6.33],[.196,.102,.531],[0,s*.097,0])
      box(root,paint,orange,[s*1.56,.736,-6.343],[.094,.414,.5],[.275,0,0])
    }
    rod(root,metal,steel,[-.302,1.082,-7.716],[.164,1.082,-7.716],.117)
    ball(root,metal,black,[.083,1.082,-7.716],[.139,.164,.174])

    // Shaft, swashplate, pitch links and four swept rescue rotor blades.
    ball(root,metal,black,[0,1.218,0],[.406,.206,.562])
    rod(root,metal,steel,[0,1.28,0],[0,2.02,0],.134,.089,13)
    for(const y of [1.515,1.63,1.921]){
      rod(root,metal,y<1.6?black:silver,[0,y,0],[0,y+.062,0],.25,.241,16)
    }
    const main=group(root,[0,2.05,0]),tail=group(root,[-.324,1.082,-7.716])
    ball(main,metal,black,[0,-.033,0],[.299,.164,.299])
    rod(main,metal,silver,[0,.037,0],[0,.18,0],.142,.116,12)
    rod(tail,metal,silver,[-.084,0,0],[.069,0,0],.113,.097)
    for(let i=0;i<4;i++){
      const a=i*PI*.5
      const pt=(r,y,w)=>[r*cos(a)-w*sin(a),y,r*sin(a)+w*cos(a)]
      rod(main,metal,steel,pt(.14,0,0),pt(.87,.035,0),.071,.046)
      rod(main,metal,silver,pt(.19,-.409,.065),pt(.586,.017,.125),.021)
      for(const [r,q,c] of [[.584,5.452,black],[5.452,5.572,cream],[5.572,5.744,black],[5.744,6.01,amber]]){
        const blade=(d,s)=>pt(d,.011*d+.021*s,s*.158+max(0,d-5.452)*.22)
        face(main,metal,c,blade(r,-1),blade(q,-1),blade(q,1),blade(r,1))
      }
      const p=(r,w)=>[0,r*cos(a)-w*sin(a),r*sin(a)+w*cos(a)]
      for(const [r,q,c] of [[.058,.763,black],[.763,.899,cream],[.899,.99,orange]]){
        face(tail,paint,c,p(r,-.086),p(r,.086),p(q,.07),p(q,-.07))
      }
    }
    // Motion trails are short swept arcs rooted to the blades, with a very
    // light yellow streak at each painted tip instead of an opaque disc.
    function arcs(g,radius,vertical){
      const geo=new T.BufferGeometry(),p=[],rgba=[],idx=[]
      for(let i=0;i<4;i++)for(const [r,q,c,opacity] of [[.15,.956,0x304250,.29],[.956,1,0xffbf62,.23]]){
        tint.set(c)
        for(let j=0;j<=18;j++){
          const u=j/18,a=i*PI*.5+u*.94,k=p.length/3
          for(const d of [r*radius,q*radius]){
            const x=d*cos(a),z=d*sin(a)
            if(vertical)p.push(.012,x,z)
            else p.push(x,.01*d,z)
            rgba.push(tint.r,tint.g,tint.b,opacity*(1-u)**2)
          }
          if(j)idx.push(k-2,k-1,k,k,k-1,k+1)
        }
      }
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
      geo.setIndex(idx)
      g.add(new T.Mesh(geo,new T.MeshBasicMaterial({
        vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide
      })))
    }
    arcs(main,6.01,false);arcs(tail,.99,true)

    function canvasMap(w,h,draw){
      const c=document.createElement('canvas')
      c.width=w;c.height=h;draw(c.getContext('2d'))
      const map=new T.CanvasTexture(c)
      map.colorSpace=T.SRGBColorSpace
      return map
    }
    // Side markings follow the cabin curvature rather than floating in
    // front of it. UV direction is reversed on the port door.
    const badge=canvasMap(640,120,b=>{
      b.fillStyle='#fff9df'
      b.beginPath();b.moveTo(4,84);b.lineTo(57,15);b.lineTo(114,84);b.lineTo(89,84)
      b.lineTo(57,47);b.lineTo(29,84);b.fill()
      b.font='900 94px Arial, sans-serif';b.fillText('RESCUE',129,94,501)
    })
    const insignia=new T.MeshBasicMaterial({map:badge,transparent:true,side:T.DoubleSide,depthWrite:false})
    const idPlate=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
      map:canvasMap(320,70,b=>{
        b.font='900 64px Arial, sans-serif';b.fillStyle='#342f2a'
        b.fillText('Z - 0 7',45,59)
      })
    })
    for(const s of sides){
      const geo=new T.PlaneGeometry(1,1,14,3),p=geo.attributes.position
      for(let i=0;i<p.count;i++){
        const a=1.892-p.getY(i)*.363,z=.239-s*p.getX(i)*2.05
        p.setXYZ(i,...hull(z,s*a,.027))
      }
      root.add(new T.Mesh(geo,insignia))
      const id=new T.PlaneGeometry(1,1,8,4),q=id.attributes.position
      for(let i=0;i<q.count;i++)q.setXYZ(i,...tailPoint(.336+s*q.getX(i)*.265,s*(1.56-q.getY(i)*.646),.017))
      root.add(new T.Mesh(id,idPlate))
    }
    const halo=canvasMap(96,96,b=>{
      const r=b.createRadialGradient(48,48,0,48,48,48)
      for(const [p,a] of [[0,1],[.08,.92],[.18,.52],[.36,.18],[.67,.059],[1,0]])r.addColorStop(p,'rgba(255,255,255,'+a+')')
      b.fillStyle=r;b.fillRect(0,0,96,96)
    })
    function light(g,p,c,size){
      const m=new T.SpriteMaterial({map:halo,color:c,transparent:true,depthWrite:false,
        blending:T.AdditiveBlending,toneMapped:false})
      const flare=new T.Sprite(m)
      flare.position.set(...p);flare.scale.set(size,size,1);g.add(flare)
      return flare
    }
    const beacon=light(root,[0,2.463,-8.411],0xff3821,1.3)
    const flash=light(root,[0,-1.213,-.646],0xff451b,1.15)
    ball(root,paint,orange,[0,2.406,-8.411],[.064,.074,.066])
    for(const s of sides){
      light(root,[s*1.256,-.608,-1.814],s>0?0xff3921:0x3effb8,.714)
      light(root,[s*1.618,.912,-6.313],0xffebce,.47)
    }
    // Stabilised chin searchlight. The feathered shaft is additive and
    // does not allocate a per-pixel spotlight or a shadow pass.
    const lamp=group(root,[0,-.93,2.376])
    ball(lamp,metal,black,[0,0,0],[.245,.222,.227])
    rod(lamp,metal,steel,[0,0,.13],[0,0,.29],.169,.177,17)
    const lens=new T.Mesh(new T.CircleGeometry(.153,24),new T.MeshBasicMaterial({color:0xfff6c9,toneMapped:false}))
    lens.position.z=.295;lamp.add(lens)
    const bulb=light(lamp,[0,0,.339],0xffe5a5,2.07)
    const shaft=new T.CylinderGeometry(1.34,.131,6.85,24,1,true).rotateX(PI/2).translate(0,0,3.72)
    const cone=new T.Mesh(shaft,new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending,
      vertexShader:`varying float glow; void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        vec3 n=normalize(normalMatrix*normal);
        glow=pow(1.-uv.y,2.)*max(0.,dot(n,normalize(-eye.xyz)));
        gl_Position=projectionMatrix*eye;
      }`,
      fragmentShader:`varying float glow; void main(){gl_FragColor=vec4(1.,.798,.47,.26*glow);}`
    }))
    lamp.add(cone)
    flush()
    root.userData.animate=(t=0)=>{
      main.rotation.y=t*32.41+.39
      tail.rotation.x=-t*107.9
      lamp.rotation.order='YXZ'
      lamp.rotation.x=.703+.084*sin(.94*t)
      lamp.rotation.y=.237*sin(1.42*t)
      bulb.material.opacity=.83+.068*cos(2.7*t)
      beacon.material.opacity=.21+1.9*max(0,cos(t*6.1))**14
      flash.material.opacity=.2+1.7*max(0,cos(t*6.1+.24))**12
    }
    root.userData.animate()
    return root
  }
  return {create}
})()
