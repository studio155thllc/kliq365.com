import Foundation

@MainActor
final class FeedViewModel: ObservableObject {
    @Published private(set) var items: [FeedItem] = []
    @Published private(set) var isLoading = false
    @Published var errorMessage: String?

    private var cursor = 0
    private var reachedEnd = false

    func refresh() async {
        cursor = 0
        reachedEnd = false
        items = []
        await loadMore()
    }

    func loadMore() async {
        guard !isLoading, !reachedEnd else { return }
        isLoading = true
        defer { isLoading = false }
        do {
            let page = try await APIClient.shared.get("/api/feed?cursor=\(cursor)&limit=20", as: FeedPage.self)
            if page.items.isEmpty { reachedEnd = true }
            items.append(contentsOf: page.items)
            cursor = page.nextCursor
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    /// Engagement beacon — feeds the server-side ranker.
    func track(_ item: FeedItem, kind: String, dwellMs: Int = 0) {
        Task {
            _ = try? await APIClient.shared.post(
                "/api/feed/signal",
                body: SignalRequest(postId: item.postId, authorId: item.authorId, kind: kind, dwellMs: dwellMs),
                as: [String: Bool].self
            )
        }
    }
}
