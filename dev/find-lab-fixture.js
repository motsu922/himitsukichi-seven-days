// Shared by the local inspection page and its automated test. No real saves.
function prepareDiscovery(type,reproduce=false){
 if(!Salvage.types.includes(type)||!world)throw Error('3Dを利用できません。WebGLが有効なブラウザで開いてください。')
 const heatTest=reproduce&&['heater','RFstove'].includes(type)
 Field.configure(0);area=heatTest?1:0
 if(!s)begin(false,Field.survey(area,397,130),false,false,'テスト')
 closeMenu()
 const spray=Salvage.sprays[type],item=spray?'table':type
 const state=Game.start(area,Field.survey(area,397,130))
 Object.assign(state,{eventSeed:2,playerName:'テスト',turn:type==='RFtelescope'?43:40,clockMinutes:60,
   wood:10,woodVersion:2,raw:8,water:8,stress:75,full:60,hp:45,hydration:55,wet:65,wattHours:480,compostWaste:3,
   spotId:0,makeNews:true,skills:{6:900},queue:[],collection:{[type]:1}})
 state.food.fill(4);state.fresh={4:[55,55,55,55],5:[55,55,55,55]}
 if(heatTest)Object.assign(state,{turn:1,wet:0})
 if(type==='vacuum')state.scraps=2
 const plan=Layout.initial(state)
 function put(kind,x,z,props={}){
   const pick={type:kind,x,z,r:0,...props}
   const p=Layout.check([...plan,pick],pick,state.site)?Layout.free(plan,kind,0,props,state.site):pick
   if(!p)throw Error('配置不可 '+kind)
   plan.push({...p,...props})
 }
 put(item,2,1)
 if(['growLamp','sprinkler'].includes(type))put('farm',-3,2,{crop:19,growth:1,wet:type==='growLamp'})
 if(['microwave','riceCooker','mixer','toaster','steamPot','nutMill','iceShaver'].includes(type))put('slatCounter',-3,2)
 if(['projector','RFbookcase','tv'].includes(type))put('campChair',2,3)
 state.layout=plan
 state.layout=Layout.initial(state)
 if(reproduce&&['iceShaver','nutMill'].includes(type)&&!Game.act(state,'cook',type==='iceShaver'?16:63))throw Error('作り置きを用意できませんでした')
 s=state
 hud();tools();world.reset();save(s,false);CampClock.reset()
 const index=Layout.initial(s).findIndex(q=>q.type===item)
 if(index<0)throw Error('配置に失敗 '+item)
 if(spray)startEditor({index})
 else Appliances.open(index)
 return index
}
