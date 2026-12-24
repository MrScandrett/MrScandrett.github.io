// A pretend MIDI keyboard for the self-test: plays middle C over and over until it is stopped.
// midi-source <name> [channel 1-16]
import CoreMIDI
import Foundation

let name = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "Test Keyboard"
let channel = UInt8((CommandLine.arguments.count > 2 ? Int(CommandLine.arguments[2]) ?? 1 : 1) - 1)
var client = MIDIClientRef(), source = MIDIEndpointRef()
guard MIDIClientCreate(name as CFString, nil, nil, &client) == noErr, MIDISourceCreate(client, name as CFString, &source) == noErr else { exit(1) }

func send(_ bytes: [UInt8]) {
    var list = MIDIPacketList()
    let first = MIDIPacketListInit(&list)
    _ = MIDIPacketListAdd(&list, MemoryLayout<MIDIPacketList>.size, first, mach_absolute_time(), bytes.count, bytes)
    MIDIReceived(source, &list)
}

let end = Date().addingTimeInterval(60)     // never outlives a test that crashed
while Date() < end {
    send([0x90 | channel, 60, 100]); Thread.sleep(forTimeInterval: 0.2)
    send([0x80 | channel, 60, 0]); Thread.sleep(forTimeInterval: 0.2)
}
