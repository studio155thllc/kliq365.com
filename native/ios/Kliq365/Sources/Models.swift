import Foundation

struct FeedPage: Decodable {
    let items: [FeedItem]
    let nextCursor: Int
}

struct FeedItem: Decodable, Identifiable, Hashable {
    let postId: String
    let authorId: String
    let reason: String
    let createdAt: Date
    let score: Double

    var id: String { postId }
}

struct KliqNotification: Decodable, Identifiable, Hashable {
    let id: String
    let kind: String
    let title: String
    let body: String?
    let link: String?
    let readAt: Date?
    let createdAt: Date
}

struct NotificationsResponse: Decodable {
    let notifications: [KliqNotification]
}

struct GraphCounts: Decodable {
    let followers: Int
    let following: Int
}

struct SignalRequest: Encodable {
    let postId: String
    let authorId: String?
    let kind: String
    let dwellMs: Int
}

struct SessionResponse: Decodable {
    let token: String
    let user: SessionUser
}

struct SessionUser: Decodable, Hashable {
    let id: String
    let username: String
    let displayName: String?
    let avatarUrl: String?
}
