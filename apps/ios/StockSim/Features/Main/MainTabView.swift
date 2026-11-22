import SwiftUI

enum MainTab: String, CaseIterable, Hashable {
    case home, discover, learn, orders, profile

    var symbol: String {
        switch self {
        case .home: "house"
        case .discover: "magnifyingglass"
        case .learn: "book"
        case .orders: "list.bullet.rectangle"
        case .profile: "person"
        }
    }
}

struct MainTabView: View {
    @Environment(Router.self) private var router

    var body: some View {
        @Bindable var router = router
        TabView(selection: $router.tab) {
            ForEach(MainTab.allCases, id: \.self) { tab in
                NavigationStack(path: router.path(for: tab)) {
                    root(for: tab).appDestinations()
                }
                .tabItem { Label(t("tabs.\(tab.rawValue)"), systemImage: tab.symbol) }
                .tag(tab)
            }
        }
        .sheet(item: $router.order) { target in
            OrderScreen(target: target)
        }
    }

    @ViewBuilder
    private func root(for tab: MainTab) -> some View {
        switch tab {
        case .home: HomeScreen()
        case .orders: OrdersScreen()
        default: TabPlaceholder(tab: tab)
        }
    }
}

private struct TabPlaceholder: View {
    @Environment(AuthStore.self) private var auth
    let tab: MainTab

    var body: some View {
        List {
            if tab == .profile {
                Section {
                    Button(t("profile.signOut"), role: .destructive) {
                        Task { await auth.signOut() }
                    }
                }
            }
        }
        .navigationTitle(t("tabs.\(tab.rawValue)"))
    }
}
