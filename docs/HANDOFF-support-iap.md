# 引き継ぎ：iPhoneアプリの「開発を応援する」（アプリ内課金）

2026-12-30 更新。商品は App Store Connect に登録済みです。審査の準備と審査提出は別の操作です。

## 方針
- **Web版**（https://yaei-wild-camp-922.web.app/）は Stripe の決済リンクで 1回500円。公開済み（main）。
- **iPhoneアプリ版**は App Store のアプリ内課金（消耗型）で同じ「応援」を売る。App Review Guideline 3.1.1 に合わせ、アプリ内には Stripe のリンク・お礼コード・特商法リンクを出さない。
- お礼はどちらも同じ：まだ見つけていない発見品から1つ（等確率、全82種そろっていれば全82種から）。

## App Store Connect の登録内容
| 項目 | 値 |
| --- | --- |
| 種類 | 消耗型（Consumable） |
| 製品ID | `jp.motsu922.yaei.support500` |
| 参照名 | YAEI 応援 |
| 価格 | 500円 |
| 表示名 | 開発を応援する |
| 説明 | お礼にゲーム内の発見品を1つお届けします |

日本を基準に価格を設定し、ほかの地域には Apple の換算を使用します。米国英語の表示名は Support the Developer です。年齢制限指定ではルートボックスを「はい」と回答します。

製品IDは `ios/YAEI/NativeActions.swift` の `SupportStore.productID`、StoreKit のテスト用商品、App Store Connect で一致させます。

## このブランチの変更
- `ios/YAEI/NativeActions.swift`：`import StoreKit` と `SupportStore`（StoreKit 2）を追加。既存のメッセージハンドラ `yaei` に、`support` で始まる action を振り分ける。
  - `supportInfo` → `{price: displayPrice}`
  - `supportBuy` → 成功時 `{id: "<transaction.id>"}`、承認待ち（Ask to Buy）`{pending: "1"}`、キャンセル `false`。**ここでは finish しない。**
  - `supportUnfinished` → 未完了の検証済みトランザクションIDの配列（返金済みは finish して除外）
  - `supportFinish` `{id}` → そのトランザクションを finish
- `ios/YAEI/NativeActions.js`：`window.YaeiStore`（`info / buy / unfinished / finish`）を公開。
- `support.js`：
  - アプリ内（`location.protocol === 'yaei-local:'` かつ `YaeiStore` あり）では `openApp()` の画面を出す。価格は StoreKit から取得し、取得できないときは購入を無効にして再読み込みを表示します。購入前に対象の品と各品の抽選確率を表示します。
  - 購入成功 → `claim(id)` が `fromApp(id)` で `ios:<id>` としてお礼を1回分記録（同じIDは二重に数えない）→ 保存できたら `finish`。
  - 起動時、復帰時、`Transaction.updates` で検証済みの更新が届いたときに `reconcile()` で未完了の購入を確認します。
  - `Support.visible()` はアプリ内でも `YaeiStore` があれば true（タイトルとプレイ中の小さなハート、☰メニューに出る）。

受け取り待ちの記録を端末に保存できた段階で StoreKit に完了を伝えます。キャンプが有効なら `Support.deliverAndSave` が現物と受け取り位置を一緒に保存します。保存できない場合は変更を戻し、次回に再試行します。取引 ID はクラウドセーブに送りません。

## 確認方法
- `node dev/support.cjs` で Web 版、全82種、保存中断を検証します。
- `node dev/support-ios.cjs` で JavaScript と iOS の連携を検証します。決済の応答はテスト用です。
- GitHub Actions の「YAEI StoreKit simulator」はテスト専用ホストで `SupportStore` の購入、再購入、未完了取引、保護者の承認を検証します。商品設定はテスト用で、本体には含めません。
- 「iPhone simulator」は Release 構成で起動し、最初のゲーム画面を保存します。
- TestFlight ではハートを開き、現地価格、抽選一覧、キャンセル、購入後の付与、再起動後の重複防止を実機でも確認します。

## 配布
- TestFlight のワークフローは main から手動で実行します。`verify` は署名なし、`upload` は内部テスト専用、`store` は審査に使用できるビルドです。配布操作にはオーナーの承認が必要です。
- 初回の消耗型商品は対応ビルドを指定したアプリと同じ提出物の下書きに追加します。承認後のリリースは手動です。審査提出や一般公開はそれぞれ別途承認を得てから行います。

## 注意
- 鍵・トークン・秘密の値はこのファイルにもリポジトリにも書かない。
- Web版の Stripe の戻り先URLに含まれる合言葉は公開しない（ソースにはハッシュのみ）。
- main への push は GitHub Actions で Firebase Hosting に自動反映される（`firebase-hosting.yml`）。
