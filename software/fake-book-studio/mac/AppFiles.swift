import WebKit

/// Serves the page from inside the app, and nothing else on the computer.
final class AppFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "fake-book"
    static let page = URL(string: "fake-book://app/lessons/music/theory/fake-book.html")!
    static let site = "https://mrscandrett.fun"
    /// What the page asked for and didn't get. The self-test expects none.
    private(set) static var missing: [String] = []
    private static let types = ["html": "text/html", "css": "text/css", "js": "text/javascript", "mjs": "text/javascript", "json": "application/json",
                                "svg": "image/svg+xml", "png": "image/png", "webp": "image/webp", "woff": "font/woff", "woff2": "font/woff2",
                                "ttf": "font/ttf", "otf": "font/otf", "mp3": "audio/mpeg", "m4a": "audio/mp4", "wav": "audio/wav", "wasm": "application/wasm"]
    private static let text: Set = ["html", "css", "js", "mjs", "json", "svg"]
    private let root = Bundle.main.resourceURL!.appendingPathComponent("book").standardizedFileURL

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            Self.missing.append(url.path)
            return task.didFailWithError(URLError(.fileDoesNotExist))
        }
        let kind = file.pathExtension.lowercased()
        let type = (Self.types[kind] ?? "application/octet-stream") + (Self.text.contains(kind) ? "; charset=utf-8" : "")
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                        headerFields: ["Content-Type": type, "Content-Length": "\(data.count)"])!)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
