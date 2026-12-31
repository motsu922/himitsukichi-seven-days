'use strict'
// Each entry follows CampScenes by ID. Title, hint and diary line in
// English, followed by the same three fields in European Portuguese.
const KeepsakeWest={
 morning:[
  'My morning seat','Face a chair towards the table and have morning herbal tea',
  'Morning light streamed in. I caught a whiff of the herbs I’d picked.',
  'O meu lugar de manhã','Vira uma cadeira para a mesa e toma um chá de ervas de manhã',
  'Entrou a luz da manhã. Senti o aroma suave das ervas que apanhei.'
 ],
 firstLight:[
  'The first cup','Drink herbal tea before 7 am',
  'One quiet hour, as if nobody else was awake.',
  'A primeira chávena','Bebe chá de ervas antes das 7 h',
  'Uma hora de sossego, como se mais ninguém tivesse acordado.'
 ],
 wake:[
  'Before the forest wakes','Take a deep breath before 7 am on a clear morning',
  'I felt the cold air fill my lungs.',
  'Antes de a floresta acordar','Respira fundo antes das 7 h numa manhã de céu limpo',
  'Senti o ar frio encher-me os pulmões.'
 ],
 linen:[
  'Washing day','Hang out the washing and watch the clouds on a sunny afternoon',
  'I followed the clouds until the washing was dry.',
  'Dia de lavar a roupa','Numa tarde de sol, estende a roupa e observa as nuvens',
  'Segui as nuvens com os olhos até a roupa secar.'
 ],
 shade:[
  'An afternoon in the shade','Build a sunshade and rest in a chair on a sunny afternoon',
  'Little by little, the edge of the shade crept across the ground.',
  'Uma tarde à sombra','Faz uma proteção solar e descansa numa cadeira numa tarde de sol',
  'A linha entre o sol e a sombra foi mudando de lugar.'
 ],
 dusk:[
  'A toast after the hike','Toast the sunset within 3 hours of returning from a long walk',
  'The setting sun lit up the trail I’d walked.',
  'Um brinde à caminhada','Brinda ao pôr do sol nas 3 horas após voltares de uma caminhada longa',
  'O sol poente tingiu o caminho que percorri.'
 ],
 silhouette:[
  'A sketch at dusk','Sketch on a clear evening',
  'The sky changed colour as I drew it.',
  'Esboço ao entardecer','Desenha ao entardecer com o céu limpo',
  'O céu mudava de cor enquanto o desenhava.'
 ],
 night:[
  'Waiting for the stars','Face a chair towards the fire and stargaze on a clear night',
  'Each time a log cracked, I looked up at the sky.',
  'À espera das estrelas','Vira uma cadeira para a fogueira e vê as estrelas numa noite limpa',
  'A cada estalido da lenha, levantava os olhos para o céu.'
 ],
 midnight:[
  'Around midnight','Stargaze by the fire between midnight and 3 am',
  'I kept the fire going and watched one day slip into the next.',
  'Pela meia-noite','Vê as estrelas à fogueira entre a meia-noite e as 3 h',
  'Mantive o lume aceso e vi um dia dar lugar ao outro.'
 ],
 nightDesk:[
  'A late-night sketch','Make string lights and sketch at night',
  'By the light of the little bulbs, I traced the day’s scenery once more.',
  'Desenho pela noite dentro','Faz luzes decorativas e desenha à noite',
  'À luz das lâmpadas, voltei a traçar a paisagem de hoje.'
 ],
 rain:[
  'Rain on the tarp','Listen to the rain from a chair under the tarp',
  'I’m glad I made this chair. I’ll stay here a little longer.',
  'Chuva no toldo','Ouve a chuva numa cadeira debaixo do toldo',
  'Ainda bem que fiz esta cadeira. Vou ficar aqui mais um pouco.'
 ],
 storm:[
  'A cottage in the storm','Build a cottage and listen to the rain during a storm',
  'A storm raging outside, and such peace under this roof.',
  'Um chalé na tempestade','Constrói um chalé e ouve a chuva durante uma tempestade',
  'Lá fora, um temporal. Debaixo deste telhado, tanto sossego.'
 ],
 raindraw:[
  'Lines of rain','Sketch on a rainy evening',
  'Rain blurred the view. I stopped mid-stroke.',
  'Traços de chuva','Desenha num entardecer de chuva',
  'A chuva esbateu a paisagem. A minha mão parou a meio de um traço.'
 ],
 drip:[
  'The scent of wet earth','Take a deep breath in the first period after the rain stops',
  'The smell of damp earth and leaves lingered in the air.',
  'Cheiro a terra molhada','Respira fundo no primeiro período depois de a chuva parar',
  'Ficou no ar o cheiro da terra e das folhas molhadas.'
 ],
 puddle:[
  'A break in the rain','Watch the clouds in the first period after the rain stops',
  'The clouds that brought the rain were drifting away.',
  'Uma aberta','Observa as nuvens no primeiro período depois de a chuva parar',
  'As nuvens que tinham trazido a chuva foram-se afastando.'
 ],
 windbreak:[
  'Behind the windbreak','Build a windbreak and warm your hands by the fire in strong winds',
  'A single wall changed the way the flames danced.',
  'Atrás do guarda-vento','Faz um guarda-vento e aquece as mãos ao lume num dia de vento forte',
  'Bastou uma parede para mudar a dança das chamas.'
 ],
 snowquiet:[
  'The hush of snow','Listen to nature as snow falls in Finland',
  'When it snows, the faraway sounds are the first to fade.',
  'O silêncio da neve','Ouve a natureza enquanto neva na Finlândia',
  'Quando neva, os sons mais distantes são os primeiros a desaparecer.'
 ],
 coldhands:[
  'Warm fingertips','Warm your hands by the fire at 5°C or below',
  'My stiff fingers loosened one by one.',
  'Calor nas pontas dos dedos','Aquece as mãos ao lume a 5 °C ou menos',
  'Os dedos presos pelo frio foram-se soltando, um a um.'
 ],
 hotwind:[
  'Waiting for a breeze','Rest in a hammock in the afternoon at 27°C or above',
  'Just as I’d forgotten about it, a faint breeze stirred.',
  'À espera da brisa','Descansa na rede à tarde com 27 °C ou mais',
  'Quando já nem pensava nisso, soprou uma brisa leve.'
 ],
 overcast:[
  'Cloud shapes','Watch the clouds on an overcast day',
  'That cloud I was watching has already changed shape.',
  'Formas nas nuvens','Observa as nuvens num dia nublado',
  'A nuvem que eu estava a ver já mudou de forma.'
 ],
 stream:[
  'Shirakami stream','In Japan, camp within 100 m of a river and listen to the forest on a clear day',
  'Beyond the rustle of leaves, the steady murmur of water.',
  'O ribeiro de Shirakami','No Japão, acampa até 100 m do rio e ouve a floresta num dia de céu limpo',
  'Por trás do farfalhar das folhas, o murmúrio constante da água.'
 ],
 beach:[
  'Morning by the sea','Listen to the waves on a clear morning in Australia',
  'With each receding wave, my shoulders relaxed a little more.',
  'Manhã à beira-mar','Ouve as ondas numa manhã de céu limpo na Austrália',
  'A cada onda que recuava, os meus ombros relaxavam um pouco mais.'
 ],
 polar:[
  'A blue northern morning','Sketch in Finland in the morning',
  'So many shades of blue in the white of the snow.',
  'O azul das manhãs do norte','Desenha de manhã na Finlândia',
  'Tantos tons de azul no branco da neve.'
 ],
 rainforest:[
  'Rainforest nights','Listen to nature on a clear night in the Amazon',
  'The darker it grew, the closer the forest felt.',
  'Noite na floresta tropical','Ouve a natureza numa noite de céu limpo na Amazónia',
  'Quanto mais escurecia, mais perto sentia a floresta.'
 ],
 cave:[
  'The mouth of the cave','Camp in a cave and sketch the view outside',
  'The mouth of the cave framed the landscape.',
  'À entrada da gruta','Acampa numa gruta e desenha a paisagem lá fora',
  'A entrada da gruta serviu de moldura à paisagem.'
 ],
 loft:[
  'Camp on the rock','Set a ladder against the boulder and watch the clouds',
  'Today I have a spot of my own up on the rock, too.',
  'Acampamento no rochedo','Encosta uma escada ao rochedo e observa as nuvens',
  'Hoje também tenho um cantinho meu no alto do rochedo.'
 ],
 pond:[
  'By the pond','Toast the sunset at a camp within 100 m of a pond',
  'Sip by sip, I drank in the light on the water.',
  'À beira da lagoa','Brinda ao pôr do sol numa base até 100 m da lagoa',
  'Gole a gole, bebi a luz que brilhava na água.'
 ],
 second:[
  'Another morning','Drink morning herbal tea at an outpost',
  'The same tea, a different view to wake up to.',
  'Outra manhã','Toma um chá de ervas de manhã numa base secundária',
  'O chá é o mesmo, mas a vista ao acordar é outra.'
 ],
 landing:[
  'Distant lights','Stargaze at an outpost on a clear night',
  'Somewhere under this same sky is my usual camp.',
  'Luzes ao longe','Vê as estrelas numa base secundária numa noite limpa',
  'A minha base de sempre fica algures debaixo deste mesmo céu.'
 ],
 waterwheel:[
  'Water at my door','Drink morning herbal tea while a waterwheel or windmill supplies water',
  'I remembered how hard it was to bring water all this way.',
  'Água à porta','De manhã, bebe chá de ervas com a roda de água ou o moinho de vento a bombear água',
  'Lembrei-me do trabalho que deu trazer água até aqui.'
 ],
 radio:[
  'The best seat in the shade','Listen to the radio in a hammock',
  'I swayed in the hammock, listening closely to the radio.',
  'O melhor lugar à sombra','Ouve rádio na rede',
  'Ao embalo da rede, apurei o ouvido para escutar a rádio.'
 ],
 twine:[
  'An afternoon weaving vines','Rest in a handmade hammock in the afternoon',
  'The vines I spent so long looking for are holding me up now.',
  'Uma tarde a entrançar hera','Descansa à tarde numa rede feita à mão',
  'A hera que tanto procurei serve agora de apoio às minhas costas.'
 ],
 sauna:[
  'A sauna in the woods','Enjoy a sauna, a cold plunge and a rest outdoors, in that order',
  'I lit the fire and fetched the water. In the end, all I needed was the breeze.',
  'Sauna na floresta','Faz sauna, toma um banho frio e descansa ao ar livre, por esta ordem',
  'Acendi o lume e fui buscar água. No fim, bastou a brisa.'
 ],
 bath:[
  'A bath under the stars','Soak in the cast-iron bath on a clear night',
  'Each time the steam parted, I caught a glimpse of the night sky.',
  'Banho sob as estrelas','Toma um banho na banheira a lenha numa noite de céu limpo',
  'De cada vez que o vapor se dissipava, via um pedaço de céu.'
 ],
 steam:[
  'Through the steam','Soak in the cast-iron bath at 5°C or below',
  'Only my face felt cold, and that was the best part.',
  'Por entre o vapor','Toma um banho na banheira a lenha a 5 °C ou menos',
  'Só tinha frio na cara, e era isso que sabia tão bem.'
 ],
 cool:[
  'A summer splash','Take a cold plunge at 25°C or above',
  'I felt the summer heat leave me, starting at my toes.',
  'Salpicos de verão','Toma um banho frio a 25 °C ou mais',
  'O calor do verão foi-se embora, a começar pelos dedos dos pés.'
 ],
 home:[
  'A place I built','Build a cottage and rest in a chair at night',
  'I still remember how that last plank felt as it slid into place.',
  'Um lugar feito por mim','Constrói um chalé e descansa numa cadeira à noite',
  'Ainda me lembro da sensação de encaixar a última tábua.'
 ],
 garden:[
  'A view of the garden','Start a vegetable garden and rest in a chair in the morning',
  'Now I know where to look first thing in the morning.',
  'Com vista para a horta','Faz uma horta e descansa numa cadeira de manhã',
  'Agora tenho um lugar para onde me apetece olhar mal acordo.'
 ],
 workshop:[
  'Away from the workbench','Place a workbench and stretch after 90 minutes of work',
  'I unclenched my hands. A good day’s work.',
  'Longe da bancada','Coloca uma bancada e faz alongamentos após 90 minutos de trabalho',
  'Abri as mãos que tinha cerradas. Hoje trabalhei bem.'
 ],
 ember:[
  'Ember glow','Warm your hands when only embers remain',
  'The flames were gone, but the logs were still red inside.',
  'O vermelho das brasas','Aquece as mãos quando só restarem brasas',
  'As chamas apagaram-se, mas a lenha ainda estava em brasa por dentro.'
 ],
 legs:[
  'The miles in my legs','Stretch within 3 hours of returning from a long walk',
  'When I stretched my legs, it finally sank in that I was home.',
  'O caminho nas pernas','Faz alongamentos nas 3 horas após voltares de uma caminhada longa',
  'Ao esticar as pernas, senti que tinha mesmo chegado a casa.'
 ],
 trailSnack:[
  'One last bite','Eat your last piece of wild fruit within 3 hours of a long walk',
  'I chewed that last little bite longer than usual.',
  'O último fruto','Come o último fruto silvestre nas 3 horas após uma caminhada longa',
  'Mastiguei o último fruto mais devagar do que de costume.'
 ],
 bench:[
  'Time to stop','Rest in a chair after 90 minutes of work',
  'The forest will still be here if I leave the rest until tomorrow.',
  'Saber parar','Descansa numa cadeira depois de 90 minutos de trabalho',
  'Se deixar o resto para amanhã, a floresta ainda cá estará.'
 ],
 breath:[
  'Room to breathe','Take a deep breath when contentment is 40 or lower',
  'As I breathed out, the urge to hurry went with it.',
  'Tempo para respirar','Respira fundo com a satisfação a 40 ou menos',
  'Ao soltar o ar, deixei ir também a pressa.'
 ],
 firstCatch:[
  'An angler’s evening','Catch a fish in the evening and toast the sunset that same evening',
  'I kept reliving the moment the fish took the bait.',
  'Entardecer de pesca','Pesca um peixe ao entardecer e brinda ao pôr do sol nesse mesmo período',
  'Voltei vezes sem conta ao instante em que o peixe mordeu o isco.'
 ],
 fish:[
  'From river to fire','Make a special meal with fish in the same period you caught it',
  'A moment ago that fish was in the water. Now it’s on my plate.',
  'Do rio para o lume','Prepara uma refeição especial de peixe no período em que o pescaste',
  'Ainda há pouco este peixe estava na água. Agora está no meu prato.'
 ],
 crop:[
  'A taste of my garden','Make a special meal with vegetables from your garden',
  'I’ve been waiting for this bite since the day I tilled the soil.',
  'O sabor da minha horta','Prepara uma refeição especial com legumes da tua horta',
  'Desde o dia em que lavrei a terra que esperava por esta garfada.'
 ],
 soup:[
  'Steam on a cold day','Make hot soup as a special meal at 10°C or below',
  'The steam warmed the tip of my nose. I could finally see the appeal of winter.',
  'Vapor num dia frio','Prepara uma sopa quente como refeição especial a 10 °C ou menos',
  'O vapor aqueceu-me a ponta do nariz. Afinal, até gosto do inverno.'
 ],
 feast:[
  'A mountain feast','Make a special meal with at least 3 different ingredients',
  'Gathered one by one, they came together in a single flavour.',
  'Um banquete na serra','Prepara uma refeição especial com pelo menos 3 ingredientes diferentes',
  'Juntei os ingredientes um a um e, no fim, eram um só sabor.'
 ],
 meal:[
  'A special meal','Select “A special meal” in the cooking menu',
  'Taking my time made the first bite all the sweeter.',
  'Uma refeição especial','Escolhe «Uma refeição especial» no menu de cozinha',
  'Depois de tanto tempo a preparar o prato, a primeira garfada soube ainda melhor.'
 ]
}
