import AppKit
import UniformTypeIdentifiers
import WebKit

/// A window showing the lesson's studio, and the messages between the two (app/host.js lists them).
final class BoardWindow: NSWindowController, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate, NSMenuItemValidation {
    static var starters: [(id: String, label: String)] = []

    private(set) var web: WKWebView!
    private(set) var isReady = false
    var whenReady: (() -> Void)?
    /// The self-test answers file windows itself.
    var testFile: URL?
    var testExport: ((String, Data) -> Void)?
    private var boardDocument: BoardDocument? { document as? BoardDocument }

    init() {
        let screen = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1440, height: 860)
        let size = NSSize(width: min(1440, screen.width * 0.94), height: min(900, screen.height * 0.94))
        let window = NSWindow(contentRect: NSRect(origin: .zero, size: size),
                              styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.contentMinSize = NSSize(width: 940, height: 560)
        window.tabbingMode = .automatic
        window.center()
        super.init(window: window)
        shouldCascadeWindows = true
        windowFrameAutosaveName = "Board"

        let settings = WKWebViewConfiguration()
        settings.setURLSchemeHandler(AppFiles(), forURLScheme: AppFiles.scheme)
        settings.userContentController.add(WeakHandler(self), name: "pcb")
        settings.websiteDataStore = .nonPersistent() // boards live in files, nowhere else
        web = WKWebView(frame: NSRect(origin: .zero, size: size), configuration: settings)
        web.autoresizingMask = [.width, .height]
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsMagnification = false
        window.contentView = web
        window.initialFirstResponder = web
        load()
    }

    required init?(coder: NSCoder) { fatalError("made in code") }

    private func load() {
        isReady = false
        web.load(URLRequest(url: AppFiles.page))
    }

    // MARK: Talking to the studio

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.protocol == AppFiles.scheme,
              let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        switch type {
        case "ready":
            Self.starters = (body["starters"] as? [[String: String]] ?? []).compactMap { s in
                guard let id = s["id"], let label = s["label"] else { return nil }
                return (id, label)
            }
            isReady = true
            if let text = boardDocument?.json, !text.isEmpty { open(text) } else { call("PcbApp.starter(value)", boardDocument?.starter ?? "blank") }
        case "changed":
            guard let text = body["json"] as? String else { return }
            boardDocument?.changed(text, canUndo: body["canUndo"] as? Bool ?? false, canRedo: body["canRedo"] as? Bool ?? false)
        case "save": boardDocument?.save(nil)
        case "open": NSDocumentController.shared.openDocument(nil)
        case "new": AppDelegate.newBoard(starter: body["starter"] as? String ?? "blank")
        case "export":
            guard let name = body["name"] as? String, let data = Data(base64Encoded: body["base64"] as? String ?? "") else { return }
            export(data, named: (name as NSString).lastPathComponent)
        default: break
        }
    }

    func open(_ text: String) {
        guard isReady else { return }
        call("PcbApp.load(value)", text)
    }

    private func call(_ script: String, _ value: String) {
        let fresh = whenReady
        web.callAsyncJavaScript("return \(script)", arguments: ["value": value], in: nil, in: .page) { [weak self] result in
            guard let self else { return }
            switch result {
            case .success(let text as String):
                boardDocument?.opened(text)
                whenReady = nil
                fresh?()
            case .success: break
            case .failure(let error): refuse(error)
            }
        }
    }

    /// The studio couldn't read the file. Close it, so nothing can be saved over it.
    private func refuse(_ error: Error) {
        let why = (error as NSError).userInfo["WKJavaScriptExceptionMessage"] as? String ?? error.localizedDescription
        guard let document = boardDocument else { return }
        let alert = NSAlert()
        alert.messageText = "“\(document.displayName ?? "This board")” couldn't be opened."
        alert.informativeText = why.replacingOccurrences(of: "Error: ", with: "") + " The file has not been changed."
        document.updateChangeCount(.changeCleared)
        document.close()
        if let refused = SelfTest.refused { refused(why) } else { alert.runModal() }
    }

    func commit(_ done: @escaping (String?) -> Void) {
        web.callAsyncJavaScript("return PcbApp.commit()", arguments: [:], in: nil, in: .page) { result in
            done((try? result.get()) as? String)
        }
    }

    func command(_ id: String) {
        web.callAsyncJavaScript("PcbApp.command(id)", arguments: ["id": id], in: nil, in: .page, completionHandler: nil)
    }

    func exportFile(_ kind: String) {
        web.callAsyncJavaScript("return await PcbApp.exportFile(kind)", arguments: ["kind": kind], in: nil, in: .page, completionHandler: nil)
    }

    private func export(_ data: Data, named name: String) {
        if let testExport { return testExport(name, data) }
        guard let window else { return }
        let panel = NSSavePanel()
        panel.nameFieldStringValue = name
        panel.canCreateDirectories = true
        if let type = UTType(filenameExtension: (name as NSString).pathExtension) { panel.allowedContentTypes = [type] }
        panel.beginSheetModal(for: window) { answer in
            guard answer == .OK, let url = panel.url else { return }
            do { try data.write(to: url, options: .atomic) } catch { window.presentError(error) }
        }
    }

    // MARK: Menus. An item's representedObject is the command's name.

    @objc func studioCommand(_ sender: NSMenuItem) { if let id = sender.representedObject as? String { command(id) } }
    @objc func exportBoard(_ sender: NSMenuItem) { if let kind = sender.representedObject as? String { exportFile(kind) } }
    @objc func undoEdit(_ sender: Any?) { command("undo") }
    @objc func redoEdit(_ sender: Any?) { command("redo") }

    func validateMenuItem(_ item: NSMenuItem) -> Bool { isReady }

    // MARK: Files, links and questions from the page

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        if let testFile { return completionHandler([testFile]) }
        guard let window else { return completionHandler(nil) }
        let panel = NSOpenPanel()
        panel.message = "Choose a 3D model for the outer shell: STL, OBJ or 3MF."
        panel.prompt = "Import"
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.allowedContentTypes = ["stl", "obj", "3mf"].compactMap { UTType(filenameExtension: $0) }
        panel.beginSheetModal(for: window) { completionHandler($0 == .OK ? panel.urls : nil) }
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        guard let window else { return completionHandler(nil) }
        let alert = NSAlert()
        alert.messageText = prompt
        alert.addButton(withTitle: "OK")
        alert.addButton(withTitle: "Cancel")
        let field = NSTextField(frame: NSRect(x: 0, y: 0, width: 280, height: 24))
        field.stringValue = defaultText ?? ""
        alert.accessoryView = field
        alert.window.initialFirstResponder = field
        alert.beginSheetModal(for: window) { completionHandler($0 == .alertFirstButtonReturn ? field.stringValue : nil) }
    }

    /// The window only ever shows the studio. A web link opens in the browser, and only when someone presses it.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if action.request.url?.scheme == AppFiles.scheme, action.targetFrame?.isMainFrame == true { return decisionHandler(.allow) }
        decisionHandler(.cancel)
        if action.navigationType == .linkActivated, let url = action.request.url, url.scheme == "https" { NSWorkspace.shared.open(url) }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { load() } // the document still has the board
}

/// The content controller would otherwise keep the window alive after it closes.
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(controller, didReceive: message)
    }
}

/// Serves the page from inside the app, and nothing else on the computer.
final class AppFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "pcb-studio"
    static let page = URL(string: "pcb-studio://app/index.html")!
    private static let types = ["html": "text/html", "css": "text/css", "js": "text/javascript", "mjs": "text/javascript"]
    private let root = Bundle.main.resourceURL!.appendingPathComponent("studio").standardizedFileURL

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let type = Self.types[file.pathExtension], let data = try? Data(contentsOf: file) else {
            return task.didFailWithError(URLError(.fileDoesNotExist))
        }
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                        headerFields: ["Content-Type": "\(type); charset=utf-8", "Content-Length": "\(data.count)"])!)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
