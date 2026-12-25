import AppKit

/// One board in one file. The studio in the window owns the drawing; this keeps the latest copy of it as text, so macOS can save,
/// autosave, keep versions and warn about unsaved changes the way it does for any document.
@objc(BoardDocument)
final class BoardDocument: NSDocument {
    static let fileType = "public.json"
    static let maxBytes = 100_000_000

    /// The project as text: what a save writes. Empty until the studio has opened a new board.
    private(set) var json = ""
    private var savedJSON = ""
    var starter = "blank"
    private(set) var canUndo = false
    private(set) var canRedo = false
    var board: BoardWindow? { windowControllers.first as? BoardWindow }

    override class var autosavesInPlace: Bool { true }

    override init() {
        super.init()
        hasUndoManager = false // the studio has its own history
    }

    override func makeWindowControllers() { addWindowController(BoardWindow()) }

    // MARK: Reading and writing

    override func read(from data: Data, ofType typeName: String) throws {
        func refuse(_ why: String) -> NSError {
            NSError(domain: "PCBMakerStudio", code: 1, userInfo: [NSLocalizedDescriptionKey: why,
                NSLocalizedRecoverySuggestionErrorKey: "Boards are saved by PCB Maker Studio, here or on the website, and end in .pcb.json."])
        }
        guard data.count <= Self.maxBytes else { throw refuse("This file is too big to be a board.") }
        guard let text = String(data: data, encoding: .utf8),
              let project = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              project["board"] is [String: Any], project["components"] is [Any] else { throw refuse("This isn't a circuit board file.") }
        json = text
        savedJSON = text
        board?.open(text) // Revert, or going back to an older version
    }

    override func data(ofType typeName: String) throws -> Data {
        guard !json.isEmpty else {
            throw NSError(domain: "PCBMakerStudio", code: 2, userInfo: [NSLocalizedDescriptionKey: "The board is still opening. Try again in a moment."])
        }
        return Data(json.utf8)
    }

    override func save(to url: URL, ofType typeName: String, for operation: NSDocument.SaveOperationType, completionHandler: @escaping (Error?) -> Void) {
        let writing = json
        super.save(to: url, ofType: typeName, for: operation) { error in
            if error == nil, operation != .autosaveElsewhereOperation, operation != .saveToOperation { self.savedJSON = writing }
            completionHandler(error)
        }
    }

    /// `my-board.pcb.json`, the name the website uses.
    override func prepareSavePanel(_ panel: NSSavePanel) -> Bool {
        if fileURL == nil { panel.nameFieldStringValue = suggestedName + ".pcb.json" }
        return true
    }

    var suggestedName: String {
        let project = try? JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any]
        let title = (project?["board"] as? [String: Any])?["title"] as? String ?? ""
        let words = title.lowercased().components(separatedBy: CharacterSet.alphanumerics.inverted).filter { !$0.isEmpty }
        return words.isEmpty ? "my-board" : words.joined(separator: "-")
    }

    // MARK: From the studio

    /// The studio has opened the board. Its tidied copy is not an edit.
    func opened(_ text: String) {
        json = text
        savedJSON = text
        canUndo = false
        canRedo = false
    }

    func changed(_ text: String, canUndo: Bool, canRedo: Bool) {
        self.canUndo = canUndo
        self.canRedo = canRedo
        guard text != json else { return }
        json = text
        if text == savedJSON, fileURL != nil { updateChangeCount(.changeCleared) } else { updateChangeCount(.changeDone) }
    }

    // MARK: Finish typing first

    // A value still being typed into a box isn't on the board yet, so ask for it before saving or closing.

    override func save(_ sender: Any?) { finishTyping { super.save(sender) } }
    override func saveAs(_ sender: Any?) { finishTyping { super.saveAs(sender) } }
    override func duplicate(_ sender: Any?) { finishTyping { super.duplicate(sender) } }

    override func canClose(withDelegate delegate: Any, shouldClose selector: Selector?, contextInfo: UnsafeMutableRawPointer?) {
        finishTyping { super.canClose(withDelegate: delegate, shouldClose: selector, contextInfo: contextInfo) }
    }

    func finishTyping(then next: @escaping () -> Void) {
        guard let board, board.isReady else { return next() }
        board.commit { text in
            if let text { self.changed(text, canUndo: self.canUndo, canRedo: self.canRedo) }
            next()
        }
    }
}
