import StoreKit
import UIKit
import WebKit

@MainActor
final class NativeActions: NSObject, WKScriptMessageHandlerWithReply {
    weak var presenter: UIViewController?

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage) async -> (Any?, String?) {
        guard message.frameInfo.isMainFrame, let url = message.webView?.url,
              GameResources.isGame(url), url.path == GameResources.entry.path,
              let body = message.body as? [String: String], let action = body["action"],
              let presenter, presenter.viewIfLoaded?.window != nil, presenter.presentedViewController == nil
        else { return (nil, "操作を開始できません。") }

        if action.hasPrefix("support") { return await SupportStore.handle(action, body) }

        let text = body["text"] ?? ""
        guard text.utf8.count <= 32_768 else { return (nil, "共有文が長すぎます。") }
        if action == "copy", !text.isEmpty {
            UIPasteboard.general.string = text
            return (true, nil)
        }
        guard action == "share" else { return (nil, "未対応の操作です。") }

        var items: [Any] = []
        if !text.isEmpty { items.append(text) }
        if let raw = body["url"] {
            guard raw.utf8.count <= 8300, let link = URL(string: raw),
                  link.scheme == "https", link.user == nil, link.password == nil,
                  link.host == "yaei-wild-camp-922.web.app" else {
                return (nil, "招待リンクを確認してください。")
            }
            items.append(link)
        }
        if let encoded = body["image"] {
            guard encoded.utf8.count <= 24_000_000, let data = Data(base64Encoded: encoded),
                  let image = UIImage(data: data) else { return (nil, "画像を読み込めませんでした。") }
            items.append(image)
        }
        guard !items.isEmpty else { return (nil, "共有する内容がありません。") }

        let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
        if let popover = sheet.popoverPresentationController {
            popover.sourceView = presenter.view
            popover.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1)
            popover.permittedArrowDirections = []
        }
        let completed: Bool = await withCheckedContinuation { continuation in
            sheet.completionWithItemsHandler = { _, completed, _, _ in
                continuation.resume(returning: completed)
            }
            presenter.present(sheet, animated: true)
        }
        return (completed, nil)
    }
}

// 開発を応援する: one consumable in-app purchase that sends one find as thanks.
// A purchase stays unfinished until the page has saved the thanks and asks to
// finish it, so nothing is lost if the app closes in between.
@MainActor
enum SupportStore {
    static let productID = "jp.motsu922.yaei.support500"
    private static var buying = false

    static func handle(_ action: String, _ body: [String: String]) async -> (Any?, String?) {
        switch action {
        case "supportInfo":
            guard let product = await load() else { return (nil, "応援の商品を読み込めませんでした。") }
            return (["price": product.displayPrice], nil)
        case "supportBuy":
            guard !buying else { return (false, nil) }
            buying = true
            defer { buying = false }
            guard let product = await load() else { return (nil, "応援の商品を読み込めませんでした。") }
            do {
                switch try await product.purchase() {
                case .success(.verified(let transaction)):
                    guard transaction.productID == productID, transaction.revocationDate == nil else {
                        return (nil, "購入を確認できませんでした。")
                    }
                    return (["id": String(transaction.id)], nil)
                case .success(.unverified):
                    return (nil, "購入を確認できませんでした。")
                case .pending:
                    return (["pending": "1"], nil)
                case .userCancelled:
                    return (false, nil)
                @unknown default:
                    return (false, nil)
                }
            } catch {
                return (nil, "購入できませんでした。")
            }
        case "supportUnfinished":
            var ids: [String] = []
            for await result in Transaction.unfinished {
                guard case .verified(let transaction) = result, transaction.productID == productID else { continue }
                if transaction.revocationDate == nil {
                    ids.append(String(transaction.id))
                } else {
                    await transaction.finish()
                }
            }
            return (ids, nil)
        case "supportFinish":
            guard let raw = body["id"], let id = UInt64(raw) else { return (nil, "購入を確認できませんでした。") }
            for await result in Transaction.unfinished {
                if case .verified(let transaction) = result, transaction.id == id, transaction.productID == productID {
                    await transaction.finish()
                    return (true, nil)
                }
            }
            return (false, nil)
        default:
            return (nil, "未対応の操作です。")
        }
    }

    private static func load() async -> Product? {
        // The storefront can change while the game stays open.
        try? await Product.products(for: [productID]).first { $0.id == productID && $0.type == .consumable }
    }
}
