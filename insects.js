// The field guide and live encounters share IDs. Positions stay in world space
// when the camera turns or switches to a close-up.
function Insects({scene,ground,cam}){
 const T=THREE,{PI,sin,cos,max,min,abs,hypot,atan2}=Math
 const rand=(a,b)=>a+(b-a)*Math.random(),sides=[-1,1]
 const entries=[]
 function species(key,name,description,kind,area,hours,radius,rare=false,latin){
  entries.push({key,kind,area,hours,radius,info:{id:'bug-'+key,name,description,rare,latin}})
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
 // New entries go at the end so existing field guides keep their order.
 species('rosalia','ルリボシカミキリ','夏の林で探そう。空色の背に三対の黒い斑点。長い触角には黒い毛束がある。','shell','0','D',.096,true,'Rosalia batesi')
 species('hawk','ホシホウジャク','花の前で空中に静止し、長い口を伸ばす。すばやく羽ばたく昼のガ。','wing','0','DT',.083,false,'Macroglossum pyrrhosticta')
 species('copper','ミヤマカワトンボ','沢沿いを飛ぶ。金属のような緑の体に透ける褐色のはねを持つ。','dragon','0','D',.108,false,'Calopteryx cornelia')
 species('birdwing','ケアンズトリバネアゲハ','森の上をゆったり滑空する。緑と黒のはねに金色の斑点があるのはオス。','wing','1','D',.145,false,'Ornithoptera euphorion')
 species('weaver','ツムギアリ','緑の腹が目印。仲間と葉を引き寄せ、幼虫の糸でつづって巣を作る。','ant','1','DT',.056,false,'Oecophylla smaragdina')
 species('hercules','ヘラクレスサン','夜の熱帯雨林を舞う大きなガ。はねに窓のような模様があり、オスは長い尾を引く。','wing','1','TN',.178,true,'Coscinocera hercules')
 species('boreus','ユキシリアゲムシの仲間','口先が長く、雪の上を跳んではぴたりと止まる。','winter','2','DT',.053,false,'Boreus westwoodi')
 species('gnat','ガガンボダマシの仲間','風の弱い雪解けの日に、細長い脚を下げて低く飛ぶ。','gnat','2','DT',.062,false,'Trichocera spp.')
 species('chionea','ユキガガンボの仲間','北の雪に暮らす。クモのように見えても、脚は六本。飛ぶはねはない。','winter','2','DTN',.068,true,'Chionea crassipes')
 species('leafcutter','ハキリアリの仲間','葉の切れ端を巣に運び、キノコを育てる。','ant','3','DTN',.071,false,'Atta spp.')
 species('erato','エラトドクチョウ','細長いはねが目印。花の蜜に加え、花粉からも栄養を得る。','wing','3','D',.101,false,'Heliconius erato')
 species('lantern','ユカタンビワハゴロモ','ワニに似た不思議な頭。はねを開くと大きな目玉模様が一対現れる。','lantern','3','TN',.115,true,'Fulgora laternaria')
 const seasons={white:'012',swallow:'012',chestnut:'012',peacock:'012',moon:'01',red:'12',skimmer:'12',gold:'12',
  honey:'012',carpenter:'012',firefly:'1',rhino:'1',stag:'1',lady:'012',jewel:'1',longhorn:'12',mantis:'12',locust:'12',cricket:'12',
  rosalia:'1',hawk:'12',copper:'01'}
 const airborne=kind=>kind==='wing'||kind==='dragon'||kind==='bee'||kind==='glow'||kind==='gnat'
 const catalog=entries.map(e=>e.info)
 const active=[],point=new T.Vector3(),forward=new T.Vector3()
 let next=0,nextRare=0,previous='',area,lastTime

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
  const flies=airborne(kind),hopper=kind==='hopper',mantis=kind==='mantis'
  const bluehorn=k==='rosalia',hawk=k==='hawk',copper=k==='copper',bird=k==='birdwing',giant=k==='hercules',erato=k==='erato'
  const lady=k==='lady',snow=k==='snow',rhino=k==='rhino',stag=k==='stag',long=k==='longhorn'||bluehorn
  const ant=kind==='ant',leaf=k==='leafcutter',boreus=k==='boreus',crane=k==='chionea',gnat=k==='gnat',lantern=k==='lantern'
  const green=0x88b831,moss=0x567720,caramel=0xc17823
  const orchid=k==='orchid',flutter=k==='flutterer',morpho=k==='morpho',owl=k==='owl'
  const coat=({moon:cream,locust:green,mantis:green,rhino:brown,stag:0x39261e,jewel:0x168b65,cricket:brown,orchid:0x137441,
   rosalia:0x6bcaf3,hawk:0x84603e,copper:0x146450,hercules:0xa96338,weaver:0xbd6b26,leafcutter:0x953519,
   chionea:0x77452c,boreus:0x352b20,gnat:0x645042,lantern:0x95633b})[k]||ink
  if(orchid||morpho||copper||bird){body.shininess=78;body.specular.set(0x89bada)}
  const head=mantis?[.56,.79]:[0,dragon?.59:.67]
  const size=dragon?.155:butterfly?.135:mantis?.27:lady?.235:gnat||crane?.146:leaf?.29:.25
  oval(0,...head,size,size*.9,size,coat)
  for(const j of sides){
   const eyes=dragon?(k==='gold'?0x48d796:k==='red'?0xbd4028:0x3694b8):mantis?0xb5c340:0x0f121a
   const a=j*size*.76,y=head[0]+size*.19,z=head[1]+size*.45,b=dragon?.119:size*.43
   oval(a,y,z,b,b,b,eyes)
   oval(a+j*b*.43,y+b*.64,z+b*.46,b*.18,b*.18,b*.18,cream,4)
   if(dragon)continue
   if(long){
    const arc=t=>[j*(.13+.93*sin(t*1.95)),.11+.61*sin(t*2.7),.72+.36*sin(t*4)-1.52*t*t]
    for(let q=0;q<12;q++){
     rod(arc(q/12),arc((q+1)/12),.033-q*.0014,q%2?bluehorn?coat:cream:ink)
     if(bluehorn&&q%2===0&&q<9)oval(...arc((q+.5)/12),.049,.069,.061,ink,6)
    }
   }else{
    const reach=hopper||snow||ant||boreus?.72:butterfly?.45:.26
    const tip=[j*reach,y+reach*.68,z+reach*.97]
    line([[a,y,z],[j*reach*.62,y+reach*.64,z+reach*.42],tip],.018,coat)
    if(giant)for(let i=1;i<=6;i++)rod([j*.061*i,y+i*.047,z+i*.058],[j*(.061*i+.12),y+i*.047,z+i*.058-.05],.022,0xb4824e,.007)
    else if(butterfly||stag)oval(...tip,.038,.036,.061,coat,6)
   }
  }
  if(ant){
   oval(0,0,.18,.209,.193,.33,coat)
   rod([0,0,0],[0,.11,-.46],.07,coat)
   oval(0,.12,-.71,.29,.31,.46,leaf?0x5d271b:0x94cb40)
   for(const j of sides)rod([j*.16,0,.79],[0,.02,1.05],.072,ink,.02)
   if(leaf){
    // A leaf fragment is held by its cut edge, not balanced on the abdomen.
    const path=[[0,0,1.01],[-.41,.58,.58],[-.28,1.19,.09],[.21,1.42,-.23],[.56,.83,.27],[.45,.33,.76]]
    const base=pos.length/3
    path.forEach((p,i)=>vert(p,i%2?0x71ab25:0x9fc942))
    for(let n=2;n<path.length;n++)indices.push(base,base+n-1,base+n)
    rod(path[0],path[3],.026,0x46651b,.01)
    for(const i of [1,2,4,5])rod([.096,.63,.46],path[i],.013,0x58851f,.006)
   }
  }else if(boreus||crane||gnat){
   oval(0,0,.28,.217,.229,.33,coat)
   const r=gnat?.087:crane?.17:.274
   oval(0,0,-.46,r,r,.63,coat)
   if(boreus){
    rod([0,.01,.81],[0,-.21,1.31],.126,brown,.048)
    rod([0,0,-.88],[0,-.05,-1.34],.088,brown,.024)
   }
  }else if(lantern){
   oval(0,0,-.19,.34,.29,.77,0xb79261)
   oval(0,.068,1.09,.235,.223,.59,0xc89f59)
   oval(0,.16,1.52,.22,.19,.28,0xb38750)
   for(const j of sides){
    oval(j*.174,.178,1.15,.073,.072,.097,ink)
    rod([j*.196,.047,1.18],[j*.109,.056,1.71],.024,brown)
    for(let l=0;l<4;l++)oval(j*(.2-.016*l),.074,1.27+.104*l,.042,.035,.037,cream,4)
   }
  }else if(butterfly||dragon){
   const accent=({red:0xe0411c,skimmer:0x99cef0,gold:0xffda37,moon:0xc9e9a5})[k]||coat
   oval(0,0,.28,hawk||giant?.227:.145,hawk||giant?.201:.137,.26,accent)
   if(butterfly)rod([0,0,.42],[0,0,.63],.089,coat)
   for(let a=0;a<9;a++){
    const z=.12-a*.149,w=(hawk||giant?.185:bird?.128:.099)-a*.005
    const color=hawk&&a>=4?(a%2?ink:cream):bird?0xffc326:k==='gold'&&a%2||k==='skimmer'&&a>=6?ink:accent
    rod([0,0,z],[0,0,z-.157],w,color,w-.005)
   }
   if(hawk)line([[0,-.04,.72],[0,-.23,1.37],[0,-.98,1.59]],.023,brown)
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
    if(bluehorn){
     for(const z of [.13,-.32,-.76])oval(j*.132,back(.132,z),z,.117,.078,.137,ink,6)
    }else if(lady||long){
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
    if(crane||gnat){
     const joint=[j*.61,gnat?-.23:.31,z+.33*i]
     const shin=[j*.91,gnat?-.94:-.34,z+.74*i]
     rod(a,joint,crane?.061:.027,coat,.029)
     line([joint,shin,[j*1.06,gnat?-1.21:-.41,z+.94*i]],crane?.031:.015,coat)
    }else if(hopper&&i===-1){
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
   if(gnat)limb.scale.setScalar(.94)
   else if(flies)limb.scale.set(.61,.77,.65)
   else legs.push(limb)
  }
  if(flies||lantern){
   function spot(x,z,r,c,y=.018){
    fan(Array.from({length:12},(_,j)=>[x+r*cos(j*PI/6),z+r*sin(j*PI/6)]),c,y)
   }
   if(lantern){
    fan([[.02,.09],[.91,.46],[1.55,.2],[1.61,-.16],[1.34,-.48],[.19,-.26]],0xba985f,.19)
    fan([[.03,.09],[.96,-.14],[1.43,-.56],[1.25,-1.09],[.8,-1.19],[.12,-.48]],0xe9d296,.205)
    for(let i=0;i<8;i++)spot(.46+i*.14,.11+.098*sin(i*2),.078,brown,.21)
    spot(.96,-.71,.36,ink,.221);spot(.96,-.71,.29,0xebba52,.23)
    spot(.97,-.73,.207,ink,.24);spot(.885,-.65,.073,cream,.25)
   }else if(hawk||bird||giant||erato){
    if(hawk){
     fan([[.08,.06],[.98,.15],[1.29,-.35],[.99,-.76],[.29,-.6]],0xf99119)
     fan([[.23,.37],[1.81,.79],[1.64,.09],[.8,-.25],[.17,.07]],0x815d44,.009)
     fan([[.69,.39],[.84,.42],[1,-.16],[.8,-.23]],0x462f2d,.016)
     spot(1.24,.3,.074,cream)
    }else if(erato){
     fan([[.12,.13],[1.72,1.13],[2,1.14],[2.12,.76],[1.55,.17],[.15,-.17]],ink)
     fan([[.12,.01],[1.23,.13],[1.37,-.26],[.96,-.69],[.64,-.81],[.25,-.69]],ink)
     fan([[1.24,.77],[1.49,.91],[1.85,.49],[1.6,.26]],0xffe591,.01)
     fan([[.19,.16],[1.14,.59],[.84,.24],[.28,.08]],0xe33315,.01)
     for(const [x,z] of [[1.26,-.14],[1.1,-.4],[.88,-.57],[.62,-.68],[.39,-.62]])
      fan([[.21,-.1],[x,z],[.32,-.03]],0xf14719,.016)
    }else{
     const rim=giant?0x744127:ink,fill=giant?0xb96d35:0x15b375
     fan([[.08,.29],[1.12,1.13],[1.97,1.24],[2.12,.91],[1.86,.03],[.29,-.28]],rim)
     fan([[.07,.04],[1.49,-.07],[1.64,-.53],[1.24,-1.04],[.59,-1.13],[.14,-.73]],rim)
     fan([[.13,.3],[1.13,.97],[1.86,1.11],[1.49,.53],[.31,.09]],fill,.01)
     fan([[.19,-.09],[1.39,-.18],[1.49,-.54],[1.16,-.94],[.58,-1],[.23,-.68]],fill,.01)
     if(giant){
      fan([[.58,-.83],[1.26,-.87],[1.17,-1.77],[.84,-2.18],[.89,-1.31]],rim)
      fan([[1.17,.96],[1.39,.97],[1.64,-.04],[1.49,-.04]],cream,.018)
      for(const [x,z] of [[.93,.4],[.79,-.52]]){
       fan([[x-.23,z+.14],[x+.17,z+.18],[x+.17,z-.22]],brown,.019)
       fan([[x-.14,z+.11],[x+.13,z+.13],[x+.13,z-.14]],0xf6ddb1,.023)
      }
     }else{
      fan([[.25,.26],[1.41,.77],[1.75,.72],[.48,.2]],ink,.018)
      for(let j=0;j<4;j++){
       spot(.59+.25*j,-.74+.075*j,.097,0xffca22)
       spot(.51+.24*j,-.34,.062,ink)
      }
      oval(.157,0,.259,.073,.083,.094,0xe43411)
     }
    }
   }else if(butterfly){
    const moon=k==='moon',yellow=k==='swallow',blue=k==='chestnut',red=k==='peacock'
    const ulysses=k==='ulysses',lace=k==='lacewing'
    const fill=({ulysses:0x0398ee,lacewing:0xf14616,morpho:0x2780f8,owl:0x886448})[k]||
     (moon?0xc2f1bb:yellow?0xffde5c:blue?0xb3ede8:red?0xcd3a22:0xfffbed)
    const border=moon?0x8c565c:blue?0x77372b:ink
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
   }else if(gnat){
    const path=[[0,.22],[1.21,.36],[1.5,.16],[1.27,-.12],[.49,-.14]]
    fan(path,0xdceffb);line(path.map(([x,z])=>[x,.01,z]),.014,brown)
    rod([.07,.013,.21],[1.31,.013,.064],.009,brown)
   }else{
    const pale=copper?0xc67837:flutter?0xf2c255:k==='carpenter'?0x786288:0xc0e6ed
    for(const h of sides){
     const n=dragon?1.95:h>0?1.35:.98,l=copper?.17:dragon?.135:.24,z=h*l+.15
     const tip=[n,z+h*l*1.5]
     const path=[[.03,z],[.67*n,tip[1]+.134],[.9*n,tip[1]+.129],tip,[.87*n,tip[1]-.119],[.36*n,z-.118]]
     fan(path,pale)
     if(copper&&h<0)fan([[1.31,-.31],[1.64,-.35],[1.66,-.15],[1.28,-.15]],0x59250c,.009)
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
   if(!butterfly&&!lantern){
    mat=body.clone();mat.transparent=true;mat.opacity=.72;mat.depthWrite=false;mat.forceSinglePass=true
    if(copper){mat.opacity=.84;mat.specular.set(0x432911)}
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
  const scale=radius/(giant?2.55:butterfly?2.33:dragon?2:bee||glow||ant||boreus?1.66:rhino||stag||long||crane||gnat?1.75:lantern?2.12:hopper||snow?1.61:mantis?1.39:1.18)
  root.scale.setScalar(scale)
  function move(t,gait){
   if(flies){
    const flap=hawk?.19+.67*sin(t*50):giant||bird?.36+.67*sin(t*9)*(.28+.72*gait):
     butterfly?.6+.79*sin(t*(morpho||owl?13:22))*(1-.56*max(0,sin(t*2.12))):dragon?.13+.35*sin(t*(copper?22:43)):.36+.61*sin(t*51)
    wings[0].rotation.z=flap;wings[1].rotation.z=-flap
    if(light)light.material.color.setScalar(.29+6*(.5+.5*sin(t*3.66))**3)
   }else{
    if(lantern){
     const fold=1.32*(1-max(0,sin(t*1.21))**4)
     wings[0].rotation.y=fold;wings[1].rotation.y=-fold
    }
    for(let i=0;i<2;i++)legs[i].rotation.x=(i?1:-1)*.176*sin(t*(ant?22:crane?9:14))*gait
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
  const x=site&&at.x+site.x,z=site&&at.z+site.z
  const distance=site?Field.waterInfo(area,x,z)[area===1?1:0]:at.y-waterY
  // Use the same tree cover as the field generator, including dry slopes.
  const cover=site?Field.canopyAt?.(area,x,z)??0:0
  const lover=typeof Hobby!=='undefined'&&Hobby.of(state)==='bug'
  return {area,season,period,rain,wind,temp,distance,cover,lover}
 }
 function allowed(e,{area,season,period,rain,wind,temp,distance,cover}){
  if(!e.area.includes(area)||!e.hours.includes(period))return false
  if(area===0&&(!seasons[e.key].includes(season)||temp<10))return false
  if(e.kind==='snow')return abs(distance)<14&&temp>=-3&&temp<=6&&wind<9
  if(e.kind==='glow'&&(distance>42||temp<16))return false
  if(e.key==='flutterer'&&distance>65)return false
  if(airborne(e.kind)&&(rain||wind>=9))return false
  switch(e.key){
   case 'rosalia':return cover>.18&&!rain&&wind<9
   case 'hawk':return cover<.58&&temp>=15
   case 'copper':return abs(distance)<26
   case 'birdwing':return cover>-.37&&temp>=20
   case 'weaver':return cover>-.08&&rain<100&&wind<10
   case 'hercules':return cover>.06&&temp>=18
   // Inari's four periods are snowy, so these are snow-surface specialists.
   case 'chionea':return temp>=-5&&temp<=3&&wind<=3&&!rain
   case 'boreus':return temp>=-4&&temp<=5&&wind<7&&rain<100
   case 'gnat':return temp>=1&&temp<=6&&wind<=4
   case 'leafcutter':return distance>12&&cover>-.55&&rain<100&&wind<10
   case 'erato':return cover<.71&&temp>=20
   case 'lantern':return cover>.12&&!rain&&wind<8
   default:return true
  }
 }
 function choose(habitat){
  // 虫博士 (the hobby) comes across rare insects more often.
  const rareWeight=habitat.lover?.06:.025
  let pick=null,sum=0,hasCommon=false
  for(const e of entries){
   if(e.info.rare&&lastTime<nextRare)continue
   if(!allowed(e,habitat)||active.some(v=>v.entry===e||e.info.rare&&v.entry.info.rare))continue
   if(!e.info.rare)hasCommon=true
   const fly=airborne(e.kind)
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
  const fly=airborne(entry.kind)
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
   const guess=max(base,waterY)+(entry.kind==='gnat'?rand(.25,.49):entry.key==='birdwing'?rand(1.32,1.83):fly?rand(.56,1.34):.03)
   point.set(x,guess,z).project(cam)
   if(i<18&&(abs(point.x)>.8||abs(point.y)>.74||abs(point.z)>1))continue
   y=guess;break
  }
  if(y===undefined)return false
  const m=model(entry)
  const subject={...entry.info,object:m.root,radius:entry.radius}
  m.root.name=subject.id;scene.add(m.root)
  active.push({entry,subject,m,x,y,z,span,floor,born:time,lifetime:rand(24,46),phase:rand(0,PI*2)})
  if(entry.info.rare)nextRare=time+180
  previous=entry.key
  return true
 }
 function animate(v,t,waterY){
  const {entry,m,x,y,z,span,floor}=v,{root,flies}=m
  const q=t+v.phase
  // Circling flight, quick dashes and pauses at flowers. Ground paths are
  // slower with a near-stop between steps. Follow the terrain's local slope.
  const hover=entry.key==='hawk',gnat=entry.kind==='gnat',boreus=entry.key==='boreus'
  const speed=entry.key==='copper'?.61:entry.kind==='dragon'?1.09:entry.kind==='glow'||gnat?.42:
   entry.key==='birdwing'||entry.key==='hercules'?.57:flies?.83:entry.kind==='ant'?.47:entry.kind==='mantis'||entry.kind==='lantern'?.105:.25
  const pause=flies?1.77:1.34
  // Ease to an almost still hover before a quick dart to the next bloom.
  const pulse=sin(pause*q),snap=hover||boreus
  const a=speed*(q+(snap?pulse*(4+cos(pause*q))/3:.91*pulse)/pause)+v.phase
  const px=x+span*sin(a),pz=z+.76*span*cos(a),yaw=atan2(cos(a),-.76*sin(a))
  const age=t-v.born
  if(flies){
   const rise=hover?.022*sin(2*q):gnat?.065*sin(4*q):.21*sin(1.12*q)+(entry.kind==='wing'?.075*sin(q*5.8):.02*sin(q*3.1))
   root.position.set(px,max(y+rise,floor(px,pz)+.22,waterY+.25),pz)
   root.rotation.set(.14*cos(q*2.3),yaw,.17*sin(q*1.46),'YXZ')
  }else{
   const s=sin(yaw)*.053,c=cos(yaw)*.053
   const pitch=atan2(floor(px-s,pz-c)-floor(px+s,pz+c),.106)
   const roll=atan2(floor(px+c,pz-s)-floor(px-c,pz+s),.106)
   const hop=(boreus?.037:entry.key==='locust'?.14:0)*max(0,cos(q*1.34))**9
   root.position.set(px,floor(px,pz)+m.scale*.42+hop,pz)
   root.rotation.set(pitch,yaw,roll,'YXZ')
  }
  m.move(q,.5+.5*cos(pause*q))
  root.scale.setScalar(m.scale*min(1,.22+age*2.4,max(.07,(v.lifetime-age)*1.8)))
 }
 function reset(){
  for(const v of active)v.m.dispose()
  active.length=0;next=nextRare=0;previous='';area=lastTime=undefined
 }
 function frame(data){
  const {at,time,visible,ultra,waterY=-Infinity}=data
  if(!visible||!at){for(const v of active)v.m.root.visible=false;return}
  if(area!==data.area||time<lastTime)reset()
  area=data.area;lastTime=time
  const habitat=conditions(data),limit=(ultra?3:2)+(habitat.lover?1:0)
  for(let i=active.length-1;i>=0;i--){
   const v=active[i]
   if(!allowed(v.entry,habitat)||time-v.born>=v.lifetime||hypot(at.x-v.x,at.z-v.z)>9||i>=limit){
    v.m.dispose();active.splice(i,1)
   }
  }
  if(active.length<limit&&time>=next)next=time+(spawn(data,habitat)?habitat.lover?rand(3,5):rand(4,8):2.5)
  for(const v of active){v.m.root.visible=true;animate(v,time,waterY)}
 }
 function subjects(){return active.filter(v=>v.m.root.visible).map(v=>v.subject)}
 function specimen(id){
  const entry=entries.find(e=>e.info.id===id);if(!entry)return null
  const m=model(entry);m.root.scale.setScalar(m.scale)
  return {root:m.root,flies:m.flies,size:entry.radius,move:m.move,lift:m.scale*.42,dispose:m.dispose}
 }
 return {frame,reset,subjects,catalog,specimen}
}
