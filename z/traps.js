// YAEIwithZ · traps. Crafting adds complete pieces (feet, lashings, etc.)
// to a single mesh. Every copy of a given stage shares the same GPU buffers.
window.ZTraps=(()=>{
  'use strict'
  const T=THREE, {sin,cos,PI}=Math, tau=PI*2
  let stakesMesh,barricadeMesh
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const V=(...p)=>new T.Vector3(...p),up=V(0,1,0),ex=V(1,0,0)
  const wood=0x815333,dark=0x563a29,sap=0xf4cc85,bark=0x6b462c
  const cord=0xd6ac68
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
    return {stick,rope,band,stage,finish}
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

  function barricade(b){
    // Square-ended hardwood rails and a diagonal brace. Nothing sharpened.
    for(const s of [-1,1]){
      const a=[s*1.08,-.04,0],z=[s*1.1,1.12+s*.048,0]
      b.stick(a,z,.103,bark,.086,8,sap)
      b.band(a,z,.16,.107,dark,.037)
      b.stage(s<0?0:.15)
    }
    for(let i=0;i<3;i++){
      const y=.25+.323*i
      b.stick([-1.4,y,-.096],[1.4,y+.028,-.096],.09,i%2?0xa76b42:wood,.082,8,sap)
      b.stage(.27+i*.144)
    }
    b.stick([-1.26,.15,.118],[1.258,1.016,.118],.063,0xad7a4b,.052,7,sap)
    b.stage(.724)
    for(const s of [-1,1]){
      const x=s*1.09
      for(const y of [.27,.905]){
        b.rope([x-.119,y-.08,.153],[x+.119,y+.09,.153],.025)
        b.rope([x-.119,y+.09,.153],[x+.119,y-.08,.153],.025)
        b.rope([x-.119,y-.08,-.18],[x+.119,y+.09,-.18],.023)
        b.rope([x-.119,y+.09,-.18],[x+.119,y-.08,-.18],.023)
      }
      b.stage(s<0?.84:1)
    }
    // Completed upgrades extend the same draw range. A second diagonal,
    // a pair of intermediate posts, then a bound cap rail stiffen the fence.
    b.stick([-1.26,1.005,.078],[1.26,.164,.078],.069,0xbe8655,.06,7,sap)
    for(const s of [-1,1])b.rope([-.09,.59+s*.05,.169],[.09,.59-s*.05,.169],.02)
    b.stage(2)
    for(const s of [-1,1]){
      const a=[s*.475,-.035,0],z=[s*.462,1.067,0]
      b.stick(a,z,.079,0x70422b,.071,8,sap)
      for(const y of [.266,.852])b.band(a,z,y,.088,cord,.038)
    }
    b.stage(3)
    b.stick([-1.4,1.115,0],[1.4,1.133,0],.105,0x99653d,.113,9,sap)
    for(const x of [-1.09,-.47,.47,1.09]){
      for(const s of [-1,1])b.band([-1.4,1.115,0],[1.4,1.133,0],.5+(x+s*.031)/2.8,.122,cord,.008)
    }
    b.stage(4)
  }
  function bake(build){
    const b=builder()
    build(b)
    return b.finish()
  }
  function create(kind='stake'){
    const parts=kind==='barricade'?(barricadeMesh??=bake(barricade)):(stakesMesh??=bake(stakes))
    const g=new T.Group(),main=new T.Mesh(parts[0].geo,mat)
    main.receiveShadow=main.castShadow=true
    g.add(main)
    g.userData.update=(progress=1,reinforcements=0)=>{
      const stage=kind==='barricade'&&progress>=1?1+Math.min(3,reinforcements):progress
      let i=parts.length-1
      while(i>0&&stage<parts[i].t)i--
      main.geometry=parts[i].geo
    }
    g.userData.update()
    return g
  }
  return {create}
})()
