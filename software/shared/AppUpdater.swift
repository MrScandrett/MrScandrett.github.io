import AppKit
import CryptoKit
import Security

/// Asks the website for a newer version of this app, and puts it in place when the app quits. Every Mac app here uses this one file.
///
/// The website's list (downloads/app-updates.json) is signed. An app installs only what the key inside it (Info.plist, from stamp.sh)
/// vouches for, so changing the website or a release is not enough to put software on anyone's Mac. software/README.md has the steps.
public final class AppUpdater: NSObject {
    static let shared = AppUpdater()
    static let site = URL(string: "https://mrscandrett.fun/")!

    struct Release: Decodable { let name, version, page: String; let macos, url, sha256, bundle, notes: String?; let size: Int? }
    private struct Feed: Decodable { let payload: String; let signature: String? }
    private struct Payload: Decodable { let schema: Int; let apps: [String: Release] }
    struct Problem: LocalizedError { let errorDescription: String?; init(_ why: String) { errorDescription = why } }

    private let info = Bundle.main.infoDictionary ?? [:]
    private lazy var id = info["ClassroomUpdateID"] as? String
    private lazy var version = info["CFBundleShortVersionString"] as? String ?? "0"
    /// Only the updater's own test sets this, in a copy of the app: it answers yes to everything and keeps notes beside the list.
    private lazy var testFeed = (info["ClassroomUpdateFeed"] as? String).flatMap(URL.init(string:))
    private lazy var session: URLSession = {
        let settings = URLSessionConfiguration.ephemeral
        settings.timeoutIntervalForRequest = 15
        settings.httpAdditionalHeaders = ["User-Agent": "ClassroomOS-Updater"] // says nothing about the person or the Mac
        return URLSession(configuration: settings)
    }()
    private var quit: () -> Void = { NSApp.terminate(nil) }
    private var busy = false
    private var progress: ProgressWindow?

    /// The new version, unpacked and checked, waiting for the app to quit.
    private static var ready: (app: URL, reopenUntil: Date)?

    // MARK: Asking

    /// Call once the first window is up. Looks once a day, and says nothing unless there is a new version.
    /// `quit` must be the app's own careful way out, the one that asks about unsaved work.
    func start(quit: (() -> Void)? = nil) {
        if let quit { self.quit = quit }
        guard id != nil else { return }
        let memory = UserDefaults.standard
        if let why = memory.string(forKey: "UpdateFailed") {
            memory.removeObject(forKey: "UpdateFailed")
            offerPage("The update couldn’t be installed.", why, page: nil)
        }
        let last = memory.object(forKey: "UpdateChecked") as? Date ?? .distantPast
        let off = memory.object(forKey: "UpdateCheck") as? Bool == false // a school can set this for a managed Mac
        guard testFeed != nil || (!off && abs(last.timeIntervalSinceNow) > 86_400) else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + (testFeed == nil ? 4 : 1)) { self.check(asked: false) }
    }

    @objc func checkForUpdates(_ sender: Any?) { check(asked: true) }

    private var manualInstall = false
    private var status = "No successful check this session"

    fileprivate func studioStatus() -> String {
        if Self.ready != nil { return "Update ready on quit" }
        if busy { return progress == nil ? "Checking for updates…" : "Downloading update…" }
        return status
    }

    fileprivate func check(asked: Bool, install: Bool = false) {
        guard !busy else {
            if asked { tell("Update in progress", studioStatus()) }
            return
        }
        manualInstall = install
        guard Self.ready == nil else { return quitToInstall() }
        busy = true
        let feed = testFeed ?? Self.site.appendingPathComponent("downloads/app-updates.json")
        session.dataTask(with: URLRequest(url: feed, cachePolicy: .reloadIgnoringLocalCacheData)) { data, response, error in
            let answer = Result<Release, Error> {
                if let error { throw error }
                guard (response as? HTTPURLResponse)?.statusCode ?? 200 == 200, let data else { throw Problem("The website didn’t answer.") }
                return try self.read(data)
            }
            Self.onMain { self.busy = false; self.answered(answer, asked: asked) }
        }.resume()
    }

    /// Not DispatchQueue.main: it stops while one of its blocks waits for an answer or for the app to quit, and Fake Book Studio needs it
    /// to finish saving as it quits.
    private static func onMain(_ work: @escaping () -> Void) {
        CFRunLoopPerformBlock(CFRunLoopGetMain(), CFRunLoopMode.commonModes.rawValue, work)
        CFRunLoopWakeUp(CFRunLoopGetMain())
    }

    private func read(_ data: Data) throws -> Release {
        let feed = try JSONDecoder().decode(Feed.self, from: data)
        guard let key = Data(base64Encoded: info["ClassroomUpdateKey"] as? String ?? ""),
              let signature = Data(base64Encoded: feed.signature ?? ""),
              try Curve25519.Signing.PublicKey(rawRepresentation: key).isValidSignature(signature, for: Data(feed.payload.utf8)) else {
            throw Problem("The list of updates isn’t signed by Mr. Scandrett, so it was ignored.")
        }
        let payload = try JSONDecoder().decode(Payload.self, from: Data(feed.payload.utf8))
        guard payload.schema == 1, let id, let release = payload.apps[id] else { throw Problem("This app isn’t in the list of updates.") }
        return release
    }

    private func answered(_ answer: Result<Release, Error>, asked: Bool) {
        let memory = UserDefaults.standard
        switch answer {
        case .failure(let error):
            note("refused: \(error.localizedDescription)")
            status = "Last update check failed"
            if asked { tell("Couldn’t check for updates.", error.localizedDescription) }
        case .success(let release):
            memory.set(Date(), forKey: "UpdateChecked")
            let ordering = release.version.compare(version, options: .numeric)
            status = ordering == .orderedSame ? "Up to date • " + version
                : ordering == .orderedAscending ? "Ahead of public release " + release.version
                : "Update available • " + release.version
            guard ordering == .orderedDescending else {
                note("current: \(version)")
                if asked { tell(status, "\(release.name) \(version)") }
                return
            }
            if !asked, memory.string(forKey: "UpdateSkipped") == release.version || NSApp.modalWindow != nil { return }
            offer(release)
        }
    }

    // MARK: Offering

    private func offer(_ release: Release) {
        let title = "\(release.name) \(release.version) is available."
        let news = ["You have \(version).", release.notes].compactMap { $0 }.joined(separator: "\n\n")
        if let macos = release.macos, !runs(on: macos) {
            return offerPage(title, "\(news)\n\nIt needs macOS \(macos) or later.", page: release.page)
        }
        guard release.url != nil, canReplaceItself else {
            return offerPage(title, "\(news)\n\nThis copy can’t update itself where it is. Download the new one, or move the app to Applications and open it again.", page: release.page)
        }
        if testFeed != nil || manualInstall { return download(release) }
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = news
        for button in ["Update", "Later", "Skip This Version"] { alert.addButton(withTitle: button) }
        switch alert.runModal() {
        case .alertFirstButtonReturn: download(release)
        case .alertThirdButtonReturn: UserDefaults.standard.set(release.version, forKey: "UpdateSkipped")
        default: break
        }
    }

    private func runs(on macos: String) -> Bool {
        let n = macos.split(separator: ".").map { Int($0) ?? 0 } + [0, 0]
        return ProcessInfo.processInfo.isOperatingSystemAtLeast(OperatingSystemVersion(majorVersion: n[0], minorVersion: n[1], patchVersion: 0))
    }

    /// False for a student who isn't an administrator, and for an app opened straight from Downloads, which macOS runs from a read-only copy.
    private var canReplaceItself: Bool {
        let app = Bundle.main.bundleURL, files = FileManager.default
        return files.isWritableFile(atPath: app.path) && files.isWritableFile(atPath: app.deletingLastPathComponent().path)
    }

    // MARK: Getting it

    private func download(_ release: Release) {
        guard let url = release.url.flatMap(URL.init(string:)), url.scheme == "https" || testFeed != nil else {
            return failed(Problem("The download address is wrong."), release)
        }
        busy = true
        let task = session.downloadTask(with: url) { file, response, error in
            let result = Result<URL, Error> {
                if let error { throw error }
                guard (response as? HTTPURLResponse)?.statusCode ?? 200 == 200, let file else { throw Problem("The download isn’t there.") }
                return try self.unpack(file, release)
            }
            Self.onMain {
                self.busy = false
                self.progress?.close()
                self.progress = nil
                switch result {
                case .success(let app):
                    Self.ready = (app, .distantPast)
                    atexit { AppUpdater.install() }
                    self.quitToInstall()
                case .failure(let error as URLError) where error.code == .cancelled: break
                case .failure(let error): self.failed(error, release)
                }
            }
        }
        progress = ProgressWindow("Downloading \(release.name) \(release.version)…", task)
        task.resume()
    }

    /// Checks the download against the signed list, unpacks it beside this app, and checks the app that comes out.
    private func unpack(_ zip: URL, _ release: Release) throws -> URL {
        let data = try Data(contentsOf: zip, options: .mappedIfSafe)
        let hash = SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
        guard data.count == release.size, hash == release.sha256 else { throw Problem("The download is damaged or isn’t the right file.") }

        let files = FileManager.default
        let folder = try files.url(for: .itemReplacementDirectory, in: .userDomainMask, appropriateFor: Bundle.main.bundleURL, create: true)
        do {
            let ditto = Process()
            ditto.executableURL = URL(fileURLWithPath: "/usr/bin/ditto")
            ditto.arguments = ["-x", "-k", zip.path, folder.path]
            try ditto.run()
            ditto.waitUntilExit()
            let apps = try files.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil).filter { $0.pathExtension == "app" }
            guard ditto.terminationStatus == 0, apps.count == 1, let app = apps.first,
                  let plist = NSDictionary(contentsOf: app.appendingPathComponent("Contents/Info.plist")),
                  let bundle = plist["CFBundleIdentifier"] as? String, bundle == release.bundle, bundle == Bundle.main.bundleIdentifier,
                  plist["CFBundleShortVersionString"] as? String == release.version else { throw Problem("The download isn’t this app.") }
            var code: SecStaticCode?
            guard SecStaticCodeCreateWithPath(app as CFURL, [], &code) == errSecSuccess, let code,
                  SecStaticCodeCheckValidity(code, SecCSFlags(rawValue: kSecCSCheckAllArchitectures | kSecCSStrictValidate), nil) == errSecSuccess
            else { throw Problem("The new app is damaged.") }
            return app
        } catch {
            try? files.removeItem(at: folder)
            throw error
        }
    }

    private func failed(_ error: Error, _ release: Release) {
        note("refused: \(error.localizedDescription)")
        offerPage("\(release.name) couldn’t be updated.", error.localizedDescription + " Nothing was changed.", page: release.page)
    }

    // MARK: Putting it in place

    /// The app may stop here to ask about unsaved work. If the answer is Cancel, the update waits for the next time it quits.
    private func quitToInstall() {
        Self.ready?.reopenUntil = Date() + 300
        quit()
    }

    /// Runs as the very last thing the app does. Its files are read while it runs, so they can't be swapped any earlier.
    private static func install() {
        guard let (app, reopenUntil) = ready else { return }
        let home = Bundle.main.bundleURL
        do { _ = try FileManager.default.replaceItemAt(home, withItemAt: app, options: .usingNewMetadataOnly) } catch {
            UserDefaults.standard.set(error.localizedDescription, forKey: "UpdateFailed")
            UserDefaults.standard.synchronize()
        }
        try? FileManager.default.removeItem(at: app.deletingLastPathComponent())
        guard Date() < reopenUntil else { return }
        let opener = Process()
        opener.executableURL = URL(fileURLWithPath: "/bin/sh")
        opener.arguments = ["-c", "while /bin/kill -0 \"$1\" 2>/dev/null; do /bin/sleep 0.2; done; exec /usr/bin/open \"$2\"", "sh", "\(getpid())", home.path]
        try? opener.run()
    }

    // MARK: Words

    private func tell(_ title: String, _ words: String) {
        guard testFeed == nil else { return }
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = words
        alert.runModal()
    }

    private func offerPage(_ title: String, _ words: String, page: String?) {
        guard testFeed == nil else { return note("page: \(title)") }
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = words
        alert.addButton(withTitle: "Open Download Page")
        alert.addButton(withTitle: "Later")
        guard alert.runModal() == .alertFirstButtonReturn, let url = URL(string: page ?? "class-downloads.html", relativeTo: Self.site) else { return }
        NSWorkspace.shared.open(url.absoluteURL)
    }

    private func note(_ line: String) {
        guard let testFeed else { return }
        let log = testFeed.appendingPathExtension("log")
        let before = (try? String(contentsOf: log, encoding: .utf8)) ?? ""
        try? (before + line + "\n").write(to: log, atomically: true, encoding: .utf8)
    }
}

/// A small window with a bar and a Cancel button.
private final class ProgressWindow: NSObject {
    private let window = NSPanel(contentRect: NSRect(x: 0, y: 0, width: 340, height: 104), styleMask: [.titled], backing: .buffered, defer: false)
    private let task: URLSessionTask
    private var watch: NSKeyValueObservation?

    init(_ words: String, _ task: URLSessionTask) {
        self.task = task
        super.init()
        let bar = NSProgressIndicator()
        bar.isIndeterminate = false
        bar.maxValue = 1
        let cancel = NSButton(title: "Cancel", target: self, action: #selector(stop))
        cancel.keyEquivalent = "\u{1b}"
        let stack = NSStackView(views: [NSTextField(labelWithString: words), bar, cancel])
        stack.orientation = .vertical
        stack.edgeInsets = NSEdgeInsets(top: 14, left: 18, bottom: 14, right: 18)
        window.contentView = stack
        window.title = "Software Update"
        window.isReleasedWhenClosed = false
        window.center()
        window.makeKeyAndOrderFront(nil)
        watch = task.progress.observe(\.fractionCompleted) { progress, _ in
            let done = progress.fractionCompleted
            DispatchQueue.main.async { bar.doubleValue = done }
        }
    }

    @objc private func stop() { task.cancel() }
    func close() { watch = nil; window.close() }
}

// Music Lab Studio is written in C++ and calls these.
@_cdecl("classroomUpdaterStart") public func classroomUpdaterStart() { AppUpdater.shared.start() }
@_cdecl("classroomUpdaterCheck") public func classroomUpdaterCheck() { AppUpdater.shared.checkForUpdates(nil) }

// Music Lab supplies its save-aware quit path. A background check still requires consent.
@_cdecl("studioStartUpdates") public func studioStartUpdates(_ quit: @escaping @convention(c) () -> Void) {
    AppUpdater.shared.start(quit: { quit() })
}
@_cdecl("studioInstallUpdate") public func studioInstallUpdate() {
    AppUpdater.shared.check(asked: true, install: true)
}
@_cdecl("studioUpdateText") public func studioUpdateText(_ field: Int32, _ buffer: UnsafeMutablePointer<CChar>, _ capacity: Int32) {
    let info = Bundle.main.infoDictionary
    let text: String
    switch field {
    case 0: text = info?["CFBundleShortVersionString"] as? String ?? ""
    case 1: text = String((info?["StudioSourceID"] as? String ?? "").prefix(12))
    default: text = AppUpdater.shared.studioStatus()
    }
    if capacity > 0 { _ = text.withCString { strlcpy(buffer, $0, Int(capacity)) } }
}
