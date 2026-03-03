import Foundation

final class AnalyticsManager {
    static let shared = AnalyticsManager()

    private init() {}

    func logEvent(_ name: String, parameters: [String: Any]? = nil) {
        print("Event: \(name), Parameters: \(parameters ?? [:])")
    }

    func setUserProperty(_ value: String, forName name: String) {
        print("UserProperty: \(name) = \(value)")
    }
}
