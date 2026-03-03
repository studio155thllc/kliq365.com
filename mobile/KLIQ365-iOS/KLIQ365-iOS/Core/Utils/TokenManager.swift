import Foundation

final class TokenManager {
    static let shared = TokenManager()
    private let key = "kliq365_access_token"

    var accessToken: String? {
        get { UserDefaults.standard.string(forKey: key) }
        set { UserDefaults.standard.set(newValue, forKey: key) }
    }

    private init() {}
}
