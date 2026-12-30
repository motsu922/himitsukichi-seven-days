// Keep recipe-specific Japanese captions in the data. Other languages
// use short action captions so even the narrow phone HUD can show them.
const KitchenLabel = (() => {
 const column = {en:0, zh:1, ko:2, th:3, pt:4}
 const actions = {
  carry:   ['Moving ingredients','搬运食材','재료 운반','ย้ายวัตถุดิบ','Transportar ingredientes'],
  wash:    ['Cleaning','洗净','씻기','ล้าง','Lavar'],
  peel:    ['Peeling','去皮','껍질 벗기기','ปอกเปลือก','Descascar'],
  trim:    ['Prepping','处理食材','손질하기','เตรียมวัตถุดิบ','Preparar'],
  cut:     ['Cutting','切分','자르기','หั่น','Cortar'],
  fillet:  ['Filleting','片鱼','포 뜨기','แล่ปลา','Filetar'],
  score:   ['Scoring','划刀','칼집 내기','บั้ง','Fazer cortes'],
  grate:   ['Grating','擦成泥','갈기','ขูด','Ralar'],
  crush:   ['Crushing','捣碎','빻기','บด','Triturar'],
  mash:    ['Mashing','压成泥','으깨기','บดให้ละเอียด','Esmagar'],
  mix:     ['Mixing','拌匀','섞기','คลุกเคล้า','Misturar'],
  season:  ['Seasoning','调味','간하기','ปรุงรส','Temperar'],
  shape:   ['Shaping','塑形','모양 잡기','ปั้น','Moldar'],
  wrap:    ['Wrapping','包裹','감싸기','ห่อ','Envolver'],
  skewer:  ['Using a skewer','用签子串刺','꼬치로 찌르기','ใช้ไม้เสียบ','Espetar'],
  open:    ['Opening','打开','열기','เปิด','Abrir'],
  drain:   ['Draining','沥干','물기 빼기','สะเด็ดน้ำ','Escorrer'],
  pour:    ['Adding','倒入','넣기','เติม','Adicionar'],
  boil:    ['Boiling','煮沸','끓이기','ต้ม','Ferver'],
  blanch:  ['Blanching','焯水','데치기','ลวก','Escaldar'],
  simmer:  ['Simmering','小火慢煮','약불로 끓이기','เคี่ยว','Cozer em lume brando'],
  stir:    ['Stirring','搅拌','젓기','คน','Mexer'],
  steam:   ['Steaming','蒸熟','찌기','นึ่ง','Cozer a vapor'],
  cover:   ['Covering','盖上锅盖','뚜껑 덮기','ปิดฝา','Tapar'],
  grill:   ['Grilling','烧烤','불에 굽기','ย่าง','Grelhar'],
  flip:    ['Turning','翻面','뒤집기','พลิกกลับด้าน','Virar'],
  sear:    ['Searing','煎上色','노릇하게 굽기','จี่ให้เกรียม','Alourar'],
  saute:   ['Sautéing','翻炒','볶기','ผัด','Saltear'],
  toast:   ['Toasting','干烘','덖기','คั่ว','Tostar'],
  bake:    ['Roasting','烘烤','굽기','อบ','Assar'],
  smoke:   ['Smoking','烟熏','훈연하기','รมควัน','Defumar'],
  dry:     ['Drying','干燥','말리기','ทำให้แห้ง','Secar'],
  cool:    ['Cooling','冷却','식히기','พักให้เย็น','Arrefecer'],
  rest:    ['Resting','静置','잠시 두기','พักไว้','Deixar repousar'],
  press:   ['Pressing','压实','누르기','กด','Prensar'],
  strain:  ['Straining','过滤','거르기','กรอง','Coar'],
  sauce:   ['Saucing','调酱','소스 내기','เตรียมซอส','Temperar com molho'],
  garnish: ['Garnishing','点缀','고명 올리기','ตกแต่งจาน','Decorar'],
  serve:   ['Serving','装盘','그릇에 담기','จัดเสิร์ฟ','Servir'],
  pack:    ['Packing','打包','포장하기','ห่อเก็บ','Embalar']
 }
 return function KitchenLabel(op,label) {
  const language = typeof YaeiLocale === 'undefined' ? 'ja' : YaeiLocale?.language
  return actions[op]?.[column[language]] ?? label
 }
})()
if(typeof module!=='undefined')module.exports=KitchenLabel
