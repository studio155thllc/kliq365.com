import Foundation

struct Message: Identifiable, Codable, Equatable {
    let id: String
    let content: String
    let timestamp: Date
    let senderId: String
}

struct MessageThreadDTO: Decodable {
    let id: String
    let recipient: MobileAuthorDTO
    let lastMessage: String
    let unreadCount: Int
    let updatedAt: String?

    enum CodingKeys: String, CodingKey {
        case id, recipient
        case lastMessage = "last_message"
        case unreadCount = "unread_count"
        case updatedAt = "updated_at"
    }
}

struct MobileAuthorDTO: Decodable {
    let id: String
    let username: String
    let avatar: String?
}

struct MessageThreadsResponse: Decodable {
    let threads: [MessageThreadDTO]
}
