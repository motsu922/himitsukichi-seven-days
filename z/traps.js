// YAEIwithZ · traps. Crafting adds complete pieces (feet, lashings, etc.)
// to a single mesh. Every copy of a given stage shares the same GPU buffers.
window.ZTraps=(()=>{
  'use strict'
  const T=THREE, {sin,cos,PI,max,min}=Math, tau=PI*2
  const cache=new Map(),mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const V=(...p)=>new T.Vector3(...p),up=V(0,1,0),ex=V(1,0,0)
  const clamp=x=>max(0,min(1,x))
  const wood=0x815333,dark=0x563a29,sap=0xf4cc85,bark=0x6b462c
  const cord=0xd6ac68,vine=0x8ca54e,green=0x667636,red=0xeb5a2d
  const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)

  function builder(){
    const pos=[],rgb=[],steps=[],tone=new T.Color()
    function tri(a,b,c,color,k=1){
      tone.set(color).multiplyScalar(k)
      pos.push(...a,...b,...c)
      for(let i=0;i<3;i++)rgb.push(tone.r,tone.g,tone.b)
    }
    // A taper with a pale end face, or a tiny uncapped section of cord.
    function stick(a,b,r,c=wood,s=r,n=6,end=null){
      const axis=V(...b).sub(V(...a)).normalize()
      const u=V().crossVectors(axis,Math.abs(axis.y)>.91?ex:up).normalize()
      const v=V().crossVectors(axis,u)
      const ring=(p,r,i)=>{
        const phase=i*tau/n
        return V(...p).addScaledVector(u,r*cos(phase)).addScaledVector(v,r*sin(phase)).toArray()
      }
      for(let i=0;i<n;i++){
        const A=ring(a,r,i),B=ring(a,r,i+1),C=ring(b,s,i+1),D=ring(b,s,i)
        const light=.89+.14*cos(i*2.4)
        tri(A,B,C,c,light)
        if(s>0)tri(C,D,A,c,light)
        if(end){
          tri(a,B,A,end)
          if(s>0)tri(b,D,C,end)
        }
      }
    }
    function band(a,b,t,r,c=cord,length=.035){
      stick(lerp(a,b,t-length),lerp(a,b,t+length),r,c,r,8)
    }
    function rope(a,b,r=.014,c=cord){stick(a,b,r,c,r,4)}
    function curve(fn,n,r,c){
      let a=fn(0)
      for(let i=1;i<=n;i++){
        const b=fn(i/n);rope(a,b,r,c);a=b
      }
    }
    function stage(t){steps.push({t,count:pos.length/3})}
    function finish(){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      g.computeVertexNormals();g.computeBoundingSphere()
      return steps.map(({t,count})=>{
        const geo=new T.BufferGeometry()
        for(const key of Object.keys(g.attributes))geo.setAttribute(key,g.attributes[key])
        geo.boundingSphere=g.boundingSphere
        geo.setDrawRange(0,count)
        return {t,geo}
      })
    }
    return {tri,stick,rope,curve,band,stage,finish}
  }
  function stakes(b){
    // Two base rails, three crossbars and nine uneven sharpened saplings.
    for(const z of [-.39,.39])b.stick([-.65,.058,z],[.65,.059,z],.064,dark,.055,7,sap)
    b.stage(0)
    for(const x of [-.45,0,.45])b.stick([x,.14,-.6],[x,.13,.6],.051,wood,.043,6,sap)
    b.stage(.14)
    let i=0
    for(const x of [-.43,0,.43])for(const z of [.39,0,-.39]){
      const a=[x,.08,z],tip=[x*1.31+.038*cos(i*11),.65+.084*sin(i*17),z*1.32+.036*sin(i*7)]
      const cut=lerp(a,tip,.69)
      b.stick(a,cut,.082,i%2?wood:bark,.069,8)
      b.stick(cut,tip,.07,sap,0,8)
      b.band(a,tip,.27,.087,cord,.05)
      b.stage(.18+i*.083);i++
    }
    for(const x of [-.46,.46])for(const z of [-.4,.4]){
      b.rope([x-.11,.045,z-.09],[x+.12,.23,z+.09],.023)
      b.rope([x-.11,.22,z+.075],[x+.12,.047,z-.075],.018)
    }
    b.stage(1)
  }

  function net(b){
    // A folded snare. Individual cross threads are added as the work advances.
    for(const z of [-.46,.46])b.stick([-.61,.06,z],[.61,.06,z],.045,bark,.052,7,sap)
    b.stage(0)
    for(const x of [-.49,.49])for(const z of [-.46,.46]){
      const a=[x,0,z],q=[x*1.07,.41,z*1.07]
      b.stick(a,q,.067,dark,.052,6,sap)
      b.band(a,q,.61,.067,vine,.12)
    }
    b.stage(.17)
    for(const s of [-1,1]){
      b.rope([-.52,.26,.498*s],[.52,.26,.498*s],.034,vine)
      b.rope([.52*s,.26,-.498],[.52*s,.26,.498],.033,green)
    }
    b.stage(.27)
    for(let i=0;i<7;i++){
      const u=(i-3)*.133
      b.curve(f=>[u,.16+.4*(f-.5)**2+.03*sin(i+11*f),f-.5],5,.023,vine)
      b.stage(.31+i*.046)
    }
    for(let i=0;i<7;i++){
      const u=(i-3)*.128
      b.curve(f=>[f-.5,.18+.34*(f-.5)**2+.028*cos(i+12*f),u],5,.021,i%2?cord:green)
      b.stage(.65+i*.046)
    }
    b.curve(f=>[.69*cos(f*tau),.082+.035*sin(f*tau*4),.68*sin(f*tau)],23,.035,vine)
    b.stage(1)
  }
  function opened(b){
    // A lobed rim and interwoven cords: radius is fixed in gameplay metres.
    const point=(x,z,offset=0)=>{
      const r=Math.hypot(x,z),a=Math.atan2(z,x)
      const y=.12+.56*clamp(1-r*r/8)+.08*sin(a*5+r)*r*.34+offset
      return [x,y,z]
    }
    for(let i=-6;i<=6;i++){
      const u=.4*i,d=Math.sqrt(2.8**2-u*u)
      b.curve(f=>point(u,(2*f-1)*d),9,.024,vine)
      b.curve(f=>point((2*f-1)*d,u,.013),9,.022,i%3?green:cord)
    }
    b.curve(f=>point(cos(f*tau)*2.8,sin(f*tau)*2.8),44,.052,cord)
    for(let i=0;i<8;i++){
      const x=2.8*cos(i*PI/4),z=2.8*sin(i*PI/4)
      b.stick([x,.015,z],point(x,z,.11),.074,bark,.05,5,sap)
    }
    b.stage(0)
  }

  function frame(b){
    for(const x of [-.69,.69])b.stick([x,.056,-.53],[x,.05,.53],.055,dark,.053,6,sap)
    b.stage(0)
    for(const x of [-.69,.69]){
      for(const s of [-1,1]){
        const a=[x+s*.037,.05,.47*s],tip=[x+s*.037,1.29,-.055*s]
        b.stick(a,tip,.061,wood,.046,7,sap)
        b.band(a,tip,.09,.069)
      }
      b.stage(x<0?.13:.31)
    }
    b.stick([-.84,1.24,-.13],[.84,1.24,-.13],.06,wood,.06,7,sap)
    for(const x of [-.69,.69]){
      b.rope([x-.097,1.11,-.15],[x+.097,1.29,.069],.027)
      b.rope([x-.097,1.29,.069],[x+.097,1.11,-.15],.024)
      for(const z of [-.048,.059])b.rope([x*.73,1.24,-.14],[x*.73,.928,z],.019)
    }
    b.stage(.54)
    b.rope([-.69,.185,.44],[.69,.185,.44],.018,cord)
    b.rope([.69,.185,.44],[.7,1.22,-.052],.016,vine)
    b.stage(.76)
    b.tri([-.18,.2,.46],[.13,.2,.46],[.019,.048,.53],red)
    b.stage(1)
  }
  function log(b){
    const a=[-.94,0,0],q=[.94,0,0]
    b.stick(a,q,.193,bark,.17,11,sap)
    for(const s of [-1,1]){
      const r=s<0?.135:.12
      b.stick([.94*s,0,0],[.945*s,0,0],r,wood,r,11,0xc28a49)
      b.stick([.945*s,0,0],[.95*s,0,0],r*.64,sap,r*.64,10,sap)
      for(const i of [0,1,2])b.band(a,q,.5+s*(.25+.019*i),s<0?.198:.186,cord,.008)
    }
    b.stick([.12,.047,.13],[.2,.11,.225],.063,wood,.045,6,sap)
    b.stage(0)
  }
  function bundle(b){
    // A hand-coiled bundle with ochre bindings, loose tip and folded leaves.
    b.curve(f=>{
      const a=f*tau*4.4
      return [.27*cos(a),.048+.204*f,.19*sin(a)]
    },72,.042,green)
    b.curve(f=>[.22*cos(f*tau),.265,.161*sin(f*tau)],16,.036,vine)
    for(const x of [-.256,.256])for(const z of [-.02,.027]){
      b.curve(f=>[x+.095*cos(f*tau),.156+.143*sin(f*tau),z],11,.019,cord)
    }
    b.rope([0,.217,.13],[.155,.36,.205],.026,vine)
    for(const s of [-1,1]){
      const p=[.072,.31,.18],q=[.122+.185*s,.426,.231]
      b.tri(p,[.138+.105*s,.348,.156],q,0xadc852)
      b.tri(q,[.112+.105*s,.4,.271],p,0x719b36)
    }
    b.stage(0)
  }
  const recipes={stake:stakes,net,logfall:frame,vine:bundle,opened,log}
  function model(key){
    if(!cache.has(key)){
      const b=builder()
      recipes[key](b)
      cache.set(key,b.finish())
    }
    return cache.get(key)
  }
  function create(kind){
    const g=new T.Group(),parts=model(kind)
    const mesh=geo=>{
      const m=new T.Mesh(geo,mat)
      m.receiveShadow=m.castShadow=true
      g.add(m)
      return m
    }
    const main=mesh(parts[0].geo)
    const fall=kind==='logfall',snare=kind==='net'
    const moving=(fall||snare)?mesh(model(fall?'log':'opened')[0].geo):null
    g.userData.update=(progress=1,spent=0)=>{
      let i=parts.length-1
      while(i>0&&progress<parts[i].t)i--
      main.geometry=parts[i].geo
      if(snare){
        main.visible=spent<=0
        moving.visible=spent>0&&spent<5
        if(!moving.visible)return
        const u=clamp(spent/.31),bounce=sin(u*PI)
        const r=1-.76*(1-u)**2
        moving.scale.set(r,.48+.52*u+bounce*.28+.043*sin(spent*6),r)
        moving.position.y=.32*bounce
      }else if(fall){
        main.visible=spent<1
        moving.visible=progress>=.76&&spent<1
        const u=clamp(spent/.36),settle=max(0,spent-.36)
        moving.position.set(0,.947-.75*u*u+.06*Math.abs(sin(settle*23))*max(0,1-4*settle),.027+u*.18+settle*.24)
        moving.rotation.x=spent*1.12
        moving.rotation.z=sin(u*PI)*.103
      }
    }
    g.userData.update()
    return g
  }
  return {create}
})()
