import Foundation

enum UserManager {
    static var currentUserId: String {
        UserDefaults.standard.string(forKey: "kliq365_user_id") ?? "local-user"
    }
    static func setCurrentUserId(_ id: String) {
        UserDefaults.standard.set(id, forKey: "kliq365_user_id")
    }
}
