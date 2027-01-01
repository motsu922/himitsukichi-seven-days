'use strict'
// The furniture pairings (combos.js) as a list for people making the game:
//   node dev/combo-list.cjs > combos.md
// It is never shown to players; noticing the pairings is the fun.
globalThis.Game=require('../game.js');globalThis.Layout=require('../layout.js')
const Combos=require('../combos.js')
const names={seat:'椅子',back:'背もたれの椅子',perch:'丸椅子かベンチ',partner:'もう1つの椅子',wide:'長い席（ベンチ・ソファ）',soft:'ふかふかの席（肘掛け椅子・ソファなど）',rocking:'揺り椅子',grand:'王様の椅子',swing:'庭のブランコ',
 '=stool':'丸椅子','=chest':'木箱','=bench':'ベンチ','=RFparasol':'パラソル卓',lowtable:'座卓',sidetable:'丸太の小卓',table:'テーブル',ledge:'物を置ける台（丸椅子・木箱・机など）',box:'木箱か宝箱',treasure:'海賊の宝箱',footbath:'足湯器',
 fire:'焚き火か薪ストーブ',stove:'薪ストーブ',warm:'電気ストーブ',light:'ランタン',coffee:'コーヒーメーカー',kettle:'電気ケトル',tea:'紅茶のワゴンか茶道具',wine:'ワインラック',fridge:'冷蔵庫',ice:'かき氷機',toast:'トースター',nuts:'ナッツミル',jars:'保存食の戸棚',purifier:'浄水器',
 books:'本棚か書斎机',desk:'書斎机',yarn:'織り機・糸車・ミシン',clay:'陶芸ろくろ',easel:'イーゼル',globe:'地球儀',ship:'帆船模型',mirror:'三面鏡',boots:'靴の乾燥台',camera:'二眼レフカメラ',
 music:'ラジオか音楽の道具',record:'レコードプレーヤー',instrument:'楽器',drums:'ドラム',chimes:'風鈴',phone:'黒電話',planet:'星空投影機',breeze:'扇風機',
 flower:'花の鉢',bonsai:'盆栽',field:'畑',water:'貯水タンク',compost:'コンポスト',glasshouse:'温室',moss:'苔のテラリウム',fountain:'噴水',herbs:'山菜の干し棚',
 boardgame:'チェス卓か将棋盤',play:'ダーツ・ビリヤードなどの遊び場',screen:'テレビか映写機',videogame:'ゲーム機',bed:'ベッド',clock:'目覚まし時計',hammock:'ハンモック',
 cover:'タープ',recline:'リクライニングチェア',mat:'編みマット',partition:'パーテーション',shade:'日陰（パラソル卓・日よけベンチ）',deck:'床板',wall:'丸太の壁',inside:'コテージの中',laundry:'物干し',sink:'流し台',bath:'お風呂・サウナ',kitchen:'コンロか屋台キッチン','bench-work':'作業台'}
const label=t=>names[t]||t
const row=c=>{
 const all=[c.at,...c.need].filter(t=>t!=='ground').map(t=>t.split('*')[0]),count={}
 for(const t of all)count[t]=(count[t]||0)+1
 const pieces=Object.entries(count).map(([t,n])=>label(t)+(n>1?n+'つ':'')).join('＋')
 return `- **${pieces}**：${c.scene}（${Combos.statName[c.stat]}${c.stat==='dry'?'':'＋'}${c.n}）`
}
const groups=[...new Set(Combos.rows.map(c=>c.group))]
if(require.main===module)for(const g of groups){const list=Combos.rows.filter(c=>c.group===g);console.log(`\n## ${g}（${list.length}通り）\n\n`+list.map(row).join('\n'))}
module.exports={names,row,groups}
const missing=[...new Set(Combos.rows.flatMap(c=>[c.at,...c.need]).map(t=>t.split('*')[0]))].filter(t=>t!=='ground'&&!names[t])
if(missing.length)throw Error('No name for '+missing)
