import Foundation

final class TokenManager {
    static let shared = TokenManager()
    private let accessKey = "kliq365_access_token"
    private let refreshKey = "kliq365_refresh_token"
    private let deviceKey = "kliq365_device_id"

    var accessToken: String? {
        get { UserDefaults.standard.string(forKey: accessKey) }
        set { UserDefaults.standard.set(newValue, forKey: accessKey) }
    }

    var refreshToken: String? {
        get { UserDefaults.standard.string(forKey: refreshKey) }
        set { UserDefaults.standard.set(newValue, forKey: refreshKey) }
    }

    var deviceId: String {
        if let existing = UserDefaults.standard.string(forKey: deviceKey) {
            return existing
        }
        let id = UUID().uuidString
        UserDefaults.standard.set(id, forKey: deviceKey)
        return id
    }

    let appVersion = "1.0.0"

    private init() {}
}
