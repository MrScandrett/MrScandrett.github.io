import AppKit
import WebKit

/// `PCB_SELFTEST` in the environment, holding a board file, a 3D model and a folder on a line each (as arguments, macOS would also open them): opens the board in a real window, edits it, imports the model, exports everything,
/// saves, and leaves the results and pictures in the folder. tests/selftest.mjs compares them with the lesson's own code.
enum SelfTest {
    private static let words = ProcessInfo.processInfo.environment["PCB_SELFTEST"]?.components(separatedBy: "\n") ?? []
    /// Set while a damaged file is being tested: gets the reason instead of a message box.
    static var refused: ((String) -> Void)?
    static var wanted: Bool { !words.isEmpty }

    static func run() {
        guard words.count == 3 else { finish(["error": "Needs a board, a model and a folder."]) }
        let folder = URL(fileURLWithPath: words[2], isDirectory: true)
        DispatchQueue.main.asyncAfter(deadline: .now() + 40) { finish(["error": "Took longer than 40 seconds."]) }
        Task { @MainActor in
            do { finish(try await steps(board: URL(fileURLWithPath: words[0]), model: URL(fileURLWithPath: words[1]), folder: folder)) }
            catch { finish(["error": "\(error)"]) }
        }
    }

    @MainActor
    private static func steps(board file: URL, model: URL, folder: URL) async throws -> [String: Any] {
        var report: [String: Any] = [:]
        let document = try BoardDocument(contentsOf: file, ofType: BoardDocument.fileType)
        NSDocumentController.shared.addDocument(document)
        document.makeWindowControllers()
        let window = document.board!
        await withCheckedContinuation { done in window.whenReady = { done.resume() }; document.showWindows() }
        report["cleanAfterOpening"] = !document.isDocumentEdited
        try Data(document.json.utf8).write(to: folder.appendingPathComponent("opened.json"))

        func js(_ code: String) async throws -> Any? { try await window.web.callAsyncJavaScript(code, arguments: [:], in: nil, contentWorld: .page) }
        func until(_ what: String, _ test: () async throws -> Bool) async throws {
            for _ in 0..<150 { if try await test() { return }; try await Task.sleep(nanoseconds: 50_000_000) }
            throw NSError(domain: "SelfTest", code: 1, userInfo: [NSLocalizedDescriptionKey: "Never happened: \(what)"])
        }
        func press(_ menu: String, _ title: String) throws {
            guard let items = NSApp.mainMenu?.item(withTitle: menu)?.submenu else { throw NSError(domain: "No menu \(menu)", code: 1) }
            let all = items.items.flatMap { [$0] + ($0.submenu?.items ?? []) }
            guard let item = all.first(where: { $0.title == title }), let action = item.action else { throw NSError(domain: "No item \(title)", code: 1) }
            guard let target = (item.target ?? window) as? NSObject, target.responds(to: action) else { throw NSError(domain: "\(title) does nothing", code: 1) }
            target.perform(action, with: item)
        }
        func picture(_ name: String) async throws {
            try await Task.sleep(nanoseconds: 400_000_000)
            let image = try await window.web.takeSnapshot(configuration: nil)
            if let tiff = image.tiffRepresentation, let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]) {
                try png.write(to: folder.appendingPathComponent(name))
            }
        }
        report["problems"] = try await js("window.__problems = []; addEventListener('error', e => __problems.push(e.message)); addEventListener('securitypolicyviolation', e => __problems.push(e.blockedURI)); return __problems")
        try await picture("1-board.png")

        // A name still being typed counts as soon as the file is saved.
        try press("View", "Board Panel")
        _ = try await js("const f = document.querySelector('[aria-label=\"Board name\"]'); f.focus(); f.select(); document.execCommand('insertText', false, 'Self Test')")
        report["editedWhileTyping"] = document.isDocumentEdited
        await withCheckedContinuation { done in document.finishTyping { done.resume() } }
        report["editedAfterTyping"] = document.isDocumentEdited
        report["suggestedName"] = document.suggestedName
        _ = try await js("document.activeElement.blur()")
        try press("Edit", "Undo")
        try await until("undo reaches the file") { !document.isDocumentEdited }
        try press("Edit", "Redo")
        try await until("redo reaches the file") { document.isDocumentEdited }

        window.testFile = model
        try press("File", "Import Shell…")
        try await until("the shell is in the project") { document.json.contains("\"shells\": [\n") }
        try await until("the 3D view is up") { try await js("return !document.getElementById('pcb-stage-3d').hidden && !!document.getElementById('pcb-shell-fit')") as? Bool == true }
        _ = try await js("document.getElementById('pcb-3d-spin').click()")
        report["fit"] = try await js("return document.getElementById('pcb-shell-fit').textContent")
        try await picture("2-shell.png")
        window.window?.appearance = NSAppearance(named: .darkAqua)
        try press("View", "2D Layout")
        try await picture("3-dark.png")
        window.window?.setContentSize(NSSize(width: 940, height: 560))
        try await picture("4-small.png")

        var files: [String] = []
        for title in ["Gerbers and Drill Files (ZIP)…", "Parts List (CSV)…", "Pick and Place (CSV)…", "Picture (SVG)…"] {
            let before = files.count
            window.testExport = { name, data in
                try? data.write(to: folder.appendingPathComponent(name))
                files.append(name)
            }
            try press("File", title)
            try await until(title) { files.count > before }
        }
        report["exports"] = files

        let copy = folder.appendingPathComponent("saved.pcb.json")
        try await document.save(to: copy, ofType: BoardDocument.fileType, for: .saveAsOperation)
        report["cleanAfterSaving"] = !document.isDocumentEdited
        report["problems"] = try await js("return __problems")
        // The outline is fine, so the app opens a window, but the 3D model inside is broken and the studio says no.
        let damaged = folder.appendingPathComponent("damaged.pcb.json")
        let text = try String(contentsOf: copy, encoding: .utf8).replacingOccurrences(of: "\"vertices\": \"", with: "\"vertices\": \"zzzz")
        try text.write(to: damaged, atomically: true, encoding: .utf8)
        let broken = try BoardDocument(contentsOf: damaged, ofType: BoardDocument.fileType)
        NSDocumentController.shared.addDocument(broken)
        broken.makeWindowControllers()
        report["refused"] = await withCheckedContinuation { done in refused = { done.resume(returning: $0) }; broken.showWindows() }
        report["damagedUntouched"] = try String(contentsOf: damaged, encoding: .utf8) == text && !NSDocumentController.shared.documents.contains(broken)
        report["reachesInternet"] = try await js("try { await fetch('https://example.com'); return true } catch { return false }")
        return report
    }

    private static func finish(_ report: [String: Any]) -> Never {
        let data = (try? JSONSerialization.data(withJSONObject: report, options: [.sortedKeys])) ?? Data()
        FileHandle.standardOutput.write(data + Data("\n".utf8))
        exit(report["error"] == nil ? 0 : 1)
    }
}
