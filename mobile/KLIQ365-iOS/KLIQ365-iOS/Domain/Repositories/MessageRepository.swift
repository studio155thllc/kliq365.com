import Foundation
import Combine

protocol MessageRepository {
    func getMessages(page: Int) -> AnyPublisher<[Message], Error>
    func sendMessage(_ message: Message) -> AnyPublisher<Message, Error>
    func getLocalMessages() -> [Message]
}

final class MessageRepositoryImpl: MessageRepository {
    private let networkService: NetworkService
    private let databaseManager: DatabaseManager

    init(networkService: NetworkService, databaseManager: DatabaseManager = .shared) {
        self.networkService = networkService
        self.databaseManager = databaseManager
    }

    func getMessages(page: Int) -> AnyPublisher<[Message], Error> {
        networkService.request(.getMessages(page: page, limit: 20))
            .handleEvents(receiveOutput: { [weak self] (response: MessagesResponse) in
                response.messages.forEach { self?.databaseManager.saveMessage($0) }
            })
            .map { $0.messages }
            .mapError { $0 as Error }
            .eraseToAnyPublisher()
    }

    func sendMessage(_ message: Message) -> AnyPublisher<Message, Error> {
        databaseManager.saveMessage(message)
        return Just(message).setFailureType(to: Error.self).eraseToAnyPublisher()
    }

    func getLocalMessages() -> [Message] {
        databaseManager.fetchMessages().map { $0.toMessage() }
    }
}
