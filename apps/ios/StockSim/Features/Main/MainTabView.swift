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
    @Environment(AppData.self) private var data
    @Environment(AuthStore.self) private var auth
    @Environment(TaskGuide.self) private var guide
    @Environment(TourStore.self) private var tour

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
        .guideBoundary()
        .onChange(of: Push.shared.pending, initial: true) { _, target in
            guard let target else { return }
            Push.shared.pending = nil
            switch target {
            case .order: router.push(.notifications)
            case .leaderboard: router.push(.leaderboard)
            case let .priceAlert(instrumentId, symbol): router.openInstrument(id: instrumentId, symbol: symbol)
            }
        }
        .overlay { TourOverlay().animation(.easeInOut(duration: 0.18), value: tour.active) }
        .sheet(isPresented: $router.resetSheet) {
            ResetPortfolioSheet().proHost()
        }
        .modifier(FirstTradeCelebration())
        .fullScreenCover(item: $router.lesson, onDismiss: router.lessonDismissed) { target in
            LessonScreen(target: target).proHost()
        }
        .alert(
            t("guide.taskDone"),
            isPresented: Binding(get: { guide.completed != nil }, set: { if !$0 { guide.completed = nil } }),
            presenting: guide.completed
        ) { completed in
            Button(t("guide.backToLesson")) {
                guide.completed = nil
                router.openLesson(completed.lessonId, toTask: true)
            }
            Button(t("common.close"), role: .cancel) { guide.completed = nil }
        } message: { completed in
            Text(completed.description)
        }
        .sensoryFeedback(.success, trigger: guide.completed?.id)
        .observe(data.profile)
        .task(id: tourKey) {
            guard let userId = auth.session?.user.id.uuidString, let profile = data.profile.data,
                  profile.onboardingDone, !profile.tourDone, !TourStore.isDoneLocally(userId), guide.active == nil, !tour.active
            else { return }
            try? await Task.sleep(for: .milliseconds(700))
            guard !Task.isCancelled else { return }
            withAnimation { tour.start(userId: userId) }
        }
        .sheet(item: $router.order) { target in
            OrderScreen(target: target).proHost()
        }
        .sheet(item: $router.alert) { target in
            PriceAlertScreen(target: target).proHost()
        }
        .sheet(item: $router.contract) { target in
            OptionContractScreen(occ: target.occ).proHost()
        }
        .proHost()
    }

    private var tourKey: String {
        "\(auth.session?.user.id.uuidString ?? ""):\(data.profile.data?.tourDone == true):\(data.profile.data?.onboardingDone == true)"
    }

    @ViewBuilder
    private func root(for tab: MainTab) -> some View {
        switch tab {
        case .home: HomeScreen()
        case .orders: OrdersScreen()
        case .discover: DiscoverScreen()
        case .learn: LearnScreen()
        case .profile: ProfileScreen()
        }
    }
}
