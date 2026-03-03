import Foundation

/// In-memory + JSON file persistence for scaffold. Replace with Core Data (KLIQ365.xcdatamodeld) for production.
final class DatabaseManager {
    static let shared = DatabaseManager()
    private let fileURL: URL
    private var cache: [MessageEntity] = []
    private let queue = DispatchQueue(label: "com.kliq365.database")

    private init() {
        let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first!
        fileURL = dir.appendingPathComponent("messages.json")
        loadFromDisk()
    }

    private func loadFromDisk() {
        queue.sync {
            guard let data = try? Data(contentsOf: fileURL),
                  let decoded = try? JSONDecoder().decode([MessageEntity].self, from: data) else { return }
            cache = decoded
        }
    }

    private func saveToDisk() {
        let data = (try? JSONEncoder().encode(cache)) ?? Data()
        try? data.write(to: fileURL)
    }

    func fetchMessages() -> [MessageEntity] {
        queue.sync { cache.sorted { $0.timestamp > $1.timestamp } }
    }

    func saveMessage(_ message: Message) {
        queue.async { [weak self] in
            guard let self = self else { return }
            let entity = message.toEntity()
            if let idx = self.cache.firstIndex(where: { $0.id == entity.id }) {
                self.cache[idx] = entity
            } else {
                self.cache.append(entity)
            }
            self.saveToDisk()
        }
    }
}
