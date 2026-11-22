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
}

@MainActor
@Observable
final class AppData {
    @ObservationIgnored let api: APIClient
    @ObservationIgnored let queries = QueryClient()

    init(api: APIClient) {
        self.api = api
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
