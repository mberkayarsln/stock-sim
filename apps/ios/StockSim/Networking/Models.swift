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
    var email: String?
    var guest: Bool
    var hasPassword: Bool
    var firstName: String?
    var lastName: String?
    var onboardingDone: Bool
    var tourDone: Bool
    var notifyOrders: Bool
    var notifyPriceAlerts: Bool
    var showTips: Bool
    var nickname: String?
    var leaderboardVisible: Bool
    var avatar: String?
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
    var read: Bool
    let orderId: String?
    let leaderboard: LeaderboardResult?
    var priceDirection: String?
    let createdAt: Date

    var markedRead: NotificationView {
        var copy = self
        copy.read = true
        return copy
    }
}

enum AlertDirection: String, Codable, Sendable {
    case above = "ABOVE", below = "BELOW"
}

struct PriceAlertView: Codable, Hashable, Sendable, Identifiable {
    let id: String
    let instrumentId: String
    let direction: AlertDirection
    let targetPrice: DecimalString
    let createdAt: Date
}

struct CreateAlertInput: Encodable, Sendable {
    let instrumentId: String
    let direction: AlertDirection
    let targetPrice: String
}

struct Quota: Codable, Sendable {
    let used: Int
    let limit: Int?
}

struct ProStatus: Codable, Sendable {
    let active: Bool
    let plan: String?
    let trial: Bool
    let willRenew: Bool
    let expiresAt: Date?
}

struct InsightPoint: Codable, Sendable, Hashable {
    let label: String
    let text: String
}

struct InsightLesson: Codable, Sendable, Hashable {
    let id: String
    let code: String
    let title: String
    let locked: Bool
}

struct InsightView: Codable, Sendable {
    let symbol: String
    let source: String
    let generatedAt: Date
    let summary: String
    let points: [InsightPoint]
    let relatedLesson: InsightLesson?
}

struct EntitlementsView: Codable, Sendable {
    let pro: ProStatus
    let limited: Bool
    let options: Quota
    let insights: Quota
    let alerts: Quota
    let freeLessonLevels: Int?
}

struct WatchlistAdd: Encodable, Sendable {
    let instrumentId: String
}

protocol OptionQuoteFields {
    var bid: DecimalString? { get set }
    var ask: DecimalString? { get set }
    var mark: DecimalString? { get set }
    var quoteAt: Date? { get set }
}

extension OptionQuoteFields {
    func withLive(_ live: LiveOptionQuote?) -> Self {
        guard let live else { return self }
        if let quoteAt, quoteAt >= live.at { return self }
        var copy = self
        copy.bid = DecimalString(live.bid)
        copy.ask = DecimalString(live.ask)
        copy.mark = live.mark.map(DecimalString.init)
        copy.quoteAt = live.at
        return copy
    }
}

struct OptionChainRowView: Codable, Hashable, Sendable, Identifiable, OptionQuoteFields {
    let symbol: String
    let strike: DecimalString
    var bid: DecimalString?
    var ask: DecimalString?
    var mark: DecimalString?
    let last: DecimalString?
    let previousClose: DecimalString?
    let delta: Double?
    let impliedVolatility: Double?
    var quoteAt: Date?

    var id: String { symbol }
}

struct OptionChainView: Codable, Sendable {
    let underlying: String
    let expiration: String
    let type: OptionKind
    let underlyingPrice: DecimalString?
    let rows: [OptionChainRowView]
}

struct OptionDetailView: Codable, Sendable, OptionQuoteFields {
    let symbol: String
    let strike: DecimalString
    var bid: DecimalString?
    var ask: DecimalString?
    var mark: DecimalString?
    let last: DecimalString?
    let previousClose: DecimalString?
    let delta: Double?
    let impliedVolatility: Double?
    var quoteAt: Date?
    let underlying: String
    let expiration: String
    let type: OptionKind
    let multiplier: Int
    var bidSize: Int?
    var askSize: Int?
    let high: DecimalString?
    let low: DecimalString?
    let volume: Int?
    let openInterest: Int?
    let gamma: Double?
    let theta: Double?
    let vega: Double?
    let underlyingPrice: DecimalString?

    var terms: OptionTerms { OptionTerms(underlying: underlying, expiration: expiration, strike: strike, type: type) }

    func withLiveSizes(_ live: LiveOptionQuote?) -> OptionDetailView {
        var copy = withLive(live)
        if let live, copy.quoteAt == live.at {
            copy.bidSize = live.bidSize
            copy.askSize = live.askSize
        }
        return copy
    }
}

struct LessonVisualSpec: Codable, Sendable, Hashable {
    struct Params: Codable, Sendable, Hashable {
        let name: String?
    }

    let type: String
    let params: Params?
}

struct LessonCard: Codable, Sendable, Hashable {
    let title: String
    let body: String
    let visual: LessonVisualSpec?
}

struct QuizQuestion: Codable, Sendable, Hashable {
    let question: String
    let options: [String]
    let correct: Int
    let explanation: String
}

struct LessonTask: Codable, Sendable, Hashable {
    struct Params: Codable, Sendable, Hashable {
        let side: OrderSide?
        let orderType: OrderType?
        let count: Int?
    }

    let type: String
    let description: String
    let target: String
    let params: Params?
}

struct LessonListItem: Codable, Sendable, Identifiable, Hashable {
    let id: String
    let code: String
    let title: String
    let duration: Int
    let completed: Bool
    let hasTask: Bool
    let taskCompleted: Bool
    let locked: Bool
    let pro: Bool?
    let current: Bool

    var isPro: Bool { pro == true }
    var taskPending: Bool { completed && hasTask && !taskCompleted }
}

struct LevelView: Codable, Sendable, Identifiable, Hashable {
    let n: Int
    let title: String
    let sub: String
    let soon: Bool
    let locked: Bool
    let pro: Bool?
    let lessonCount: Int
    let completedCount: Int
    let lessons: [LessonListItem]

    var id: Int { n }
    var isPro: Bool { pro == true }
}

struct ContinueView: Codable, Sendable, Hashable {
    let lessonId: String
    let levelTitle: String
    let code: String
    let title: String
    let goal: String
    let steps: Int
    let pro: Bool?
}

enum ProgramDayState: String, Codable, Sendable {
    case done, today, tomorrow, locked
}

struct ProgramView: Codable, Sendable, Hashable {
    struct Next: Codable, Sendable, Hashable {
        let day: Int
        let available: Bool
        let unlocksAt: Date?
    }

    struct Day: Codable, Sendable, Hashable {
        let day: Int
        let state: ProgramDayState
    }

    let streak: Int
    let done: Int
    let finished: Bool
    let next: Next?
    let days: [Day]
    let missed: Bool
}

struct EducationOverview: Codable, Sendable {
    let program: ProgramView
    let completedCount: Int
    let totalCount: Int
    let `continue`: ContinueView?
    let levels: [LevelView]
}

struct LessonDetail: Codable, Sendable {
    let id: String
    let code: String
    let levelTitle: String
    let title: String
    let goal: String
    let duration: Int
    let cards: [LessonCard]
    let quiz: [QuizQuestion]
    let task: LessonTask?
    let completed: Bool
    let taskCompleted: Bool
}

struct LessonCompletion: Codable, Sendable {
    let completed: Bool
    let programDay: Int?
}

struct TipView: Codable, Sendable, Hashable, Identifiable {
    let id: String
    let title: String
    let body: String
}

struct TipResponse: Codable, Sendable {
    let tip: TipView?
}

enum TipScreen: String, Sendable {
    case home, discover, instrument, order, orders, learn
}

struct LeaderboardResult: Codable, Hashable, Sendable {
    let key: String
    let rank: Int
    let returnPct: String
}

enum LeaderboardPeriod: String, Codable, Sendable, CaseIterable {
    case week, month, year
}

struct LeaderboardMe: Codable, Hashable, Sendable {
    let rank: Int
    let returnPct: String
    let profit: String
}

struct LeaderboardRow: Codable, Hashable, Sendable {
    let rank: Int
    let returnPct: String
    let profit: String
    let name: String
    var avatar: String?
    let me: Bool
}

struct LeaderboardView: Codable, Sendable {
    let period: String
    let key: String
    let startsAt: Date
    let endsAt: Date
    let nextStartsAt: Date
    let started: Bool
    let ended: Bool
    let updatedAt: Date?
    let total: Int
    let eligible: Bool
    let visible: Bool
    let guest: Bool
    let me: LeaderboardMe?
    var rows: [LeaderboardRow]
}

struct LeaderboardSummary: Codable, Sendable {
    let eligible: Bool
    let visible: Bool
    let guest: Bool
    let total: Int
    let me: LeaderboardMe?
}

struct ProfilePatch: Encodable, Sendable {
    var firstName: String?
    var lastName: String?
    var notifyOrders: Bool?
    var notifyPriceAlerts: Bool?
    var showTips: Bool?
    var nickname: String?
    var leaderboardVisible: Bool?
    var avatar: String??

    private enum Keys: String, CodingKey {
        case firstName, lastName, notifyOrders, notifyPriceAlerts, showTips, nickname, leaderboardVisible, avatar
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: Keys.self)
        try c.encodeIfPresent(firstName, forKey: .firstName)
        try c.encodeIfPresent(lastName, forKey: .lastName)
        try c.encodeIfPresent(notifyOrders, forKey: .notifyOrders)
        try c.encodeIfPresent(notifyPriceAlerts, forKey: .notifyPriceAlerts)
        try c.encodeIfPresent(showTips, forKey: .showTips)
        try c.encodeIfPresent(nickname, forKey: .nickname)
        try c.encodeIfPresent(leaderboardVisible, forKey: .leaderboardVisible)
        if let avatar {
            if let value = avatar { try c.encode(value, forKey: .avatar) } else { try c.encodeNil(forKey: .avatar) }
        }
    }

    func apply(to profile: ProfileView) -> ProfileView {
        var p = profile
        if let firstName { p.firstName = firstName }
        if let lastName { p.lastName = lastName }
        if let notifyOrders { p.notifyOrders = notifyOrders }
        if let notifyPriceAlerts { p.notifyPriceAlerts = notifyPriceAlerts }
        if let showTips { p.showTips = showTips }
        if let nickname { p.nickname = nickname }
        if let leaderboardVisible { p.leaderboardVisible = leaderboardVisible }
        if let avatar { p.avatar = avatar }
        return p
    }

    var touchesLeaderboard: Bool { nickname != nil || leaderboardVisible != nil || avatar != nil }
}

struct DeleteAccountInput: Encodable, Sendable {
    let appleAuthorizationCode: String?
}
