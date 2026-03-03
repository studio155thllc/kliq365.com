import SwiftUI

@main
struct KLIQ365App: App {
    var body: some View {
        NavigationStack {
            MessagesView(viewModel: DependencyContainer.shared.makeMessagesViewModel())
        }
    }
}
