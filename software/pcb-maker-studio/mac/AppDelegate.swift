import AppKit

final class AppDelegate: NSObject, NSApplicationDelegate, NSMenuDelegate {
    static let lesson = URL(string: "https://mrscandrett.github.io/lessons/engineering/arduino-and-electronics/pcb-maker.html")!
    private let starterMenu = NSMenu(title: "New from Starter")
    private let recentMenu = NSMenu(title: "Open Recent")
    private var firstBoard = true

    func applicationWillFinishLaunching(_ note: Notification) { NSApp.mainMenu = buildMenu() }

    func applicationDidFinishLaunching(_ note: Notification) {
        if SelfTest.wanted { return SelfTest.run() }
        NSApp.activate(ignoringOtherApps: true)
        AppUpdater.shared.start { self.quit(nil) }
    }

    func applicationShouldOpenUntitledFile(_ sender: NSApplication) -> Bool { !SelfTest.wanted }

    /// The first window shows a finished board, like the lesson does, so there is something to look at.
    func applicationOpenUntitledFile(_ sender: NSApplication) -> Bool {
        Self.newBoard(starter: firstBoard ? "smart_plant" : "blank")
        firstBoard = false
        return true
    }

    func applicationSupportsSecureRestorableState(_ app: NSApplication) -> Bool { true }

    @discardableResult
    static func newBoard(starter: String) -> BoardDocument? {
        let documents = NSDocumentController.shared
        do {
            guard let document = try documents.makeUntitledDocument(ofType: BoardDocument.fileType) as? BoardDocument else { return nil }
            document.starter = starter
            documents.addDocument(document)
            document.makeWindowControllers()
            document.showWindows()
            return document
        } catch {
            NSApp.presentError(error)
            return nil
        }
    }

    // MARK: Actions

    @objc func newBlank(_ sender: Any?) { Self.newBoard(starter: "blank") }
    @objc func newFromStarter(_ sender: NSMenuItem) { Self.newBoard(starter: sender.representedObject as? String ?? "blank") }
    @objc func openLesson(_ sender: Any?) { NSWorkspace.shared.open(Self.lesson) }

    @objc func quit(_ sender: Any?) {
        let documents = NSDocumentController.shared.documents.compactMap { $0 as? BoardDocument }
        let group = DispatchGroup()
        for document in documents { group.enter(); document.finishTyping { group.leave() } }
        group.notify(queue: .main) { NSApp.terminate(sender) }
    }

    @objc func openRecent(_ sender: NSMenuItem) {
        guard let url = sender.representedObject as? URL else { return }
        NSDocumentController.shared.openDocument(withContentsOf: url, display: true) { _, _, error in
            if let error { NSApp.presentError(error) }
        }
    }

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        if menu === recentMenu {
            for url in NSDocumentController.shared.recentDocumentURLs {
                let item = menu.addItem(withTitle: url.lastPathComponent, action: #selector(openRecent), keyEquivalent: "")
                item.target = self
                item.representedObject = url
                item.toolTip = url.path
            }
            if !menu.items.isEmpty { menu.addItem(.separator()) }
            menu.addItem(withTitle: "Clear Menu", action: #selector(NSDocumentController.clearRecentDocuments(_:)), keyEquivalent: "")
            return
        }
        for starter in BoardWindow.starters {
            let item = menu.addItem(withTitle: starter.label, action: #selector(newFromStarter), keyEquivalent: "")
            item.target = self
            item.representedObject = starter.id
        }
        if menu.items.isEmpty { menu.addItem(withTitle: "Open a board first", action: nil, keyEquivalent: "") }
    }

    // MARK: Menu bar

    private func buildMenu() -> NSMenu {
        let bar = NSMenu()
        func menu(_ title: String, _ build: (NSMenu) -> Void) -> NSMenu {
            let item = bar.addItem(withTitle: title, action: nil, keyEquivalent: "")
            let menu = NSMenu(title: title)
            item.submenu = menu
            build(menu)
            return menu
        }
        @discardableResult
        func add(_ menu: NSMenu, _ title: String, _ action: Selector?, _ key: String = "", _ mods: NSEvent.ModifierFlags = .command, value: String? = nil, to target: AnyObject? = nil) -> NSMenuItem {
            let item = menu.addItem(withTitle: title, action: action, keyEquivalent: key)
            item.keyEquivalentModifierMask = mods
            item.representedObject = value
            item.target = target
            return item
        }
        let name = "PCB Maker Studio", command = #selector(BoardWindow.studioCommand)

        _ = menu(name) { m in
            add(m, "About \(name)", #selector(NSApplication.orderFrontStandardAboutPanel(_:)))
            add(m, "Check for Updates…", #selector(AppUpdater.checkForUpdates), to: AppUpdater.shared)
            m.addItem(.separator())
            add(m, "Hide \(name)", #selector(NSApplication.hide), "h")
            add(m, "Hide Others", #selector(NSApplication.hideOtherApplications), "h", [.command, .option])
            add(m, "Show All", #selector(NSApplication.unhideAllApplications))
            m.addItem(.separator())
            add(m, "Quit \(name)", #selector(quit), "q", to: self)
        }
        _ = menu("File") { m in
            add(m, "New Board", #selector(newBlank), "n", to: self)
            let starters = add(m, "New from Starter", nil)
            starterMenu.delegate = self
            starters.submenu = starterMenu
            add(m, "Open…", #selector(NSDocumentController.openDocument(_:)), "o")
            recentMenu.delegate = self
            add(m, "Open Recent", nil).submenu = recentMenu
            m.addItem(.separator())
            add(m, "Close", #selector(NSWindow.performClose), "w")
            add(m, "Save…", #selector(NSDocument.save(_:)), "s")
            add(m, "Duplicate", #selector(NSDocument.duplicate(_:)), "S", [.command, .shift])
            add(m, "Rename…", #selector(NSDocument.rename(_:)))
            add(m, "Move To…", #selector(NSDocument.move(_:)))
            add(m, "Revert to Saved", #selector(NSDocument.revertToSaved(_:)))
            m.addItem(.separator())
            add(m, "Import Shell…", command, "i", value: "importShell")
            let exports = NSMenu(title: "Export")
            for (title, kind, key) in [("Gerbers and Drill Files (ZIP)…", "gerbers", "e"), ("Parts List (CSV)…", "bom", ""),
                                       ("Pick and Place (CSV)…", "placement", ""), ("Picture (SVG)…", "svg", "")] {
                add(exports, title, #selector(BoardWindow.exportBoard), key, value: kind)
            }
            add(m, "Export", nil).submenu = exports
        }
        _ = menu("Edit") { m in
            add(m, "Undo", #selector(BoardWindow.undoEdit), "z")
            add(m, "Redo", #selector(BoardWindow.redoEdit), "Z", [.command, .shift])
            m.addItem(.separator())
            add(m, "Cut", #selector(NSText.cut), "x")
            add(m, "Copy", #selector(NSText.copy(_:)), "c")
            add(m, "Paste", #selector(NSText.paste), "v")
            add(m, "Select All", #selector(NSText.selectAll), "a")
        }
        // The studio's single letters stay out of the menus: there they would also fire while someone types a name.
        _ = menu("Board") { m in
            for (title, id) in [("Select", "tool-select"), ("Route Copper", "tool-route"), ("Place Via", "tool-via"), ("Add Text", "tool-text"), ("Ruler", "tool-measure")] {
                add(m, title, command, value: id)
            }
            m.addItem(.separator())
            add(m, "Ground Pour On or Off", command, value: "pour")
            add(m, "Remove All Copper", command, value: "unroute")
        }
        _ = menu("View") { m in
            add(m, "2D Layout", command, "d", value: "view2d")
            add(m, "3D Board", command, "d", [.command, .shift], value: "view3d")
            add(m, "Flip Board", command, "f", [.command, .shift], value: "flip")
            m.addItem(.separator())
            add(m, "Zoom In", command, "+", value: "zoomIn")
            add(m, "Zoom Out", command, "-", value: "zoomOut")
            add(m, "Fit Board", command, "0", value: "fit")
            m.addItem(.separator())
            for (i, (title, id)) in [("Board Panel", "board"), ("Inspect Panel", "inspect"), ("Rule Check Panel", "drc"), ("Export Panel", "mfg"), ("Shell Panel", "shell")].enumerated() {
                add(m, title, command, "\(i + 1)", value: "tab-\(id)")
            }
            m.addItem(.separator())
            add(m, "Enter Full Screen", #selector(NSWindow.toggleFullScreen), "f", [.command, .control])
        }
        NSApp.windowsMenu = menu("Window") { m in
            add(m, "Minimize", #selector(NSWindow.performMiniaturize), "m")
            add(m, "Zoom", #selector(NSWindow.performZoom))
        }
        NSApp.helpMenu = menu("Help") { m in
            add(m, "Keyboard Shortcuts", command, value: "shortcuts")
            add(m, "Open the PCB Lesson", #selector(openLesson), to: self)
        }
        return bar
    }
}
