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
