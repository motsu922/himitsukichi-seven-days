# YAEI 作業メモ（エージェント向け）

- 静的Webゲーム（ルートの HTML/JS/CSS）。配信は Firebase Hosting（`dev/hosting.cjs` が `hosting-dist/` を作る）。main への push で GitHub Actions が自動反映する。
- iPhone アプリは `ios/`（WKWebView でゲームを同梱）。ビルド確認は Actions の「iPhone simulator」、TestFlight は「testflight.yml」（手動、オーナーのOKが必要）。
- テストは `dev/*.cjs`（多くは Playwright を使う）。
- 進行中の引き継ぎ：`docs/HANDOFF-support-iap.md`（iPhone版の「開発を応援する」アプリ内課金）。
- 鍵・秘密の値はリポジトリに書かない。
