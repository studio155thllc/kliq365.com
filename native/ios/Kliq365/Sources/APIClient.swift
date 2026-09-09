import Foundation

/// Kliq365 REST client. Talks to the same Express/Postgres API as the web app.
/// Set `KLIQ_API_URL` in Info.plist (or scheme env) — no third-party SDKs.
actor APIClient {
    static let shared = APIClient()

    private let baseURL: URL
    private let session: URLSession
    private let decoder: JSONDecoder

    init() {
        let raw = Bundle.main.object(forInfoDictionaryKey: "KLIQ_API_URL") as? String
            ?? ProcessInfo.processInfo.environment["KLIQ_API_URL"]
            ?? "https://api.kliq365.com"
        baseURL = URL(string: raw)!

        let config = URLSessionConfiguration.default
        config.timeoutIntervalForRequest = 20
        config.waitsForConnectivity = true
        config.requestCachePolicy = .reloadRevalidatingCacheData
        session = URLSession(configuration: config)

        decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase
        decoder.dateDecodingStrategy = .iso8601
    }

    enum APIError: LocalizedError {
        case unauthorized
        case server(Int, String)

        var errorDescription: String? {
            switch self {
            case .unauthorized: return "Please sign in again."
            case let .server(code, message): return "Kliq365 error \(code): \(message)"
            }
        }
    }

    func get<T: Decodable>(_ path: String, as type: T.Type) async throws -> T {
        try await send(path, method: "GET", body: Optional<Empty>.none, as: type)
    }

    func post<B: Encodable, T: Decodable>(_ path: String, body: B, as type: T.Type) async throws -> T {
        try await send(path, method: "POST", body: body, as: type)
    }

    private struct Empty: Codable {}

    private func send<B: Encodable, T: Decodable>(
        _ path: String,
        method: String,
        body: B?,
        as _: T.Type
    ) async throws -> T {
        var request = URLRequest(url: baseURL.appendingPathComponent(path))
        request.httpMethod = method
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let token = await AuthStore.shared.accessToken {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        if method == "POST" {
            // Safe retries: the API replays the stored response for a repeated key.
            request.setValue(UUID().uuidString, forHTTPHeaderField: "Idempotency-Key")
        }
        if let body { request.httpBody = try JSONEncoder().encode(body) }

        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse else {
            throw APIError.server(-1, "No response")
        }
        if http.statusCode == 401 {
            await AuthStore.shared.signOut()
            throw APIError.unauthorized
        }
        guard (200..<300).contains(http.statusCode) else {
            throw APIError.server(http.statusCode, String(data: data, encoding: .utf8) ?? "")
        }
        return try decoder.decode(T.self, from: data)
    }
}
