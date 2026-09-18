import Foundation

enum Endpoint {
    case login(email: String, password: String)
    case getUserProfile(userId: String)
    case updateProfile(userId: String, data: ProfileData)
    case getMessages(page: Int, limit: Int)

    var path: String {
        switch self {
        case .login: return "/auth/login"
        case .getUserProfile(let userId): return "/users/\(userId)"
        case .updateProfile(let userId, _): return "/users/\(userId)"
        case .getMessages: return "/messages/threads"
        }
    }

    var method: HTTPMethod {
        switch self {
        case .login, .updateProfile: return .post
        case .getUserProfile, .getMessages: return .get
        }
    }

    var headers: [String: String] {
        var headers = [
            "Content-Type": "application/json",
            "X-Platform": "ios",
            "X-App-Version": TokenManager.shared.appVersion,
            "X-Device-ID": TokenManager.shared.deviceId,
        ]
        if let token = TokenManager.shared.accessToken {
            headers["Authorization"] = "Bearer \(token)"
        }
        return headers
    }

    var body: Data? {
        switch self {
        case .login(let email, let password):
            return try? JSONEncoder().encode(["email": email, "password": password])
        case .updateProfile(_, let data):
            return try? JSONEncoder().encode(data)
        default:
            return nil
        }
    }
}
