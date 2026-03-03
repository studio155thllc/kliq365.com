import Foundation

extension Endpoint {
    func url(baseURL: String) -> URL? {
        var components = URLComponents(string: baseURL)
        components?.path = path
        if case .getMessages(let page, let limit) = self {
            components?.queryItems = [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit))
            ]
        }
        return components?.url
    }
}
