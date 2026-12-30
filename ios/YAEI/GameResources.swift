import Foundation
import WebKit

/// A stable local origin for WebGL textures, fetch(), localStorage and IndexedDB.
/// The app only serves its bundled Game folder. It opens no network listener.
final class GameResources: NSObject, WKURLSchemeHandler {
    static let scheme = "yaei-local"
    static let entry = URL(string: "yaei-local://localhost/index.html")!
    private static let types = [
        "html": "text/html; charset=utf-8",
        "css": "text/css; charset=utf-8",
        "js": "text/javascript; charset=utf-8",
        "ttf": "font/ttf", "jpg": "image/jpeg", "png": "image/png", "webp": "image/webp",
        "wav": "audio/wav", "mp3": "audio/mpeg", "txt": "text/plain; charset=utf-8"
    ]

    static func isGame(_ url: URL) -> Bool {
        url.scheme == scheme && url.host == entry.host && url.port == nil
            && url.user == nil && url.password == nil
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let request = task.request
        guard let url = request.url, Self.isGame(url),
              request.httpMethod == "GET" || request.httpMethod == "HEAD",
              let root = Bundle.main.resourceURL?.appendingPathComponent("Game", isDirectory: true),
              let type = Self.types[url.pathExtension.lowercased()] else {
            task.didFailWithError(URLError(.unsupportedURL))
            return
        }

        // Game files live at the root or one level below it, in assets/.
        let file = url.path
        guard file.range(of: #"\A/(assets/)?[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\z"#, options: .regularExpression) != nil,
              let data = try? Data(contentsOf: root.appendingPathComponent(String(file.dropFirst())), options: .mappedIfSafe)
        else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }

        var headers = ["Content-Type": type, "Accept-Ranges": "bytes",
                       "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store"]
        var status = 200
        var range = 0..<data.count
        if let value = request.value(forHTTPHeaderField: "Range") {
            if let selection = Self.byteRange(value, length: data.count) {
                range = selection
                status = 206
                headers["Content-Range"] = "bytes \(range.lowerBound)-\(range.upperBound - 1)/\(data.count)"
            } else {
                range = 0..<0
                status = 416
                headers["Content-Range"] = "bytes */\(data.count)"
            }
        }
        headers["Content-Length"] = String(range.count)
        guard let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers) else {
            task.didFailWithError(URLError(.badServerResponse))
            return
        }
        task.didReceive(response)
        if request.httpMethod != "HEAD" && !range.isEmpty {
            task.didReceive(status == 200 ? data : data.subdata(in: range))
        }
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
        // Mapped bundle reads complete synchronously. No work outlives start.
    }

    // WebKit's media player probes the beginning and end of looped WAV files.
    private static func byteRange(_ header: String, length: Int) -> Range<Int>? {
        guard header.hasPrefix("bytes="), length > 0 else { return nil }
        let pair = header.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false)
        guard pair.count == 2 else { return nil }
        if pair[0].isEmpty {
            guard let size = Int(pair[1]), size > 0 else { return nil }
            return max(0, length - size)..<length
        }
        guard let start = Int(pair[0]), start >= 0, start < length else { return nil }
        if pair[1].isEmpty { return start..<length }
        guard let end = Int(pair[1]), end >= start else { return nil }
        return start..<(min(end, length - 1) + 1)
    }
}
