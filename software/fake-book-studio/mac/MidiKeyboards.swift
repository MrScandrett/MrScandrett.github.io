import CoreMIDI
import Foundation

/// Every MIDI keyboard plugged into the Mac, and the notes they send. Used only after the page asks.
final class MidiKeyboards {
    private var client = MIDIClientRef(), port = MIDIPortRef()
    private var connected: [String: MIDIEndpointRef] = [:]
    private let changed: ([[String: String]]) -> Void
    private let played: (String, [UInt8]) -> Void

    /// Both are called on the main thread.
    init(changed: @escaping ([[String: String]]) -> Void, played: @escaping (String, [UInt8]) -> Void) {
        self.changed = changed
        self.played = played
        MIDIClientCreateWithBlock("Fake Book Studio" as CFString, &client) { [weak self] note in
            if note.pointee.messageID == .msgSetupChanged { DispatchQueue.main.async { self?.refresh() } }
        }
        MIDIInputPortCreateWithProtocol(client, "Keyboards" as CFString, ._1_0, &port) { [weak self] list, source in
            let id = String(UInt(bitPattern: source))
            var notes: [[UInt8]] = []
            for packet in list.unsafeSequence() {
                for word in packet.sequence() where word >> 28 == 2 { // one MIDI 1.0 channel message in one word
                    notes.append([UInt8(word >> 16 & 0xff), UInt8(word >> 8 & 0xff), UInt8(word & 0xff)])
                }
            }
            DispatchQueue.main.async { notes.forEach { self?.played(id, $0) } }
        }
        refresh()
    }

    deinit { MIDIClientDispose(client) }

    private func refresh() {
        var now: [String: MIDIEndpointRef] = [:], names: [[String: String]] = []
        for i in 0..<MIDIGetNumberOfSources() {
            let source = MIDIGetSource(i), id = String(source)
            var name: Unmanaged<CFString>?
            MIDIObjectGetStringProperty(source, kMIDIPropertyDisplayName, &name)
            now[id] = source
            names.append(["id": id, "name": name?.takeRetainedValue() as String? ?? "MIDI keyboard"])
            if connected[id] == nil { MIDIPortConnectSource(port, source, UnsafeMutableRawPointer(bitPattern: UInt(source))) }
        }
        for (id, source) in connected where now[id] == nil { MIDIPortDisconnectSource(port, source) }
        connected = now
        changed(names)
    }
}
