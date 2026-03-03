import Foundation

struct MessageEntity: Codable {
    let id: String
    let content: String
    let timestamp: Date
    let senderId: String
    let isRead: Bool

    func toMessage() -> Message {
        Message(id: id, content: content, timestamp: timestamp, senderId: senderId)
    }
}

extension Message {
    func toEntity() -> MessageEntity {
        MessageEntity(id: id, content: content, timestamp: timestamp, senderId: senderId, isRead: false)
    }
}
