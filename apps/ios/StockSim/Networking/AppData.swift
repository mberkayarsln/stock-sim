import Foundation
import Observation

enum Timeframe: String, CaseIterable, Hashable, Sendable {
    case day = "1G", week = "1H", month = "1A", quarter = "3A", year = "1Y", fiveYears = "5Y"

    @MainActor var tabLabel: String { t("timeframe.tab\(rawValue)") }
    @MainActor var periodLabel: String { t("timeframe.period\(rawValue)") }

    var scrubMode: DateFmt.ScrubMode {
        switch self {
        case .day: .time
        case .week: .dateTime
        default: .date
        }
    }
}

enum AppConstants {
    static let startingCash: Decimal = 100_000
    static let commissionRate = Decimal(string: "0.0004")!
    static let optionCommission = Decimal(string: "0.65")!
    static let optionLesson = "l-15-6"
}

@MainActor
@Observable
final class AppData {
    @ObservationIgnored let api: APIClient
    @ObservationIgnored let queries = QueryClient()
    @ObservationIgnored let live = LiveFeed()

    init(api: APIClient) {
        self.api = api
        live.onOrderFilled = { [weak self] in
            self?.queries.invalidate("orders", "portfolio", "positions", "insight", "leaderboard")
        }
        live.onAccountChanged = { [weak self] in
            self?.queries.invalidate("notifications", "orders", "portfolio", "positions", "entitlements")
        }
        live.onLeaderboardUpdated = { [weak self] in
            self?.queries.invalidate("leaderboard")
        }
    }

    func reset() {
        queries.clear()
    }

    private func resource<T: Decodable & Sendable>(_ key: String, _ path: String, query: [String: String] = [:], staleTime: TimeInterval = 0) -> Query<T> {
        queries.query(key, staleTime: staleTime) { [api] in try await api.get(path, query: query) }
    }

    var portfolio: Query<PortfolioSummary> { resource("portfolio", "/portfolio") }
    var positions: Query<[PositionView]> { resource("positions", "/portfolio/positions") }
    var orders: Query<[OrderView]> { resource("orders", "/orders") }
    var watchlist: Query<[InstrumentView]> { resource("watchlist", "/watchlist") }
    var profile: Query<ProfileView> { resource("profile", "/me") }
    var notifications: Query<[NotificationView]> { resource("notifications", "/notifications") }
    var baselines: Query<EquityBaselines> { resource("equity/baselines", "/leaderboard/baselines", staleTime: 300) }
    var marketStatus: Query<MarketStatus> { resource("market/status", "/market/status", staleTime: 60) }
    var entitlements: Query<EntitlementsView> { resource("entitlements", "/entitlements", staleTime: 30) }

    func search(_ q: String) -> Query<[InstrumentView]>? {
        let q = q.trimmingCharacters(in: .whitespaces)
        guard !q.isEmpty else { return nil }
        return resource("instruments/search/\(q)", "/instruments/search", query: ["q": q])
    }

    func lookup(_ symbols: [String]) -> Query<[InstrumentView]>? {
        let key = Set(symbols.map { $0.uppercased() }).sorted().joined(separator: ",")
        guard !key.isEmpty else { return nil }
        return resource("instruments/lookup/\(key)", "/instruments/lookup", query: ["symbols": key])
    }

    func optionExpirations(_ symbol: String) -> Query<[String]> {
        resource("options/expirations/\(symbol.uppercased())", "/options/\(symbol)/expirations", staleTime: 600)
    }

    func optionChain(_ symbol: String, expiration: String, type: OptionKind) -> Query<OptionChainView> {
        resource("options/chain/\(symbol.uppercased())/\(expiration)/\(type.rawValue)", "/options/\(symbol)/chain", query: ["expiration": expiration, "type": type.rawValue.lowercased()], staleTime: 10)
    }

    func optionDetail(_ symbol: String) -> Query<OptionDetailView> {
        resource("options/detail/\(symbol.uppercased())", "/options/contracts/\(symbol)", staleTime: 5)
    }

    func resolveOption(_ symbol: String) async throws -> InstrumentView {
        try await api.post("/options/contracts/\(symbol)", body: Empty())
    }

    func alerts(_ instrumentId: String) -> Query<[PriceAlertView]> {
        resource("alerts/\(instrumentId)", "/alerts", query: ["instrumentId": instrumentId])
    }

    func createAlert(_ input: CreateAlertInput) async throws {
        let alert: PriceAlertView = try await api.post("/alerts", body: input)
        alerts(alert.instrumentId).update { [alert] + $0 }
        queries.invalidate("entitlements")
    }

    func deleteAlert(_ id: String, instrumentId: String) async throws {
        let list = alerts(instrumentId)
        let previous = list.data
        list.set((previous ?? []).filter { $0.id != id })
        defer { queries.invalidate("entitlements") }
        do {
            try await api.delete("/alerts/\(id)")
        } catch {
            list.set(previous)
            throw error
        }
    }

    func markAllNotificationsRead() async {
        let list = notifications
        let previous = list.data
        list.update { $0.map { $0.read ? $0 : $0.markedRead } }
        do {
            let _: Empty = try await api.post("/notifications/read-all", body: Empty())
        } catch {
            list.set(previous)
        }
        list.invalidate()
    }

    func markNotificationRead(_ id: String) async {
        let list = notifications
        let previous = list.data
        list.update { $0.map { $0.id == id && !$0.read ? $0.markedRead : $0 } }
        do {
            let _: Empty = try await api.post("/notifications/\(id)/read", body: Empty())
        } catch {
            list.set(previous)
        }
        list.invalidate()
    }

    var leaderboardSummary: Query<LeaderboardSummary> { resource("leaderboard/summary", "/leaderboard/summary") }

    func leaderboard(_ period: LeaderboardPeriod) -> Query<LeaderboardView> {
        resource("leaderboard/\(period.rawValue)", "/leaderboard", query: ["period": period.rawValue])
    }

    func updateProfile(_ patch: ProfilePatch) async throws {
        let profile = self.profile
        let previous = profile.data
        if let previous { profile.set(patch.apply(to: previous)) }
        if let avatar = patch.avatar {
            for period in LeaderboardPeriod.allCases {
                leaderboard(period).update { view in
                    var copy = view
                    copy.rows = view.rows.map { row in
                        var r = row
                        if r.me { r.avatar = avatar }
                        return r
                    }
                    return copy
                }
            }
        }
        do {
            let saved: ProfileView = try await api.send("PATCH", "/me", body: patch)
            profile.set(saved)
        } catch {
            profile.set(previous)
            if patch.avatar != nil { queries.invalidate("leaderboard") }
            throw error
        }
        if patch.touchesLeaderboard {
            queries.invalidate("leaderboard")
            Task { [weak self] in
                try? await Task.sleep(for: .seconds(2))
                self?.queries.invalidate("leaderboard")
            }
        }
    }

    func deleteAccount(appleCode: String?) async throws {
        let _: Empty = try await api.send("DELETE", "/me", body: DeleteAccountInput(appleAuthorizationCode: appleCode))
    }

    func insight(_ symbol: String) -> Query<InsightView?> {
        resource("insight/\(symbol.uppercased())", "/insight/\(symbol.uppercased())", staleTime: 300)
    }

    @discardableResult
    func syncPro() async throws -> ProStatus {
        let status: ProStatus = try await api.post("/billing/sync", body: Empty())
        queries.invalidate("entitlements")
        return status
    }

    func resetPortfolio() async throws {
        let _: Empty = try await api.post("/orders/reset", body: Empty())
        queries.invalidate("orders", "portfolio", "positions", "leaderboard", "equity", "entitlements", "insight")
    }

    var educationOverview: Query<EducationOverview> { resource("education/overview", "/education/overview") }

    func lesson(_ id: String) -> Query<LessonDetail> {
        resource("education/lesson/\(id)", "/education/lessons/\(id)")
    }

    @discardableResult
    func completeLesson(_ id: String) async throws -> LessonCompletion {
        let result: LessonCompletion = try await api.post("/education/lessons/\(id)/complete", body: Empty())
        queries.invalidate("education")
        return result
    }

    func completeTask(_ id: String) async {
        let _: Empty? = try? await api.post("/education/lessons/\(id)/task-complete", body: Empty())
        queries.invalidate("education")
    }

    func tip(_ screen: TipScreen) -> Query<TipResponse> {
        resource("tips/\(screen.rawValue)", "/education/tips", query: ["screen": screen.rawValue])
    }

    func dismissTip(_ id: String, screen: TipScreen) async {
        let query = tip(screen)
        query.set(TipResponse(tip: nil))
        let _: Empty? = try? await api.post("/education/tips/\(id)/dismiss", body: Empty())
        query.invalidate()
    }

    func markFirstRun(_ step: String) async {
        let _: Empty? = try? await api.post("/me/\(step)-done", body: Empty())
    }

    func instrument(_ id: String) -> Query<InstrumentView> {
        resource("instruments/\(id)", "/instruments/\(id)")
    }

    func quote(_ symbol: String) -> Query<QuoteView> {
        resource("quote/\(symbol)", "/market/quotes/\(symbol)")
    }

    func quotes(_ symbols: [String]) -> Query<[QuoteView]>? {
        let key = Set(symbols.map { $0.uppercased() }).sorted().joined(separator: ",")
        guard !key.isEmpty else { return nil }
        return resource("quotes/\(key)", "/market/quotes", query: ["symbols": key])
    }

    func candles(_ symbol: String, _ timeframe: Timeframe) -> Query<[CandleView]> {
        resource("candles/\(symbol)/\(timeframe.rawValue)", "/market/candles/\(symbol)", query: ["timeframe": timeframe.rawValue])
    }

    func placeOrder(_ input: PlaceOrderInput) async throws -> OrderView {
        let order: OrderView = try await api.post("/orders", body: input)
        queries.invalidate("orders", "portfolio", "positions", "insight", "entitlements")
        return order
    }

    func cancelOrder(_ id: String) async throws {
        let _: OrderView = try await api.send("DELETE", "/orders/\(id)", body: Optional<Empty>.none)
        queries.invalidate("orders", "entitlements", "portfolio")
    }

    func addWatch(_ instrument: InstrumentView) async throws {
        let list = watchlist
        let previous = list.data
        if !(previous ?? []).contains(where: { $0.id == instrument.id }) {
            list.set((previous ?? []) + [instrument])
        }
        do {
            let _: InstrumentView = try await api.post("/watchlist", body: WatchlistAdd(instrumentId: instrument.id))
        } catch {
            list.set(previous)
            throw error
        }
        list.invalidate()
    }

    func removeWatch(_ id: String) async throws {
        let list = watchlist
        let previous = list.data
        list.set((previous ?? []).filter { $0.id != id })
        do {
            try await api.delete("/watchlist/\(id)")
        } catch {
            list.set(previous)
            throw error
        }
        list.invalidate()
    }
}
