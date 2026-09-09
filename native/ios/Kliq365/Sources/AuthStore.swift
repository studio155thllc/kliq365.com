import Foundation
import Security

/// Session storage backed by the iOS Keychain (never UserDefaults for tokens).
actor AuthStore {
    static let shared = AuthStore()

    private let service = "com.kliq365.app.session"
    private let account = "access-token"
    private var cached: String?

    var accessToken: String? {
        if let cached { return cached }
        cached = readKeychain()
        return cached
    }

    func signIn(email: String, password: String) async throws -> SessionUser {
        struct Body: Encodable { let email: String; let password: String }
        let session = try await APIClient.shared.post(
            "/api/auth/login",
            body: Body(email: email, password: password),
            as: SessionResponse.self
        )
        store(token: session.token)
        return session.user
    }

    func signOut() {
        cached = nil
        SecItemDelete(baseQuery() as CFDictionary)
    }

    private func store(token: String) {
        cached = token
        var query = baseQuery()
        SecItemDelete(query as CFDictionary)
        query[kSecValueData as String] = Data(token.utf8)
        query[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
        SecItemAdd(query as CFDictionary, nil)
    }

    private func readKeychain() -> String? {
        var query = baseQuery()
        query[kSecReturnData as String] = true
        query[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    private func baseQuery() -> [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
        ]
    }
}
