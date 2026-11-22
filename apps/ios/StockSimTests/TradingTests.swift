import Foundation
import Testing
@testable import StockSim

private func dec(_ s: String) -> Decimal { Decimal(string: s)! }

struct FormatTests {
    @Test func roundsHalfUpWithGrouping() {
        #expect(Fmt.number(dec("1234567.005"), turkish: false) == "1,234,567.01")
        #expect(Fmt.number(dec("-12.344"), turkish: false) == "12.34")
        #expect(Fmt.number(dec("1000"), 0, turkish: false) == "1,000")
        #expect(Fmt.number(dec("0.5"), turkish: false) == "0.50")
        #expect(Fmt.pct("1.20", turkish: false) == "1.20%")
    }

    @Test func turkishSeparators() {
        #expect(Fmt.number(dec("1234.5"), turkish: true) == "1.234,50")
        #expect(Fmt.pct("1,20", turkish: true) == "%1,20")
        #expect(Fmt.split("1.234,50", turkish: true) == ("1.234", "50"))
    }

    @Test func directionRoundsFirst() {
        #expect(Fmt.direction(dec("0.004"), decimals: 2) == .flat)
        #expect(Fmt.direction(dec("-0.006"), decimals: 2) == .down)
        #expect(Fmt.direction(dec("3")) == .up)
    }
}

struct OrderMathTests {
    private func bucket(cash: String, reserved: String = "0") -> CurrencyBucket {
        CurrencyBucket(currency: "USD", cash: DecimalString(dec(cash)), reserved: DecimalString(dec(reserved)), positionsValue: DecimalString(0), equity: DecimalString(0), unrealizedPnl: DecimalString(0))
    }

    @Test func buyCapsByCashIncludingCommission() {
        let math = OrderMath(side: .buy, type: .market, lastPrice: 100, limit: nil, bucket: bucket(cash: "1000.40"), position: nil, rawQty: 50)
        #expect(math.maxQty == 10)
        #expect(math.qty == 10)
        #expect(math.notional == 1000)
        #expect(math.commission == dec("0.4"))
        #expect(math.total == dec("1000.4"))
        #expect(!math.overLimit)
    }

    @Test func reservedCashIsExcluded() {
        let math = OrderMath(side: .buy, type: .market, lastPrice: 100, limit: nil, bucket: bucket(cash: "1000", reserved: "500"), position: nil, rawQty: 1)
        #expect(math.maxQty == 4)
    }

    @Test func limitPriceDrivesBuyingPower() {
        let math = OrderMath(side: .buy, type: .limit, lastPrice: 100, limit: 50, bucket: bucket(cash: "1000"), position: nil, rawQty: 1)
        #expect(math.maxQty == 19)
    }

    @Test func noPriceMeansNoCap() {
        let math = OrderMath(side: .buy, type: .market, lastPrice: 0, limit: nil, bucket: bucket(cash: "1000"), position: nil, rawQty: 7)
        #expect(math.cap == nil)
        #expect(math.qty == 7)
        #expect(!math.overLimit)
    }

    @Test func sellUsesAvailableQuantity() {
        let position = PositionView(instrumentId: "i", symbol: "AAPL", exchange: "NASDAQ", currency: "USD", quantity: DecimalString(10), available: DecimalString(6), avgCost: DecimalString(90), price: nil, marketValue: nil, unrealizedPnl: nil)
        let math = OrderMath(side: .sell, type: .market, lastPrice: 100, limit: nil, bucket: bucket(cash: "0"), position: position, rawQty: 8)
        #expect(math.sellable == 6)
        #expect(math.qty == 6)
        #expect(math.total == dec("599.76"))
    }

    @Test func emptySellStillReportsOverLimit() {
        let math = OrderMath(side: .sell, type: .market, lastPrice: 100, limit: nil, bucket: bucket(cash: "0"), position: nil, rawQty: 1)
        #expect(math.cap == 1)
        #expect(math.overLimit)
    }
}
