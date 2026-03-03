import Foundation

enum NetworkError: Error {
    case invalidURL
    case serverError
    case decodingError
    case unknown(Error)
}
