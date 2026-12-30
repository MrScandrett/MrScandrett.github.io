#!/bin/bash
# Verify a local candidate against the embedded public key without launching or replacing an app.
set -euo pipefail
cd "$(dirname "$0")/.."
zip="${1:?Pass the absolute path to Music-Lab-Studio-Mac.zip}"
feed="${2:-../../downloads/app-updates.json}"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
unzip -p "$zip" 'Music Lab Studio.app/Contents/Info.plist' > "$work/Info.plist"
cat ../shared/AppUpdater.swift > "$work/main.swift"
cat >> "$work/main.swift" <<'SWIFT'
import Foundation
extension AppUpdater {
    func verifyCandidate() throws {
        let args = CommandLine.arguments
        let signed = try Data(contentsOf: URL(fileURLWithPath: args[1]))
        let publicEntry = try read(signed)
        print("signed release:", publicEntry.version, "local:", version)
        var changed = String(decoding:signed, as:UTF8.self)
        changed = changed.replacingOccurrences(of:"Music Lab Studio", with:"Music Lab Studio!")
        if (try? read(Data(changed.utf8))) != nil { fatalError("accepted edited feed") }
        let zip = URL(fileURLWithPath:args[2])
        let bytes = try Data(contentsOf:zip)
        let hash = SHA256.hash(data:bytes).map { String(format:"%02x",$0) }.joined()
        func entry(_ digest:String, _ v:String) -> Release {
            Release(name:"Music Lab Studio", version:v, page:"music-lab.html",macos:nil,url:nil,sha256:digest,bundle:"org.classroomos.musiclabstudio",notes:nil,size:bytes.count)
        }
        if (try? unpack(zip,entry("bad",version))) != nil { fatalError("accepted wrong hash") }
        if (try? unpack(zip,entry(hash,"1.2.3.4"))) != nil { fatalError("accepted wrong version") }
        let verified = try unpack(zip,entry(hash,version))
        defer { try? FileManager.default.removeItem(at:verified.deletingLastPathComponent()) }
        print("PASS: signed feed, edited feed rejection, digest, bundle version, unpack, architecture signatures")
    }
}
try AppUpdater.shared.verifyCandidate()
SWIFT
xcrun swiftc -swift-version 5 "$work/main.swift" -Xlinker -sectcreate -Xlinker __TEXT -Xlinker __info_plist -Xlinker "$work/Info.plist" -o "$work/check"
"$work/check" "$feed" "$zip"
