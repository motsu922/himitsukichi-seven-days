/* YAEIwithZ · Procedural field characters. Metres, Y up, facing +Z.
 * One indexed skinned body per camper/infected, with one extra unlit eye pass.
 * Variant meshes are immutable and shared. Each actor has its own rig and hit flash. */
(() => {
  'use strict'
  const T = window.THREE
  const { PI, sin, cos, sqrt, atan2, acos, min, max, pow, abs } = Math
  const clamp = (x, lo = 0, hi = 1) => min(hi, max(lo, x))
  const lerp = (a, b, t) => a + (b - a) * t
  const variants = new Map()
  const eyes = new T.MeshBasicMaterial({color: 0xffbd72, toneMapped: false, vertexColors: true})
  const shirts = [0x4d6263, 0x75544a, 0x60634c, 0x52555b]
  const skins = [0x968e7e, 0x87918b, 0x8a8d7c, 0xad9987]

  // One small packed texture for the whole cast. Sample it in rest space so
  // grime sticks to fibres and skin while the skeleton moves. No new passes.
  let wear
  function wearMap(){
    if(wear)return wear
    let seed=837
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    const n=128,bytes=new Uint8Array(n*n*4)
    const noise=Float32Array.from({length:n*n},random)
    const pick=(x,y)=>noise[(x&127)+n*(y&127)]
    function field(x,y,k){
      const a=x-x%k,b=y-y%k,u=x%k/k,v=y%k/k
      return lerp(lerp(pick(a,b),pick(a+k,b),u),lerp(pick(a,b+k),pick(a+k,b+k),u),v)
    }
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const p=(x+y*n)*4
      const stains=field(x,y,32)*.31+field(x,y,16)*.26+field(x,y,8)*.21+field(x,y,4)*.14+pick(x,y)*.08
      bytes[p]=clamp((stains-.5)*2.6+.5)*255
      bytes[p+1]=pick(x,y)*255
      bytes[p+2]=(.5+.24*sin(PI*x*.5)+.15*sin(PI*y*.5)+.1*sin((x+y)*PI*.5))*255
      bytes[p+3]=clamp((field(x,y,4)-.4)*3)*255
    }
    wear=new T.DataTexture(bytes,n,n)
    wear.wrapS=wear.wrapT=T.RepeatWrapping
    wear.generateMipmaps=true;wear.magFilter=T.LinearFilter;wear.minFilter=T.LinearMipmapLinearFilter
    wear.needsUpdate=true
    return wear
  }
  function surfaceDetail(shader){
    shader.uniforms.wornMap={value:wearMap()}
    const data='varying vec3 wornRest; varying float wornKind;\n'
    shader.vertexShader='attribute float surface;\n'+data+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n wornRest=position; wornKind=surface;')
    shader.fragmentShader='uniform sampler2D wornMap;\n'+data+shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      vec2 fieldUV=wornRest.xy+vec2(.67,.41)*wornRest.z;
      vec4 marks=texture2D(wornMap,fieldUV*1.48);
      vec4 speck=texture2D(wornMap,(wornRest.zy-wornRest.x*vec2(.41,.47))*2.94);
      vec4 fibre=texture2D(wornMap,fieldUV*3.76);
      bool infected=wornKind<0.;
      float kind=abs(wornKind);
      float skin=1.-step(.3,abs(kind-2.));
      float iron=1.-step(.3,abs(kind-4.));
      float grime=smoothstep(.48,.84,marks.r*.53+speck.r*.31+fibre.a*.16);
      float weave=(speck.g-.5)*.15+(fibre.g-.5)*.21+(fibre.b-.5)*.16;
      float chalk=1.+weave+(marks.r-.48)*.21;
      vec3 dirt=mix(vec3(.39,.30,.21),vec3(.36,.09,.08),skin*.78);
      float fray=(1.-smoothstep(.02,.41,wornRest.y))*.35;
      float patina=clamp((infected?.97:.39)*grime+fray,0.,.95);
      diffuseColor.rgb*=chalk*mix(vec3(1.),dirt,patina);
      diffuseColor.rgb+=vec3(.015,.008,.005)*skin*(1.-marks.a);
      `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(.87-skin*.29-iron*.47+weave,.31,.97);
      `).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      metalnessFactor=iron*.66;
      `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=step(4.5,kind)*mix(vec3(3.8,1.96,.38),diffuseColor.rgb*1.45,step(5.5,kind));
      `)
  }

  // The original Wardrobe stores its look independently of the camp layout.
  // Read only the small set of supported wardrobe fields from the snapshot.
  const cuts = {
    gender:['male','female'],
    hair:['classic','crop','bob','ponytail','bun','waves'],
    headwear:['cap','none','beanie','bucket','wide'],
    style:['shell','hoodie','vest','plaid','overalls']
  }
  const originalDyes = {hairColor:'#382820', cap:'#d1572e', jacket:'#3a7369', pants:'#424b50', boots:'#875737'}
  function wardrobe(save) {
    const settings=save?.look ?? save?.outfit ?? save?.appearance ?? save
    if(!settings || typeof settings!=='object')return null
    let valid=false
    const look={}
    for(const [part,options] of Object.entries(cuts)){
      const ok=options.includes(settings[part])
      if(ok)valid=true
      look[part]=ok ? settings[part] : options[0]
    }
    for(const [part,hex] of Object.entries(originalDyes)){
      const ok=typeof settings[part]==='string' && /^#[\da-f]{6}$/i.test(settings[part])
      if(ok)valid=true
      look[part]=ok ? settings[part] : hex
    }
    return valid ? look : null
  }

  function skeleton(hero, brute, kind) {
    const bones = [], nodes = {}
    function add(name, parent, x, y, z) {
      const b = new T.Bone()
      b.name = name
      b.position.set(x, y, z)
      if (parent) nodes[parent].add(b)
      nodes[name] = b
      bones.push(b)
    }
    if(kind==='hound'){
      add('hips',null,0,.75,-.4)
      add('body','hips',0,.035,.48)
      add('head','body',0,.118,.573)
      add('jaw','head',0,-.066,.055)
      add('tail','hips',0,.062,-.13)
      add('tip','tail',0,-.082,-.294)
      for(const s of [-1,1])for(const front of [false,true]){
        const leg=(front?'fore':'rear')+s
        add(leg,front?'body':'hips',s*.145,0,front?.292:0)
        add(leg+'K',leg,0,front?-.335:-.383,0)
        add(leg+'H',leg+'K',0,front?-.377:-.395,0)
        add(leg+'P',leg+'H',0,front?-.104:-.126,0)
      }
      nodes.hips.updateMatrixWorld(true)
      return {bones,nodes,kind}
    }
    add('hips', null, 0, .89, 0)
    add('body', 'hips', 0, .13, 0)
    add('head', 'body', 0, .48, .031)
    if(kind==='howler')add('throat','body',0,.375,.127)
    if(kind==='spitter')add('sac','body',0,.332,.105)
    if(kind==='guard')for(const s of [-1,1]){
      add('plate'+s,'body',s*.246,.228,.169)
      add('shell'+s,'body',s*.209,.222,-.136)
    }
    for (const s of [-1, 1]) {
      add('hip'+s, 'hips', s * .102, 0, 0)
      add('knee'+s, 'hip'+s, 0, -.39, 0)
      add('foot'+s, 'knee'+s, 0, -.39, 0)
      add('arm'+s, 'body', s * (brute ? .227 : hero ? .19 : .183), .36, -.006)
      add('elbow'+s, 'arm'+s, 0, -.29, 0)
      add('hand'+s, 'elbow'+s, 0, -.257, 0)
    }
    if (hero) {
      add('axe', 'hand-1', 0, -.047, .006)
      add('pistol', 'hand-1', 0, -.047, .006)
      add('shotgun', 'body', -.092, .294, .266)
      add('rifle', 'body', -.092, .294, .266)
      add('lantern', 'hips', .213, .037, -.047)
      add('gauze', 'elbow1', 0, -.13, 0)
      add('syringe','hand-1',0,-.061,.028)
      add('plunger','syringe',0,0,0)
    }
    nodes.hips.updateMatrixWorld(true)
    return {bones, nodes,kind}
  }

  // Elliptic sections from bottom to top. Slightly squared profiles for canvas
  // and webbing, rounded ones for skin. Positions are authored in joint space.
  function build(rig, hero, brute, runner, v, look) {
    const howler=rig.kind==='howler',charger=rig.kind==='charger',guard=rig.kind==='guard',spitter=rig.kind==='spitter'
    const positions = [], colors = [], indices = [], glow = [], joints = [], weights = [], surfaces=[]
    const ids = {}, offsets = {}
    rig.bones.forEach((bone, i) => {
      ids[bone.name] = i
      offsets[bone.name] = new T.Vector3().setFromMatrixPosition(bone.matrixWorld)
    })
    const vector = new T.Vector3(), up = new T.Vector3(0, 1, 0), rgb = new T.Color()
    const quat = new T.Quaternion()
    let light = false
    function sections(j, color, x, y, z, rings, n = 10, square = 1, rotation = null) {
      const origin = offsets[j], id = ids[j], out = light ? glow : indices
      const start = positions.length / 3
      rgb.set(color)
      const surface=(j==='syringe'||j==='plunger')&&color!==metal?6:j==='lantern'&&color===0xffd991?5:color===flesh||color===shadow?2:color===hair?3:
        color===metal||j==='pistol'||j==='axe'&&color===0x708085||(j==='rifle'||j==='shotgun')&&color!==leather?4:1
      const arm=j.startsWith('arm')||j.startsWith('elbow'), leg=j.startsWith('hip')||j.startsWith('knee')
      const width=arm?(hero?.80:brute?.92:.74):leg?(hero?.9:.86):j.startsWith('foot')?.82:j.startsWith('hand')?.88:1
      for (let k = 0; k < rings.length; ++k) {
        const [h, w, d, dz = 0, shade = 1, joint, mix = 0] = rings[k]
        for (let i = 0; i < n; i++) {
          const angle = i * 2 * PI / n
          const sx = sin(angle), cz = cos(angle)
          vector.set(Math.sign(sx)*pow(abs(sx),square)*w, h, dz + Math.sign(cz)*pow(abs(cz),square)*d)
          if (rotation) vector.applyQuaternion(rotation)
          positions.push(origin.x+(x+vector.x)*width, origin.y+y+vector.y, origin.z+(z+vector.z)*(arm?width:leg?.93:1))
          surfaces.push(hero?surface:-surface)
          const f = shade * (1 + .028 * sin(3.75 * i + 5.09 * k))
          colors.push(rgb.r*f, rgb.g*f, rgb.b*f)
          joints.push(id, joint ? ids[joint] : 0, 0, 0)
          weights.push(1-mix, mix, 0, 0)
          if (k) {
            const a = start+(k-1)*n+i, b = i+1===n ? a-n+1 : a+1
            out.push(a,b,a+n, b,b+n,a+n)
          }
        }
      }
      const end = start+(rings.length-1)*n
      for (let i = 2; i < n; i++) out.push(start,start+i,start+i-1, end,end+i-1,end+i)
    }
    function egg(j,c,x,y,z,w,h,d,n=8){
      sections(j,c,x,y,z,[[-h,.18*w,.18*d,0,.62],[-.62*h,.8*w,.8*d,0,.87],[0,w,d],[.62*h,.8*w,.8*d],[h,.18*w,.18*d]],n)
    }
    function pad(j,c,x,y,z,w,h,d) {
      sections(j,c,x,y,z,[[-h,w*.82,d*.84,0,.64],[-.77*h,w,d,0,.92],[.81*h,w,d],[h,w*.83,d*.84]],8,.24)
    }
    function line(j,c,a,b,r,end=r,n=6) {
      vector.set(b[0]-a[0], b[1]-a[1], b[2]-a[2])
      const length = vector.length()
      quat.setFromUnitVectors(up, vector.normalize())
      sections(j,c,...a,[[0,r,r,0,.8],[length,end,end]],n,1,quat)
    }
    const dye = (c,k)=>new T.Color(c).multiplyScalar(k)
    const female = look?.gender==='female', style = look?.style
    const flesh = hero ? 0xc78d68 : howler ? 0x9e9482 : skins[v]
    const shadow = hero ? 0x905c46 : 0x615348
    const hair = hero ? look?.hairColor ?? 0x422723 : [0x323933,0x453933,0x38403c,0x5b5950][v]
    const jacket = hero ? look?.jacket ?? 0xd18c30 : howler ? 0x353c42 : charger ? 0x681f24 :
      guard ? 0x2c3b4f : spitter ? 0x445332 : brute ? 0x765740 : runner ? [0x923c32,0x883c2b][v] : shirts[v]
    const pants = hero ? look?.pants ?? 0x2a4248 : v%2 ? 0x434d54 : 0x443e38
    const sleeve = style==='vest' ? 0xe5d7b6 : jacket
    const strap = 0x302d2c, leather = 0x855139, metal = 0xabbab7, dark = 0x222126
    const wide = brute ? 1.15 : hero ? .96 : .91

    if(rig.kind==='hound'){
      const hide=0x312832,ash=0x4b4349,coal=0x171720,scar=0x752d46
      // Low haunches, compressed flank, deep rib cage and a broken hackle.
      egg('hips',hide,0,0,0,.187,.202,.246,10)
      egg('body',hide,0,-.015,-.188,.161,.166,.318,10)
      egg('body',ash,0,-.031,.168,.196,.233,.328,10)
      line('body',hide,[0,.005,.27],[0,.133,.555],.21,.136,10)
      for(let i=0;i<7;i++){
        const z=.462-.084*i
        line('body',coal,[0,.12,z],[0,.37-i*.025,z-.177],.108,.004)
      }
      line('tail',hide,[0,0,0],[0,-.082,-.294],.081,.061,8)
      line('tip',coal,[0,.01,.027],[0,-.123,-.309],.076,.008,8)
      egg('head',hide,0,0,0,.151,.157,.171,10)
      line('head',ash,[0,.002,.056],[0,-.013,.29],.11,.066,9)
      egg('head',coal,0,.008,.289,.073,.052,.043)
      line('jaw',scar,[0,0,0],[0,-.042,.228],.065,.039,8)
      for(const s of [-1,1]){
        line('head',coal,[s*.091,.083,-.034],[s*.154,.258,-.111],.069,.002)
        line('head',0xffedc8,[s*.046,-.05,.234],[s*.046,-.147,.211],.022,.002)
        line('jaw',0xe8dcb7,[s*.031,-.048,.165],[s*.036,.014,.185],.019,.002)
        light=true
        line('head',0xff3856,[s*.059,.047,.151],[s*.125,.085,.09],.029,.014)
        line('body',0xfa57ad,[s*.124,.11,.461],[s*.147,.235,.249],.017,.032)
        for(let i=0;i<3;i++){
          const z=.198-.074*i
          line('body',i%2?0xff3546:0xfa57ad,[s*.183,.067,z],[s*.16,.163,z-.068],.017,.01)
        }
        light=false
        for(const front of [false,true]){
          const leg=(front?'fore':'rear')+s
          egg(leg,hide,0,-.067,0,.102,.195,front?.112:.152)
          line(leg,ash,[0,-.13,0],[0,front?-.34:-.39,0],.084,.047)
          line(leg+'K',hide,[0,.031,0],[0,front?-.39:-.406,0],.056,.035)
          line(leg+'H',ash,[0,.028,0],[0,front?-.111:-.132,0],.041,.033)
          egg(leg+'P',coal,0,0,.018,.062,.055,.092,7)
          for(const side of [-1,1])line(leg+'P',0xc2ab86,[side*.029,0,.059],[side*.033,-.036,.126],.018,.002,4)
        }
      }
      return finishGeometry(positions,colors,indices,glow,surfaces,joints,weights)
    }

    // Trouser legs, gussets, boots, gaiters. A blended ring joins each knee.
    egg('hips',pants,0,.002,0,.207,.121,.135,12)
    for (const s of [-1,1]) {
      const h = 'hip'+s, k = 'knee'+s, f = 'foot'+s
      sections(h,pants,0,0,0,[
        [-.443,.066,.073,0,.71,k,.93],[-.394,.08,.087,.008,.98,k,.51],
        [-.351,.076,.082,0,.76,k,.16],[-.319,.094,.104,.003,.94],[-.3,.089,.096,0,.8],
        [-.235,.097,.107],[ -.11,.103,.114],[-.08,.109,.117,0,.93],[.038,.095,.113,0,.55,'hips',.25]
      ],10)
      const torn = !hero && !brute && s === (v%2 ? -1 : 1)
      sections(k,torn ? flesh : pants,0,0,0,[
        [-.354,.052,.055,0,.59],[-.272,.069,.072,-.008,.85],[-.25,.063,.072,-.01,.65],
        [-.228,.073,.081,-.013],[-.149,.079,.091,-.016],[-.065,.074,.082],[.014,.065,.072,0,.8]
      ],9)
      sections(k,pants,0,0,0,[[-.088,.086,.089,0,.64],[-.065,.076,.087],[.028,.08,.08]],8)
      if(torn) {
        line(k,pants,[-.063,-.052,.035],[-.058,-.177,.049],.029,.002)
        line(k,0x633c36,[.025,-.119,.062],[-.026,-.154,.065],.012,.009)
      }
      if(hero || brute) {
        pad(h,0x485550,s*.091,-.19,.002,.025,.074,.07)
        pad(h,0x586862,s*.102,-.139,.002,.02,.019,.073)
        pad(k,0x364248,0,-.022,.072,.064,.067,.023)
        sections(k,strap,0,0,0,[[-.08,.085,.092,0,.6],[-.058,.086,.093]],9)
        if(hero) {
          line(k,0x758077,[-.046,-.027,.096],[.046,-.027,.096],.005)
          sections(k,0x24333a,0,0,0,[[-.257,.075,.078,0,.72],[-.223,.078,.086]],9)
        }
      }
      const sole = hero ? look?.boots ?? leather : 0x453633
      pad(f,dark,0,-.094,.038,.081,.019,.137)
      sections(f,sole,0,0,0,[[-.078,.079,.13,.04,.66],[-.023,.078,.127,.04],
        [.003,.076,.099,.019],[.042,.071,.087,0,.8],[.086,.074,.077],[.129,.085,.083]],11,.73)
      sections(f,hero ? strap : 0x383333,0,0,0,[[.088,.082,.081],[.135,.085,.086]],9)
      if(hero) {
        for(let i=0;i<4;i++){
          const y=.076-.024*i,z=.079+.003*i*i
          line(f,0xd4b178,[-.04,y,z],[.04,y-.014,z+.007],.003)
          line(f,0x9e8056,[.04,y,z],[-.04,y-.014,z+.007],.003)
        }
        pad(f,strap,0,-.063,.139,.074,.022,.032)
      }
    }

    // Chest bellows, hem, storm zip, and collar.
    const torsoStart=positions.length
    sections('body',jacket,0,0,0,[
      [-.141,.183,.121,0,.61,'hips',.75],[-.112,.203,.139,0,.83,'hips',.54],
      [-.073,.201,.143,.002,.91,'hips',.46],[-.049,.19,.132,0,.72,'hips',.28],
      [-.035,.197,.137,0,.97,'hips',.25],[.018,.182,.125,0,.84,'hips',.05],
      [.099,.177*wide,.134,0,.96],[.113,.17*wide,.128,0,.8],[.127,.174*wide,.131],
      [.277,.224*wide,.149,.008],[.36,.216*wide,.128],
      [.405,.174*wide,.103],[.428,.103,.078]
    ],14,.79)
    sections('body',flesh,0,0,0,[[.368,.081,.074,0,.58],[.546,.078,.079,.036,1,'head',.93]],10)
    if(hero){
      const edging=look?dye(jacket,.63):0x82482a
      sections('body',style==='overalls'?pants:edging,0,0,0,[[-.123,.209,.145,0,.6,'hips',.63],[-.098,.208,.146,0,.93,'hips',.48]],14,.76)
      if(!look || style==='shell' || style==='hoodie'){
        egg('body',look?edging:0xcf5519,0,.382,-.071,.192,.111,.141,12)
        sections('body',look?jacket:0x936529,0,0,0,[[.356,.166,.134],[.414,.165,.147],[.457,.151,.134]],14)
        sections('body',0x344c53,0,0,0,[[.431,.111,.123,.02,.83],[.484,.121,.12,.018]],12)
        if(style==='hoodie'){
          egg('body',jacket,0,.439,-.064,.19,.103,.138,12)
          pad('body',dye(jacket,.88),0,.053,.122,.125,.059,.027)
          for(const s of [-1,1]){
            line('body',0xf3dfbc,[s*.043,.441,.147],[s*.059,.229+s*.014,.18],.005)
            line('body',edging,[s*.12,.044,.152],[s*.078,.107,.151],.009)
          }
        }else{
          line('body',strap,[0,-.095,.14],[0,.279,.163],.009)
          line('body',strap,[0,.279,.163],[0,.442,.14],.009)
          pad('body',metal,0,.399,.155,.009,.019,.009)
        }
      }else if(style==='vest'){
        sections('body',sleeve,0,0,0,[[.228,.012,.012,.156],[.41,.106,.066,.081]],12)
        for(const s of [-1,1]){
          line('body',edging,[s*.116,.406,.104],[s*.015,.215,.159],.026,.011)
          for(const y of [.038,.187]){
            pad('body',jacket,s*.084,y,.135,.065,.057,.039)
            pad('body',dye(jacket,.73),s*.084,y+.038,.168,.067,.019,.014)
            pad('body',0xecbd76,s*.084,y+.034,.184,.009,.009,.005)
          }
        }
      }else if(style==='overalls'){
        sections('body',pants,0,0,0,[[-.109,.211,.146,0,.86,'hips',.57],[.068,.193,.137]],14,.76)
        pad('body',pants,0,.169,.133,.121,.143,.029)
        pad('body',dye(pants,.72),0,.184,.164,.07,.045,.013)
        for(const s of [-1,1]){
          line('body',pants,[s*.13,.418,.056],[s*.085,.282,.157],.028,.023)
          pad('body',0xd6a65c,s*.085,.307,.176,.016,.017,.007)
        }
      }else if(style==='plaid'){
        // Crossed yarn bands follow the chest and taper near the collar.
        const band=dye(jacket,.37)
        for(const [y,w,d,dz] of [[.018,.188,.126,0],[.105,.177,.134,0],[.192,.201,.142,.004],[.279,.229,.152,.008],[.366,.226,.131,0]]){
          sections('body',band,0,y,dz,[[-.013,w,d],[.013,w,d]],14,.79)
        }
        for(const s of [-1,1]){
          for(const x of [.044,.122]){
            const dz=x>.1?.022:0
            line('body',band,[s*x,-.061,.142-dz],[s*x,.27,.159-dz],.012)
            line('body',band,[s*x,.27,.159-dz],[s*x,.375,.125-dz],.012)
          }
          line('body',jacket,[s*.102,.424,.073],[s*.069,.321,.151],.04,.017)
        }
        for(let n=0;n<5;n++)egg('body',0xf3dfbc,0,.044+n*.067,.143+.017*sin(n*.68),.009,.009,.008)
      }
      // Expedition frame pack, contrasting bedroll and a small red enamel flask.
      pad('body',0x213536,0,.202,-.186,.195,.243,.102)
      sections('body',0x526152,0,0,0,[[-.048,.13,.091,-.215,.71],[-.024,.171,.102,-.235],[.15,.183,.124,-.236],
        [.21,.177,.114,-.231,.74],[.276,.18,.122,-.232],[.373,.174,.106,-.227],[.425,.136,.081,-.219]],14,.58)
      pad('body',0x273b32,0,.147,-.315,.152,.118,.055)
      pad('body',0x425546,0,.163,-.349,.14,.104,.047)
      pad('body',0x65745c,0,.337,-.292,.178,.067,.07)
      for(let i=0;i<3;i++)line('body',0x23332b,[-.128,.074+i*.04,-.394],[.128,.074+i*.04,-.394],.009)
      line('body',0x192a23,[-.139,.263,-.36],[.139,.263,-.36],.008)
      pad('body',metal,.096,.25,-.373,.006,.018,.005)
      pad('body',0xb79c74,0,.208,-.398,.04,.024,.004)
      line('body',0x593a24,[-.022,.195,-.403],[0,.221,-.403],.005)
      line('body',0x593a24,[.022,.195,-.403],[0,.221,-.403],.005)
      line('body',0x74856b,[-.235,.413,-.226],[.235,.413,-.226],.076,.076,14)
      for(const s of [-1,1]) {
        line('body',strap,[s*.109,.422,-.18],[s*.159,.432,.042],.032)
        line('body',0x304345,[s*.159,.421,.031],[s*.142,.271,.144],.032)
        line('body',0x304345,[s*.142,.271,.144],[s*.166,.054,.086],.029)
        pad('body',metal,s*.147,.22,.151,.028,.016,.009)
        line('body',strap,[s*.113,.413,-.226],[s*.143,.413,-.226],.079,.079,14)
        line('body',strap,[s*.121,.036,-.387],[s*.124,.377,-.363],.014)
        pad('body',metal,s*.123,.31,-.379,.02,.021,.009)
        pad('body',dark,s*.123,.31,-.386,.012,.013,.006)
        if(!look||style==='shell')line('body',look?edging:0xb04b24,[s*.075,-.019,.132],[s*.147,.081,.105],.007)
        line('body',0x374833,[s*.231,.413,-.226],[s*.237,.413,-.226],.06,.06,12)
        line('body',0x69755a,[s*.237,.413,-.226],[s*.24,.413,-.226],.034,.034,10)
      }
      line('body',strap,[-.137,.292,.166],[.137,.292,.166],.013)
      pad('body',dark,.034,.292,.176,.022,.016,.011)
      line('body',0xca3d2c,[.194,.078,-.226],[.194,.231,-.226],.046,.046,10)
      line('body',metal,[.194,.233,-.226],[.194,.253,-.226],.037,.031,10)
      pad('body',0x273632,-.188,.204,-.244,.032,.111,.06)
      line('body',dark,[-.19,.31,-.249],[-.202,.534,-.265],.007,.004)
      for(let i=0;i<4;i++)pad('body',0x121d1d,-.216,.216+.014*i,-.245,.006,.004,.042)
    } else {
      // Offset tears, worn seams and a dark opening under the split collar.
      sections('body',0x363536,0,0,0,[[.245,.018,.012,.15],[.382,.092,.056,.079],[.418,.092,.061,.064]],10)
      sections('body',0x382e28,0,0,0,[[-.115,.206,.145,0,.65,'hips',.6],[-.078,.207,.149,0,.84,'hips',.42]],14,.74)
      pad('body',metal,0,-.094,.149,.036,.02,.006)
      for(let i=0;i<7;i++){
        const x=.044*(i-3)
        line('body',dye(jacket,.68),[x,-.062,.143-x*x],[x+.016,-.127-.047*sin(i+v),.145-x*x],.021,.003)
      }
      line('body',dye(jacket,.64),[-.026,-.067,.145],[-.009,.242,.162],.012)
      for(let i=0;i<4;i++)egg('body',0x938971,-.015,i*.062,.144+.014*(i/3),.006,.006,.005,5)
      for (const s of [-1,1]) {
        line('body',jacket,[s*.105,.404,.083],[s*.022,.242,.155],.033,.007)
        line('body',jacket,[s*.128,-.084,.091],[s*.152,-.207,.087],.048,.002)
        line('body',0x572f2c,[s*.076,.18,.132],[s*.143,.249,.119],.013,.025)
        line('body',0x473532,[s*.044,.174,-.122],[s*.117,.302,-.13],.009,.025)
        if(howler){
          // Broken collar and a fan of bony spurs growing out of the jacket.
          // The bright ridges share the eye pass, including on the back.
          line('body',0x393234,[s*.152,.398,-.034],[s*.102,.198,.163],.08,.011)
          line('body',0x765345,[s*.162,.413,.035],[s*.154,.242,.158],.033,.002)
          for(let i=0;i<4;i++){
            const x=.084+.058*i,y=.382-.013*i,z=-.09+.015*i
            const tip=[s*(x+.04+.075*i),y+.27-.044*i+.019*sin(4*i+s),z-.31+.054*i]
            const joint=[s*x,y,z]
            line('body',0x652e24,joint,tip,.089,.004,8)
            const ridge=[s*(x+.031),y+.05,z+.028]
            light=true
            line('body',0xff7937,ridge,tip,.034,.005)
            light=false
          }
          for(let i=0;i<3;i++){
            const y=.413-i*.038
            line('throat',0x512a25,[s*.035,y-.39,.073],[s*.092,y-.364,.01],.012,.018)
          }
        }else if(charger){
          // A massive shoulder yoke and forward hooked horns frame the lowered head.
          egg('body',0x441f25,s*.247,.352,-.025,.197,.172,.196,10)
          const bend=[s*.48,.47,.094],tip=[s*.425,.557,.39]
          line('body',0x913931,[s*.266,.378,-.049],bend,.144,.087,9)
          line('body',0xe9cea3,bend,tip,.089,.004,9)
          light=true
          line('body',0xff5347,[s*.261,.487,-.065],[s*.478,.532,.096],.046,.027)
          line('body',0xff301d,[s*.137,.32,-.173],[s*.314,.382,-.215],.013,.034)
          light=false
        }else if(spitter){
          // Asymmetric bundles can be recognized even from behind.
          for(const [x,y,z,r] of [[.197,.414,-.084,s>0?.187:.144],[.144,.236,-.163,.104],[.297,.228,.024,.074]]){
            egg('body',0x496632,s*x,y,z,r,r*1.09,r)
            light=true
            egg('body',0xa9f342,s*(x+r*.21),y+r*.27,z-r*.16,r*.83,r*.93,r*.85)
            egg('body',0xdcff90,s*(x+r*.42),y+r*.88,z+r*.1,r*.23,r*.28,r*.28,6)
            light=false
          }
        }else if(guard){
          // Split breastplate. Each half pivots at the outer edge during a flash.
          const plate='plate'+s
          pad('body',0x526d88,s*.24,.394,0,.159,.111,.168)
          pad(plate,0x334452,-s*.12,0,.05,.132,.263,.061)
          pad(plate,0x748fa1,-s*.119,.041,.105,.109,.192,.039)
          pad(plate,metal,-s*.12,.224,.147,.126,.017,.014)
          pad('shell'+s,0x384c61,-s*.103,.03,-.046,.114,.215,.058)
          pad('shell'+s,0x688298,-s*.103,.023,-.103,.097,.181,.024)
          light=true
          line('shell'+s,0x64cbff,[-s*.02,.137,-.137],[-s*.186,.069,-.137],.026)
          line(plate,0x64cbff,[-s*.014,.117,.145],[-s*.218,.025,.152],.024)
          line('body',0x64cbff,[s*.103,.466,-.113],[s*.333,.465,-.132],.022)
          light=false
        }else if (brute) {
          pad('body',0x3c403b,s*.13,.224,.132,.088,.121,.039)
          line('body',0xcb8b3c,[s*.173,.389,.073],[s*.127,.244,.169],.033)
          pad('body',0x616457,s*.13,.242,.177,.076,.017,.01)
        }
      }
      if(howler){
        egg('throat',0x8f382b,0,0,0,.101,.116,.068,12)
        light=true
        egg('throat',0xff943b,0,0,.029,.085,.1,.063,12)
        egg('throat',0xffe296,0,.005,.054,.046,.069,.043,10)
        light=false
      }else if(spitter){
        egg('sac',0x58772d,0,0,.024,.147,.156,.133,10)
        light=true
        egg('sac',0xa9f342,0,.016,.079,.125,.142,.108,10)
        light=false
      }else if(guard){
        // Only visible after a flash forces the plates apart.
        light=true
        for(const s of [-1,1])egg('body',0xff722c,0,.242,s*.133,.095,.123,.042,10)
        light=false
      }else if(runner){
        line('body',0xb19a6d,[-.164,.12,.094],[.165,.252,.124],.011)
        sections('body',0x49372e,0,0,0,[[.39,.145,.109],[.457,.13,.119]],12)
      }else if(!brute&&v%2){
        line('body',0x372e28,[-.145,.39,.098],[.144,.013,.112],.024)
        pad('body',0x44352c,.152,.025,.063,.059,.072,.046)
      }
    }

    // Keep seams and harness fitted to the cut of the original camper.
    for(let i=torsoStart;i<positions.length;i+=3){
      positions[i]*=female?.92-.051*clamp((positions[i+1]-1.04)/.33):hero?.943:brute?.99:.91
      positions[i+2]*=female?.905:hero?.938:brute?.99:.917
    }
    for(const s of [-1,1]){
      const a='arm'+s, e='elbow'+s, hand='hand'+s, radius=brute?.12:.09
      sections(a,sleeve,0,0,0,[
        [-.309,.066,.068,0,.72,e,.79],[-.27,.077,.081,0,.96,e,.27],
        [-.225,.07,.075,0,.65],[-.209,radius,radius,.003],[-.19,radius*.89,radius*.92,0,.76],
        [-.164,radius,radius],[-.1,radius*.95,radius*.96],
        [-.04,radius*1.07,radius*1.09],[.036,radius*.83,radius*.87],[.059,.04,.045]
      ],10)
      if (hero) {
        sections(a,0x3a4546,0,0,0,[[-.137,.093,.091],[-.086,.092,.094]],10)
        line(a,0xffdc85,[s*.093,-.111,-.029],[s*.093,-.111,.04],.009)
        line(a,0x4a4337,[s*.053,-.051,.068],[s*.054,-.224,.054],.004)
        sections(a,dye(sleeve,.8),0,0,0,[[-.269,.079,.084],[-.257,.086,.088],[-.23,.071,.078]],10)
      } else {
        for(let i=0;i<5;i++){
          const a0=i*1.23+v,x=sin(a0)*.061,z=cos(a0)*.06
          line(a,jacket,[x,-.222,z],[x*1.11,-.317-.039*sin(i*7+v),z*1.12],.032,.001)
        }
        line(a,0x542a24,[s*radius,-.07,.017],[s*radius,-.158,.002],.012,.005)
      }
      sections(e,hero ? sleeve : flesh,0,0,0,[
        [-.258,.047,.05,0,.7,hand,.18],[-.223,hero?.07:.053,hero?.067:.056],
        [-.148,.062,.07,0,.86],[-.081,.076*wide,.078*wide],[-.024,.071,.079],[.032,.059,.066,0,.88]
      ],9)
      if(hero){
        if(style==='plaid'){
          for(const [joint,y,r] of [[a,-.057,.098],[a,-.164,.094],[a,-.251,.081],[e,-.075,.081],[e,-.16,.071]]){
            sections(joint,dye(jacket,.42),0,y,0,[[-.012,r,r],[.012,r,r]],10)
          }
          for(const side of [-1,1]){
            line(a,dye(jacket,.45),[.084*s,-.04,.041*side],[.077*s,-.182,.041*side],.011)
            line(e,dye(jacket,.45),[.071*s,-.029,.032*side],[.054*s,-.199,.032*side],.009)
          }
        }
        sections(e,strap,0,0,0,[[-.257,.062,.059],[-.211,.071,.068]],9)
        pad(hand,0x453932,0,-.046,0,.044,.066,.056)
        for(let i=0;i<3;i++)line(hand,0x79533b,[-.029,-.03-.024*i,.05],[.029,-.03-.024*i,.05],.013)
        line(hand,leather,[-s*.034,-.003,.016],[-s*.033,-.039,.057],.018)
      } else {
        line(e,0x60352e,[s*.057,-.03,.047],[s*.04,-.164,.054],.011,.005)
        pad(hand,flesh,0,-.045,.004,.043,.063,.055)
        line(hand,flesh,[-s*.03,-.017,.035],[-s*.059,-.087,.075],.021,.012)
        for(let i=0;i<4;i++){
          const end = -.146-.019*sin(i+.4), z = .043-.029*i
          line(hand,flesh,[0,-.079,z],[s*.016,end,z*1.29],.014,.01)
          line(hand,shadow,[s*.016,end,z*1.29],[-s*.029,end-.029,z*1.41],.01,.006)
        }
      }
    }
    if (hero) {
      // The syringe and its moving piston share the skinned body pass.
      const aqua=0x16e7dd,white=0xe5ffff
      line('syringe',white,[0,-.171,0],[0,-.11,0],.002,.005,5)
      sections('syringe',aqua,0,0,0,[[-.116,.009,.009],[-.09,.023,.023],[.047,.023,.023]],9)
      for(const y of [-.092,-.054,.045])line('syringe',white,[0,y,0],[0,y+.011,0],.025,.025,9)
      pad('syringe',white,0,.059,0,.046,.008,.022)
      line('plunger',metal,[0,.047,0],[0,.117,0],.013,.013,8)
      line('plunger',aqua,[0,.112,0],[0,.128,0],.032,.032,10)
      // Two bones pivot at the same grip. Hide the unused tool at its pivot.
      line('axe',0xab6335,[0,-.169,0],[0,.385,0],.024,.021,9)
      line('axe',0x412e27,[0,-.178,0],[0,-.051,0],.028)
      pad('axe',0x38474d,0,.336,-.022,.045,.074,.064)
      sections('axe',0x708085,0,.317,0,[[-.119,.009,.01,.153],[-.06,.027,.079,.079],[.061,.036,.086,.067],[.082,.011,.02,.144]],8,.27)
      line('axe',0xf0f6ee,[0,.196,.153],[0,.399,.167],.013,.011)
      pad('pistol',dark,0,0,0,.03,.098,.034)
      pad('pistol',0x536066,0,.089,.069,.036,.036,.142)
      pad('pistol',dark,0,.084,.205,.032,.033,.016)
      pad('pistol',0xc3904e,0,.13,.177,.009,.007,.014)
      // Distinct silhouettes from the overhead camera: a short walnut stock
      // and twin tubes, or a long grey-green stock with a telescopic sight.
      for(const j of ['shotgun','rifle']){
        const rifle=j==='rifle', stock=rifle?0x627461:leather, steel=0x47555a
        const length=rifle?.866:.696
        line(j,stock,[0,.038,-.052],[0,.062,-.196],.032,.051,8)
        pad(j,stock,0,.05,-.184,.037,.054,.048)
        pad(j,dark,0,.048,-.237,.04,.06,.009)
        line(j,stock,[0,-.075,-.031],[0,.055,.01],.023,.028,8)
        pad(j,steel,0,.058,.052,.034,.048,.117)
        pad(j,stock,0,.04,.228,.036,.033,.117)
        line(j,steel,[0,.082,.119],[0,.082,length],rifle?.019:.024,rifle?.013:.023,10)
        line(j,dark,[0,.082,length-.03],[0,.082,length+.008],rifle?.017:.025,rifle?.017:.025,9)
        if(rifle){
          pad(j,dark,0,-.015,.089,.022,.054,.036)
          for(const z of [.018,.155])pad(j,dark,0,.118,z,.02,.029,.012)
          line(j,0x323b43,[0,.145,-.048],[0,.145,.217],.024,.024,10)
          line(j,0x272f37,[0,.145,.185],[0,.145,.248],.025,.042,10)
          line(j,0x699eb0,[0,.145,.248],[0,.145,.251],.034,.034,10)
        }else{
          line(j,0x37444d,[0,.039,.294],[0,.039,.58],.019,.019,9)
          pad(j,0xeec469,0,.113,.659,.006,.01,.008)
          for(let n=0;n<6;n++)pad(j,0x533b27,0,.04,.163+n*.028,.037,.033,.006)
        }
      }
      // A belt clip and the warm glass chamber share the skinned draw.
      for(const s of [-1,1]){
        line('lantern',dark,[0,0,0],[s*.056,-.077,0],.006)
        line('lantern',metal,[s*.056,-.077,0],[s*.052,-.195,0],.006)
      }
      sections('lantern',0x42504b,0,0,0,[[-.225,.057,.057],[-.212,.062,.062],[-.181,.044,.044]],12)
      sections('lantern',0xffd991,0,0,0,[[-.184,.041,.041],[-.15,.049,.049],[-.092,.035,.035]],12)
      sections('lantern',0x655435,0,0,0,[[-.099,.063,.063],[-.083,.043,.043],[-.06,.034,.034]],12)
      // Overlapping cotton wraps travel with the left sleeve.
      sections('gauze',0xfffcf3,0,0,0,[[-.065,.048,.05],[-.06,.071,.07],
        [-.024,.072,.072],[-.019,.068,.068,0,.77],[-.016,.074,.074],
        [.026,.072,.072],[.029,.069,.069,0,.77],[.032,.075,.075],
        [.058,.075,.075],[.063,.05,.05]],10)
    }

    // A shaped jaw, ears, temples, forehead and a recessed eye line.
    const headStart=positions.length
    sections('head',flesh,0,0,0,[
      [-.03,.043,.051,.065,.62],[-.007,.083,.084,.044,.78],[.018,.097,.098,.03,.9],
      [.043,.102,.107,.019,.96],[.065,.108,.11,.012,.82],[.089,.12,.12,.01,1.07],
      [.107,.125,.126,.002,.94],[.132,.119,.124,-.003,.67],[.151,.126,.133,0,.83],
      [.164,.128,.14,0,1.06],[.187,.125,.139],[.233,.115,.129],[.277,.075,.091],[.297,.029,.041]
    ],20,.91)
    for(const s of [-1,1]){
      egg('head',flesh,s*.121,.096,-.015,.024,.043,.025,7)
      egg('head',shadow,s*.129,.101,.004,.014,.028,.011,6)
      if(hero || v!==2) {
        egg('head',hair,s*.107,.179,-.026,.028,.084,.087)
        line('head',hair,[s*.121,.183,.032],[s*.115,.078,.05],.021,.011)
      }
      egg('head',hero?0x714333:0x362823,s*.051,.13,.117,.036,hero?.017:.025,.013,10)
      egg('head',hero?flesh:shadow,s*.056,.108,.116,.033,.013,.011,10)
      line('head',hero?hair:0x382e27,[s*.02,.153,.135],[s*.064,.16,.123],.008,.009)
      line('head',hero?hair:shadow,[s*.064,.16,.123],[s*.092,.15,.094],.009,.003)
      light = !hero
      egg('head',hero?0xb9ae9a:0xffd397,s*.05,.131,.129,.019,hero?.008:.009,.006,10)
      light = false
      if(hero) {
        egg('head',dark,s*.049,.13,.135,.008,.008,.004,8)
        egg('head',0xfff0cd,s*.046,.132,.14,.002,.002,.002,5)
      } else {
        line('head',shadow,[s*.092,.09,.095],[s*.057,.065,.105],.011,.005)
        line('head',0x64362b,[s*.065,.116,.125],[s*.07,.068,.102],.006,.002)
      }
    }
    sections('head',flesh,0,0,0,[[.072,.016,.009,.14,.73],[.084,.024,.016,.15],
      [.098,.017,.021,.144],[.122,.012,.016,.132],[.157,.014,.009,.131]],10)
    for(const s of [-1,1])egg('head',shadow,.014*s,.078,.15,.009,.004,.007)
    if (hero) {
      egg('head',hair,0,.132,-.078,.121,.148,.088,12)
      if(!look){
        sections('head',0x644337,0,0,0,[[-.034,.046,.053,.068],[-.008,.091,.094,.042],[.019,.1,.106,.028],[.048,.106,.106,.02]],18)
        for(const s of [-1,1])line('head',hair,[s*.006,.059,.131],[s*.046,.043,.119],.007,.005)
      }
      line('head',female?0x974d45:0x71362a,[-.035,.041,.13],[.035,.041,.13],.006)
      const cut=look?.hair, hat=look?.headwear ?? 'beanie'
      const bare=hat==='none', cap=look?.cap ?? 0x99402a
      if(bare){
        const h=cut==='crop'?.303:.329
        sections('head',hair,0,0,0,[[.177,.133,.146],[.234,.13,.147],[.283,.1,.111],[h,.049,.073,-.019]],18)
        if(cut!=='crop')for(let i=-2;i<=2;i++){
          const x=i*.037
          line('head',dye(hair,1+.07*i),[x-.02,.26,.1],[x+.02,.169+.022*abs(i),.148-.011*abs(i)],.034,.006)
        }
      }
      if(cut==='bob' || cut==='waves'){
        const wavy=cut==='waves', len=wavy?.25:.18
        for(let i=-5;i<=5;i++){
          const a=i*.412, x=.123*sin(a), z=-.117*cos(a)
          sections('head',dye(hair,1+.14*sin(i*9)),x,.162,z,[
            [-len+.017*sin(i*6.7),.021,.025,wavy?.028*cos(i*2):.01,.82],
            [-.7*len,.04,.048,wavy?-.025:0],[ -.42*len,.041,.042,wavy?.008:0],[0,.03,.038]
          ],8)
        }
      }else if(cut==='bun'){
        const y=bare?.268:.104
        egg('head',dye(hair,.78),0,y,-.146,.078,.068,.067,10)
        egg('head',hair,0,y+.015,-.186,.092,.088,.08,12)
        for(let i=-2;i<=2;i++)line('head',dye(hair,1.19),[i*.03,y-.047,-.227],[i*.023,y+.058,-.249],.009)
      }else if(cut==='ponytail'||cut==='classic'&&female){
        const braid=cut==='classic', y=bare?.184:.107
        line('head',leather,[0,y,-.12],[0,y,-.173],.044,.042)
        if(braid){
          for(let i=0;i<6;i++)egg('head',dye(hair,1+.15*(i%2)),.017*(i%2?1:-1),y-.029*i,-.176-.009*i,.035,.043,.031)
          egg('head',cap,0,y-.172,-.228,.029,.012,.025)
        }else{
          sections('head',hair,0,y,-.15,[[-.183,.017,.019,-.089],[ -.137,.049,.052,-.078],[ -.073,.062,.052,-.067],[.015,.048,.066,-.052],[.032,.031,.034,-.039]],12)
        }
      }
      if(hat==='beanie'){
        // Raised ribbed knit, turned brim, stitched fabric label.
        sections('head',cap,0,0,0,[[.166,.144,.153],[.231,.149,.162],
          [.29,.125,.139,-.003],[.329,.078,.086,-.018],[.346,.025,.034,-.032]],18)
        sections('head',look?dye(cap,1.18):0xad472e,0,0,0,[[.168,.143,.15,0,.47],[.179,.153,.162],
          [.232,.155,.166],[.241,.15,.158]],20)
        for(let i=0;i<24;i++){
          const r=i*PI/12
          line('head',dye(cap,.68),[.152*sin(r),.181,.161*cos(r)],[.155*sin(r),.23,.165*cos(r)],.003,.003,4)
        }
      }else if(hat==='cap'){
        sections('head',cap,0,0,0,[[.184,.144,.163],[.244,.146,.161],[.296,.113,.12],[.32,.069,.08],[.332,.027,.032]],18)
        sections('head',cap,0,0,.153,[[.166,.094,.092,.021],[.175,.119,.114,.012],[.188,.123,.113]],18,.74)
        egg('head',dye(cap,.73),0,.335,0,.017,.011,.017)
        for(let i=0;i<6;i++){
          const a=i*PI/3
          line('head',dye(cap,.67),[.146*sin(a),.188,.163*cos(a)],[.144*sin(a),.246,.16*cos(a)],.0025)
        }
      }else if(hat==='wide'||hat==='bucket'){
        const wide=hat==='wide', w=wide?.269:.203, h=wide?.184:.152
        sections('head',cap,0,0,0,[[h,w,w+.013],[h+.011,w,w+.014],[.212,.148,.163],[.236,.148,.163],[.306,.123,.143],[.325,.113,.13]],28)
        sections('head',wide?leather:dye(cap,.67),0,0,0,[[.214,.15,.165],[wide?.245:.225,.15,.165]],24)
        if(wide)pad('head',0xd0ae5c,0,.226,.166,.027,.013,.006)
        else for(const s of [-1,1])egg('head',metal,s*.142,.251,.023,.007,.009,.009)
      }
      if(hat==='beanie'||hat==='cap'){
        pad('head',0xffe6b8,0,.207,.165,.028,.021,.004)
        for(const s of [-1,1])line('head',0x4b372b,[s*.013,.201,.17],[0,.215,.17],.004)
      }
      if(female)for(let i=headStart;i<positions.length;i+=3){
        positions[i]*=.97-.07*clamp((1.593-positions[i+1])/.11)
        positions[i+1]=1.5+.97*(positions[i+1]-1.5)
      }
    } else {
      if(v===2) {
        egg('head',0x603833,.032,.258,-.069,.049,.026,.046)
      } else {
        egg('head',hair,0,.196,-.043,.138,.122,.118,12)
        for (let i=0;i<10;i++) {
          const x=.022*(i-4.5)
          line('head',dye(hair,.86+.24*cos(i)),[x,.267,.058],[x-.033,.184+sin(v+i)*.036,.142-abs(x)*.36],.026,.002)
        }
        if(v===1)for(const s of [-1,1]){
          line('head',hair,[s*.111,.194,-.076],[s*.14,-.099,-.072],.051,.017)
          line('head',dye(hair,.85),[s*.082,.168,-.105],[s*.096,-.131,-.13],.059,.012)
        }
      }
      egg('head',0x301d1a,0,.026,.12,.048,.034,.016,12)
      for(let i=0;i<5;i++){
        const x=.016*(i-2)
        pad('head',0xb9ac91,x,.047+sin(8*i)*.003,.136-abs(x)*.12,.006,.006,.004)
        if(i!==1)pad('head',0x998f76,x,.01,.135-abs(x)*.12,.006,.005,.004)
      }
      line('head',0x60352c,[-.042,.046,.128],[-.089,.067,.101],.012,.004)
    }
    // Fit the cranium about the neck pivot without shrinking the rest of the rig.
    const scale=brute?.74:hero?.732:.77
    for(let i=headStart;i<positions.length;i+=3){
      positions[i]*=scale*.94
      positions[i+1]=1.502+(positions[i+1]-1.5)*scale
      positions[i+2]=.031+(positions[i+2]-.031)*scale
    }
    return finishGeometry(positions,colors,indices,glow,surfaces,joints,weights)
  }
  function finishGeometry(positions,colors,indices,glow,surfaces,joints,weights){
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.setAttribute('surface',new T.Int8BufferAttribute(surfaces,1))
    geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
    geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    if(glow.length) {
      geometry.addGroup(0, indices.length, 0)
      geometry.addGroup(indices.length, glow.length, 1)
    }
    geometry.setIndex(indices.concat(glow))
    geometry.computeVertexNormals()
    return geometry
  }

  function create(kind = 'walker', seed = 0, save = null) {
    const howler=kind==='howler',charger=kind==='charger',guard=kind==='guard',spitter=kind==='spitter'
    const elite=howler||charger||guard||spitter
    const hero = kind === 'player', brute = kind === 'brute'||elite, runner = kind === 'runner'
    const h = (Math.imul((seed*73513)|0, 1664525) + 1013904223) >>> 0
    const v = hero ? 0 : h % (brute || runner ? 2 : 4)
    const key = kind + v
    const root = new T.Group(), rig = skeleton(hero,brute,kind), b = rig.nodes
    const look=hero ? wardrobe(save) : null
    if(!look&&!variants.has(key))variants.set(key,build(rig,hero,brute,runner,v))
    // A snapshot is per player. Do not retain a geometry for every past outfit.
    const geometry=look ? build(rig,hero,brute,runner,v,look) : variants.get(key)
    const cloth = new T.MeshStandardMaterial({
      vertexColors:true, roughness:.88, metalness:.015, emissive:hero?0xff4e32:0x49752c, emissiveIntensity:0
    })
    cloth.onBeforeCompile=surfaceDetail
    const hasGlow=elite||kind==='hound'
    const glow=hasGlow?eyes.clone():eyes
    if(hasGlow)glow.color.setHex(0xffffff)
    const mesh = new T.SkinnedMesh(geometry,hero ? cloth : [cloth,glow])
    mesh.castShadow = mesh.receiveShadow = true
    mesh.add(b.hips)
    mesh.bind(new T.Skeleton(rig.bones))
    // Our Three.js build increments its frame counter between collecting
    // meshes and rendering shadows. After a shadow pass the next main pass
    // can therefore reuse the previous bone texture, even as the camera
    // moves. Repair only missed uploads, once per mesh (eyes share a rig).
    let skinFrame=-1,skinVersion=-1
    mesh.onBeforeRender=renderer=>{
      const frame=renderer.info.render.frame
      if(frame===skinFrame)return
      skinFrame=frame
      const texture=mesh.skeleton.boneTexture
      if(!texture)return
      if(texture.version===skinVersion)mesh.skeleton.update()
      skinVersion=texture.version
    }
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0,.89,0), 1.63)
    const jitter = h/4294967296
    mesh.scale.setScalar(hero ? 1 : howler||charger||guard ? 1.36 : brute ? 1.22 : runner ? .963 : .953+.106*jitter)
    root.add(mesh)
    root.name = kind
    const offset = hero ? 0 : jitter*2*PI
    let phase = offset, last = 0, pace = 0, raisedFeet = 0
    let gait = 0, paceRate = 0, gaitRate = 0, workMix = 0, trailMix = 0, howlMix=0, castMix=0
    const dominant=jitter>.5?1:-1
    const point = new T.Vector3()
    function height(name,x,y,z,radius=0) {
      point.set(x,y,z)
      for(let joint=b[name];joint && joint.isBone;joint=joint.parent){
        point.applyQuaternion(joint.quaternion).add(joint.position)
      }
      return point.y-radius
    }
    // Use local joint-space contact points while tumbling. The outer scene can
    // place the root on any terrain and need not recompute a skinned AABB.
    function groundPose() {
      let lowest = min(height('hips',0,0,0,.127),height('head',0,.112,0,.111),
        height('head',0,.197,0,hero?.061:.041),height('body',0,.273,0,.14))
      if(hero) lowest=min(lowest,height('body',0,.16,-.345,.04),height('body',0,.432,-.212,.082))
      for (const s of [-1,1]) {
        lowest=min(lowest,height('foot'+s,0,-.095,.15,.019),height('foot'+s,0,-.095,-.086,.019),
          height('knee'+s,0,0,0,.084),height('elbow'+s,0,0,0,.077),height('hand'+s,0,-.06,0,.054))
      }
      b.hips.position.y -= lowest
    }
    // Hands aim at the trap in root space. The elbow is solved in a vertical
    // plane through the target so leaning forward never stretches the sleeves.
    const palmRotation = new T.Quaternion(), pitchRotation = new T.Quaternion()
    const axisY = new T.Vector3(0,1,0), axisX = new T.Vector3(1,0,0)
    function smooth(t) {
      t=clamp(t)
      return t*t*(3-2*t)
    }
    // An isolated slow frame should not skip the middle of a stride. Pay
    // the excess back over subsequent poses, leaving all game timers alone.
    // A steady 30 Hz walk uses its real interval just like a 60 Hz walk.
    let cadence=0,owed=0
    function gaitTime(dt){
      if(!dt)return 0
      if(!cadence)cadence=min(dt,1/30)
      const limit=clamp(1.45*cadence,.024,.06)
      const advance=min(limit,dt+min(owed,dt*.2))
      owed=clamp(owed+dt-advance,0,.075)
      cadence+=.16*(min(dt,.067)-cadence)
      return advance
    }
    // Separate speed from the amount of walking blended into the pose. Both
    // keep their velocity when the stick is released or the sprint key changes.
    // Closed-form critical damping gives the same response at 30 and 60 Hz.
    function travel(speed,dt){
      const strength=clamp(speed/1.1), rate=24, decay=Math.exp(-rate*dt)
      const pv=paceRate+rate*(pace-speed), gv=gaitRate+rate*(gait-strength)
      const before=gait*(5.45+1.04*pace)
      pace=speed+(pace-speed+pv*dt)*decay
      paceRate=(paceRate-rate*pv*dt)*decay
      gait=strength+(gait-strength+gv*dt)*decay
      gaitRate=(gaitRate-rate*gv*dt)*decay
      const after=gait*(5.45+1.04*pace)
      phase=(phase+dt*(before+after)*.5)%(2*PI)
    }
    const pelvisInverse=new T.Quaternion(), soleRotation=new T.Quaternion()
    const stance=new T.Vector3()
    // Solve from a boot sole in actor space. Undo hip roll and twist before
    // posing the leg, so a transfer of weight doesn't drag a planted foot.
    function plantFoot(s,moving,running,swing,step,strike,stride,pushOff){
      const front=s*swing
      // Time on the ground shortens with speed. The recovery leaves and
      // returns to the ground with zero vertical velocity at both ends.
      const contact=.12+.7*smooth((pace-1)/4.8)-.16*front
      const lift=smooth((step+contact)/(1+contact))*moving
      // Raise the heel behind the body and roll the toes up as the leg
      // swings forward. The ankle follows a single continuous clearance arc.
      let pitch=lift*(.34+.13*running-(.45+.16*running)*front)
      let y=.113+lift*(.122+.137*running-.065*front)
      // Let the trailing heel rise around the toe before lifting the leg.
      // The ankle-to-toe offset also takes up the last bit of ground travel
      // as the hip reaches its limit. Leave the leading boot's landing alone.
      if(front<0 && pushOff){
        const weight=pushOff*smooth(-front/.56)
        const recover=smooth((step-.3)/.67)
        const roll=(.95-.28*recover)*smooth((step+.84)/.92)
        const clearance=.015*smooth((step+.55)/.45)+.12*recover
        pitch=lerp(pitch,roll,weight)
        y=lerp(y,.113*cos(roll)+.161*sin(roll)+clearance,weight)
      }
      const x=s*(.137-.04*moving+.008*lift)
      // Near the stance centre this approximates asin(sin(phase)) so the
      // foot travels backwards at steady ground speed, easing at each end.
      const f2=front*front
      const z=stride*front*(1+f2*(1/6-(.044+.2*running)*f2))
        +s*(.048*(1-moving)+.071*strike)
      setAnkle(s,x,y,z,pitch,s*(.11-.068*moving),moving)
      return lift
    }
    function setAnkle(s,x,y,z,pitch,yaw,moving=0){
      const leg=b['hip'+s], knee=b['knee'+s], foot=b['foot'+s]
      stance.copy(leg.position).applyQuaternion(b.hips.quaternion).add(b.hips.position)
      const dx=x-stance.x, dz=z-stance.z
      const lateral=dx*cos(yaw)-dz*sin(yaw), reach=dx*sin(yaw)+dz*cos(yaw)
      // Preserve a little knee bend even on a very long step. Ease the
      // ankle up before full extension instead of snapping through acos(1).
      let drop=stance.y-y
      const limit=sqrt(max(.01,.775*.775-dx*dx-dz*dz))
      const ease=.008+.033*moving
      if(drop>limit-ease)drop=limit-ease*Math.exp((limit-ease-drop)/ease)
      const bend=2*acos(clamp(sqrt(dx*dx+dz*dz+drop*drop)/.78))
      const thigh=-atan2(reach,sqrt(drop*drop+lateral*lateral))-bend*.5
      leg.rotation.set(thigh,yaw,atan2(lateral,drop),'YZX')
      knee.rotation.x=bend
      soleRotation.setFromAxisAngle(axisY,yaw).multiply(pitchRotation.setFromAxisAngle(axisX,pitch))
      foot.quaternion.copy(leg.quaternion).multiply(knee.quaternion).invert().multiply(soleRotation)
      leg.quaternion.premultiply(pelvisInverse)
    }
    function tieStakes(t,flinch) {
      const kneel = 1-smooth((t-.84)/.16), reach = smooth(t/.12)*(1-smooth((t-.825)/.11))
      const loop = clamp((t-.17)/.42)*4*PI, tie = smooth((t-.12)/.1)*(1-smooth((t-.53)/.09))
      const pull = sin(PI*clamp((t-.535)/.112))
      const hammer = clamp((t-.62)/.205)*4*PI, up = .5-.5*cos(hammer)
      const press = sin(loop)*tie
      const y = b.hips.position.y = lerp(b.hips.position.y,.437+.006*press+.008*up,kneel)
      b.hips.position.z = kneel*(.135+.059*reach)
      b.body.rotation.set(lerp(b.body.rotation.x,.61+.554*reach+.042*press-.105*up-.18*flinch,kneel),0,0)
      b.head.rotation.set(lerp(b.head.rotation.x,.158-.343*reach,kneel),.092*press,.04*sin(loop)*tie)
      for(const s of [-1,1]){
        const a=b['arm'+s], e=b['elbow'+s], hand=b['hand'+s]
        const z=lerp(s*.034,-.179+.012*s,kneel), drop=y-.11-.042*kneel
        const bend=2*acos(clamp(sqrt(z*z+drop*drop)/.78)), thigh=-atan2(z,drop)-.5*bend
        b['hip'+s].rotation.set(thigh,s*(.047+.044*kneel),s*.051)
        b['knee'+s].rotation.x=bend
        b['foot'+s].rotation.x=-thigh-bend+.237*kneel
        // Arrange, loop twice, tighten, then press two pegs with the right palm.
        const tap=s<0 ? up : 0
        const x=s*(.139-.048*tie+.026*press+.095*pull-.052*tap)
        const h=.235+.042*s*cos(loop)*tie+.045*pull+.154*tap+.05*smooth((t-.6)/.05)
        const targetZ=.844+.036*s*sin(loop)*tie-.041*pull-.022*tap
        point.copy(a.position).applyQuaternion(b.body.quaternion).add(b.body.position).add(b.hips.position)
        const dx=x-point.x, dz=targetZ-point.z, dy=point.y-h
        const horizontal=sqrt(dx*dx+dz*dz)
        const upper=.29, lower=.314, d=clamp(sqrt(horizontal*horizontal+dy*dy),.185,upper+lower-.001)
        const angle=-atan2(horizontal,dy)+acos(clamp((upper*upper+d*d-lower*lower)/(2*upper*d),-1,1))
        const elbow=-acos(clamp((d*d-upper*upper-lower*lower)/(2*upper*lower),-1,1))
        palmRotation.copy(b.body.quaternion).invert()
          .multiply(pitchRotation.setFromAxisAngle(axisY,atan2(dx,dz)))
          .multiply(pitchRotation.setFromAxisAngle(axisX,angle))
        a.quaternion.slerp(palmRotation,reach)
        e.rotation.set(lerp(e.rotation.x,elbow,reach),0,e.rotation.z*(1-reach))
        hand.rotation.set(lerp(hand.rotation.x,.17+.24*tie*s*cos(loop),kneel),0,s*.1*reach)
      }
    }
    // Place both hands on the stock with a mid-arm pole to keep the elbows
    // bent down and out. The stock moves with the shoulder, not the wrist.
    const armAxis=new T.Vector3(),armElbow=new T.Vector3(),armDir=new T.Vector3()
    const lowerDir=new T.Vector3(),down=new T.Vector3(0,-1,0)
    const orient=new T.Quaternion(),elbowQ=new T.Quaternion(),wristQ=new T.Quaternion()
    function shoulderGun(weapon,recoil){
      const mount=b[weapon]
      const kick=(weapon==='rifle'?.081:.147)*recoil
      orient.copy(b.hips.quaternion).multiply(b.body.quaternion).invert()
      mount.quaternion.copy(orient).multiply(pitchRotation.setFromAxisAngle(axisX,-kick))
      mount.position.set(-.092,.294+kick*.08,.266-kick*.23)
      for(const s of [-1,1]){
        const a=b['arm'+s],e=b['elbow'+s],hand=b['hand'+s]
        const trigger=s<0
        wristQ.copy(mount.quaternion).multiply(pitchRotation.setFromAxisAngle(axisX,trigger?-.12:-1.47))
        point.set(trigger?0:.012,trigger?0:.024,trigger?0:.211)
        point.applyQuaternion(mount.quaternion).add(mount.position)
        point.sub(armAxis.set(0,-.047,.006).applyQuaternion(wristQ))
        armDir.copy(point).sub(a.position)
        const d=clamp(armDir.length(),.06,.546)
        armDir.normalize()
        const along=(.29*.29-.257*.257+d*d)/(2*d)
        armElbow.set(.46*s,-1,-.08)
        armElbow.addScaledVector(armDir,-armElbow.dot(armDir)).normalize()
          .multiplyScalar(sqrt(max(.29*.29-along*along,0))).addScaledVector(armDir,along)
        lowerDir.copy(armDir).multiplyScalar(d).sub(armElbow).normalize()
        a.quaternion.setFromUnitVectors(down,armElbow.normalize())
        elbowQ.setFromUnitVectors(down,lowerDir)
        e.quaternion.copy(a.quaternion).invert().multiply(elbowQ)
        hand.quaternion.copy(elbowQ).invert().multiply(wristQ)
      }
    }
    // Solve the wrist from a palm target in actor space. Keep both bone
    // lengths fixed and guide the elbow outside the jacket and bent knee.
    function placePalm(s,x,y,z,pitch,yaw,weight){
      if(!weight)return
      const a=b['arm'+s],e=b['elbow'+s],hand=b['hand'+s]
      orient.copy(b.hips.quaternion).multiply(b.body.quaternion).invert()
      wristQ.setFromAxisAngle(axisY,yaw).multiply(pitchRotation.setFromAxisAngle(axisX,pitch))
      point.set(x,y,z).sub(armAxis.copy(b.body.position).applyQuaternion(b.hips.quaternion)).sub(b.hips.position)
      point.sub(armAxis.set(0,-.061,.028).applyQuaternion(wristQ))
      armDir.copy(point).applyQuaternion(orient).sub(a.position)
      const d=clamp(armDir.length(),.16,.546)
      armDir.normalize()
      const along=(.29*.29-.257*.257+d*d)/(2*d)
      armElbow.set(s,-.22,-.66).applyQuaternion(orient)
      armElbow.addScaledVector(armDir,-armElbow.dot(armDir)).normalize()
        .multiplyScalar(sqrt(max(0,.29*.29-along*along))).addScaledVector(armDir,along)
      lowerDir.copy(armDir).multiplyScalar(d).sub(armElbow).normalize()
      wristQ.premultiply(orient)
      orient.setFromUnitVectors(down,armElbow.normalize())
      // Use the upper arm as the reference to avoid a half-turn when the
      // forearm passes near the chest and points straight up the spine.
      elbowQ.setFromUnitVectors(armElbow,lowerDir).multiply(orient)
      a.quaternion.slerp(orient,weight)
      e.quaternion.slerp(orient.invert().multiply(elbowQ),weight)
      hand.quaternion.slerp(elbowQ.invert().multiply(wristQ),weight)
    }
    // A half kneel: left sole carries the weight, right heel lifts around
    // the toe. Both rescuer and recovering player use the same stance.
    function kneelingLeg(s,k){
      const pitch=s<0?1.19*k:0
      const y=.113*cos(pitch)+.16*sin(pitch)
      setAnkle(s,s*(.137+.059*k),y,lerp(s*.048,s<0?-.267:.234,k),pitch,s*(.11+.12*k))
    }
    function injectAlly(t){
      const down=smooth(t/.265),up=smooth((t-.79)/.21),k=down*(1-up)
      const reach=smooth((t-.18)/.24)*(1-smooth((t-.73)/.16))
      const press=smooth((t-.49)/.20)
      const lean=k*(.44+.40*reach+.04*sin(press*PI))
      b.hips.position.lerp(point.set(.014,.436,.046),k)
      b.body.rotation.set(b.body.rotation.x*(1-k)+lean,-.062*reach,-.036*k)
      b.head.rotation.set(lerp(b.head.rotation.x,.44-.21*reach,k),-.21*(k-reach),.051*reach)
      for(const s of [-1,1])kneelingLeg(s,k)
      const brace=smooth((t-.012)/.183)*(1-smooth((t-.853)/.137))
      const over=smooth((t-.148)/.228)*(1-smooth((t-.717)/.15))
      placePalm(1,lerp(.32,.115,over),lerp(.702,.47,over),lerp(.328,.74,over),-.63,-.45*over,brace)
      // Draw from the belt, lift clear of the patient and settle the tip
      // onto the upper arm. During the push only the plunger should travel.
      const draw=smooth((t-.115)/.19)*(1-smooth((t-.812)/.106))
      const aim=smooth((t-.29)/.16)*(1-smooth((t-.72)/.1))
      const grip=smooth(t/.123)*(1-smooth((t-.908)/.092))
      const visible=smooth((t-.114)/.056)*(1-smooth((t-.86)/.051))
      const pitch=-.35-.38*(1-aim),yaw=.72*draw
      const x=lerp(-.247,-.132,draw)*(1-aim)
      const y=lerp(b.hips.position.y+.048,.835,draw)
      const z=lerp(.144,.532,draw)
      placePalm(-1,x,lerp(y,.45+.171*cos(pitch),aim),lerp(z,.75+.171*sin(pitch),aim),-.38-.93*draw,yaw,grip)
      b.syringe.scale.setScalar(max(.0001,visible))
      b.syringe.quaternion.setFromAxisAngle(axisX,-.38-.93*draw).premultiply(orient.setFromAxisAngle(axisY,yaw))
        .invert().multiply(pitchRotation.setFromAxisAngle(axisX,pitch))
      b.plunger.position.y=-.048*press
    }
    function getUp(t){
      if(t<=0||t>=1)return
      const sit=smooth(t/.35),tuck=smooth((t-.28)/.32),stand=smooth((t-.62)/.38)
      const brace=smooth((t-.235)/.27)*(1-smooth((t-.54)/.31))
      const weight=1-stand
      b.hips.position.lerp(point.set(-.055*sin(sit*PI)-.043*brace,
        lerp(.37,.174,sit)+.299*tuck,.046*tuck),weight)
      b.hips.rotation.x=-1.56*(1-sit)
      pelvisInverse.copy(b.hips.quaternion).invert()
      b.body.rotation.set(lerp(b.body.rotation.x,.07+.48*sin(sit*PI)+.11*sit+.95*brace+.20*tuck,weight),
        -.15*brace,.115*sin(sit*PI)+.184*brace)
      b.head.rotation.x=lerp(b.head.rotation.x,.49*sin(sit*PI)+.13*sit-.32*brace,weight)
      for(const s of [-1,1]){
        if(t>=.6)kneelingLeg(s,weight)
        else{
          // Roll onto the right hand and swing the right boot around the
          // outside, so the heel can fold under without crossing the hip.
          const arc=s<0?sin(tuck*PI):0
          const pitch=lerp(-1.56,0,sit)+(s<0?1.19*tuck:0)
          const y=.113*cos(pitch)+(pitch<0?-.086:.16)*sin(pitch)+.267*(1-sit)+.045*arc
          const x=s*(.1+.096*sit+.29*arc)
          const z=lerp(lerp(.776,.513,sit),s<0?-.267:.234,tuck)
          // With a supine pelvis and the heel nearly level with the hip,
          // align the knee plane with the heel to avoid an axial flip.
          const yaw=lerp(atan2(x-b.hips.position.x-s*.102,z-b.hips.position.z),s*.23,smooth((t-.29)/.195))
          const leg=b['hip'+s],knee=b['knee'+s],boot=b['foot'+s]
          orient.copy(leg.quaternion);elbowQ.copy(knee.quaternion);wristQ.copy(boot.quaternion)
          setAnkle(s,x,min(y,b.hips.position.y-.014),z,pitch,yaw)
          const blend=1-smooth(t/.14)
          leg.quaternion.slerp(orient,blend)
          knee.quaternion.slerp(elbowQ,blend)
          boot.quaternion.slerp(wristQ,blend)
        }
      }
      const plant=smooth(t/.222)*(1-smooth((t-.373)/.216))
      placePalm(-1,-.402-.127*tuck,.059,-.176+.05*brace,-.27,.41,plant)
      const support=smooth((t-.08)/.276)*(1-smooth((t-.69)/.239))
      placePalm(1,.243,.591,.48,-.54-.69*brace,-.29+.34*brace,support)
    }
    function pressGauze(t){
      const reach=smooth(t/.29)*(1-smooth((t-.76)/.24))
      const press=sin(PI*clamp((t-.29)/.47))
      b.body.rotation.x+=reach*(.123+.024*press)
      b.head.rotation.x+=reach*.48
      b.head.rotation.y=lerp(b.head.rotation.y,.18,reach)
      // Both directions are in the same chest frame. Keep the left forearm
      // across the chest while the right glove compresses the dressing.
      for(const s of [-1,1]){
        const left=s>0
        armDir.set(.04,left?-.737:-.626,left?.68:.78).normalize()
        lowerDir.set(left?-.76:.899,left?.165:.368-.042*press,left?.63:.224).normalize()
        orient.setFromUnitVectors(down,armDir)
        elbowQ.setFromUnitVectors(down,lowerDir)
        b['arm'+s].quaternion.slerp(orient,reach)
        b['elbow'+s].quaternion.slerp(orient.invert().multiply(elbowQ),reach)
        b['hand'+s].quaternion.slerp(wristQ.identity(),reach)
      }
    }
    function bound({time=0,speed=0,attack=0,hurting=0,dead=0,tracking=false,blinded=0,windup=0}){
      const dt=clamp(time-last,0,.1),fall=clamp(dead),alive=1-fall
      last=time
      pace=lerp(pace,dead?0:speed,1-Math.exp(-dt*23))
      const sprint=smooth((pace-4)/3.5),moving=clamp(pace/1.6)
      const cycle=1.67+.963*sprint
      phase=(phase+dt*pace*(2*PI)/cycle)%(2*PI)
      const step=phase/(2*PI),breath=sin(time*4+offset)
      const warning=windup>0?1-.55*windup:0
      const snap=windup?0:sin(PI*clamp(attack)),bite=windup?0:sin(PI*clamp(attack*1.6))
      const crouch=.11*warning+.06*blinded
      const sway=moving*lerp(cos(phase*2),cos(phase),sprint)
      const hips=.695+.039*sway+.008*breath-crouch
      b.hips.position.set(.021*sin(phase)*moving,lerp(hips,.215,fall),-.4+.188*snap-.07*warning)
      b.hips.rotation.z=fall*dominant*1.42
      b.body.position.y=.026-.056*sway+.052*snap
      b.body.rotation.x=.04-.114*sway+.147*warning+.32*hurting-.24*blinded
      b.head.rotation.set(.042+.074*breath+.21*tracking-.26*warning+.21*snap-.163*hurting,
        (.157*(1-moving)*sin(time*2+offset)+.36*blinded)*alive,.15*fall)
      b.jaw.rotation.x=.123+.051*breath+.3*moving+.57*warning+.48*bite
      b.tail.rotation.set(.024+.28*moving-.36*sway,.27*sin(time*6+offset),0)
      b.tip.rotation.set(.21-.25*sway,.24*sin(time*6+offset-1.1),0)
      let landed=0
      // Diagonal pairs at a trot transition into a staggered gallop. In
      // stance the paws travel back exactly one stride per cycle in body space.
      for(const front of [false,true])for(const s of [-1,1]){
        const key=(front?'fore':'rear')+s
        const delay=lerp((s>0)===front?0:.5,(front?.47:0)+(s>0?.105:0),sprint)
        const t=(step+delay)%1,stance=.56/cycle
        const pass=clamp((t-stance)/(1-stance))
        const stride=t<stance?.28-cycle*t:
          .56*smooth(pass)-.28-cycle*(1-stance)*pass*(1-pass)*(1-2*pass)
        const lift=moving*(front?.144:.17)*sin(PI*pass)**2
        const upper=front?.335:.383,lower=front?.377:.395,ankle=front?.104:.126
        const pitch=front?-.17:-.62
        const chest=front?b.body.rotation.x:0
        const drop=hips+(front?b.body.position.y-.292*sin(chest):0)-.056-lift-ankle*cos(pitch)
        const span=stride*moving+(front?.032:-.04)+ankle*sin(pitch)
        const bend=(front?-1:1)*acos(clamp((drop*drop+span*span-upper*upper-lower*lower)/(2*upper*lower),-1,1))
        const thigh=-atan2(span,drop)-atan2(lower*sin(bend),upper+lower*cos(bend))
        b[key].rotation.x=lerp(thigh-chest,front?.8:-.83,fall)
        b[key+'K'].rotation.x=lerp(bend,front?-1.65:1.64,fall)
        b[key+'H'].rotation.x=lerp(pitch-thigh-bend,front?.23:-.52,fall)
        b[key+'P'].rotation.x=-pitch+.82*lift
        if(moving>.22&&front&&!dead){
          const bit=s<0?1:2
          if(lift>.05)raisedFeet|=bit
          else if(!pass&&(raisedFeet&bit)){landed=s;raisedFeet&=~bit}
        }
      }
      if(fall){
        let low=min(height('head',0,0,.1,.159),height('body',0,0,.2,.216),height('hips',0,0,0,.2))
        for(const leg of ['fore-1','fore1','rear-1','rear1'])low=min(low,height(leg+'P',0,0,0,.06),height(leg+'K',0,0,0,.045))
        b.hips.position.y-=low
      }
      glow.color.setScalar(alive*(1+warning))
      cloth.emissiveIntensity=hurting*hurting*.48
      return landed
    }
    function animate({time=0,speed=0,attack=0,hurting=0,roll=0,dead=0,gun=false,weapon='pistol',lantern=false,work=false,craft=null,inject=null,rise=null,tracking=false,blinded=0,bandage=null,bandaged=false,howl=0,cast=0,dash=0}={}) {
      const rising=hero&&Number.isFinite(rise)&&rise>=0&&rise<=1
      const injecting=hero&&!rising&&!dead&&Number.isFinite(inject)&&inject>=0&&inject<=1
      const rescue=injecting||rising
      if(rescue){
        speed=attack=roll=hurting=0
        gun=work=false;bandage=craft=null
        if(rising)dead=1-smooth(rise/.35)
      }
      const crafting = hero && Number.isFinite(craft) && craft>=0 && craft<=1 && !roll && !dead
      const dressing=hero&&Number.isFinite(bandage)&&bandage>=0&&bandage<=1&&!crafting&&!roll&&!dead
      if(dressing){speed=0; attack=0; work=false; workMix=0}
      if(crafting){ speed=0; attack=0; work=false; gun=false }
      const dt = clamp(time-last,0,.1)
      last = time
      if(rescue||crafting||roll||dead)pace=paceRate=gait=gaitRate=workMix=cadence=owed=0
      else if(hero){
        if(!speed)cadence=owed=0
        travel(clamp(speed,0,6.35),speed?gaitTime(dt):dt)
      }
      else pace=lerp(pace,speed,1-Math.exp(-dt*(speed>pace?22:15)))
      const running=hero?smooth((pace-1.25)/5.1):clamp((pace-1.85)/2.6)
      const moving=hero?gait:clamp(pace/.96)
      // Weight transfers through the supporting hip. The infected have a
      // shortened step on one side and a quicker recovery on the other.
      const hitch=hero?0:sin(phase+.5)*dominant*(brute?.09:runner?.065:.18)
      if(!hero){
        const freq=(dash ? 14.5 : brute ? 5.36 : runner ? 10.9 : 5.76)*(1+hitch+jitter*.115)
        phase=(phase+dt*moving*freq)%(2*PI)
      }
      const breath = sin(time*2.5+offset), sway = sin(time*1.64+offset)
      const swing = sin(phase), stride = hero?pace/(5.45+1.04*pace):moving*(dash?.474:runner?.378:brute?.307:.264)
      const bounce = cos(phase*2)*moving
      const fall = clamp(dead), alive = 1-fall
      const rolling = sin(PI*clamp(roll)) * alive
      const curl = sqrt(max(rolling,0))
      const strike = sin(PI*clamp(attack))
      const cut = sin(2*PI*clamp(attack)) * strike
      const shield = hero||dead ? 0 : smooth(clamp(blinded))
      const flinch = clamp(hurting) * alive
      if(hero)workMix=lerp(workMix,work&&!gun&&!attack?1:0,1-Math.exp(-dt*18))
      // Dip towards the blood trail, then scent the air in short, staggered
      // breaths. Leave the attack wind-up and falling poses in full control.
      else trailMix=attack||dead||roll ? 0 : clamp(trailMix+dt*(tracking?2.8:-3.25))
      const trail=smooth(trailMix)*(1-flinch)
      const sniff=trail ? trail*(.33+.038*(1+breath)*sin(time*12+offset)) : 0
      const task=workMix
      const chop = task * sin(time*6.7)
      const limp = hero ? 0 : sin(phase+.48+v) * .06
      const idle = .004 * breath
      if(charger||spitter)castMix=clamp(castMix+dt*((cast>0||dash>0)&&!dead&&!shield?2.9:-5.2))
      const brace=smooth(castMix)*alive
      const hipsY = .876 + idle - .12*task - .055*strike - .024*flinch + limp*.21*moving - .041*trail - (charger&&!dash?.132*brace:0)
        + (hero ? -moving*(.038+.052*running)+(.013-.029*running)*bounce
          : -moving*(.043+.049*running)+.026*bounce)
      const lean = hero ? .068+moving*(.052+.15*running) : howler ? .41 : brute ? .26 : runner ? .32+.18*moving : .31+.08*jitter+limp
      const torso = lean + (hero ? .54*task+.22*strike : .27*strike+.21*trail) - .34*flinch - .29*shield
      const transfer=-(hero?.024:.036)*moving*cos(phase)+.012*sway*(1-moving)
      b.hips.position.set(transfer*alive,lerp(lerp(hipsY,.525,curl),.199,fall),0)
      b.hips.rotation.set((hero?2*PI*roll:0)-1.56*fall, -.079*swing*moving*alive, .033*cos(phase)*moving*alive)
      b.body.rotation.set(lerp(lerp(torso+.012*breath,.77,curl),.07,fall),
        alive*(.17*swing*moving+(hero ? gun ? -.016 : -.56*cut-.18*chop : -.34*cut)),
        alive*(hero ? .018*sway-.055*strike : .093*sway-.104*swing*moving+dominant*.057))
      const glance=hero?.14*(1-moving)*sin(time*.83)*sin(time*1.22):(.132+.115*trail)*sin(time*2.83+offset)
      b.head.rotation.set(lerp(-lean*.74+.031*breath+flinch*.23+task*.25+.035*bounce+sniff,.63,curl)*alive,
        alive*((hero?.044:.11)*sway-.087*swing*moving+glance*(gun?0:1)), hero ? -.02*sway : .117*sin(offset+time*2.35)+dominant*.102)
      if(howler){
        // Roll the shoulders back and expose the inflating throat. Ease out
        // after an interrupt instead of snapping straight to the chase pose.
        howlMix=clamp(howlMix+dt*(howl>0&&!dead&&!shield?2.4:-4.5))
        const lift=smooth(howlMix)*alive
        const pulse=lift*(.88+.12*sin(time*9))
        b.body.rotation.x-=.62*lift
        b.head.rotation.x-=.37*pulse
        b.throat.scale.set(1+.52*pulse,1+.24*pulse,1+.63*pulse)
        glow.color.setRGB(1+1.6*pulse,.64+1.24*pulse,.35+.84*pulse).multiplyScalar(alive)
      }else if(elite){
        glow.color.setScalar(alive*(1+brace*(.98+.23*sin(time*10))))
        if(charger){
          b.body.rotation.x+=brace*(.579+.027*sin(time*15))
          b.head.rotation.x-=.145*brace
        }else if(spitter){
          const swell=brace*(.94+.06*sin(time*11))
          b.sac.scale.set(1+.43*swell,1+.2*swell,1+.66*swell)
          b.body.rotation.x-=.46*brace
          b.head.rotation.x-=.39*swell
        }else if(guard){
          for(const s of [-1,1]){
            b['plate'+s].rotation.y=s*shield*1.31
            b['shell'+s].rotation.y=-s*shield*1.31
          }
        }
      }
      const plant=hero&&!roll&&!dead&&!crafting
      if(plant)pelvisInverse.copy(b.hips.quaternion).invert()
      const pushOff=plant&&!work&&!dressing ? smooth((pace-1.85)/1.8)*(1-smooth((pace-3.85)/1.5)) : 0
      // Use the very same clearance curve that posed each boot. A boot
      // must have left the ground before it can produce another contact.
      const stepping=speed>.08&&!roll&&!dead&&!work&&!crafting&&!dressing
      if(!stepping)raisedFeet=0
      let landed=0
      for (const s of [-1,1]) {
        const step=cos(phase)*s
        const lift=plant?plantFoot(s,moving,running,swing,step,strike,stride,pushOff):max(0,step)*moving
        if(stepping){
          const bit=s<0?1:2
          if(lift>.13)raisedFeet|=bit
          // The reach limit can leave the boot above the nominal target.
          // Wait for the solved sole to descend before sounding a step.
          else if(lift<=.008&&(raisedFeet&bit)&&(!hero||height('foot'+s,0,-.113,.038)<.014)){
            raisedFeet&=~bit
            landed=s
          }
        }
        if(!plant){
          const z=stride*s*swing*(1+hitch*.55)+s*.048*(1-moving)+(hero?s*.088*strike:0)
          const drop=hipsY-.11-lift*(.115+.155*running)
          const bend=2*acos(clamp(sqrt(z*z+drop*drop)/.78,0,1))
          const thigh=-atan2(z,drop)-bend*.5
          b['hip'+s].rotation.set(lerp(lerp(thigh,-1.94,curl),-.11,fall),s*.047,s*(.051-.035*moving)*alive,'XYZ')
          b['knee'+s].rotation.x=lerp(lerp(bend,2.26,curl),.19,fall)
          b['foot'+s].rotation.set(lerp(-thigh-bend+lift*(.38-.31*s*swing),.28,curl)*alive,s*.083,-s*(.051-.035*moving)*alive)
        }
        const a = b['arm'+s], e = b['elbow'+s], hand=b['hand'+s]
        let upper, fore, spread, inward, wrist
        if(hero) {
          const right = s<0
          upper = .18+.47*s*sin(phase-.12)*moving+.022*sway
          fore = -.40-.51*moving+.12*s*swing*moving
          spread = .103 + .071*moving
          inward = -.055
          wrist = .046
          if(gun) {
            upper = (right ? -1.46 : -1.07) - .22*strike - lean
            fore = right ? -.153 : -.681
            spread = right ? -.17 : -.31
            inward = right ? -.10 : -.36
            wrist = -upper-fore-lean-.156*strike
          } else if(right) {
            upper -= .25
            fore -= .25
            const windup = clamp(2*cut)
            upper = lerp(upper,-1.46-1.18*windup+.92*clamp(-2*cut),strike)
            fore = lerp(fore,-.22-.63*windup,strike)
            spread += .23*windup-.285*clamp(-2*cut)
            upper = lerp(upper,-1.45+.89*chop,task)
            fore = lerp(fore,-.65+.43*chop,task)
            wrist = 1.49+.32*strike+.12*chop
          } else {
            upper += .45*strike - .71*task
            spread += .37*strike+.077*task
            fore -= .21*task
          }
        } else {
          // One arm reaches before the other; runners drive with their elbows.
          const reach = s===dominant ? .29+.26*jitter : -.18-.11*jitter
          upper = (runner ? -.61+.82*s*swing*moving : -.95-reach + .31*s*swing)
            + .121*breath - .43*strike - .42*s*cut
          fore = -.257 - .216*sin(phase+offset)*s - (runner ? .61 : 0)
          spread = .247 + .131*s*sway + .08*strike
          inward = -.193
          wrist = .34+.15*sin(time*4.5+offset+s)+.144*reach
          if(howlMix){
            const pull=smooth(howlMix)
            upper=lerp(upper,.23+.052*breath,pull)
            fore=lerp(fore,-.57,pull)
            spread=lerp(spread,1.1+.07*sway*s,pull)
          }
          if(charger||spitter){
            upper=lerp(upper,charger?.34+.43*s*swing*moving:-.29,brace)
            spread=lerp(spread,charger?.42:.72,brace)
            fore=lerp(fore,charger?-.89:-1.22,brace)
          }else if(guard){
            upper+=.39*(1-strike)
            spread+=.23
          }
          if(shield){
            // Raise the leading forearm across the eyes, the other hand lower.
            const lead=s===dominant
            upper=lerp(upper,lead?-1.13:-.84,shield)
            fore=lerp(fore,lead?-2.18:-1.85,shield)
            spread=lerp(spread,.15,shield)
            inward=lerp(inward,lead?-.57:-.39,shield)
            wrist=lerp(wrist,-.16,shield)
          }
        }
        const pocket = lerp(upper+.35*flinch,-.92,curl)
        a.rotation.set(lerp(pocket,.15,fall), s*(hero ? -.03 : .107*sway),
          s*lerp(spread+.15*flinch,.94,fall),hero && (s<0 || gun) ? 'YXZ' : 'ZXY')
        e.rotation.set(lerp(lerp(fore,-1.7,curl),-.318,fall),0,s*inward)
        hand.rotation.set(lerp(wrist,0,curl)*alive,0,hero?.036*s:.09*s)
      }
      if (hero) {
        const long=gun&&(weapon==='shotgun'||weapon==='rifle')
        const stowed=rescue||crafting||roll>0||dead>0
        if(injecting)injectAlly(inject)
        else{
          b.syringe.scale.setScalar(.0001)
          b.plunger.position.y=0
          if(rising)getUp(rise)
        }
        if(crafting) tieStakes(craft,flinch)
        if(long&&!stowed)shoulderGun(weapon,strike)
        if(dressing)pressGauze(bandage)
        const wrap=dressing?smooth((bandage-.23)/.19):bandaged?1:0
        if(wrap)b.gauze.scale.set(1,wrap,1)
        else b.gauze.scale.setScalar(.0001)
        const armed=gun&&!stowed&&!dressing
        b.axe.scale.setScalar(rescue || gun || crafting || dressing ? .0001 : 1)
        b.pistol.scale.setScalar(armed&&!long ? 1 : .0001)
        b.shotgun.scale.setScalar(armed&&weapon==='shotgun' ? 1 : .0001)
        b.rifle.scale.setScalar(armed&&weapon==='rifle' ? 1 : .0001)
        b.lantern.scale.setScalar(lantern?1:.0001)
        b.lantern.rotation.set(.26*moving*swing+.053*sin(time*3),0,.17+.06*breath)
      }
      if(fall || roll || rising&&rise<1) groundPose()
      cloth.emissiveIntensity = hero ? flinch*.88 : flinch*flinch*.49
      return landed
    }
    // Pose in local space first. The view then brings the attacker's jaw
    // onto the near shoulder before the hands make contact in world space.
    function grapple(reach,bite,jerk,sink,side){
      if(kind==='hound'){
        // Rear up from the planted hind legs and close the muzzle as it lands.
        const rear=reach*(.61-.18*sink)
        b.hips.rotation.x=-rear
        b.head.rotation.x=lerp(b.head.rotation.x,.58+.16*jerk,reach)
        b.jaw.rotation.x=lerp(b.jaw.rotation.x,.94-.71*bite,reach)
        for(const s of [-1,1]){
          b['rear'+s].rotation.x+=rear
          b['fore'+s].rotation.x=lerp(b['fore'+s].rotation.x,-.55+.12*s,reach)
          b['fore'+s+'K'].rotation.x=lerp(b['fore'+s+'K'].rotation.x,-.58,reach)
        }
        return
      }
      const weight=hero?reach:Math.min(1,reach*1.4)
      const pitch=hero?-.18-.17*jerk+.15*sink:.42+.24*bite+.12*sink
      b.hips.position.y-=weight*(hero?.18*sink:(brute?.13:0)+.09*sink)
      b.body.rotation.x=lerp(b.body.rotation.x,pitch,weight)
      b.body.rotation.y=lerp(b.body.rotation.y,side*(hero?-.14:.024),weight)
      b.body.rotation.z+=side*weight*(hero?.06+.105*jerk:.035)
      b.head.rotation.x=lerp(b.head.rotation.x,hero?-.31-.25*jerk+.14*sink:-.46+.43*bite+.09*jerk,weight)
      b.head.rotation.y=lerp(b.head.rotation.y,side*(hero?.72:-.19),weight)
      b.head.rotation.z=lerp(b.head.rotation.z,side*(hero?.39:-.26),weight)
      if(hero){
        // Relax the knees without lifting the planted foot.
        const bend=.7*sink
        for(const s of [-1,1]){
          b['hip'+s].rotation.x-=bend
          b['knee'+s].rotation.x+=bend*2
          b['foot'+s].rotation.x-=bend
        }
        for(const k of ['axe','pistol','rifle','shotgun'])b[k].scale.setScalar(.0001)
      }
    }
    function brace(other,strength){
      if(kind==='hound')return
      // Solve each elbow in torso space so a tall brute and a runner can
      // both grasp the same shoulders without stretching their forearms.
      for(const s of [-1,1]){
        const arm=b['arm'+s],elbow=b['elbow'+s]
        point.set(-s*(hero?.146:.195),hero?.242+.064*s:.34,hero?.119:.035)
        other.localToWorld(point)
        b.body.worldToLocal(point)
        armDir.copy(point).sub(arm.position)
        const d=clamp(armDir.length()-.025,.102,.546)
        armDir.normalize()
        const along=(.29*.29-.257*.257+d*d)/(2*d)
        armElbow.set(s*(hero?.55:1),hero?-1:-.41,0)
        armElbow.addScaledVector(armDir,-armElbow.dot(armDir)).normalize()
          .multiplyScalar(sqrt(max(.29*.29-along*along,0))).addScaledVector(armDir,along)
        lowerDir.copy(armDir).multiplyScalar(d).sub(armElbow).normalize()
        orient.setFromUnitVectors(down,armElbow.normalize())
        elbowQ.setFromUnitVectors(down,lowerDir)
        arm.quaternion.slerp(orient,strength)
        elbow.quaternion.slerp(orient.invert().multiply(elbowQ),strength)
        b['hand'+s].quaternion.slerp(wristQ.identity(),strength)
      }
    }
    root.userData.grapple=grapple
    root.userData.brace=brace
    root.userData.animate = kind==='hound'?bound:animate
    root.userData.dispose = () => { mesh.skeleton.dispose(); cloth.dispose(); if(hasGlow)glow.dispose(); if(look)geometry.dispose() }
    root.userData.animate({})
    return root
  }
  window.ZActors = {create}
})()
