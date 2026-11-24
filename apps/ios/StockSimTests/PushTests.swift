import Testing
@testable import StockSim

struct PushTests {
    @Test func parsesExpoBodyPayload() {
        #expect(PushTarget(userInfo: ["aps": ["alert": "x"], "body": ["type": "leaderboard"]]) == .leaderboard)
        #expect(PushTarget(userInfo: ["body": ["type": "priceAlert", "instrumentId": "i1", "symbol": "AAPL"]]) == .priceAlert(instrumentId: "i1", symbol: "AAPL"))
        #expect(PushTarget(userInfo: ["type": "order"]) == .order)
        #expect(PushTarget(userInfo: ["body": ["type": "priceAlert", "symbol": "AAPL"]]) == nil)
        #expect(PushTarget(userInfo: [:]) == nil)
    }
}
