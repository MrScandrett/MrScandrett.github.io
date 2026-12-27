import AppKit
import UniformTypeIdentifiers

final class AppDelegate: NSObject, NSApplicationDelegate, NSMenuItemValidation {
    private(set) var book: BookWindow!

    func applicationWillFinishLaunching(_ note: Notification) {
        NSApp.mainMenu = buildMenu()
        book = BookWindow()
    }

    func applicationDidFinishLaunching(_ note: Notification) {
        book.showWindow(nil)
        if SelfTest.wanted { return SelfTest.run(book) }
        NSApp.activate(ignoringOtherApps: true)
        AppUpdater.shared.start()
    }

    func application(_ sender: NSApplication, open urls: [URL]) { urls.filter(\.isFileURL).forEach(book.open) }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationSupportsSecureRestorableState(_ app: NSApplication) -> Bool { true }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        book.settle { sender.reply(toApplicationShouldTerminate: true) }
        return .terminateLater
    }

    // MARK: Actions. A command's representedObject is its name in app/host.js.

    @objc func command(_ sender: NSMenuItem) { if let id = sender.representedObject as? String { book.command(id) } }
    @objc func zoomIn(_ sender: Any?) { book.zoom(by: 1.1) }
    @objc func zoomOut(_ sender: Any?) { book.zoom(by: 1 / 1.1) }
    @objc func actualSize(_ sender: Any?) { book.zoom(by: nil) }
    @objc func openWebsite(_ sender: Any?) { if let page = BookWindow.webAddress(AppFiles.page) { NSWorkspace.shared.open(page) } }

    @objc func openFile(_ sender: Any?) {
        guard let window = book.window else { return }
        let panel = NSOpenPanel()
        panel.message = "Choose a MusicXML, Guitar Pro, iReal Pro (HTML) or PDF file."
        panel.beginSheetModal(for: window) { if $0 == .OK, let url = panel.url { self.book.open(url) } }
    }

    @objc func openLink(_ sender: Any?) {
        book.call("FakeBookApp.openLink(text)", ["text": NSPasteboard.general.string(forType: .string) ?? ""]) { opened in
            guard opened as? Bool != true, let window = self.book.window else { return }
            let alert = NSAlert()
            alert.messageText = "There is no Fake Book link on the clipboard."
            alert.informativeText = "Copy a link made with Share, then choose this again."
            alert.beginSheetModal(for: window)
        }
    }

    func validateMenuItem(_ item: NSMenuItem) -> Bool { book?.isReady ?? false }

    // MARK: Menu bar

    private func buildMenu() -> NSMenu {
        let bar = NSMenu()
        func menu(_ title: String, _ build: (NSMenu) -> Void) -> NSMenu {
            let menu = NSMenu(title: title)
            bar.addItem(withTitle: title, action: nil, keyEquivalent: "").submenu = menu
            build(menu)
            return menu
        }
        func add(_ menu: NSMenu, _ title: String, _ action: Selector, _ key: String = "", _ mods: NSEvent.ModifierFlags = .command, to target: AnyObject? = nil) {
            let item = menu.addItem(withTitle: title, action: action, keyEquivalent: key)
            item.keyEquivalentModifierMask = mods
            item.target = target
        }
        func page(_ menu: NSMenu, _ title: String, _ id: String, _ key: String = "", _ mods: NSEvent.ModifierFlags = .command) {
            add(menu, title, #selector(command), key, mods, to: self)
            menu.items.last?.representedObject = id
        }
        let name = "Fake Book Studio"
        _ = menu(name) { m in
            add(m, "About \(name)", #selector(NSApplication.orderFrontStandardAboutPanel(_:)))
            add(m, "Check for Updates…", #selector(AppUpdater.checkForUpdates), to: AppUpdater.shared)
            m.addItem(.separator())
            page(m, "Settings", "settings", ",")
            m.addItem(.separator())
            add(m, "Hide \(name)", #selector(NSApplication.hide), "h")
            add(m, "Hide Others", #selector(NSApplication.hideOtherApplications), "h", [.command, .option])
            add(m, "Show All", #selector(NSApplication.unhideAllApplications))
            m.addItem(.separator())
            add(m, "Quit \(name)", #selector(NSApplication.terminate), "q")
        }
        _ = menu("File") { m in
            page(m, "Write a New Song", "write", "n")
            add(m, "Open Music File…", #selector(openFile), "o", to: self)
            add(m, "Open Shared Link from Clipboard", #selector(openLink), "O", [.command, .shift], to: self)
            m.addItem(.separator())
            add(m, "Close", #selector(NSWindow.performClose), "w")
            page(m, "Export as MIDI…", "midiFile", "e")
            page(m, "Print…", "print", "p")
        }
        _ = menu("Edit") { m in
            page(m, "Undo", "undo", "z")
            page(m, "Redo", "redo", "Z", [.command, .shift])
            m.addItem(.separator())
            add(m, "Cut", #selector(NSText.cut), "x")
            add(m, "Copy", #selector(NSText.copy(_:)), "c")
            add(m, "Paste", #selector(NSText.paste), "v")
            add(m, "Select All", #selector(NSText.selectAll), "a")
        }
        // The page's own single keys (Space plays) stay out of the menus: there they would also fire while someone types.
        _ = menu("Tune") { m in
            page(m, "Play or Stop", "play", "\r")
            m.addItem(.separator())
            page(m, "Find a Tune", "find", "f")
            page(m, "Surprise Me", "surprise", "r")
        }
        _ = menu("View") { m in
            for (i, (title, id)) in [("Start", "start"), ("My Part", "part"), ("Reading", "sheet"), ("Practice", "practice"), ("Arrange", "arrange"), ("Band", "band"), ("Explore", "explore")].enumerated() {
                page(m, "\(title) Settings", "tab-\(id)", "\(i + 1)")
            }
            m.addItem(.separator())
            add(m, "Zoom In", #selector(zoomIn), "+", to: self)
            add(m, "Zoom Out", #selector(zoomOut), "-", to: self)
            add(m, "Actual Size", #selector(actualSize), "0", to: self)
            m.addItem(.separator())
            page(m, "Music Stand", "stand", "s", [.command, .shift])
            add(m, "Enter Full Screen", #selector(NSWindow.toggleFullScreen), "f", [.command, .control])
        }
        NSApp.windowsMenu = menu("Window") { m in
            add(m, "Minimize", #selector(NSWindow.performMiniaturize), "m")
            add(m, "Zoom", #selector(NSWindow.performZoom))
        }
        NSApp.helpMenu = menu("Help") { m in
            page(m, "Fake Book Guide", "guide", "?")
            add(m, "Open the Fake Book Website", #selector(openWebsite), to: self)
        }
        return bar
    }
}
