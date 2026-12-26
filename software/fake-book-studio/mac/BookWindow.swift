import AppKit
import UniformTypeIdentifiers
import WebKit

/// The one window: the website's Fake Book, and the messages between the two (app/host.js lists them). There is only ever one, because
/// two would write over each other's settings.
final class BookWindow: NSWindowController, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private(set) var web: WKWebView!
    private(set) var isReady = false
    /// The self-test answers file and print windows itself.
    var testSave: URL?
    var testPrint: URL?
    var testPrinted: (() -> Void)?
    var whenReady: (() -> Void)?
    private var waiting: [URL] = []
    private var keyboards: MidiKeyboards?
    private var saving: [ObjectIdentifier: (temporary: URL, final: URL)] = [:]

    init() {
        let screen = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1440, height: 860)
        let size = NSSize(width: min(1360, screen.width * 0.94), height: min(920, screen.height * 0.94))
        let window = NSWindow(contentRect: NSRect(origin: .zero, size: size),
                              styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.contentMinSize = NSSize(width: 760, height: 520)
        window.tabbingMode = .disallowed
        window.title = "Fake Book Studio"
        window.center()
        super.init(window: window)
        windowFrameAutosaveName = "Book"

        // Songs, drafts and settings stay in the app's own web storage, in ~/Library/WebKit.
        let settings = WKWebViewConfiguration()
        settings.setURLSchemeHandler(AppFiles(), forURLScheme: AppFiles.scheme)
        settings.userContentController.add(self, name: "fakebook")
        if SelfTest.wanted { settings.userContentController.addUserScript(SelfTest.watcher) }
        settings.mediaTypesRequiringUserActionForPlayback = []
        settings.preferences.isElementFullscreenEnabled = true // Stand
        web = WKWebView(frame: NSRect(origin: .zero, size: size), configuration: settings)
        web.autoresizingMask = [.width, .height]
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsMagnification = true
        let zoom = UserDefaults.standard.double(forKey: "zoom")
        if (0.5...3).contains(zoom) { web.pageZoom = zoom }
        window.contentView = web
        window.initialFirstResponder = web
        load()
    }

    required init?(coder: NSCoder) { fatalError("made in code") }

    private func load() {
        isReady = false
        keyboards = nil
        web.load(URLRequest(url: AppFiles.page))
    }

    // MARK: Talking to the page

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.protocol == AppFiles.scheme,
              let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        switch type {
        case "ready":
            isReady = true
            waiting.forEach(open)
            waiting = []
            whenReady?()
            whenReady = nil
        case "tune": window?.title = body["title"] as? String ?? "Fake Book Studio"
        case "print": printPage()
        case "midi":
            keyboards = MidiKeyboards(changed: { [weak self] in self?.call("FakeBookApp.midiInputs(list)", ["list": $0]) },
                                      played: { [weak self] in self?.call("FakeBookApp.midiMessage(id, bytes)", ["id": $0, "bytes": $1.map(Int.init)]) })
        default: break
        }
    }

    func call(_ script: String, _ values: [String: Any] = [:], then: ((Any?) -> Void)? = nil) {
        web.callAsyncJavaScript("return \(script)", arguments: values, in: nil, in: .page) { then?(try? $0.get()) }
    }

    func command(_ id: String) { if isReady { call("FakeBookApp.command(id)", ["id": id]) } }

    func open(_ file: URL) {
        guard isReady else { waiting.append(file); return }
        do {
            let size = try file.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
            guard size <= 200_000_000 else {
                throw NSError(domain: "FakeBookStudio", code: 1, userInfo: [NSLocalizedDescriptionKey: "“\(file.lastPathComponent)” is too big to be a score."])
            }
            call("FakeBookApp.openFile(name, data)", ["name": file.lastPathComponent, "data": try Data(contentsOf: file).base64EncodedString()])
        } catch { window?.presentError(error) }
    }

    func zoom(by step: Double?) {
        web.pageZoom = step.map { min(3, max(0.5, web.pageZoom * $0)) } ?? 1
        UserDefaults.standard.set(web.pageZoom, forKey: "zoom")
    }

    /// Lets the last changes reach the disk before the app goes away.
    func settle(_ done: @escaping () -> Void) {
        var finished = false
        let finish = { if !finished { finished = true; done() } }
        DispatchQueue.main.asyncAfter(deadline: .now() + 3, execute: finish) // never hold up quitting
        guard isReady else { return finish() }
        call("await FakeBookApp.settle()") { _ in DispatchQueue.main.asyncAfter(deadline: .now() + 0.7, execute: finish) }
    }

    // MARK: Printing

    private func printPage() {
        guard let window else { return }
        let info = NSPrintInfo.shared.copy() as! NSPrintInfo
        // The page's own @page margins, in points.
        info.topMargin = 28; info.bottomMargin = 28; info.leftMargin = 40; info.rightMargin = 40
        info.isHorizontallyCentered = false
        info.isVerticallyCentered = false
        if let testPrint {
            info.jobDisposition = .save
            info.dictionary()[NSPrintInfo.AttributeKey.jobSavingURL] = testPrint
        }
        let job = web.printOperation(with: info)
        job.jobTitle = window.title
        job.showsPrintPanel = testPrint == nil
        job.showsProgressPanel = testPrint == nil
        job.view?.frame = web.bounds // without a size, WebKit prints nothing
        job.runModal(for: window, delegate: self, didRun: #selector(printed), contextInfo: nil)
    }

    /// AppKit may call this from its own printing thread.
    @objc private nonisolated func printed(_ job: NSPrintOperation, success: Bool, contextInfo: UnsafeMutableRawPointer?) {
        DispatchQueue.main.async {
            self.call("FakeBookApp.printed()")
            self.testPrinted?()
            self.testPrinted = nil
        }
    }

    // MARK: Choosing and saving files

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        guard let window else { return completionHandler(nil) }
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.beginSheetModal(for: window) { completionHandler($0 == .OK ? panel.urls : nil) }
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        // Written beside nothing first, so a file being replaced is only touched once the new one is whole.
        let begin = { [weak self] (final: URL) in
            let temporary = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
            self?.saving[ObjectIdentifier(download)] = (temporary, final)
            completionHandler(temporary)
        }
        if let testSave { return begin(testSave.appendingPathComponent(suggestedFilename)) }
        guard let window else { return completionHandler(nil) }
        let panel = NSSavePanel()
        panel.nameFieldStringValue = suggestedFilename
        panel.canCreateDirectories = true
        if let type = UTType(filenameExtension: (suggestedFilename as NSString).pathExtension) { panel.allowedContentTypes = [type] }
        panel.beginSheetModal(for: window) { answer in
            if answer == .OK, let url = panel.url { begin(url) } else { completionHandler(nil) }
        }
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let (temporary, final) = saving.removeValue(forKey: ObjectIdentifier(download)) else { return }
        do {
            try Data(contentsOf: temporary).write(to: final, options: .atomic)
            try? FileManager.default.removeItem(at: temporary)
        } catch { window?.presentError(error) }
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if saving.removeValue(forKey: ObjectIdentifier(download)) != nil { window?.presentError(error) } // otherwise it was cancelled
    }

    // MARK: Questions, the microphone and links

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        ask(message, ["OK"]) { _ in completionHandler() }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        ask(message, ["OK", "Cancel"]) { completionHandler($0 == .alertFirstButtonReturn) }
    }

    private func ask(_ message: String, _ buttons: [String], _ done: @escaping (NSApplication.ModalResponse) -> Void) {
        guard let window else { return done(.cancel) }
        let alert = NSAlert()
        alert.messageText = message
        buttons.forEach { alert.addButton(withTitle: $0) }
        alert.beginSheetModal(for: window, completionHandler: done)
    }

    /// macOS itself asks the person the first time. The page is the app's own, so there is nothing to ask twice.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(type == .microphone && origin.protocol == AppFiles.scheme ? .grant : .deny)
    }

    /// The window only ever shows the Fake Book. Any other link opens in the browser, and only when someone presses it.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if action.shouldPerformDownload { return decisionHandler(.download) }
        if url.scheme == AppFiles.scheme, url.path == AppFiles.page.path, action.targetFrame?.isMainFrame == true { return decisionHandler(.allow) }
        decisionHandler(.cancel)
        if action.navigationType == .linkActivated { Self.browse(url) }
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if action.navigationType == .linkActivated, let url = action.request.url { Self.browse(url) }
        return nil
    }

    private static func browse(_ url: URL) { if let page = webAddress(url) { NSWorkspace.shared.open(page) } }

    /// A link to another page of the site is that page on the website.
    static func webAddress(_ url: URL) -> URL? {
        if url.scheme == "https" || url.scheme == "http" { return url }
        guard url.scheme == AppFiles.scheme else { return nil }
        return URL(string: AppFiles.site + url.path(percentEncoded: true) + (url.fragment.map { "#" + $0 } ?? ""))
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { load() }
}
