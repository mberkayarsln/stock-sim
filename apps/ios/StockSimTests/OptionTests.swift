import Foundation
import Testing
@testable import StockSim

struct OptionTests {
    private func dec(_ s: String) -> Decimal { Decimal(string: s)! }

    @Test func optionBuyingPowerUsesMultiplierAndFlatCommission() {
        let bucket = CurrencyBucket(currency: "USD", cash: DecimalString(dec("1000")), reserved: DecimalString(0), positionsValue: DecimalString(0), equity: DecimalString(0), unrealizedPnl: DecimalString(0))
        let math = OrderMath(side: .buy, type: .market, lastPrice: dec("2.5"), limit: nil, bucket: bucket, position: nil, rawQty: 9, multiplier: 100, option: true)
        #expect(math.maxQty == 3)
        #expect(math.qty == 3)
        #expect(math.notional == 750)
        #expect(math.commission == dec("1.95"))
        #expect(math.total == dec("751.95"))
    }

    @Test func liveQuoteOverridesOnlyWhenNewer() {
        let row = OptionChainRowView(symbol: "AAPL261218C00200000", strike: DecimalString(200), bid: DecimalString(dec("1.0")), ask: DecimalString(dec("1.2")), mark: nil, last: nil, previousClose: nil, delta: nil, impliedVolatility: nil, quoteAt: ISO8601.parse("2026-11-20T15:00:00Z"))
        let newer = LiveOptionQuote(bid: dec("1.1"), ask: dec("1.3"), mark: dec("1.2"), bidSize: 4, askSize: 6, at: ISO8601.parse("2026-11-20T15:00:05Z")!)
        let older = LiveOptionQuote(bid: dec("0.9"), ask: dec("1.1"), mark: nil, bidSize: nil, askSize: nil, at: ISO8601.parse("2026-11-20T14:59:00Z")!)
        #expect(row.withLive(newer).ask?.value == dec("1.3"))
        #expect(row.withLive(older).ask?.value == dec("1.2"))
        #expect(row.withLive(nil) == row)
    }

    @Test func daysToExpirationUsesEasternToday() {
        let now = ISO8601.parse("2026-11-21T03:00:00Z")!
        #expect(OptionFmt.daysToExpiration("2026-11-21", now: now) == 1)
        #expect(OptionFmt.daysToExpiration("2026-11-19", now: now) == 0)
    }

    @Test func occSymbols() {
        #expect(OptionFmt.isOccSymbol("AAPL261218C00200000"))
        #expect(!OptionFmt.isOccSymbol("AAPL"))
    }
}
