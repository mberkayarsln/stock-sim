import Foundation

enum InstrumentType: String, Codable, Sendable {
    case stock = "STOCK", etf = "ETF", fund = "FUND", option = "OPTION"
}

enum OptionKind: String, Codable, Sendable {
    case call = "CALL", put = "PUT"
}

struct OptionTerms: Codable, Hashable, Sendable {
    let underlying: String
    let expiration: String
    let strike: DecimalString
    let type: OptionKind
}

struct InstrumentView: Codable, Hashable, Sendable, Identifiable {
    let id: String
    let exchange: String
    let symbol: String
    let mic: String
    let type: InstrumentType
    let currency: String
    let name: String
    var multiplier: Int?
    var option: OptionTerms?
}

struct QuoteView: Codable, Sendable {
    let symbol: String
    let price: DecimalString
    let at: Date
}

struct CandleView: Codable, Hashable, Sendable {
    let t: Date
    let o: DecimalString
    let h: DecimalString
    let l: DecimalString
    let c: DecimalString
    let v: DecimalString
}

enum OrderSide: String, Codable, Sendable, CaseIterable {
    case buy = "BUY", sell = "SELL"
}

enum OrderType: String, Codable, Sendable, CaseIterable {
    case market = "MARKET", limit = "LIMIT"
}

enum TimeInForce: String, Codable, Sendable, CaseIterable {
    case day = "DAY", gtc = "GTC"
}

struct OrderStatus: RawRepresentable, Codable, Hashable, Sendable {
    let rawValue: String

    init(rawValue: String) {
        self.rawValue = rawValue
    }

    init(from decoder: Decoder) throws {
        rawValue = try decoder.singleValueContainer().decode(String.self)
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        try container.encode(rawValue)
    }

    static let new = OrderStatus(rawValue: "NEW")
    static let pending = OrderStatus(rawValue: "PENDING")
    static let filled = OrderStatus(rawValue: "FILLED")
    static let rejected = OrderStatus(rawValue: "REJECTED")
    static let cancelled = OrderStatus(rawValue: "CANCELLED")
}

struct OrderView: Codable, Hashable, Sendable, Identifiable {
    let id: String
    let instrumentId: String
    let symbol: String
    let exchange: String
    let currency: String
    var instrumentType: InstrumentType?
    var multiplier: Int?
    var option: OptionTerms?
    let side: OrderSide
    let type: OrderType
    let timeInForce: TimeInForce
    let quantity: DecimalString
    let limitPrice: DecimalString?
    let status: OrderStatus
    let filledPrice: DecimalString?
    let filledQuantity: DecimalString?
    let commission: DecimalString?
    let realizedPnl: DecimalString?
    let rejectReason: String?
    let createdAt: Date
    let filledAt: Date?
    let cancelledAt: Date?

    var isOpen: Bool { status == .pending || status == .new }
}

struct PlaceOrderInput: Encodable, Sendable {
    let instrumentId: String
    let side: OrderSide
    let type: OrderType
    let timeInForce: TimeInForce
    let quantity: String
    let limitPrice: String?
}

struct CurrencyBucket: Codable, Hashable, Sendable {
    let currency: String
    let cash: DecimalString
    let reserved: DecimalString
    let positionsValue: DecimalString
    let equity: DecimalString
    let unrealizedPnl: DecimalString
}

struct PortfolioSummary: Codable, Sendable {
    let byCurrency: [CurrencyBucket]
}

struct PositionView: Codable, Hashable, Sendable, Identifiable {
    let instrumentId: String
    let symbol: String
    let exchange: String
    let currency: String
    let quantity: DecimalString
    var available: DecimalString?
    let avgCost: DecimalString
    let price: DecimalString?
    let marketValue: DecimalString?
    let unrealizedPnl: DecimalString?
    var instrumentType: InstrumentType?
    var multiplier: Int?
    var option: OptionTerms?

    var id: String { instrumentId }
}

struct ProfileView: Codable, Sendable {
    let email: String?
    let guest: Bool
    let hasPassword: Bool
    let firstName: String?
    let lastName: String?
    let onboardingDone: Bool
    let tourDone: Bool
    let notifyOrders: Bool
    let notifyPriceAlerts: Bool
    let showTips: Bool
    let nickname: String?
    let leaderboardVisible: Bool
    let avatar: String?
}

struct EquityBaselines: Codable, Sendable {
    let start: DecimalString
    let day: DecimalString
    let week: DecimalString
    let month: DecimalString
}

struct MarketStatus: Codable, Sendable {
    let open: Bool
    let nextOpen: Date
}

struct NotificationView: Codable, Hashable, Sendable, Identifiable {
    let id: String
    let kind: String
    let title: String
    let body: String
    let read: Bool
    let orderId: String?
    let createdAt: Date
}

struct WatchlistAdd: Encodable, Sendable {
    let instrumentId: String
}
