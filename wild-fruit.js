// These indices are saved in the collection. Every variety shares food slot 0.
const WildFruit=(()=>{
 const catalog=[]
 function region(map,rows){
  for(const [slug,name,habitat,color,shade,leaf,shape,icon] of rows){
   catalog.push({id:'forage-nut-'+slug,index:catalog.length,map,name,habitat,color,shade,leaf,shape,icon})
  }
 }

 // 白神山地と東北の落葉広葉樹林
 // https://www.rinya.maff.go.jp/tohoku/syo/huzisato/buna_gaido.html
 // https://www.akita-gt.org/study/90/mizu-midori1.html
 // https://www.rinya.maff.go.jp/tohoku/sidou/jumoku/shubetu/mitubaakebi.html
 region(0,[
  ['beech','ブナの実','山腹のブナ林','#bd7941','#715130','#7a9439','nut','walnut'],
  ['mizunara','ミズナラのどんぐり','尾根の雑木林','#8f4821','#c58c49','#628536','nut','walnut'],
  ['sarunashi','サルナシ','沢沿いのつる','#aab940','#778631','#448448','oval','berry'],
  ['gamazumi','ガマズミ','日当たりのよい林縁','#ed3637','#a11a25','#688a34','cluster','wildberry'],
  ['akebia','ミツバアケビ','木に絡むつる','#ab79ba','#7c5193','#569249','oval','yamabudo']
 ])

 // Cairns / Wet Tropics Management Authority, Bush Tucker of the Wet Tropics.
 // https://www.wettropics.gov.au/rainforest_explorer/Resources/Documents/factsheets/bushTuckerOfTheWetTropics.pdf
 region(1,[
  ['blue-quandong','ブルークアンドン','雨林の高木','#308de8','#254dac','#377949','round','berry'],
  ['davidson-plum','デビッドソンプラム','熱帯雨林の木陰','#754596','#472650','#47854a','oval','yamabudo'],
  ['cluster-fig','ウドンゲノキの実','海辺の林の太い幹','#d75536','#a43128','#599245','cluster','mulberry'],
  ['riberry','リベリー','沿岸の雨林','#ea5384','#b3265d','#378257','oval','wildberry'],
  ['lemon-aspen','レモンアスペン','雨林の中層','#f4db5d','#ceb237','#509644','round','berry']
 ])

 // Lapland / Arktiset Aromit. The Finnish map depicts a snowy landscape in
 // all four periods, so these represent the local flora across the year.
 // https://www.arktisetaromit.fi/en/natural-products/berries/wild-berries/
 // https://www.arktisetaromit.fi/en/natural-products/berries/wild-berries/cloudberry/
 // https://www.arktisetaromit.fi/binary/file/-/fid/3446#page=13
 region(2,[
  ['bilberry','ビルベリー','針葉樹林の下草','#485fae','#34396e','#658d46','round','berry'],
  ['lingonberry','コケモモ','乾いたマツ林','#de2c44','#9e2334','#467246','round','wildberry'],
  ['cloudberry','クラウドベリー','ミズゴケの湿原','#ffb538','#d5701d','#879b41','drupe','wildberry'],
  ['bog-bilberry','クロマメノキ','湿原の低木林','#8ea5e4','#5d76b2','#58826c','oval','berry'],
  ['rowan','セイヨウナナカマド','北の森の林縁','#f35729','#bf3023','#789541','cluster','mulberry']
 ])

 // Amazonia / Embrapa and FAO. The local açaí palm is Euterpe precatoria.
 // https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1182151/1/CircTec94.pdf
 // https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1045346/1/Id-33376-pg-369-393.pdf
 // https://www.infoteca.cnptia.embrapa.br/bitstream/doc/859494/1/folderbacaca.pdf
 // https://www.fao.org/4/i2360e/i2360e.pdf#page=245
 // https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1021814/1/Dissertacao-Eliz-Farias.pdf#page=19
 region(3,[
  ['acai','アサイー','雨林のヤシの房','#673778','#351f4f','#368348','cluster','yamabudo'],
  ['tucuma','トゥクマ','明るい二次林','#ef9528','#bd5f1f','#6d9631','oval','berry'],
  ['bacaba','バカバ','水の届かない高台の森','#423461','#222037','#2e825b','round','berry'],
  ['biriba','ビリバ','熱帯林の林縁','#f9db63','#c49429','#579138','drupe','wildberry'],
  ['guarana','ガラナ','雨林に絡むつる','#f44929','#ab251b','#318055','cluster','mulberry']
 ])

 function mix(n){
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return (n^(n>>>16))>>>0
 }
 function seed(s){
  const season=typeof Game!=='undefined'?Game.season(s):(Math.floor((s.turn||0)/16)+(s.map===2?3:0))%4
  return (s.site?.seed||0)^Math.imul(4*s.map+season+1,0x9e3779b9)
 }
 function at(s,x,z){
  // Use absolute, 15 m patches. Neighbouring five-metre samples can share a
  // stand even across a render tile boundary or when viewed from another base.
  const m=s.map,X=Math.floor(((s.site?.x??210)+x)/15),Z=Math.floor(((s.site?.z??0)+z)/15)
  const roll=mix(seed(s)^Math.imul(X,0x1f123bb5)^Math.imul(Z,0x5f356495))
  let pool=[0,1,2,3,4]
  // The active world's terrain is available during exploration. Never switch
  // seeds while inspecting a different player's camp or a save preview.
  if(typeof Field!=='undefined'&&Field.seed===(s.site?.seed||0)){
   const a=15*X+7.5,b=15*Z+7.5,d=Field.shore(m,a,b),h=Field.height(m,a,b)
   if(m===0)pool=d<65?[2,2,3,4]:h>27?[0,0,1,1,3,4]:[0,1,3,4]
   if(m===1)pool=d<115?[0,2,2,3,3,4]:[0,1,1,3,4]
   if(m===2)pool=d<85&&h<18?[0,2,2,3,3,4]:[0,1,1,4]
   if(m===3)pool=d<80||h<8?[0,3,4]:[0,1,2,2,3,4]
  }
  return catalog[m*5+pool[roll%pool.length]]
 }
 function pick(s){
  // The menu trip covers the entire fruit grove (destination 2). Different
  // outings can return different varieties, but a preview never rerolls one.
  const grove=s.site?.picks?.[2]||0
  const roll=mix(seed(s)^s.eventSeed^Math.imul(grove+1,0x1f123bb5)^Math.imul((s.turn||0)+1,0x5f356495))
  return catalog[s.map*5+roll%5]
 }
 function note(s,item,count=1){
  const index=typeof item==='number'?item:item?.index
  if(!Number.isInteger(index)||catalog[index]?.map!==s.map||!Number.isSafeInteger(count)||count<=0)return
  s.wildFruit??=Array(catalog.length).fill(0)
  s.wildFruit[index]=(s.wildFruit[index]||0)+count
  s.lastFruit=index
 }
 return {catalog,at,pick,note}
})()
if(typeof module!=='undefined')module.exports=WildFruit
