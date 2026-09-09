import SwiftUI

@main
struct Kliq365App: App {
    @StateObject private var feed = FeedViewModel()
    @State private var unread = 0

    var body: some Scene {
        WindowGroup {
            TabView {
                FeedView()
                    .environmentObject(feed)
                    .tabItem { Label("Home", systemImage: "house.fill") }

                Text("Discover")
                    .tabItem { Label("Discover", systemImage: "sparkles") }

                Text("Create")
                    .tabItem { Label("Create", systemImage: "plus.circle.fill") }

                Text("Notifications")
                    .badge(unread)
                    .tabItem { Label("Alerts", systemImage: "bell.fill") }

                Text("Profile")
                    .tabItem { Label("You", systemImage: "person.crop.circle") }
            }
            .tint(Color(red: 0.42, green: 0.31, blue: 0.98))
            .preferredColorScheme(.dark)
            .task {
                RealtimeClient.shared.onEvent = { name, _ in
                    if name == "notifications" { Task { @MainActor in unread += 1 } }
                }
                RealtimeClient.shared.connect()
                await feed.refresh()
            }
        }
    }
}

struct FeedView: View {
    @EnvironmentObject private var feed: FeedViewModel

    var body: some View {
        NavigationStack {
            List {
                ForEach(feed.items) { item in
                    PostRow(item: item)
                        .onAppear {
                            feed.track(item, kind: "view")
                            if item.id == feed.items.last?.id { Task { await feed.loadMore() } }
                        }
                }
                if feed.isLoading { ProgressView().frame(maxWidth: .infinity) }
            }
            .listStyle(.plain)
            .refreshable { await feed.refresh() }
            .navigationTitle("Kliq365")
        }
    }
}

struct PostRow: View {
    let item: FeedItem
    @EnvironmentObject private var feed: FeedViewModel

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(item.reason.uppercased())
                .font(.caption2.weight(.semibold))
                .foregroundStyle(.secondary)
            Text("Post \(item.postId.prefix(8))")
                .font(.headline)
            HStack(spacing: 20) {
                Button { feed.track(item, kind: "like") } label: {
                    Label("Like", systemImage: "heart")
                }
                Button { feed.track(item, kind: "comment") } label: {
                    Label("Comment", systemImage: "bubble.right")
                }
                Button { feed.track(item, kind: "share") } label: {
                    Label("Share", systemImage: "paperplane")
                }
            }
            .buttonStyle(.plain)
            .font(.footnote)
        }
        .padding(.vertical, 8)
    }
}
