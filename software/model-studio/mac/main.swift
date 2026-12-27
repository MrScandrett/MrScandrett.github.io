import UniformTypeIdentifiers
import AppKit
import WebKit

final class Studio: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    let window = NSWindow(contentRect: NSRect(x:0,y:0,width:1220,height:780),
                          styleMask:[.titled,.resizable,.closable,.miniaturizable], backing:.buffered, defer:false)
    let web = WKWebView()
    let status = NSTextField(labelWithString:"")
    let library = FileManager.default.urls(for:.downloadsDirectory,in:.userDomainMask)[0].appendingPathComponent("Model Studio")
    var server: Server!
    var pending: (path:String, name:String, bytes:Data, selector:String)?
    var destinations: [ObjectIdentifier:URL] = [:]
    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu = NSMenu()
        let appMenu = NSMenu()
        menu.addItem(withTitle:"Model Studio",action:nil,keyEquivalent:"").submenu = appMenu
        appMenu.addItem(withTitle:"Check for Updates…",action:#selector(AppUpdater.checkForUpdates),keyEquivalent:"").target = AppUpdater.shared
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle:"Quit Model Studio",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let edit = NSMenu()
        menu.addItem(withTitle:"Edit",action:nil,keyEquivalent:"").submenu = edit
        for (label,key) in [("Cut","x"),("Copy","c"),("Paste","v"),("Select All","a")] {
            edit.addItem(withTitle:label,action:Selector(label.prefix(1).lowercased()+label.dropFirst().replacingOccurrences(of:" ",with:"")+":"),keyEquivalent:key)
        }
        NSApp.mainMenu = menu
        let bar = NSStackView()
        bar.spacing = 8
        for (label,action) in [("Studios",#selector(home)),("Project Library",#selector(open)),("Save Copy",#selector(save)),("Send To…",#selector(send)),("Show Files",#selector(files))] {
            bar.addArrangedSubview(NSButton(title:label,target:self,action:action))
        }
        status.lineBreakMode = .byTruncatingMiddle
        status.setContentCompressionResistancePriority(.defaultLow,for:.horizontal)
        bar.addArrangedSubview(status)
        let view = window.contentView!
        for v in [bar,web] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
        NSLayoutConstraint.activate([bar.topAnchor.constraint(equalTo:view.topAnchor,constant:8),bar.leadingAnchor.constraint(equalTo:view.leadingAnchor,constant:12),bar.trailingAnchor.constraint(lessThanOrEqualTo:view.trailingAnchor,constant:-12),web.topAnchor.constraint(equalTo:bar.bottomAnchor,constant:8),web.bottomAnchor.constraint(equalTo:view.bottomAnchor),web.leadingAnchor.constraint(equalTo:view.leadingAnchor),web.trailingAnchor.constraint(equalTo:view.trailingAnchor)])
        window.title = "Model Studio"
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
                else { self.alert("Could not start the local studio. Close any other copy using port 48732 and reopen.") }
            }
        } catch { alert(error.localizedDescription) }
        AppUpdater.shared.start { if self.leave() { NSApp.terminate(nil) } }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool { true }
    @discardableResult func alert(_ message:String, cancel:Bool = false)->Bool {
        let a = NSAlert()
        a.messageText = message
        a.addButton(withTitle:cancel ? "Continue" : "OK")
        if cancel { a.addButton(withTitle:"Cancel") }
        return a.runModal() == .alertFirstButtonReturn
    }
    func leave()->Bool { web.url?.path == Server.home.path || alert("Leave this workspace? Save a copy first to keep any unsaved changes.",cancel:true) }
    @objc func home() { if leave() { web.load(URLRequest(url:Server.home)) } }
    func ensureFolder()->Bool {
        do { try FileManager.default.createDirectory(at:library,withIntermediateDirectories:true); return true }
        catch { alert(error.localizedDescription); return false }
    }
    @objc func files() { if ensureFolder() { NSWorkspace.shared.open(library) } }
    @objc func save() {
        web.evaluateJavaScript("""
        (() => {
          const b = document.querySelector('#wb-save,#forge-save,[data-clay-studio] [data-control=save],[data-design3d-workshop] [data-action=save]') ||
            [...document.querySelectorAll('[data-marble-studio] button')].find(b=>b.textContent.trim()==='Save file');
          if(!b || b.disabled) return false;
          b.click(); return true;
        })()
        """) { result,_ in if result as? Bool != true { self.alert("Open an editable project first. For other tools, use the workspace’s own save or export controls.") } }
    }
    @objc func send() {
        let picker = NSAlert()
        picker.messageText = "Send a model copy"
        picker.informativeText = "Save your editable project before changing workspaces. The destination receives a mesh."
        let page = web.url?.lastPathComponent
        var options:[(String,String)] = []
        if page == "forge.html" { options.append(("Workbench","#forge-send-workbench")) }
        if page == "print-prep.html" { options.append(("Workbench","#pp-to-workbench")) }
        if ["forge.html","workbench.html","clay-sculpture.html","pottery.html","marble-sculpture.html"].contains(page ?? "") {
            options.append(("Print Prep","#forge-send-print,#wb-send-print,[data-control=printprep]"))
        }
        if options.isEmpty { alert("Send a model from Forge, Workbench, Print Prep, marble, clay or pottery."); return }
        for option in options { picker.addButton(withTitle:option.0) }
        picker.addButton(withTitle:"Cancel")
        let index = picker.runModal().rawValue - 1000
        guard options.indices.contains(index) else { return }
        web.evaluateJavaScript("""
        (() => {
          const b = document.querySelector('\(options[index].1)') ||
            [...document.querySelectorAll('[data-marble-studio] button')].find(b=>b.textContent.trim()==='Send to Print Prep');
          if(!b || b.disabled) return false;
          b.click(); return true;
        })()
        """) { value,_ in if value as? Bool != true { self.alert("Finish building the model and check its print warnings first.") } }
    }
    @objc func open() {
        guard ensureFolder() else { return }
        let panel = NSOpenPanel()
        panel.directoryURL = library
        panel.title = "Project Library"
        panel.allowedContentTypes = ["json","clay","obj","stl","3mf","svg"].compactMap { UTType(filenameExtension:$0) }
        guard panel.runModal() == .OK, let url = panel.url else { return }
        do {
            let bytes = try Data(contentsOf:url)
            let name = url.lastPathComponent.lowercased()
            var path = "/workbench.html", selector = "#wb-import-file"
            if name.hasSuffix(".forge.json") { path = "/forge.html"; selector = "#forge-open-file" }
            else if name.hasSuffix(".workbench.json") { selector = "#wb-open-file" }
            else if name.hasSuffix(".marble.json") { path = "/lessons/3d-design/sculpture/marble-sculpture.html"; selector = "input[accept*=marble]" }
            else if name.hasSuffix(".clay") || name.hasSuffix(".design3d.json") {
                let data = try JSONSerialization.jsonObject(with:bytes) as? [String:Any]
                if name.hasSuffix(".clay") {
                    let tool = data?["kind"] as? String == "pot" ? "pottery" : "clay-sculpture"
                    path = "/lessons/3d-design/sculpture/\(tool).html"; selector = "[data-control=file]"
                } else {
                    let routes = try JSONDecoder().decode([String:String].self,from:Data(contentsOf:Bundle.main.url(forResource:"routes",withExtension:"json")!))
                    guard let route = routes[data?["mode"] as? String ?? ""] else { alert("Unknown design workspace."); return }
                    path = route; selector = "[data-design3d-workshop] [data-file]"
                }
            } else if !["svg","obj","3mf","stl"].contains(url.pathExtension.lowercased()) { alert("Open this file with its original tool."); return }
            guard leave() else { return }
            pending = (path,url.lastPathComponent,bytes,selector)
            web.load(URLRequest(url:URL(string:path,relativeTo:Server.home)!.absoluteURL))
        } catch { alert(error.localizedDescription) }
    }
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!) {
        guard let file = pending, web.url?.path == file.path else { return }
        pending = nil
        web.callAsyncJavaScript("""
        for(let i=0;i<200;i++){
          const input=document.querySelector(selector);
          if(input && (!document.querySelector('#wb-save,#forge-save') || window.studioReady)){
            const transfer=new DataTransfer();
            transfer.items.add(new File([Uint8Array.from(atob(payload),c=>c.charCodeAt(0))],name));
            input.files=transfer.files;
            input.dispatchEvent(new Event('change',{bubbles:true}));
            return true;
          }
          await new Promise(resolve=>setTimeout(resolve,75));
        }
        return false;
        """, arguments:["selector":file.selector,"name":file.name,"payload":file.bytes.base64EncodedString()],in:nil,in:.page) { result in
            if (try? result.get() as? Bool) != true { self.alert("The editor did not load. Try Open inside the workspace.") }
        }
    }
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if action.shouldPerformDownload && url.scheme == "blob" { decisionHandler(.download); return }
        if url.scheme == "http" && url.host == "127.0.0.1" && url.port == 48732 {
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
