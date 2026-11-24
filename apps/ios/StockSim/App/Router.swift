import Observation
import SwiftUI

enum AppRoute: Hashable {
    case instrument(id: String, symbol: String?)
    case watchlist
    case notifications
    case optionChain(symbol: String)
    case leaderboard
    case settings
    case personalInfo
    case security
    case help
    case nickname
    case createAccount
    case legal
    case subscription
}

struct ProLevelContext: Hashable {
    let n: Int
    let title: String
    let lessons: Int
}

struct ProLock: Hashable {
    let feature: String
    var level: ProLevelContext?
    var optionLesson = false
}

enum ProSheet: Identifiable, Hashable {
    case lock(ProLock)
    case paywall
    case account
    case welcome

    var id: String { "pro" }
}

struct LessonTarget: Identifiable, Hashable {
    let id: String
    var toTask = false
}

struct ContractTarget: Identifiable, Hashable {
    let occ: String

    var id: String { occ }
}

struct AlertTarget: Identifiable, Hashable {
    let instrumentId: String
    let symbol: String?

    var id: String { instrumentId }
}

struct OrderTarget: Identifiable, Hashable {
    let instrumentId: String
    let side: OrderSide

    var id: String { "\(instrumentId):\(side.rawValue)" }
}

@MainActor
@Observable
final class Router {
    var tab: MainTab = .home
    var paths: [MainTab: [AppRoute]] = [:]
    var order: OrderTarget?
    var alert: AlertTarget?
    var contract: ContractTarget?
    var lesson: LessonTarget?
    @ObservationIgnored var afterLesson: AppRoute?
    var resetSheet = false
    var pro: ProSheet?
    var proHosts: [UUID] = []

    func push(_ route: AppRoute) {
        paths[tab, default: []].append(route)
    }

    func path(for tab: MainTab) -> Binding<[AppRoute]> {
        Binding(get: { self.paths[tab] ?? [] }, set: { self.paths[tab] = $0 })
    }

    func openInstrument(id: String, symbol: String?) {
        push(.instrument(id: id, symbol: symbol))
    }

    func openOrder(_ instrumentId: String, side: OrderSide) {
        order = OrderTarget(instrumentId: instrumentId, side: side)
    }

    func reset() {
        reset(to: .home)
        pro = nil
    }

    func reset(to tab: MainTab) {
        self.tab = tab
        paths = [:]
        order = nil
        alert = nil
        contract = nil
        lesson = nil
        afterLesson = nil
        resetSheet = false
    }

    func lessonDismissed() {
        guard let route = afterLesson else { return }
        afterLesson = nil
        push(route)
    }

    func openLesson(_ id: String, toTask: Bool = false) {
        lesson = LessonTarget(id: id, toTask: toTask)
    }

    func showPro(_ feature: String, level: ProLevelContext? = nil, optionLesson: Bool = false) {
        pro = .lock(ProLock(feature: feature, level: level, optionLesson: optionLesson))
    }

    func showPaywall() {
        pro = .paywall
    }
}

extension View {
    func appDestinations() -> some View {
        navigationDestination(for: AppRoute.self) { route in
            switch route {
            case let .instrument(id, symbol):
                InstrumentScreen(id: id, symbol: symbol)
            case .watchlist:
                WatchlistScreen()
            case .notifications:
                NotificationsScreen()
            case let .optionChain(symbol):
                OptionChainScreen(symbol: symbol)
            case .leaderboard:
                LeaderboardScreen()
            case .settings:
                SettingsScreen()
            case .personalInfo:
                PersonalInfoScreen()
            case .security:
                SecurityScreen()
            case .help:
                HelpScreen()
            case .nickname:
                NicknameScreen()
            case .createAccount:
                CreateAccountScreen()
            case .subscription:
                SubscriptionScreen()
            case .legal:
                LegalView().navigationTitle(t("settings.legal")).navigationBarTitleDisplayMode(.inline)
            }
        }
    }
}
