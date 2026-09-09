import Foundation

/// Server-Sent Events client for /api/realtime/stream.
/// Auto-reconnects with backoff; publishes decoded frames to observers.
final class RealtimeClient: NSObject, URLSessionDataDelegate {
    static let shared = RealtimeClient()

    private var task: URLSessionDataTask?
    private var buffer = ""
    private var retryDelay: TimeInterval = 1
    private lazy var session = URLSession(configuration: .default, delegate: self, delegateQueue: nil)

    var onEvent: ((String, Data) -> Void)?

    func connect() {
        Task {
            guard let token = await AuthStore.shared.accessToken else { return }
            let base = Bundle.main.object(forInfoDictionaryKey: "KLIQ_API_URL") as? String
                ?? "https://api.kliq365.com"
            guard let url = URL(string: base + "/api/realtime/stream") else { return }
            var request = URLRequest(url: url)
            request.setValue("text/event-stream", forHTTPHeaderField: "Accept")
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
            request.timeoutInterval = .infinity
            task = session.dataTask(with: request)
            task?.resume()
        }
    }

    func disconnect() {
        task?.cancel()
        task = nil
    }

    func urlSession(_: URLSession, dataTask _: URLSessionDataTask, didReceive data: Data) {
        retryDelay = 1
        buffer += String(decoding: data, as: UTF8.self)
        while let range = buffer.range(of: "\n\n") {
            let frame = String(buffer[..<range.lowerBound])
            buffer.removeSubrange(..<range.upperBound)
            parse(frame)
        }
    }

    func urlSession(_: URLSession, task _: URLSessionTask, didCompleteWithError _: Error?) {
        let delay = retryDelay
        retryDelay = min(retryDelay * 2, 30)
        DispatchQueue.global().asyncAfter(deadline: .now() + delay) { [weak self] in
            self?.connect()
        }
    }

    private func parse(_ frame: String) {
        var name = "message"
        var payload = ""
        for line in frame.split(separator: "\n") {
            if line.hasPrefix("event: ") { name = String(line.dropFirst(7)) }
            if line.hasPrefix("data: ") { payload += line.dropFirst(6) }
        }
        guard !payload.isEmpty else { return }
        onEvent?(name, Data(payload.utf8))
    }
}
