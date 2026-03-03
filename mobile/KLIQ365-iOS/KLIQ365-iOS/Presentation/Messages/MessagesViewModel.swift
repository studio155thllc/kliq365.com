import Foundation
import Combine
import SwiftUI

final class MessagesViewModel: ObservableObject {
    @Published var messages: [Message] = []
    @Published var isLoading = false
    @Published var errorMessage: String?

    private let repository: MessageRepository
    private var cancellables = Set<AnyCancellable>()

    init(repository: MessageRepository) {
        self.repository = repository
        loadMessages()
    }

    func loadMessages() {
        isLoading = true
        repository.getMessages(page: 1)
            .receive(on: DispatchQueue.main)
            .sink(
                receiveCompletion: { [weak self] completion in
                    self?.isLoading = false
                    if case .failure(let error) = completion {
                        self?.errorMessage = error.localizedDescription
                    }
                },
                receiveValue: { [weak self] messages in
                    self?.messages = messages
                }
            )
            .store(in: &cancellables)
    }

    func sendMessage(content: String) {
        let message = Message(
            id: UUID().uuidString,
            content: content,
            timestamp: Date(),
            senderId: UserManager.currentUserId
        )
        repository.sendMessage(message)
            .receive(on: DispatchQueue.main)
            .sink(
                receiveCompletion: { [weak self] completion in
                    if case .failure(let error) = completion {
                        self?.errorMessage = error.localizedDescription
                    }
                },
                receiveValue: { [weak self] sentMessage in
                    self?.messages.insert(sentMessage, at: 0)
                }
            )
            .store(in: &cancellables)
    }
}
