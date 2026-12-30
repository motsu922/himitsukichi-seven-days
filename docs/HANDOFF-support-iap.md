# 引き継ぎ：iPhoneアプリの「開発を応援する」（アプリ内課金）

最終更新: 2026-12-30。ブランチ `support-iap`（main には未マージ。TestFlight ビルドもまだ）。

## 方針
- **Web版**（https://yaei-wild-camp-922.web.app/）は Stripe の決済リンクで 1回500円。公開済み（main）。
- **iPhoneアプリ版**は App Store のアプリ内課金（消耗型）で同じ「応援」を売る。App Review Guideline 3.1.1 に合わせ、アプリ内には Stripe のリンク・お礼コード・特商法リンクを出さない。
- お礼はどちらも同じ：まだ見つけていない発見品から1つ（等確率、全82種そろっていれば全82種から）。

## App Store Connect に登録する商品（有輝さんの作業）
| 項目 | 値 |
| --- | --- |
| 種類 | 消耗型（Consumable） |
| 製品ID | `jp.motsu922.yaei.support500` |
| 参照名 | YAEI 応援 |
| 価格 | 500円 |
| 表示名 | 開発を応援する |
| 説明 | お礼にゲーム内の発見品を1つお届けします |

製品IDを変える場合は `ios/YAEI/NativeActions.swift` の `SupportStore.productID` も合わせる。

## このブランチの変更
- `ios/YAEI/NativeActions.swift`：`import StoreKit` と `SupportStore`（StoreKit 2）を追加。既存のメッセージハンドラ `yaei` に、`support` で始まる action を振り分ける。
  - `supportInfo` → `{price: displayPrice}`
  - `supportBuy` → 成功時 `{id: "<transaction.id>"}`、承認待ち（Ask to Buy）`{pending: "1"}`、キャンセル `false`。**ここでは finish しない。**
  - `supportUnfinished` → 未完了の検証済みトランザクションIDの配列（返金済みは finish して除外）
  - `supportFinish` `{id}` → そのトランザクションを finish
- `ios/YAEI/NativeActions.js`：`window.YaeiStore`（`info / buy / unfinished / finish`）を公開。
- `support.js`：
  - アプリ内（`location.protocol === 'yaei-local:'` かつ `YaeiStore` あり）では `openApp()` の画面を出す。価格は StoreKit の表示価格、取れないときはボタンが「準備中です」で押せない（ASC 未登録でも安全）。
  - 購入成功 → `claim(id)` が `fromApp(id)` で `ios:<id>` としてお礼を1回分記録（同じIDは二重に数えない）→ 保存できたら `finish`。
  - 起動時 `init()` → `reconcile()` が未完了分を拾ってお礼にする（承認待ちの後で承認された分、途中でアプリが落ちた分）。
  - `Support.visible()` はアプリ内でも `YaeiStore` があれば true（タイトルとプレイ中の小さなハート、☰メニューに出る）。

お礼を実際に届ける処理（`Support.deliver` / `settle` / `thank`、`ui.js` の `supportArrived`）は Web版と共通。

## 確認方法
- Web/共通ロジック：`node dev/support.cjs`
- iPhone のビルドと起動：GitHub Actions の「iPhone simulator」（`.github/workflows/ios.yml`）を `support-iap` で手動実行。2026-12-30 の実行でビルド・起動とも成功。
- 購入の動作確認は、ASC に商品登録後、Sandbox テスター（または Xcode の StoreKit Configuration）で：購入 → お礼が届く → もう一度起動しても二重に届かない → Ask to Buy の承認後に次回起動で届く。
- TestFlight：`.github/workflows/testflight.yml`（手動。verify / upload / store）。**有輝さんのOKが出るまで upload / store は実行しない。**

## 残り
1. 有輝さん：ASC で上の商品を登録（有料アプリ契約が必要）。
2. Sandbox で購入を確認。
3. 有輝さんのOK後：`support-iap` を main にマージし、TestFlight へ。審査ではアプリ内課金の商品もバイナリと一緒に提出する。

## 注意
- 鍵・トークン・秘密の値はこのファイルにもリポジトリにも書かない。
- Web版の Stripe の戻り先URLに含まれる合言葉は公開しない（ソースにはハッシュのみ）。
- main への push は GitHub Actions で Firebase Hosting に自動反映される（`firebase-hosting.yml`）。
