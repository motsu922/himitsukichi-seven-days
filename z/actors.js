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
  const eyes = new T.MeshBasicMaterial({color: 0xffb634, toneMapped: false, vertexColors: true})
  const shirts = [0x517174, 0x874b47, 0x64744f, 0x645c77]
  const skins = [0xa6b39b, 0x97aeaf, 0x8aa296, 0xb9b69b]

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

  function skeleton(hero, brute) {
    const bones = [], nodes = {}
    function add(name, parent, x, y, z) {
      const b = new T.Bone()
      b.name = name
      b.position.set(x, y, z)
      if (parent) nodes[parent].add(b)
      nodes[name] = b
      bones.push(b)
    }
    add('hips', null, 0, .89, 0)
    add('body', 'hips', 0, .13, 0)
    add('head', 'body', 0, .48, .031)
    for (const s of [-1, 1]) {
      add('hip'+s, 'hips', s * .11, 0, 0)
      add('knee'+s, 'hip'+s, 0, -.39, 0)
      add('foot'+s, 'knee'+s, 0, -.39, 0)
      add('arm'+s, 'body', s * (brute ? .25 : .218), .36, -.006)
      add('elbow'+s, 'arm'+s, 0, -.29, 0)
      add('hand'+s, 'elbow'+s, 0, -.257, 0)
    }
    if (hero) {
      add('axe', 'hand-1', 0, -.047, .006)
      add('pistol', 'hand-1', 0, -.047, .006)
    }
    nodes.hips.updateMatrixWorld(true)
    return {bones, nodes}
  }

  // Elliptic sections from bottom to top. Slightly squared profiles for canvas
  // and webbing, rounded ones for skin. Positions are authored in joint space.
  function build(rig, hero, brute, runner, v, look) {
    const positions = [], colors = [], indices = [], glow = [], joints = [], weights = []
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
      for (let k = 0; k < rings.length; ++k) {
        const [h, w, d, dz = 0, shade = 1, joint, mix = 0] = rings[k]
        for (let i = 0; i < n; i++) {
          const angle = i * 2 * PI / n
          const sx = sin(angle), cz = cos(angle)
          vector.set(Math.sign(sx)*pow(abs(sx),square)*w, h, dz + Math.sign(cz)*pow(abs(cz),square)*d)
          if (rotation) vector.applyQuaternion(rotation)
          positions.push(origin.x+x+vector.x, origin.y+y+vector.y, origin.z+z+vector.z)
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
    const flesh = hero ? 0xd49a75 : skins[v]
    const shadow = hero ? 0x935a43 : 0x5d6961
    const hair = hero ? look?.hairColor ?? 0x422723 : [0x323933,0x453933,0x38403c,0x5b5950][v]
    const jacket = hero ? look?.jacket ?? 0xffa41d : brute ? 0x7b5037 : runner ? [0xa04632,0x9c3926][v] : shirts[v]
    const pants = hero ? look?.pants ?? 0x2a4248 : v%2 ? 0x434d54 : 0x443e38
    const sleeve = style==='vest' ? 0xe5d7b6 : jacket
    const strap = 0x302d2c, leather = 0x855139, metal = 0xabbab7, dark = 0x222126
    const wide = brute ? 1.19 : 1

    // Trouser legs, gussets, boots, gaiters. A blended ring joins each knee.
    egg('hips',pants,0,.002,0,.207,.121,.135,12)
    for (const s of [-1,1]) {
      const h = 'hip'+s, k = 'knee'+s, f = 'foot'+s
      sections(h,pants,0,0,0,[
        [-.443,.066,.073,0,.71,k,.93],[-.394,.08,.087,.008,.98,k,.51],
        [-.351,.076,.082,0,.76,k,.16],[-.3,.091,.099],[ -.11,.103,.114],[.038,.095,.113,0,.55,'hips',.25]
      ],10)
      const torn = !hero && !brute && s === (v%2 ? -1 : 1)
      sections(k,torn ? flesh : pants,0,0,0,[
        [-.354,.052,.055,0,.59],[-.25,.063,.072,-.01],[-.149,.079,.091,-.016],[-.065,.074,.082],[.014,.065,.072,0,.8]
      ],9)
      sections(k,pants,0,0,0,[[-.088,.086,.089,0,.64],[-.065,.076,.087],[.028,.08,.08]],8)
      if(torn) {
        line(k,pants,[-.063,-.052,.035],[-.058,-.177,.049],.029,.002)
        line(k,0x633c36,[.025,-.119,.062],[-.026,-.154,.065],.012,.009)
      }
      if(hero || brute) {
        pad(h,0x485550,s*.091,-.19,.002,.025,.074,.07)
        pad(h,0x586862,s*.102,-.139,.002,.02,.019,.073)
        pad(k,0x37454a,0,-.022,.072,.064,.074,.026)
        if(hero) {
          line(k,0x758077,[-.046,-.027,.096],[.046,-.027,.096],.005)
          sections(k,0x24333a,0,0,0,[[-.257,.075,.078,0,.72],[-.223,.078,.086]],9)
        }
      }
      const sole = hero ? look?.boots ?? leather : 0x453633
      pad(f,dark,0,-.091,.038,.081,.023,.137)
      pad(f,sole,0,-.045,.036,.077,.05,.132)
      sections(f,sole,0,0,0,[[-.062,.081,.09],[.086,.074,.077],[.129,.085,.083]],9)
      sections(f,hero ? strap : 0x383333,0,0,0,[[.088,.082,.081],[.135,.085,.086]],9)
      if(hero) {
        for(let i=0;i<3;i++) line(f,0xe2b17a,[-.04,.058-.028*i,.074],[.04,.056-.028*i,.076],.004)
        pad(f,strap,0,-.064,.138,.075,.033,.032)
      }
    }

    // Chest bellows, hem, storm zip, and collar.
    const torsoStart=positions.length
    sections('body',jacket,0,0,0,[
      [-.141,.183,.121,0,.61,'hips',.75],[-.112,.203,.139,0,.83,'hips',.54],
      [-.049,.192,.138,0,1,'hips',.28],[.018,.185,.125,0,.84,'hips',.05],
      [.127,.171*wide,.131],[.277,.224*wide,.149,.008],[.36,.225*wide,.128],
      [.405,.174*wide,.103],[.428,.103,.078]
    ],14,.79)
    sections('body',flesh,0,0,0,[[.368,.081,.074,0,.58],[.546,.078,.079,.036,1,'head',.93]],10)
    if(hero){
      const edging=look?dye(jacket,.63):0xbb4b1c
      sections('body',style==='overalls'?pants:edging,0,0,0,[[-.123,.209,.145,0,.6,'hips',.63],[-.098,.208,.146,0,.93,'hips',.48]],14,.76)
      if(!look || style==='shell' || style==='hoodie'){
        egg('body',look?edging:0xcf5519,0,.382,-.071,.192,.111,.141,12)
        sections('body',look?jacket:0xffbf38,0,0,0,[[.356,.166,.134],[.414,.165,.147],[.457,.151,.134]],14)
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
      pad('body',0x46736d,0,.195,-.23,.184,.243,.109)
      pad('body',0x244843,0,.152,-.315,.152,.118,.055)
      pad('body',0x416961,0,.175,-.349,.14,.089,.033)
      pad('body',0x689383,0,.337,-.292,.178,.067,.059)
      pad('body',0xf8dfb1,0,.201,-.384,.04,.024,.004)
      line('body',0x9b5538,[-.022,.188,-.389],[0,.214,-.389],.005)
      line('body',0x9b5538,[.022,.188,-.389],[0,.214,-.389],.005)
      line('body',0x589d9b,[-.253,.433,-.214],[.253,.433,-.214],.08,.08,14)
      for(const s of [-1,1]) {
        line('body',strap,[s*.109,.422,-.18],[s*.159,.432,.042],.032)
        line('body',0x304345,[s*.159,.421,.031],[s*.142,.271,.144],.032)
        line('body',0x304345,[s*.142,.271,.144],[s*.166,.054,.086],.029)
        pad('body',metal,s*.147,.22,.151,.028,.016,.009)
        line('body',leather,[s*.116,.433,-.214],[s*.15,.433,-.214],.083,.083,14)
        line('body',leather,[s*.129,.037,-.364],[s*.128,.397,-.341],.015)
        if(!look||style==='shell')line('body',look?edging:0xb04b24,[s*.075,-.019,.132],[s*.147,.081,.105],.007)
        line('body',0x244c52,[s*.25,.433,-.214],[s*.256,.433,-.214],.06,.06,12)
        line('body',0x74b4ad,[s*.256,.433,-.214],[s*.26,.433,-.214],.034,.034,10)
      }
      line('body',strap,[-.137,.292,.166],[.137,.292,.166],.013)
      pad('body',dark,.034,.292,.176,.022,.016,.011)
      line('body',0xca3d2c,[.194,.078,-.226],[.194,.231,-.226],.046,.046,10)
      line('body',metal,[.194,.233,-.226],[.194,.253,-.226],.037,.031,10)
    } else {
      // Offset tears, worn seams and a dark opening under the split collar.
      sections('body',0x2b3336,0,0,0,[[.225,.038,.028,.14],[.389,.107,.052,.088]],8)
      for (const s of [-1,1]) {
        line('body',jacket,[s*.105,.404,.083],[s*.031,.203,.155],.045,.014)
        line('body',jacket,[s*.128,-.084,.091],[s*.152,-.207,.087],.048,.002)
        line('body',0x572f2c,[s*.076,.18,.132],[s*.143,.249,.119],.013,.025)
        line('body',0x473532,[s*.044,.174,-.122],[s*.117,.302,-.13],.009,.025)
        if (brute) {
          pad('body',0x3c403b,s*.13,.224,.132,.088,.121,.039)
          line('body',0xcb8b3c,[s*.173,.389,.073],[s*.127,.244,.169],.033)
          pad('body',0x616457,s*.13,.242,.177,.076,.017,.01)
        }
      }
      if(runner) line('body',0xe1bb7c,[-.175,.081,.084],[.176,.34,.111],.019)
    }

    // Keep seams and harness fitted to the cut of the original camper.
    if(female)for(let i=torsoStart;i<positions.length;i+=3){
      positions[i]*=.96-.058*clamp((positions[i+1]-1.04)/.33)
      positions[i+2]*=.96
    }
    for(const s of [-1,1]){
      const a='arm'+s, e='elbow'+s, hand='hand'+s, radius=brute?.12:.09
      sections(a,sleeve,0,0,0,[
        [-.309,.066,.068,0,.72,e,.79],[-.27,.077,.081,0,.96,e,.27],
        [-.225,.07,.075,0,.65],[-.19,radius,radius],[-.1,radius*.95,radius*.96],
        [-.04,radius*1.07,radius*1.09],[.036,radius*.83,radius*.87],[.059,.04,.045]
      ],10)
      if (hero) {
        sections(a,0x3a4546,0,0,0,[[-.137,.093,.091],[-.086,.092,.094]],10)
        line(a,0xffdc85,[s*.093,-.111,-.029],[s*.093,-.111,.04],.009)
      } else {
        line(a,jacket,[s*.037,-.224,.023],[s*.076,-.388,.02],.047,.002)
        line(a,0x542a24,[s*radius,-.07,.017],[s*radius,-.158,.002],.017,.009)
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
        line(e,0x60352e,[s*.057,-.03,.047],[s*.04,-.164,.054],.015,.007)
        pad(hand,flesh,0,-.045,.004,.043,.063,.055)
        line(hand,flesh,[-s*.03,-.017,.035],[-s*.059,-.087,.075],.021,.012)
        for(let i=0;i<4;i++){
          const end = -.146-.019*sin(i+.4), z = .043-.029*i
          line(hand,flesh,[0,-.079,z],[s*.016,end,z*1.34],.017,.012)
          line(hand,shadow,[s*.016,end,z*1.34],[-s*.029,end-.029,z*1.46],.012,.007)
        }
      }
    }
    if (hero) {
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
    }

    // A shaped jaw, ears, temples, forehead and a recessed eye line.
    const headStart=positions.length
    sections('head',flesh,0,0,0,[
      [-.03,.052,.055,.059,.62],[.005,.089,.094,.037,.78],
      [.065,.117,.119,.01,.98],[.117,.127,.134],[.149,.126,.129,0,.77],
      [.177,.126,.14],[.233,.115,.129],[.277,.075,.091],[.297,.029,.041]
    ],16,.91)
    for(const s of [-1,1]){
      egg('head',flesh,s*.121,.096,-.015,.024,.043,.025,7)
      egg('head',shadow,s*.129,.101,.004,.014,.028,.011,6)
      if(hero || v!==2) {
        egg('head',hair,s*.107,.179,-.026,.028,.084,.087)
        line('head',hair,[s*.121,.183,.032],[s*.115,.078,.05],.021,.011)
      }
      egg('head',hero?0x6b3f30:0x273638,s*.051,.133,.123,.038,.022,.015)
      line('head',hero?hair:0x38443b,[s*.017,.15,.139],[s*.086,.17,.106],.012,.008)
      light = !hero
      egg('head',hero?0xd5d3c2:0xffda9b,s*.05,.132,.135,.024,hero?.01:.015,.008)
      light = false
      if(hero) {
        egg('head',dark,s*.047,.132,.141,.009,.011,.006,6)
        egg('head',0xfff0cd,s*.045,.136,.147,.003,.003,.002,5)
      } else {
        line('head',shadow,[s*.088,.101,.097],[s*.049,.067,.116],.016,.013)
      }
    }
    line('head',flesh,[0,.144,.127],[0,.085,.153],.013,.022)
    egg('head',shadow,0,.081,.141,.025,.009,.019)
    if (hero) {
      egg('head',hair,0,.132,-.078,.121,.148,.088,12)
      if(!look){
        sections('head',0x5f392d,0,0,0,[[-.038,.052,.055,.062],[.004,.097,.097,.043],[.034,.107,.103,.03]],14)
        for(const s of [-1,1])line('head',hair,[s*.01,.066,.139],[s*.045,.052,.126],.009,.007)
      }
      line('head',female?0x974d45:0x71362a,[-.038,.048,.131],[.038,.048,.131],.007)
      const cut=look?.hair, hat=look?.headwear ?? 'beanie'
      const bare=hat==='none', cap=look?.cap ?? 0xd53820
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
        sections('head',look?dye(cap,1.18):0xef4925,0,0,0,[[.168,.143,.15,0,.47],[.179,.153,.162],
          [.232,.155,.166],[.241,.15,.158]],20)
        for(let i=0;i<24;i++){
          const r=i*PI/12
          line('head',look?dye(cap,.72):0xd3361c,[.152*sin(r),.181,.161*cos(r)],[.155*sin(r),.23,.165*cos(r)],.003,.003,4)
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
        egg('head',hair,0,.193,-.051,.134,.119,.112,10)
        for (let i=0;i<4;i++) {
          const x=.054*(i-1.5)
          line('head',hair,[x,.254,.021],[x-.043,.196+sin(v+i)*.036,.123],.04,.003)
        }
      }
      egg('head',0x3c2426,0,.027,.124,.057,.052,.018)
      for(let i=0;i<5;i++){
        const x=.02*(i-2)
        pad('head',0xccc6a6,x,.055+sin(8*i)*.004,.139-abs(x)*.2,.008,.009,.004)
        if(i!==1)pad('head',0x998f76,x,.003,.138-abs(x)*.15,.008,.008,.004)
      }
      line('head',0x60352c,[-.042,.046,.128],[-.089,.067,.101],.012,.004)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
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
    const hero = kind === 'player', brute = kind === 'brute', runner = kind === 'runner'
    const h = (Math.imul((seed*73513)|0, 1664525) + 1013904223) >>> 0
    const v = hero ? 0 : h % (brute || runner ? 2 : 4)
    const key = kind + v
    const root = new T.Group(), rig = skeleton(hero,brute), b = rig.nodes
    const look=hero ? wardrobe(save) : null
    if(!look&&!variants.has(key))variants.set(key,build(rig,hero,brute,runner,v))
    // A snapshot is per player. Do not retain a geometry for every past outfit.
    const geometry=look ? build(rig,hero,brute,runner,v,look) : variants.get(key)
    const cloth = new T.MeshStandardMaterial({
      vertexColors:true, roughness:.88, metalness:.015, emissive:0xff4e32, emissiveIntensity:0
    })
    const mesh = new T.SkinnedMesh(geometry,hero ? cloth : [cloth,eyes])
    mesh.castShadow = mesh.receiveShadow = true
    mesh.add(b.hips)
    mesh.bind(new T.Skeleton(rig.bones))
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0,.89,0), 1.63)
    const jitter = h/4294967296
    mesh.scale.setScalar(hero ? 1 : brute ? 1.22 : runner ? .963 : .953+.106*jitter)
    root.add(mesh)
    root.name = kind
    const offset = hero ? 0 : jitter*2*PI
    let phase = offset, last = 0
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
      let lowest = min(height('hips',0,0,0,.127),height('head',0,.153,0,.146),
        height('head',0,.258,0,hero?.084:.039),height('body',0,.273,0,.14))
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
    function animate({time=0,speed=0,attack=0,hurting=0,roll=0,dead=0,gun=false,work=false,craft=null}={}) {
      const crafting = hero && Number.isFinite(craft) && craft>=0 && craft<=1 && !roll && !dead
      if(crafting){ speed=0; attack=0; work=false; gun=false }
      const dt = clamp(time-last,0,.1)
      last = time
      const running = clamp((speed-1.8)/2.4), moving = clamp(speed/.95)
      const freq = hero ? 6.8+5.4*running : brute ? 4.85 : runner ? 9.85 : 5.2
      phase = (phase + dt * moving * freq) % (PI*2)
      const breath = sin(time*2.5+offset), sway = sin(time*1.64+offset)
      const swing = sin(phase), stride = moving * (hero ? .325+.14*running : runner ? .407 : .29)
      const bounce = -cos(phase*2)*moving
      const fall = clamp(dead), alive = 1-fall
      const rolling = sin(PI*clamp(roll)) * alive
      const curl = sqrt(max(rolling,0))
      const strike = sin(PI*clamp(attack))
      const cut = sin(2*PI*clamp(attack)) * strike
      const flinch = clamp(hurting) * alive
      const task = hero && work && !gun && !attack ? 1 : 0
      const chop = task * sin(time*6.7)
      const limp = hero ? 0 : sin(phase+.48+v) * .06
      const idle = .004 * breath
      const hipsY = .876 + idle - moving*(.058+.045*running) + .019*bounce
        - .12*task - .055*strike - .024*flinch + limp*.21*moving
      const lean = hero ? .045+moving*(.058+.18*running) : brute ? .31 : runner ? .56 : .38+limp
      const torso = lean + (hero ? .54*task+.22*strike : .27*strike) - .34*flinch
      b.hips.position.set(.027*moving*cos(phase),lerp(lerp(hipsY,.525,curl),.199,fall),0)
      b.hips.rotation.set((hero?2*PI*roll:0)-1.56*fall, -.079*swing*moving*alive, .033*cos(phase)*moving*alive)
      b.body.rotation.set(lerp(lerp(torso+.012*breath,.77,curl),.07,fall),
        alive*(.17*swing*moving+(hero ? gun ? -.016 : -.56*cut-.18*chop : -.34*cut)),
        alive*(hero ? .02*sway-.055*strike : .14*sway-.096*swing*moving))
      b.head.rotation.set(lerp(-lean*.71+.043*breath+flinch*.23+task*.25,.63,curl)*alive,
        alive*((hero?.073:.22)*sway-.087*swing*moving), hero ? -.02*sway : .164*sin(offset+time*2.35))
      for (const s of [-1,1]) {
        // Keep the stance ankle on the ground, lifting only the returning leg.
        const step = cos(phase)*s, lift = max(0,step)*moving
        const z = stride*s*swing + s*.034*(1-moving) + (hero ? s*.088*strike : 0)
        const drop = hipsY - .11 - lift*(.135+.17*running)
        const bend = 2*acos(clamp(sqrt(z*z+drop*drop)/.78,0,1))
        const thigh = -atan2(z,drop)-bend*.5
        b['hip'+s].rotation.set(lerp(lerp(thigh,-1.94,curl),-.11,fall),s*.047,s*(.051-.035*moving)*alive)
        b['knee'+s].rotation.x = lerp(lerp(bend,2.26,curl),.19,fall)
        b['foot'+s].rotation.set(lerp(-thigh-bend+.53*lift,.28,curl)*alive,s*.083,-s*(.051-.035*moving)*alive)
        const a = b['arm'+s], e = b['elbow'+s], hand=b['hand'+s]
        let upper, fore, spread, inward, wrist
        if(hero) {
          const right = s<0
          upper = .14+.53*s*swing*moving+.025*sway
          fore = -.32-.54*moving+.12*s*swing*moving
          spread = .119 + .065*moving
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
          const reach = s===1 ? .47 : 0
          upper = (runner ? -.67+.81*s*swing*moving : -1.02-reach + .27*s*swing)
            + .121*breath - .43*strike - .42*s*cut
          fore = -.243 - .22*sin(phase+offset)*s - (runner ? .61 : 0)
          spread = .247 + .131*s*sway + .08*strike
          inward = -.193
          wrist = .47+.15*sin(time*4.5+offset+s)
        }
        const pocket = lerp(upper+.35*flinch,-.92,curl)
        a.rotation.set(lerp(pocket,.15,fall), s*(hero ? -.03 : .107*sway),
          s*lerp(spread+.15*flinch,.94,fall),hero && (s<0 || gun) ? 'YXZ' : 'ZXY')
        e.rotation.set(lerp(lerp(fore,-1.7,curl),-.318,fall),0,s*inward)
        hand.rotation.set(lerp(wrist,0,curl)*alive,0,hero?.036*s:.09*s)
      }
      if (hero) {
        if(crafting) tieStakes(craft,flinch)
        b.axe.scale.setScalar(gun || crafting ? .0001 : 1)
        b.pistol.scale.setScalar(gun ? 1 : .0001)
      }
      if(fall || roll) groundPose()
      cloth.emissiveIntensity = flinch*.88
    }
    root.userData.animate = animate
    root.userData.dispose = () => { mesh.skeleton.dispose(); cloth.dispose(); if(look)geometry.dispose() }
    animate()
    return root
  }
  window.ZActors = {create}
})()
