import Foundation
import Network
import UniformTypeIdentifiers

// Serve the packaged ES modules under a stable loopback origin for WebKit storage.
final class Server {
    static let host = "127.0.0.1:48732"
    static let home = URL(string: "http://\(host)/model-studio.html")!
    let listener: NWListener
    let queue = DispatchQueue(label: "studio.http")
    let root = Bundle.main.resourceURL!.appendingPathComponent("studio").standardizedFileURL
    init() throws {
        let params = NWParameters.tcp
        params.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: 48732)
        listener = try NWListener(using: params)
    }
    func start(_ ready: @escaping (Bool) -> Void) {
        listener.stateUpdateHandler = { state in
            switch state {
            case .ready: DispatchQueue.main.async { ready(true) }
            case .failed: DispatchQueue.main.async { ready(false) }
            default: break
            }
        }
        listener.newConnectionHandler = { client in
            client.start(queue: self.queue)
            self.queue.asyncAfter(deadline: .now()+30) { client.cancel() }
            self.read(client, Data())
        }
        listener.start(queue: queue)
    }
    func read(_ client: NWConnection, _ buffer: Data) {
        client.receive(minimumIncompleteLength: 1, maximumLength: 16384) { chunk, _, done, error in
            guard let chunk, error == nil, buffer.count < 32768 else { client.cancel(); return }
            let bytes = buffer + chunk
            let request = String(decoding: bytes, as: UTF8.self)
            if !request.contains("\r\n\r\n") {
                if done { client.cancel() } else { self.read(client, bytes) }
                return
            }
            let lines = request.components(separatedBy: "\r\n")
            let parts = lines[0].split(separator: " ")
            var status = "404 Not Found", mime = "text/plain", data = Data()
            if parts.count == 3, parts[0] == "GET",
               lines.prefix(while: { !$0.isEmpty }).contains(where: { $0.lowercased() == "host: " + Server.host }),
               let path = URLComponents(string: String(parts[1]))?.path {
                let file = self.root.appendingPathComponent(path).standardizedFileURL
                if file.path.hasPrefix(self.root.path + "/"), let content = try? Data(contentsOf: file) {
                    data = content
                    status = "200 OK"
                    let ext = file.pathExtension
                    mime = ["mjs":"text/javascript","js":"text/javascript","wasm":"application/wasm","css":"text/css","html":"text/html; charset=utf-8"][ext] ?? UTType(filenameExtension: ext)?.preferredMIMEType ?? "application/octet-stream"
                }
            }
            let header = "HTTP/1.1 \(status)\r\nContent-Type: \(mime)\r\nContent-Length: \(data.count)\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n"
            client.send(content: Data(header.utf8)+data, completion: .contentProcessed { _ in client.cancel() })
        }
    }
}
