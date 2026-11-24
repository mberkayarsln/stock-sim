import Foundation
import Testing
@testable import StockSim

struct SocketIOPacketTests {
    @Test func parsesEngineAndNamespacePackets() {
        #expect(SocketIOPacket.parse(#"0{"sid":"x","pingInterval":25000}"#) == .open)
        #expect(SocketIOPacket.parse("2") == .ping)
        #expect(SocketIOPacket.parse(#"40/prices,{"sid":"abc"}"#) == .connected(namespace: "/prices"))
        #expect(SocketIOPacket.parse(#"44/events,{"message":"no"}"#) == .connectError(namespace: "/events"))
        #expect(SocketIOPacket.parse("41/prices,") == .disconnected(namespace: "/prices"))
    }

    @Test func parsesEventPayload() throws {
        let packet = SocketIOPacket.parse(#"42/prices,["price",{"symbol":"AAPL","price":"201.5","at":"2026-11-20T15:00:00.000Z"}]"#)
        guard case let .event(namespace, name, payload) = packet else {
            Issue.record("not an event")
            return
        }
        #expect(namespace == "/prices")
        #expect(name == "price")
        let body = try #require(payload as? [String: Any])
        #expect(body["price"] as? String == "201.5")
        #expect(SocketIOPacket.parse(#"42/events,["order.filled",{"orderId":"o"}]"#) == .event(namespace: "/events", name: "order.filled", payload: nil))
    }

    @Test func encodesConnectAndEmit() {
        #expect(SocketIOPacket.connect("/prices", token: "t") == #"40/prices,{"token":"t"}"#)
        #expect(SocketIOPacket.emit("/prices", "subscribe", ["symbols": ["AAPL"]]) == #"42/prices,["subscribe",{"symbols":["AAPL"]}]"#)
    }
}

struct LiveCandlesTests {
    private func candle(_ iso: String, _ c: String) -> CandleView {
        let value = DecimalString(c)!
        return CandleView(t: ISO8601.parse(iso)!, o: value, h: value, l: value, c: value, v: DecimalString(10))
    }

    @Test func updatesLastBucketWithinFiveMinutes() {
        let base = [candle("2026-11-20T15:00:00Z", "100")]
        let next = LiveCandles.apply(base, LivePrice(price: 102, at: ISO8601.parse("2026-11-20T15:03:00Z")!), .day)
        #expect(next.count == 1)
        #expect(next[0].c.value == 102)
        #expect(next[0].h.value == 102)
        #expect(next[0].l.value == 100)
    }

    @Test func opensNewAlignedBucket() {
        let base = [candle("2026-11-20T15:00:00Z", "100")]
        let next = LiveCandles.apply(base, LivePrice(price: 99, at: ISO8601.parse("2026-11-20T15:07:30Z")!), .day)
        #expect(next.count == 2)
        #expect(next[1].t == ISO8601.parse("2026-11-20T15:05:00Z"))
        #expect(next[1].v.value == 0)
    }

    @Test func ignoresStaleTicks() {
        let base = [candle("2026-11-20T15:00:00Z", "100")]
        #expect(LiveCandles.apply(base, LivePrice(price: 99, at: ISO8601.parse("2026-11-20T14:00:00Z")!), .day) == base)
    }

    @Test func dailyBucketsUseEasternDay() {
        let base = [candle("2026-11-20T05:00:00Z", "100")]
        let sameDay = LiveCandles.apply(base, LivePrice(price: 101, at: ISO8601.parse("2026-11-21T03:00:00Z")!), .month)
        #expect(sameDay.count == 1)
        let nextDay = LiveCandles.apply(base, LivePrice(price: 101, at: ISO8601.parse("2026-11-21T06:00:00Z")!), .month)
        #expect(nextDay.count == 2)
    }
}
