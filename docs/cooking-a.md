# YAEI の調理工程 0〜34

`kitchen-a.js` の各 ID は `Game.recipes` の添字と一致する。分数は下ごしらえから盛りつけまでのゲーム内の目安。食べる時間は含まない。下ゆで後の冷却や漬け込みなどの待ち時間は短縮した。実際に必要な加熱やあく抜きの時間を示すものではない。

料理ごとに資料から取り入れた手つきと、ゲームの材料に合わせた変更点をまとめた。塩、砂糖、油、しょうゆ、みそ、だしは調味料として扱う。木の実、魚、肉などの共通素材には料理に向く種類を想定した。野外で採った動植物の可食性を判断する用途には使えない。

- 魚をおろす 5、9、18 は [調理師養成施設調理技術コンクール実施要領の「魚の三枚おろし」](https://www.jatcc.or.jp/upload_files/0722_jisshi_yoryo_40.pdf#page=8)を参照。血合いを流す工程と、身を中骨から外す工程を分けた。
- 肉を使う 4、6、7、14、33 は [厚生労働省のジビエの加熱に関する注意](https://www.mhlw.go.jp/stf/houdou_kouhou/kouhou_shuppan/magazine/202411_007.html)を踏まえ、焼き色をつけた後も中心まで加熱するか、時間をかけて煮る構成にした。

| ID | 料理 | 分 | 手順とゲーム内の工夫 | 参考資料 |
|---:|---|---:|---|---|
| 0 | 木の実のサラダ | 6 | 木の実を粗く砕くと、やわらかい香草に歯応えが加わる。葉の水を切り、食べる直前に和える。 | [サラダクラブ・ラペ風サラダ](https://saladclub.jp/recipe/green-and-yellow-vegetables-rape-style-salad.html)、[カリフォルニアくるみ協会](https://www.californiakurumi.jp/health/component/) |
| 1 | 焼きいも | 46 | 湿らせたいもを包んで熾火の端に置く。途中で向きを変え、串で芯の硬さを見る。 | [Hondaキャンプ・焼き芋の比較](https://www.honda.co.jp/outdoor/report/report201612.html) |
| 2 | 魚の塩焼き | 34 | 腹を開いてえらとわたを取り、串を打って塩を振る。焼いた串をひねって抜くところまで取り入れた。 | [農林水産省・宮城県のいわなの塩焼き](https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/iwanano_shioyaki_miyagi.html) |
| 3 | きのこスープ | 18 | 石づきを取ってほぐし、炒めて香りを出す。煮汁に旨みを移し、香草は仕上げに使う。 | [ホクト・きのこのスープ](https://www.hokto-kinoko.co.jp/kinokorecipe/recipedetail/?id=679)、[JA全農長野・きのこのベーシックスープ](https://www.nn.zennoh.or.jp/recipe/2019/12/post-271.php) |
| 4 | 肉の串焼き | 23 | 赤身と脂の入り方を見ながら切る。火が届きにくい手元に小さめの肉を刺し、串を回して焼く。 | [UNAU MAGAZINE・豚串の切り方と打ち方](https://www.worldhouse.koori.jp/unau/category/detail/?id=439) |
| 5 | 魚といものスープ | 32 | 半月切りのいもから煮始め、煮立ってから魚を加えてあくを取る。塩鮭を手持ちの魚に置き換えた。 | [オレンジページ・塩鮭とじゃがいものスープ煮](https://www.orangepage.net/recipes/121605) |
| 6 | 山の幸のシチュー | 78 | 肉を湯通ししてあくを洗い、厚切りのいもと重ねる。玉ねぎの代わりにきのこを使い、いもが煮崩れるまで煮る。 | [ハウス食品・アイリッシュシチュー](https://housefoods.jp/recipe/rcp_00003272.html) |
| 7 | ハーブ焼き | 42 | 肉に切り込みを作って香草を詰め、残りの葉を表面にすり込む。厚手の鍋で焼き色をつけた後、ふたをして中心まで火を入れる。 | [きょうの料理・有元葉子さんの豚肉のハーブ焼き](https://www.kyounoryouri.jp/recipe/5381_%E8%B1%9A%E8%82%89%E3%81%AE%E3%83%8F%E3%83%BC%E3%83%96%E7%84%BC%E3%81%8D.html) |
| 8 | 木の実のいも団子 | 33 | ゆでたいもを熱いうちにつぶして団子にする。北海道のいももちのたれに使うごまを木の実で代用した。 | [農林水産省・北海道のいももち](https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/imomochi_hokkaido.html) |
| 9 | 魚のきのこ蒸し | 29 | 切り身とほぐしたきのこを一緒に包む。鍋に浅く水を張り、ふたをして蒸す。 | [ホクト・マイタケと白身魚のホイル蒸し](https://www.hokto-kinoko.co.jp/kinokorecipe/recipedetail/?id=594) |
| 10 | 缶詰の煮込み | 21 | 煮込み向きの水煮缶を想定。角切りのいもを先に炒めてから缶の中身を汁ごと鍋に移す。 | [キッコーマン・さばとポテトの煮込み](https://www.kikkoman.co.jp/homecook/search/recipe/00051466/) |
| 11 | そのまま缶詰 | 2 | 開けてそのまま食べられる種類を想定。リングを起こして開け、器に移すだけにした。 | [日本缶詰びん詰レトルト食品協会・そのまま食べられる食品](https://www.jca-can.or.jp/useful/qa/1866) |
| 12 | 木の実ひとつかみ | 3 | すでに食べられる状態のむき実を想定し、殻の破片を除いて手に取る。 | [カリフォルニアくるみ協会・ひとつかみのくるみ](https://www.californiakurumi.jp/health/component/) |
| 13 | こごみのおひたし | 15 | 巻いた先に残る砂を落として塩ゆでし、冷水に取る。水をよく切ってから浸し地を含ませる。 | [白ごはん.com・こごみの下処理](https://www.sirogohan.com/recipe/kogomi/)、[小林食品・おひたし](https://www.kobayashi-foods.co.jp/washoku-no-umami/what-is-ohitashi) |
| 14 | タラの芽と肉の炙り焼き | 27 | はかまととげを取って塩ゆでする。薄い肉を巻き、継ぎ目を下にして焼き固める。仕上げの炙りは野営向けの演出。 | [JAグリーン近江・タラの芽](https://www.jagreenohmi.jas.or.jp/img/about/kitekana/01_miryoku_resipi/1504.pdf#page=1)、[フォトしまね・タラの芽の豚肉巻き](https://photoshimane.jp/recipe/4407/) |
| 15 | 焼きタケノコ | 74 | 穂先と皮に包丁を入れて下ゆでし、ゆで汁の中で冷ます。網焼きの途中でたれをまとわせ、もう一度火にかける。 | [ミツカン・焼きたけのこ](https://www.mizkan.co.jp/ouchirecipe/recipe/?menu_id=685) |
| 16 | 野いちごのデザート | 10 | 洗ってからへたを取り、砂糖で果汁を引き出す。小粒なので丸ごと使い、漬け時間を短くした。 | [服部学園・苺のマリネ](https://www.hattoridiner.jp/recipe/791/) |
| 17 | 桑の実と木の実の甘煮 | 24 | 桑の実を洗い、砂糖を加えて焦がさず煮る。実の一部を丸ごと残して木の実を加え、甘煮にした。 | [群馬県蚕糸技術センター・桑の実ジャム](https://www.pref.gunma.jp/page/20738.html) |
| 18 | ミズと魚の沢煮 | 38 | 根元に向けてミズの皮を引き、折って筋を除く。塩ゆでして冷やし、煮た魚の汁に戻す。魚との沢煮はゲーム独自の組み合わせ。 | [青森のうまいものたち・赤みずの下処理](https://www.umai-aomori.jp/product/detail_31.html)、[農林水産省・ミズとホヤの水物](https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/mizuto_hoyano_mizumono_aomori.html) |
| 19 | 焚き火の焼き栗 | 30 | 殻付きの栗は加熱前に渋皮まで切り目を入れる。オーブンの代わりに熾火を使い、転がしながら焼く。 | [パルシステム・オーブン焼き栗](https://daidokolog.pal-system.co.jp/recipe/12697) |
| 20 | くるみときのこの和え物 | 25 | 煮たきのこを冷まして汁気を切る。煎ったくるみをすり、みそと砂糖で和え衣を作る。 | [おいしい山菜＆きのこ図鑑・ブナシメジのクルミ和え](https://sansai-kinoko.com/shimeji-kurumiae/) |
| 21 | マツタケの炭火焼き | 14 | 石づきを薄く削り、かさをぬれ布巾で拭く。切れ目から手で裂いて炭火で焼く。 | [テレビ朝日・七輪で焼く松茸](https://www.tv-asahi.co.jp/aibamanabu2019/recipe/161023/) |
| 22 | 山ぶどうの煮詰め | 44 | 煮てつぶれた粒をこして皮と種を除き、果汁に砂糖を加えて煮詰める。食べ切りなので瓶詰めは省いた。 | [岩手県・ヤマブドウジャム](https://www.pref.iwate.jp/kenpoku/kuji_noukai/denshikan/1014870.html) |
| 23 | 自然薯の団子汁 | 31 | ひげ根を炙り、洗って皮ごとおろす。粘りを利用して丸くすくい、いったん火を止めたきのこ汁に落とす。 | [JA新潟かがやき・自然薯とろろ](https://ja-kagayaki.or.jp/recipe/4502/)、[岐阜大学医学部附属病院・山芋の落とし汁](https://www.hosp.gifu-u.ac.jp/origin/nutrition/recipes/2022/05/18/post-41.html) |
| 24 | ふきのとうといもの山煮 | 49 | ふきのとうを別ゆでし、ゆで汁を捨て、新しい水にさらす。あく抜き後に刻んでいもに合わせるのは野営用の創作。 | [農林水産省・ふきとふきのとうのあく抜き](https://www.maff.go.jp/j/syouan/seisaku/foodpoisoning/naturaltoxin/attach/pdf/pa_fuki_flier.pdf#page=1) |
| 25 | 若竹とこごみの春汁 | 82 | 下ゆでして冷ましたタケノコを薄く切り、だしで煮る。若竹汁のわかめの位置に別ゆでしたこごみを加えた。 | [ミツカン・タケノコの下処理](https://www.mizkan.co.jp/ouchirecipe/recipe/?menu_id=685)、[京都市・若竹汁](https://kyo-kenko.city.kyoto.lg.jp/recipe/42455/)、[白ごはん.com・こごみの下処理](https://www.sirogohan.com/recipe/kogomi/) |
| 26 | 野いちごと桑の実の盛り合わせ | 5 | 実を傷めないように洗って水分を取り、へたと軸を外す。二色の並べ方はゲーム用の盛りつけ。 | [服部学園・苺の下処理](https://www.hattoridiner.jp/recipe/791/)、[群馬県・桑の実の下処理](https://www.pref.gunma.jp/page/20738.html) |
| 27 | 栗とくるみの包み焼き | 52 | 栗は湯に浸して皮をむき、くるみと一緒に食べやすくする。ホイルの包みを浅い水で蒸し焼きにする方法を採用。 | [キッコーマン・栗の皮のむき方](https://www.kikkoman.co.jp/homecook/basic/vege_prepare/chestnut.html)、[クラシル投稿レシピ・栗のホイル焼き](https://www.kurashiru.com/recipe_cards/9a8b5210-d32b-4f0d-8b97-2aad166c23da) |
| 28 | 自然薯の磯辺風焼き | 22 | 粘りのあるとろろを油を引いた鍋で焼き固める。材料に海苔がないため、小判形と焼きしょうゆの香りで磯辺風に仕上げる。 | [JA新潟かがやき・自然薯とろろ](https://ja-kagayaki.or.jp/recipe/4502/)、[楽天レシピ・自然薯で磯辺焼き](https://recipe.rakuten.co.jp/recipe/1090036094/)、[楽天レシピ・山芋の和風焼き](https://recipe.rakuten.co.jp/recipe/1860003616/) |
| 29 | 小松菜ときのこのスープ | 17 | きのこを炒めてから水を加える。火の通りにくい小松菜の茎を先に煮て、最後に葉を加える。 | [ホクト投稿レシピ・きのこと小松菜のスープ](https://www.hokto-kinoko.co.jp/kinokorecipe/user_recipedetail/?id=6507)、[味の素・小松菜のみそ汁](https://park.ajinomoto.co.jp/recipe/card/801184/print/) |
| 30 | ラディッシュの香草あえ | 9 | 赤い縁が残る薄切りにし、軸を外した香草と和える。ディルのマリネを手元の香草と調味料で簡略化。 | [おうちごはん・ラディッシュのディルマリネ](https://ouchi-gohan.jp/3223/) |
| 31 | 朝摘みレタスのサラダ | 7 | 葉を洗って手でちぎり、水気をしっかり切る。木の実の歯応えを残すため、和えた葉に後からのせる。 | [キユーピー・レタスの扱い方](https://www.kewpie.co.jp/recipes/basicsalad/salad06/)、[サラダクラブ・ナッツの仕上げ](https://saladclub.jp/recipe/green-and-yellow-vegetables-rape-style-salad.html) |
| 32 | ミニトマトの串焼き | 12 | へたを取って水気を拭き、粒のまま串に刺して焼く。皮の焦げ具合を見て塩と油で仕上げる。 | [長崎県・ミニトマトの下処理](https://www.pref.nagasaki.jp/tisan/recipe/use/detail.php?id=63)、[クックパッド投稿・ミニトマトの串焼き](https://cookpad.com/jp/recipes/17645581) |
| 33 | にんじんと肉の煮込み | 71 | 角切り肉のあくを取り、柔らかくして取り出す。同じ煮汁で乱切りのにんじんを煮てから肉を戻し、味を含ませる。 | [日本食肉消費総合センター・牛肉と根野菜の煮込み](https://www.jmi.or.jp/recipe/recipe_detail.php?id=165) |
| 34 | ゆで枝豆 | 11 | さやの付け根を切り、産毛を塩もみで取る。塩を洗い落とさずにゆで、ざるに上げて広げる。 | [白ごはん.com・枝豆のゆで方](https://www.sirogohan.com/recipe/edamame/) |
