import Foundation

class WebSocketManager: NSObject {
    static let shared = WebSocketManager()

    private var webSocketTask: URLSessionWebSocketTask?
    private let url = URL(string: "wss://api.kliq365.com/ws")!

    override private init() {
        super.init()
    }

    func connect() {
        let session = URLSession(configuration: .default)
        webSocketTask = session.webSocketTask(with: url)
        webSocketTask?.resume()
        receiveMessage()
    }

    func disconnect() {
        webSocketTask?.cancel(with: .goingAway, reason: nil)
    }

    func send(message: String) {
        let msg = URLSessionWebSocketTask.Message.string(message)
        webSocketTask?.send(msg) { error in
            if let error = error {
                print("WebSocket send error: \(error)")
            }
        }
    }

    private func receiveMessage() {
        webSocketTask?.receive { [weak self] result in
            switch result {
            case .success(let message):
                switch message {
                case .string(let text):
                    print("Received: \(text)")
                    NotificationCenter.default.post(name: .newMessageReceived, object: text)
                case .data(let data):
                    print("Received data: \(data)")
                @unknown default:
                    break
                }
                self?.receiveMessage()
            case .failure(let error):
                print("WebSocket receive error: \(error)")
            }
        }
    }
}

extension Notification.Name {
    static let newMessageReceived = Notification.Name("newMessageReceived")
}
