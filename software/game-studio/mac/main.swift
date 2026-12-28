import UniformTypeIdentifiers
import AppKit
import WebKit

final class Studio: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    let window = NSWindow(contentRect: NSRect(x:0,y:0,width:1220,height:780),
                          styleMask:[.titled,.resizable,.closable,.miniaturizable], backing:.buffered, defer:false)
    let web = WKWebView()
    let status = NSTextField(labelWithString:"")
    let library = FileManager.default.urls(for:.downloadsDirectory,in:.userDomainMask)[0].appendingPathComponent("Game Studio 3D")
    var server: Server!
    var destinations: [ObjectIdentifier:URL] = [:]
    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu = NSMenu()
        let appMenu = NSMenu()
        menu.addItem(withTitle:"Game Studio 3D",action:nil,keyEquivalent:"").submenu = appMenu
        appMenu.addItem(withTitle:"Check for Updates…",action:#selector(AppUpdater.checkForUpdates),keyEquivalent:"").target = AppUpdater.shared
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle:"Quit Game Studio 3D",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let edit = NSMenu()
        menu.addItem(withTitle:"Edit",action:nil,keyEquivalent:"").submenu = edit
        for (label,key) in [("Cut","x"),("Copy","c"),("Paste","v"),("Select All","a")] {
            edit.addItem(withTitle:label,action:Selector(label.prefix(1).lowercased()+label.dropFirst().replacingOccurrences(of:" ",with:"")+":"),keyEquivalent:key)
        }
        NSApp.mainMenu = menu
        let bar = NSStackView()
        bar.spacing = 8
        for (label,action) in [("Open Project…",#selector(openProject)),("Save Project",#selector(save)),("Export…",#selector(exportGame)),("Show Files",#selector(files))] {
            bar.addArrangedSubview(NSButton(title:label,target:self,action:action))
        }
        status.lineBreakMode = .byTruncatingMiddle
        status.setContentCompressionResistancePriority(.defaultLow,for:.horizontal)
        bar.addArrangedSubview(status)
        let view = window.contentView!
        for v in [bar,web] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
        NSLayoutConstraint.activate([bar.topAnchor.constraint(equalTo:view.topAnchor,constant:8),bar.leadingAnchor.constraint(equalTo:view.leadingAnchor,constant:12),bar.trailingAnchor.constraint(lessThanOrEqualTo:view.trailingAnchor,constant:-12),web.topAnchor.constraint(equalTo:bar.bottomAnchor,constant:8),web.bottomAnchor.constraint(equalTo:view.bottomAnchor),web.leadingAnchor.constraint(equalTo:view.leadingAnchor),web.trailingAnchor.constraint(equalTo:view.trailingAnchor)])
        window.title = "Game Studio 3D"
        window.minSize = NSSize(width:660,height:460)
        window.isReleasedWhenClosed = false
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
        web.navigationDelegate = self
        web.uiDelegate = self
        do {
            server = try Server()
            server.start { ok in
                if ok { self.web.load(URLRequest(url:Server.home)) }
                else { self.alert("Could not start the local studio. Close any other copy using port 48736 and reopen.") }
            }
        } catch { alert(error.localizedDescription) }
        AppUpdater.shared.start { NSApp.terminate(nil) }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool { true }
    @discardableResult func alert(_ message:String, cancel:Bool = false)->Bool {
        let a = NSAlert()
        a.messageText = message
        a.addButton(withTitle:cancel ? "Continue" : "OK")
        if cancel { a.addButton(withTitle:"Cancel") }
        return a.runModal() == .alertFirstButtonReturn
    }
    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        return alert("Quit Game Studio 3D? Save a project first to keep a portable copy of your work.", cancel:true) ? .terminateNow : .terminateCancel
    }
    @objc func openProject() {
        let panel = NSOpenPanel()
        panel.directoryURL = library
        panel.allowedContentTypes = [UTType(filenameExtension:"game3d") ?? .data, .json]
        guard panel.runModal() == .OK, let url = panel.url else { return }
        do {
            let bytes = try Data(contentsOf:url,options:.mappedIfSafe)
            guard bytes.count <= 64*1024*1024+4 else { alert("Project exceeds 64 MB."); return }
            web.callAsyncJavaScript("""
            const input = document.getElementById('gs-level-file');
            if (!input || !window.GameStudio?.model) return false;
            const transfer = new DataTransfer();
            transfer.items.add(new File([Uint8Array.from(atob(payload), c => c.charCodeAt(0))],name));
            input.files = transfer.files;
            input.dispatchEvent(new Event('change',{bubbles:true}));
            return true;
            """, arguments:["payload":bytes.base64EncodedString(),"name":url.lastPathComponent],in:nil,in:.page) { result in
                if (try? result.get() as? Bool) != true { self.alert("Wait for the character to load, then try Open Project again.") }
            }
        } catch { alert(error.localizedDescription) }
    }
    @objc func exportGame() {
        web.evaluateJavaScript("""
        (() => {
          document.getElementById('gs-build').click();
          let tries = 0;
          const timer = setInterval(() => {
            const panel = document.getElementById('gs-publish');
            if (++tries > 100) clearInterval(timer);
            if (panel && document.querySelector('.gs-building')) {
              clearInterval(timer); panel.open=true; panel.scrollIntoView({block:'nearest'});
            }
          }, 50);
        })()
        """)
    }
    func ensureFolder()->Bool {
        do { try FileManager.default.createDirectory(at:library,withIntermediateDirectories:true); return true }
        catch { alert(error.localizedDescription); return false }
    }
    @objc func files() { if ensureFolder() { NSWorkspace.shared.open(library) } }
    @objc func save() { web.evaluateJavaScript("document.getElementById('gs-save-project').click()") }
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if action.shouldPerformDownload && url.scheme == "blob" { decisionHandler(.download); return }
        if url.scheme == "http" && url.host == "127.0.0.1" && url.port == 48736 {
            if action.targetFrame == nil { decisionHandler(.cancel); web.load(action.request) }
            else { decisionHandler(.allow) }
        } else {
            decisionHandler(.cancel)
            if url.scheme == "https" && action.navigationType == .linkActivated { NSWorkspace.shared.open(url) }
        }
    }
    func webView(_ webView:WKWebView,navigationAction:WKNavigationAction,didBecome download:WKDownload) { download.delegate = self }
    func download(_ download:WKDownload,decideDestinationUsing response:URLResponse,suggestedFilename:String,completionHandler:@escaping(URL?)->Void) {
        guard ensureFolder() else { completionHandler(nil); return }
        let base = (suggestedFilename as NSString).lastPathComponent
        guard !base.isEmpty, !base.hasPrefix(".") else { completionHandler(nil); return }
        var url = library.appendingPathComponent(base), n = 2
        while FileManager.default.fileExists(atPath:url.path) || destinations.values.contains(url) {
            url = library.appendingPathComponent("\(n) - \(base)"); n += 1
        }
        destinations[ObjectIdentifier(download)] = url
        completionHandler(url)
    }
    func downloadDidFinish(_ download:WKDownload) {
        if let url = destinations.removeValue(forKey:ObjectIdentifier(download)) { status.stringValue = "Saved " + url.lastPathComponent }
    }
    func download(_ download:WKDownload,didFailWithError error:Error,resumeData:Data?) {
        destinations.removeValue(forKey:ObjectIdentifier(download)); alert(error.localizedDescription)
    }
    func webView(_ webView:WKWebView,runOpenPanelWith parameters:WKOpenPanelParameters,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping([URL]?)->Void) {
        let panel = NSOpenPanel()
        panel.directoryURL = library; panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        completionHandler(panel.runModal() == .OK ? panel.urls : nil)
    }
    func webView(_ webView:WKWebView,runJavaScriptConfirmPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping(Bool)->Void) { completionHandler(alert(message,cancel:true)) }
    func webView(_ webView:WKWebView,runJavaScriptAlertPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping()->Void) { alert(message); completionHandler() }
}
let app = NSApplication.shared
let studio = Studio()
app.setActivationPolicy(.regular)
app.delegate = studio
app.run()
