import Foundation

final class DependencyContainer {
    static let shared = DependencyContainer()

    private init() {}

    lazy var networkService: NetworkService = NetworkManager()
    lazy var databaseManager: DatabaseManager = .shared

    func makeMessageRepository() -> MessageRepository {
        MessageRepositoryImpl(
            networkService: networkService,
            databaseManager: databaseManager
        )
    }

    func makeMessagesViewModel() -> MessagesViewModel {
        MessagesViewModel(repository: makeMessageRepository())
    }
}
