// The field guide and live encounters share IDs. Positions stay in world space
// when the camera turns or switches to a close-up.
function Insects({scene,ground,cam}){
 const T=THREE,{PI,sin,cos,max,min,abs,hypot,atan2}=Math
 const rand=(a,b)=>a+(b-a)*Math.random(),sides=[-1,1]
 const entries=[]
 function species(key,name,description,kind,area,hours,radius,rare=false){
  entries.push({key,kind,area,hours,radius,info:{id:'bug-'+key,name,description,rare}})
 }
 // D is daylight, T twilight, N night. The numbers refer to the four regions.
 species('white','モンシロチョウ','白い前ばねの先に、墨を落としたような黒い模様。','wing','0','DT',.081)
 species('swallow','キアゲハ','黄色と黒の縞模様。後ろばねから短い尾が伸びる。','wing','0','D',.116)
 species('chestnut','アサギマダラ','浅葱色のはねで滑空し、長い距離を旅する。','wing','0','D',.119,true)
 species('peacock','クジャクチョウ','赤いはねを広げると、青く縁取られた四つの目玉が現れる。','wing','0','DT',.102,true)
 species('moon','オオミズアオ','夜を飛ぶ淡い緑のガ。後ろばねの尾が長い。','wing','0','TN',.133,true)
 species('red','アキアカネ','細長い腹が赤く染まる、秋の草原の赤とんぼ。','dragon','0','DT',.105)
 species('skimmer','シオカラトンボ','成熟したオスは腹に白い粉をまとい、水色に見える。','dragon','0','D',.104)
 species('gold','オニヤンマ','緑に輝く大きな目。黄と黒の縞を引いて飛ぶ。','dragon','0','DT',.134,true)
 species('honey','ニホンミツバチ','腹には細い縞が並ぶ。花粉を後ろ脚に集めて運ぶ。','bee','0','D',.067)
 species('carpenter','クマバチ','黄色い毛に覆われた胸と黒く丸い腹が目印。','bee','0','DT',.084)
 species('firefly','ゲンジボタル','赤い胸と黒いはね。暗がりで腹の先がゆっくり明滅する。','glow','0','TN',.067)
 species('rhino','カブトムシ','先の割れた角を持つオス。夜に樹液を探して歩く。','shell','0','TN',.114)
 species('stag','ミヤマクワガタ','大きなあごを持ち、頭の両脇が耳のように張り出す。','shell','0','TN',.116,true)
 species('lady','ナナホシテントウ','丸い赤い背に、左右三つずつと中央一つの黒い星。','shell','0','DT',.059)
 species('jewel','ヤマトタマムシ','金属のように光る緑の背を、赤紫の二本の筋が走る。','shell','0','D',.079,true)
 species('longhorn','ゴマダラカミキリ','黒い背に白い水玉。白黒の触角が体より長い。','shell','0','DTN',.105)
 species('mantis','オオカマキリ','三角の顔に大きな目。鎌のような前脚を折って獲物を待つ。','mantis','0','DT',.107)
 species('locust','トノサマバッタ','太い後ろ脚をばねにして、草の間を跳び渡る。','hopper','0','DT',.089)
 species('cricket','エンマコオロギ','黒褐色の体と長い触角。夜、オスは前ばねをこすって鳴く。','hopper','0','TN',.073)
 species('snow','カワゲラの仲間','雪解けの沢に近い雪面を歩く。腹の先から二本の尾が伸びる。','snow','2','DTN',.066)
 species('ulysses','オオルリアゲハ','Papilio ulysses。ケアンズの森で、黒い縁に囲まれた青いはねがきらめく。','wing','1','D',.128)
 species('lacewing','レッドレースウイング','Cethosia cydippe。赤橙のはねに黒い縁取り。前ばねの白い帯が目印。','wing','1','D',.098)
 species('flutterer','グラフィックフラッタラー','Rhyothemis graphiptera。黄褐色のはねに濃い茶色の斑紋。水辺を飛ぶトンボ。','dragon','1','DT',.092)
 species('morpho','ヘレノールモルフォ','Morpho helenor。はねの表は鮮やかな青、裏は目玉模様のある褐色。','wing','3','D',.137)
 species('owl','フクロウチョウの仲間','Caligo 属。薄暗い林を飛ぶ。後ろばねの裏には大きな目玉模様がある。','wing','3','T',.148,true)
 species('orchid','シタバチの仲間','Euglossa 属。金属のように緑に輝く小さなハチ。熱帯林の花を訪れる。','bee','3','D',.058)
 const seasons={white:'012',swallow:'012',chestnut:'012',peacock:'012',moon:'01',red:'12',skimmer:'12',gold:'12',
  honey:'012',carpenter:'012',firefly:'1',rhino:'1',stag:'1',lady:'012',jewel:'1',longhorn:'12',mantis:'12',locust:'12',cricket:'12'}
 const catalog=entries.map(e=>e.info)
 const active=[],point=new T.Vector3(),forward=new T.Vector3()
 let next=0,previous='',area,lastTime

 // Bake the coloured primitives into one indexed mesh per moving part. The
 // mirrored fore- and hindwings share a buffer, as do highlights on the shell.
 function model({key:k,kind,radius}){
  const root=new T.Group(),wings=[],legs=[],ink=0x191b23,brown=0x533326,cream=0xfff1cf
  const colors=new T.Color(),geometry=[],materials=[]
  const body=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:37,specular:0x33323b})
  materials.push(body)
  let pos=[],rgb=[],indices=[],light
  function vert(p,c){
   pos.push(...p);colors.set(c);rgb.push(colors.r,colors.g,colors.b);return pos.length/3-1
  }
  function part(mat=body){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.setIndex(indices);g.computeVertexNormals()
   const mesh=new T.Mesh(g,mat)
   root.add(mesh);geometry.push(g);pos=[];rgb=[];indices=[]
   return mesh
  }
  function band(i,n){
   for(let j=0;j<n;j++){
    const a=i+j,b=i+(j+1)%n
    indices.push(a,a+n,b,b,a+n,b+n)
   }
  }
  function oval(x,y,z,a,b,d,c,n=8){
   const l=n/2+1
   for(let h=0;h<=l;h++){
    const v=PI*(h/l-.5),r=max(.001,cos(v))
    for(let j=0;j<n;j++){
     const u=2*PI*j/n
     vert([x+a*r*cos(u),y+b*sin(v),z+d*r*sin(u)],c)
    }
    if(h)band(pos.length/3-2*n,n)
   }
  }
  function rod(a,b,r,c,end=r){
   const axis=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).normalize()
   const side=abs(axis.y)>.92?new T.Vector3(1,0,0):new T.Vector3(0,1,0)
   side.cross(axis).normalize()
   const up=side.clone().crossVectors(side,axis)
   for(const p of [a,b])for(let i=0;i<5;i++){
    const theta=i*PI*.4,size=p===a?r:end
    vert(p.map((v,j)=>v+size*(cos(theta)*side.getComponent(j)+sin(theta)*up.getComponent(j))),c)
   }
   band(pos.length/3-10,5)
  }
  function line(path,r,c){
   for(let j=1;j<path.length;j++)rod(path[j-1],path[j],r,c)
  }
  function fan(path,c,y=0){
   const start=pos.length/3
   for(const [x,z] of path)vert([x,y,z],c)
   for(let j=2;j<path.length;j++)indices.push(start,start+j-1,start+j)
  }
  const butterfly=kind==='wing',dragon=kind==='dragon',bee=kind==='bee',glow=kind==='glow'
  const flies=butterfly||dragon||bee||glow,hopper=kind==='hopper',mantis=kind==='mantis'
  const lady=k==='lady',snow=k==='snow',rhino=k==='rhino',stag=k==='stag',long=k==='longhorn'
  const green=0x88b831,moss=0x567720,caramel=0xc17823
  const orchid=k==='orchid',flutter=k==='flutterer',morpho=k==='morpho',owl=k==='owl'
  const coat=({moon:cream,locust:green,mantis:green,rhino:brown,stag:0x39261e,jewel:0x168b65,cricket:brown,orchid:0x137441})[k]||ink
  if(orchid||morpho){body.shininess=78;body.specular.set(0x89bada)}
  const head=mantis?[.56,.79]:[0,dragon?.59:.67]
  const size=dragon?.155:butterfly?.135:mantis?.27:lady?.235:.25
  oval(0,...head,size,size*.9,size,coat)
  for(const j of sides){
   const eyes=dragon?(k==='gold'?0x48d796:k==='red'?0xbd4028:0x3694b8):mantis?0xb5c340:0x0f121a
   const a=j*size*.76,y=head[0]+size*.19,z=head[1]+size*.45,b=dragon?.119:size*.43
   oval(a,y,z,b,b,b,eyes)
   oval(a+j*b*.43,y+b*.64,z+b*.46,b*.18,b*.18,b*.18,cream,4)
   if(dragon)continue
   if(long){
    const arc=t=>[j*(.13+.93*sin(t*1.95)),.11+.61*sin(t*2.7),.72+.36*sin(t*4)-1.52*t*t]
    for(let q=0;q<12;q++)rod(arc(q/12),arc((q+1)/12),.033-q*.0014,q%2?cream:ink)
   }else{
    const reach=hopper||snow?.72:butterfly?.45:.26
    const tip=[j*reach,y+reach*.68,z+reach*.97]
    line([[a,y,z],[j*reach*.62,y+reach*.64,z+reach*.42],tip],.018,coat)
    if(butterfly||stag)oval(...tip,.038,.036,.061,coat,6)
   }
  }
  if(butterfly||dragon){
   const accent=({red:0xe0411c,skimmer:0x99cef0,gold:0xffda37,moon:0xc9e9a5})[k]||coat
   oval(0,0,.28,.145,.137,.26,accent)
   for(let a=0;a<9;a++){
    const z=.12-a*.149,w=.099-a*.005
    rod([0,0,z],[0,0,z-.157],w,k==='gold'&&a%2||k==='skimmer'&&a>=6?ink:accent,w-.005)
   }
  }else if(bee||glow){
   oval(0,0,.25,.315,.31,.33,glow?0xe43e29:orchid?0x12a76e:0xf5b42c)
   oval(0,0,-.35,.32,.31,.55,orchid?0x008865:ink)
   if(orchid)for(const z of [-.18,-.39,-.58])oval(0,0,z,.327,.318,.052,0x03674d)
   if(k==='honey')for(const z of [-.16,-.43,-.67]){
    const a=.335*Math.sqrt(1-((z+.36)/.55)**2)
    oval(0,0,z,a,a,.103,0xe9a338)
   }
   if(glow){
    oval(0,.27,.28,.11,.055,.21,ink)
    oval(0,.19,-.32,.338,.123,.52,0x252733)
   }
  }else if(mantis||hopper||snow){
   const thin=mantis||snow
   const a=thin?.13:.31
   rod([0,0,.01],[0,...head],a,coat,a*.89)
   oval(0,.02,-.4,a*1.12,a,.74,coat)
   for(const j of sides){
    rod([j*a,.06,.2],[j*a*.28,.1,-1.17],a*.52,snow?0x454754:hopper&&k==='cricket'?0x372926:moss,.025)
    if(snow)rod([0,0,-.91],[j*.2,.04,-1.51],.023,ink,.01)
   }
  }else{
   const a=lady?.62:long||k==='jewel'?.34:.48,height=lady?.51:a*.74
   const shell=lady?0xef2b1b:k==='jewel'?0x32bc6e:coat
   oval(0,0,.34,a*.88,height*.8,.38,coat)
   oval(0,0,-.29,a,height,.795,shell,12)
   function back(x,z){return height*Math.sqrt(max(.015,1-(x/a)**2-((z+.29)/.795)**2))}
   for(let i=0;i<=12;i++){
    const z=.48-i*.126
    rod([0,back(0,z),z],[0,back(0,z-.126),z-.126],.012,ink)
   }
   if(lady)oval(0,back(0,.25),.25,.116,.069,.118,ink)
   for(const j of sides){
    if(lady||long){
     const spots=lady?[[.65,.04],[.72,-.38],[.35,-.77]]:[[.65,-.08],[.38,.16],[.35,-.41],[.72,-.63],[.33,-.85],[.78,-.31]]
     const r=lady?.12:.059
     for(const [x,z] of spots)oval(j*x*a,back(x*a,z),z,r,r*.71,r,lady?ink:cream,6)
     oval(j*a*.61,height*.55,.49,r,r*.55,r,cream,6)
    }
    if(k==='jewel')for(let q=0;q<10;q++){
     const p=t=>[j*.171*sin(.27+t*.238),0,.41-t*.14]
     const on=t=>{const a=p(t);a[1]=back(a[0],a[2]);return a}
     rod(on(q),on(q+1),.035,0xbc3152)
    }
    if(stag){
     oval(j*.217,.02,.65,.152,.189,.23,coat)
     line([[j*.17,.03,.72],[j*.33,.11,1.08],[j*.28,.17,1.37],[j*.102,.2,1.57]],.071,coat)
     for(let q=0;q<3;q++)rod([j*.29,.13,1+q*.14],[j*.12,.15,1.1+q*.14],.067,coat,.015)
    }
   }
   if(rhino){
    rod([0,.08,.69],[0,.33,1.25],.117,brown,.068)
    rod([0,.23,.34],[0,.69,.78],.126,brown,.046)
    for(const j of sides){
     rod([0,.33,1.24],[j*.12,.58,1.56],.071,brown,.046)
     for(const q of sides)rod([j*.12,.58,1.56],[j*.12+q*.079,.68,1.69],.048,brown,.011)
    }
   }
  }
  part()
  // Alternate tripod gait, including the larger folded jumping legs.
  for(const phase of sides){
   for(let i=-1;i<=1;i++){
    const j=i===0?-phase:phase,z=.29*i
    const a=[j*.11,-.05,z],b=[j*.53,.013,z+.18*i],c=[j*.69,-.39,z+.38*i]
    if(hopper&&i===-1){
     const knee=[j*.46,.39,-.81]
     rod(a,knee,.133,coat,.084);rod(knee,[j*.53,-.39,-.35],.045,coat)
    }else if(mantis&&i===1){
     line([[j*.1,.34,.51],[j*.29,.12,.81],[j*.36,.45,1.04]],.061,green)
     rod([j*.36,.45,1.04],[j*.33,.161,1.18],.045,moss,.016)
    }else{
     line([a,b,c,[j*.76,-.4,c[2]+.1]],flies?.017:.033,coat)
     if(k==='honey'&&i===-1)oval(...b,.107,.123,.11,0xffa719)
    }
   }
   const limb=part()
   if(flies)limb.scale.set(.61,.77,.65)
   else legs.push(limb)
  }
  if(flies){
   if(butterfly){
    const moon=k==='moon',yellow=k==='swallow',blue=k==='chestnut',red=k==='peacock'
    const ulysses=k==='ulysses',lace=k==='lacewing'
    const fill=({ulysses:0x0398ee,lacewing:0xf14616,morpho:0x2780f8,owl:0x886448})[k]||
     (moon?0xc2f1bb:yellow?0xffde5c:blue?0xb3ede8:red?0xcd3a22:0xfffbed)
    const border=moon?0x8c565c:blue?0x77372b:ink
    function spot(x,z,r,c,y=.018){
     fan(Array.from({length:12},(_,j)=>[x+r*cos(j*PI/6),z+r*sin(j*PI/6)]),c,y)
    }
    const fore=[[.06,.24],[.91,.86],[1.71,1.04],[2.02,.94],[1.96,.51],[1.76,.08],[1.39,-.25],[.47,-.19]]
    const hind=[[.06,-.05],[1.27,-.1],[1.66,-.34],[1.56,-.72],[1.22,-1.07],[.74,-1.17],[.31,-.91]]
    if(moon||yellow||ulysses)fan([[.8,-.8],[1.34,-.81],[1.16,moon?-1.93:-1.51]],moon?fill:ink,-.008)
    const base=moon?fill:border
    for(const [path,root] of [[fore,[.12,.19]],[hind,[.12,-.08]]]){
     fan(path,base)
     const spread=ulysses?.72:morpho?.91:lace&&path===fore?.64:.86
     const inside=path.map(([x,z])=>[x*spread,z*spread])
     for(let n=1;n<inside.length-1;n++){
      const [x,z]=inside[n],[a,b]=inside[n+1],inset=blue||yellow?.09:lace?.034:.002
      fan([root,[x+(a-x)*inset,z+(b-z)*inset],[a+(x-a)*inset,b+(z-b)*inset]],fill,.01)
     }
     if(blue||yellow||lace||morpho)for(const [x,z] of path.slice(2,-1))spot(x*.93,z*.92,.046,cream)
     if(morpho||owl)fan(path,owl?0x916a47:0x654534,-.011)
    }
    if(lace)for(let i=0;i<5;i++)spot(1.25+i*.074,.68-i*.142,.083,cream)
    if(morpho||owl){
     const eyes=owl?[[1.03,-.56,.38],[1.57,.5,.16]]:[[1.62,.65,.14],[1.52,.32,.11],[1.34,-.46,.13],[1,-.76,.14],[.66,-.81,.12]]
     for(const [x,z,r] of eyes){
      spot(x,z,r,0xecc585,-.019);spot(x,z,r*.79,ink,-.023);spot(x-r*.21,z+r*.24,r*.18,cream,-.027)
     }
    }
    if(red||moon)for(const [x,z] of [[1.35,.48],[.97,-.62]]){
     spot(x,z,red?.29:.15,border);spot(x,z,red?.22:.097,red?0x3f80ce:cream,.023)
     spot(x,z,.084,ink,.026);spot(x-.05,z+.04,.04,cream,.029)
    }
    if(k==='white'){spot(1.02,.27,.136,ink);spot(.84,-.51,.093,ink)}
    if(yellow){spot(.67,-.75,.097,0xf54c25);spot(1.22,-.64,.093,0x2a6ee6)}
    if(moon||yellow)line(fore.slice(0,4).map(([x,z])=>[x,.019,z]),.032,border)
   }else{
    const pale=flutter?0xf2c255:k==='carpenter'?0x786288:0xc0e6ed
    for(const h of sides){
     const n=dragon?1.95:h>0?1.35:.98,l=dragon?.135:.24,z=h*l+.15
     const tip=[n,z+h*l*1.5]
     const path=[[.03,z],[.67*n,tip[1]+.134],[.9*n,tip[1]+.129],tip,[.87*n,tip[1]-.119],[.36*n,z-.118]]
     fan(path,pale)
     if(flutter)for(const f of [.37,.63,.86]){
      const x=f*n,b=z+f*(tip[1]-z)
      fan([[x-.13,b+.085],[x+.054,b+.105],[x+.107,b-.094],[x-.036,b-.097]],0x512912,.008)
     }
     line(path.map(([x,z])=>[x,.003,z]),.012,0x564e48)
     rod([.13,.01,z],[n,.01,tip[1]],.008,ink)
     if(dragon)oval(.86*n,.018,tip[1]+.119,.098,.023,.034,k==='red'?0xb12a23:ink,6)
    }
   }
   let mat=body
   if(!butterfly){
    mat=body.clone();mat.transparent=true;mat.opacity=.72;mat.depthWrite=false;mat.forceSinglePass=true
    materials.push(mat)
   }
   // Markings on the underside are visible during the upstroke too.
   if(butterfly&&!morpho&&!owl){
    const count=pos.length
    for(let i=0;i<count;i+=3){pos.push(pos[i],-pos[i+1],pos[i+2]);rgb.push(rgb[i],rgb[i+1],rgb[i+2])}
    const n=indices.length
    for(let i=0;i<n;i++)indices.push(indices[i]+count/3)
   }
   const a=part(mat),b=a.clone()
   b.scale.x=-1;root.add(b);wings.push(a,b)
  }
  if(glow){
   oval(0,-.048,-.79,.226,.214,.24,0xd7ff62)
   const mat=new T.MeshBasicMaterial({vertexColors:true})
   materials.push(mat);light=part(mat)
  }
  const scale=radius/(butterfly?2.33:dragon?2:bee||glow?1.66:rhino||stag||long?1.75:hopper||snow?1.61:mantis?1.39:1.18)
  root.scale.setScalar(scale)
  function move(t,gait){
   if(flies){
    const flap=butterfly?.6+.79*sin(t*(morpho||owl?13:22))*(1-.56*max(0,sin(t*2.12))):dragon?.13+.35*sin(t*43):.36+.61*sin(t*51)
    wings[0].rotation.z=flap;wings[1].rotation.z=-flap
    if(light)light.material.color.setScalar(.29+6*(.5+.5*sin(t*3.66))**3)
   }else for(let i=0;i<2;i++){
    legs[i].rotation.x=(i?1:-1)*.176*sin(t*14)*gait
   }
  }
  function dispose(){
   root.removeFromParent()
   geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose())
  }
  return {root,flies,scale,move,dispose}
 }

 function conditions({area,solar,weather,waterY,at,state}){
  const a=solar?.altitude??1,period=a<-.19?'N':a<.17?'T':'D'
  const rain=weather?.rain||0,wind=weather?.wind||0,temp=weather?.temp??18
  const site=state?.site,season=state?Game.season(state):0
  const distance=site?Field.waterInfo(area,at.x+site.x,at.z+site.z)[area===1?1:0]:at.y-waterY
  return {area,season,period,rain,wind,temp,distance}
 }
 function allowed(e,{area,season,period,rain,wind,temp,distance}){
  if(!e.area.includes(area)||!e.hours.includes(period))return false
  if(area===0&&(!seasons[e.key].includes(season)||temp<10))return false
  if(e.kind==='snow')return abs(distance)<14&&temp>=-3&&temp<=6&&wind<9
  if(e.kind==='glow'&&(distance>42||temp<16))return false
  if(e.key==='flutterer'&&distance>65)return false
  return !['wing','dragon','bee','glow'].includes(e.kind)||(!rain&&wind<9)
 }
 function choose(habitat){
  const rareWeight=.025
  let pick=null,sum=0,hasCommon=false
  for(const e of entries){
   if(!allowed(e,habitat)||active.some(v=>v.entry===e||e.info.rare&&v.entry.info.rare))continue
   if(!e.info.rare)hasCommon=true
   const fly=['wing','dragon','bee','glow'].includes(e.kind)
   let weight=e.info.rare?rareWeight:1
   if(fly)weight*=habitat.wind>7?.18:1.52
   if(e.kind==='dragon'||e.kind==='glow')weight*=habitat.distance<35?1.58:.69
   if(e.key===previous)weight*=.2
   sum+=weight
   if(rand(0,sum)<weight)pick=e
  }
  // At dusk the owl butterfly can be the only candidate. A lone rare
  // species should still have to pass a roll before it appears.
  if(pick&&!hasCommon&&Math.random()>=rareWeight)return null
  return pick
 }
 function spawn(data,habitat){
  const {at,state,time,waterY=-Infinity}=data,entry=choose(habitat)
  if(!entry)return false
  const fly=['wing','dragon','bee','glow'].includes(entry.kind)
  const floor=(x,z)=>state?.site?.loft&&typeof Layout!=='undefined'&&Layout.onRock(state.site,x,z)?2.15+state.site.rise/2:ground(x,z)
  const close=cam.position.distanceTo(at)<3.2
  cam.getWorldDirection(forward);forward.y=0;forward.normalize()
  const layout=state&&typeof Layout!=='undefined'?Layout.initial(state):[]
  const blocked=layout.map(p=>[Layout.absolute(layout,p),...Layout.dimensions(p)])
  const span=fly?rand(.38,.82):rand(.22,.48)
  let x,z,y
  for(let i=0;i<24;i++){
   const offset=rand(-1.95,1.95),ahead=close?rand(1.46,3.58):rand(-2.7,1.7)
   x=at.x+forward.x*ahead-forward.z*offset;z=at.z+forward.z*ahead+forward.x*offset
   if(hypot(x-at.x,z-at.z)<.72+span||active.some(v=>hypot(v.x-x,v.z-z)<span+v.span+.24))continue
   if(blocked.some(([p,w,d])=>abs(x-p.x)<w*.5+span&&abs(z-p.z)<d*.5+span))continue
   const base=floor(x,z)
   if(base<=waterY+.02&&!fly)continue
   if(!fly&&sides.some(j=>abs(floor(x+j*span,z)-base)>.24||abs(floor(x,z+j*span)-base)>.24))continue
   const guess=max(base,waterY)+(fly?rand(.56,1.34):.03)
   point.set(x,guess,z).project(cam)
   if(i<18&&(abs(point.x)>.8||abs(point.y)>.74||abs(point.z)>1))continue
   y=guess;break
  }
  if(y===undefined)return false
  const m=model(entry)
  const subject={...entry.info,object:m.root,radius:entry.radius}
  m.root.name=subject.id;scene.add(m.root)
  active.push({entry,subject,m,x,y,z,span,floor,born:time,lifetime:rand(24,46),phase:rand(0,PI*2)})
  previous=entry.key
  return true
 }
 function animate(v,t,waterY){
  const {entry,m,x,y,z,span,floor}=v,{root,flies}=m
  const q=t+v.phase
  // Circling flight, quick dashes and pauses at flowers. Ground paths are
  // slower with a near-stop between steps. Follow the terrain's local slope.
  const speed=entry.kind==='dragon'?1.09:entry.kind==='glow'?.42:flies?.83:entry.kind==='mantis'?.105:.25
  const pause=flies?1.77:1.34,a=speed*(q+.91*sin(pause*q)/pause)+v.phase
  const px=x+span*sin(a),pz=z+.76*span*cos(a),yaw=atan2(cos(a),-.76*sin(a))
  const age=t-v.born
  if(flies){
   const rise=entry.kind==='wing'?.075*sin(q*5.8):.02*sin(q*3.1)
   root.position.set(px,max(y+.21*sin(1.12*q)+rise,floor(px,pz)+.22,waterY+.25),pz)
   root.rotation.set(.14*cos(q*2.3),yaw,.17*sin(q*1.46),'YXZ')
  }else{
   const s=sin(yaw)*.053,c=cos(yaw)*.053
   const pitch=atan2(floor(px-s,pz-c)-floor(px+s,pz+c),.106)
   const roll=atan2(floor(px+c,pz-s)-floor(px-c,pz+s),.106)
   const hop=entry.key==='locust'?.14*max(0,cos(q*1.34))**9:0
   root.position.set(px,floor(px,pz)+m.scale*.42+hop,pz)
   root.rotation.set(pitch,yaw,roll,'YXZ')
  }
  m.move(q,.5+.5*cos(pause*q))
  root.scale.setScalar(m.scale*min(1,.22+age*2.4,max(.07,(v.lifetime-age)*1.8)))
 }
 function reset(){
  for(const v of active)v.m.dispose()
  active.length=0;next=0;previous='';area=lastTime=undefined
 }
 function frame(data){
  const {at,time,visible,ultra,waterY=-Infinity}=data
  if(!visible||!at){for(const v of active)v.m.root.visible=false;return}
  if(area!==data.area||time<lastTime)reset()
  area=data.area;lastTime=time
  const limit=ultra?3:2,habitat=conditions(data)
  for(let i=active.length-1;i>=0;i--){
   const v=active[i]
   if(!allowed(v.entry,habitat)||time-v.born>=v.lifetime||hypot(at.x-v.x,at.z-v.z)>9||i>=limit){
    v.m.dispose();active.splice(i,1)
   }
  }
  if(active.length<limit&&time>=next)next=time+(spawn(data,habitat)?rand(4,8):2.5)
  for(const v of active){v.m.root.visible=true;animate(v,time,waterY)}
 }
 function subjects(){return active.filter(v=>v.m.root.visible).map(v=>v.subject)}
 return {frame,reset,subjects,catalog}
}
