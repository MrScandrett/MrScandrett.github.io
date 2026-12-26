import AppKit
import CoreMIDI
import PDFKit
import WebKit

/// `FAKE_BOOK_SELFTEST` in the environment, holding a step (`first` or `again`), a folder, and files to open, on a line each. Uses the
/// real window, menus, printing and saving, and leaves the results and pictures in the folder. tests/selftest.mjs checks them, and runs it in
/// a copy of the app with its own name, so nobody's songs are touched.
enum SelfTest {
    private static let words = ProcessInfo.processInfo.environment["FAKE_BOOK_SELFTEST"]?.components(separatedBy: "\n") ?? []
    static var wanted: Bool { !words.isEmpty }
    /// Notes every script error and blocked file from the very start.
    static let watcher = WKUserScript(source: """
        window.__problems = [];
        addEventListener('error', e => __problems.push(e.message || 'did not load: ' + (e.target.src || e.target.href)), true);
        addEventListener('unhandledrejection', e => __problems.push('promise: ' + (e.reason && e.reason.message || e.reason)));
        addEventListener('securitypolicyviolation', e => __problems.push('blocked: ' + e.violatedDirective + ' ' + e.blockedURI));
        """, injectionTime: .atDocumentStart, forMainFrameOnly: true)

    static func run(_ book: BookWindow) {
        guard words.count >= 2 else { finish(["error": "Needs a step and a folder."]) }
        DispatchQueue.main.asyncAfter(deadline: .now() + 60) { finish(["error": "Took longer than a minute.", "missing": AppFiles.missing]) }
        let folder = URL(fileURLWithPath: words[1], isDirectory: true), files = words.dropFirst(2).map { URL(fileURLWithPath: $0) }
        Task { @MainActor in
            do {
                if !book.isReady { await withCheckedContinuation { done in book.whenReady = { done.resume() } } }
                var report = words[0] == "again" ? try await again(book) : try await first(book, folder, files)
                report["problems"] = try await book.web.callAsyncJavaScript("return __problems", arguments: [:], in: nil, contentWorld: .page)
                report["missing"] = AppFiles.missing
                await withCheckedContinuation { done in book.settle { done.resume() } }
                finish(report)
            } catch { finish(["error": "\(error)", "missing": AppFiles.missing]) }
        }
    }

    @MainActor
    private static func again(_ book: BookWindow) async throws -> [String: Any] {
        let kept = try await book.web.callAsyncJavaScript("return { imports: (await FakeBook.savedImports()).map(t => t.title), tempo: FakeBook.state().opts.tempo, tune: FakeBook.state().tune.raw.title }",
                                                          arguments: [:], in: nil, contentWorld: .page)
        return ["kept": kept ?? NSNull()]
    }

    @MainActor
    private static func first(_ book: BookWindow, _ folder: URL, _ files: [URL]) async throws -> [String: Any] {
        var report: [String: Any] = [:]
        func js(_ code: String, _ values: [String: Any] = [:]) async throws -> Any? { try await book.web.callAsyncJavaScript(code, arguments: values, in: nil, contentWorld: .page) }
        func fail(_ why: String) -> NSError { NSError(domain: "SelfTest", code: 1, userInfo: [NSLocalizedDescriptionKey: why]) }
        func until(_ what: String, _ test: () async throws -> Bool) async throws {
            for _ in 0..<200 { if try await test() { return }; try await Task.sleep(nanoseconds: 50_000_000) }
            throw fail("Never happened: \(what)")
        }
        func holds(_ code: String, _ values: [String: Any] = [:]) async throws -> Bool { try await js("return !!(\(code))", values) as? Bool == true }
        func press(_ menu: String, _ title: String) throws {
            guard let item = NSApp.mainMenu?.item(withTitle: menu)?.submenu?.item(withTitle: title), let action = item.action,
                  let target = item.target as? NSObject, target.responds(to: action) else { throw fail("No item \(menu) > \(title)") }
            target.perform(action, with: item)
        }
        func picture(_ name: String) async throws {
            try await Task.sleep(nanoseconds: 500_000_000)
            let image = try await book.web.takeSnapshot(configuration: nil)
            if let tiff = image.tiffRepresentation, let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]) {
                try png.write(to: folder.appendingPathComponent(name))
            }
        }

        NSApp.activate(ignoringOtherApps: true) // a window behind others is drawn late
        report["tunes"] = try await js("return FakeBook.lessonLibrary().length")
        try await picture("1-first-look.png")

        // The band plays: the audio clock runs and sound comes out.
        _ = try await js("""
            const connect = AudioNode.prototype.connect;
            AudioNode.prototype.connect = function (to, ...rest) {
              if (to === this.context.destination) { window.__ear ||= this.context.createAnalyser(); connect.call(this, __ear); }
              return connect.call(this, to, ...rest);
            };
            window.__loud = () => { if (!window.__ear) return 0; const a = new Float32Array(__ear.fftSize); __ear.getFloatTimeDomainData(a); return Math.max(...a.map(Math.abs)); };
            """)
        try press("Tune", "Play or Stop")
        try await until("the tune plays") { try await holds("FakeBook.state().playing") }
        try await until("sound comes out") { try await holds("__loud() > 0.01") }
        try press("Tune", "Play or Stop")
        try await until("the tune stops") { try await holds("!FakeBook.state().playing") }

        try press("View", "Band Settings")
        try await until("the Band tab is open") { try await holds("document.querySelector('#fbTab-band').getAttribute('aria-selected') === 'true'") }
        try await picture("2-settings.png")
        try press("Fake Book Studio", "Settings")
        try press("Tune", "Find a Tune")
        try await until("the tune list is open") { try await holds("document.activeElement.matches('[data-fb-library-search]')") }
        try await picture("3-tunes.png")
        _ = try await js("document.querySelector('.fb-library-wrap').open = false")

        // Settings undo from the menu, and one that has to be there next time.
        _ = try await js("const t = document.querySelector('.fb-tempo input[type=number]'); t.value = 131; t.dispatchEvent(new Event('input', { bubbles: true })); t.dispatchEvent(new Event('change', { bubbles: true })); document.activeElement.blur()")
        try await until("the tempo changed") { try await holds("FakeBook.state().opts.tempo === 131") }
        try await Task.sleep(nanoseconds: 300_000_000)
        try press("Edit", "Undo")
        try await until("undo works") { try await holds("FakeBook.state().opts.tempo !== 131") }

        // Paper.
        func printOut(_ name: String) async throws -> Int {
            let file = folder.appendingPathComponent(name)
            book.testPrint = file
            await withCheckedContinuation { done in
                book.testPrinted = { done.resume() }
                Task { _ = try? await js("document.querySelector('[data-fb-print]').click(); document.querySelector('[data-handouts] [name=single]').click()") }
            }
            try await until("the paper version is cleared away") { try await holds("!document.body.classList.contains('fb-printing')") }
            return PDFDocument(url: file)?.pageCount ?? 0
        }
        report["sheetPages"] = try await printOut("printed.pdf")

        // Files.
        book.testSave = folder
        try press("File", "Export as MIDI…")
        try await until("the MIDI file is saved") { try FileManager.default.contentsOfDirectory(atPath: folder.path).contains { $0.hasSuffix(".mid") } }
        for file in files {
            let before = try await js("return FakeBook.state().tune.raw.title") as? String ?? ""
            book.open(file)
            do { try await until("\(file.lastPathComponent) opens") { try await holds("FakeBook.state().tune.raw.title !== title", ["title": before]) } }
            catch { throw fail("\(file.lastPathComponent): \(try await js("return document.querySelector('[data-fb-import-feedback]').textContent + ' ' + __problems.join('; ')") ?? "")") }
            if file.pathExtension.hasPrefix("gp") {
                try? await until("the original score is ready") { try await holds("/^Ready/.test(document.querySelector('[data-gp-status]').textContent)") }
                report["guitarPro"] = try await js("return document.querySelector('[data-gp-status]').textContent")
            }
            report["opened"] = try await js("return FakeBook.state().tune.raw.title")
        }
        report["title"] = book.window?.title
        try await picture("4-opened.png")
        report["scorePages"] = try await printOut("score.pdf") // a long one: whole lines of music, over several pages

        book.open(folder.appendingPathComponent("printed.pdf"))
        try await until("the PDF is in view") { try await holds("document.querySelector('[data-pdf-desk]').getBoundingClientRect().top < innerHeight / 2") }
        try await until("the PDF is drawn") { try await holds("[...document.querySelectorAll('canvas')].some(c => c.offsetParent && c.width > 200)") }
        try await picture("5-pdf.png")

        // A keyboard made of software, playing middle C.
        var client = MIDIClientRef(), source = MIDIEndpointRef()
        MIDIClientCreateWithBlock("Test" as CFString, &client, nil)
        MIDISourceCreateWithProtocol(client, "Test Keyboard" as CFString, ._1_0, &source)
        _ = try await js("window.__notes = []; const access = await navigator.requestMIDIAccess(); const listen = () => access.inputs.forEach(p => { if (p.name.includes('Test Keyboard')) p.onmidimessage = e => __notes.push([...e.data]); }); access.onstatechange = listen; listen()")
        try await until("the keyboard is heard") {
            var list = MIDIEventList()
            let packet = MIDIEventListInit(&list, ._1_0)
            var word: UInt32 = 0x2090_3C64
            _ = MIDIEventListAdd(&list, MemoryLayout<MIDIEventList>.size, packet, 0, 1, &word)
            MIDIReceivedEventList(source, &list)
            return try await holds("__notes.length")
        }
        report["note"] = try await js("return __notes[0]")
        MIDIClientDispose(client)

        // Links.
        report["shared"] = try await js("return FakeBookApp.openLink('Try this: https://mrscandrett.fun/lessons/music/theory/fake-book.html#tune=' + FakeBook.lessonLibrary()[5].id)")
        try await until("the shared tune opens") { try await holds("FakeBook.state().tune.raw.id === FakeBook.lessonLibrary()[5].id") }
        report["notALink"] = try await js("return FakeBookApp.openLink('hello')")
        _ = try await js("document.querySelectorAll('.fb-share-notice input').forEach(i => i.remove())")
        report["website"] = BookWindow.webAddress(URL(string: "fake-book://app/lessons/music/instruments/drums.html#x")!)?.absoluteString
        report["microphone"] = try await holds("navigator.mediaDevices && navigator.mediaDevices.getUserMedia")
        report["reachesInternet"] = try await js("try { await fetch('https://example.com', { mode: 'no-cors' }); return true } catch { return false }")

        book.window?.appearance = NSAppearance(named: .darkAqua)
        book.window?.setContentSize(NSSize(width: 760, height: 520))
        try await picture("6-small.png")
        return report
    }

    private static func finish(_ report: [String: Any]) -> Never {
        let data = (try? JSONSerialization.data(withJSONObject: report, options: [.sortedKeys])) ?? Data()
        FileHandle.standardOutput.write(data + Data("\n".utf8))
        exit(report["error"] == nil ? 0 : 1)
    }
}
