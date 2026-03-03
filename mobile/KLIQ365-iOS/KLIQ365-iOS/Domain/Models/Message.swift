import Foundation

struct Message: Identifiable, Codable, Equatable {
    let id: String
    let content: String
    let timestamp: Date
    let senderId: String
}

struct MessagesResponse: Decodable {
    let messages: [Message]
}
