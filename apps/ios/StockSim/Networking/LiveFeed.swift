import Foundation
import Observation
import SwiftUI
import UIKit

struct LivePrice: Equatable, Sendable {
    let price: Decimal
    let at: Date
}

struct LiveOptionQuote: Equatable, Sendable {
    let bid: Decimal
    let ask: Decimal
    let mark: Decimal?
    let bidSize: Int?
    let askSize: Int?
    let at: Date
}

@MainActor
@Observable
final class LiveBox {
    var price: LivePrice?
    var option: LiveOptionQuote?
}

enum SocketIOPacket: Equatable {
    case open
    case ping
    case connected(namespace: String)
    case connectError(namespace: String)
    case disconnected(namespace: String)
    case event(namespace: String, name: String, payload: Any?)
    case other

    static func == (lhs: SocketIOPacket, rhs: SocketIOPacket) -> Bool {
        switch (lhs, rhs) {
        case (.open, .open), (.ping, .ping), (.other, .other): true
        case let (.connected(a), .connected(b)), let (.connectError(a), .connectError(b)), let (.disconnected(a), .disconnected(b)): a == b
        case let (.event(a, n1, _), .event(b, n2, _)): a == b && n1 == n2
        default: false
        }
    }

    static func parse(_ text: String) -> SocketIOPacket {
        guard let engine = text.first else { return .other }
        switch engine {
        case "0": return .open
        case "2": return .ping
        case "4": break
        default: return .other
        }
        var rest = Substring(text.dropFirst())
        guard let kind = rest.first else { return .other }
        rest = rest.dropFirst()
        var namespace = "/"
        if rest.hasPrefix("/") {
            if let comma = rest.firstIndex(of: ",") {
                namespace = String(rest[..<comma])
                rest = rest[rest.index(after: comma)...]
            } else {
                namespace = String(rest)
                rest = ""
            }
        }
        while let first = rest.first, first.isNumber { rest = rest.dropFirst() }
        switch kind {
        case "0": return .connected(namespace: namespace)
        case "1": return .disconnected(namespace: namespace)
        case "4": return .connectError(namespace: namespace)
        case "2":
            guard
                let data = rest.data(using: .utf8),
                let array = try? JSONSerialization.jsonObject(with: data) as? [Any],
                let name = array.first as? String
            else { return .other }
            return .event(namespace: namespace, name: name, payload: array.count > 1 ? array[1] : nil)
        default: return .other
        }
    }

    static func connect(_ namespace: String, token: String) -> String {
        let auth = (try? JSONSerialization.data(withJSONObject: ["token": token])).map { String(decoding: $0, as: UTF8.self) } ?? "{}"
        return "40\(namespace),\(auth)"
    }

    static func emit(_ namespace: String, _ name: String, _ payload: Any) -> String? {
        guard let data = try? JSONSerialization.data(withJSONObject: [name, payload]) else { return nil }
        return "42\(namespace),\(String(decoding: data, as: UTF8.self))"
    }
}

@MainActor
final class LiveFeed {
    static let pricesNamespace = "/prices"
    static let eventsNamespace = "/events"

    var onOrderFilled: () -> Void = {}
    var onAccountChanged: () -> Void = {}
    var onLeaderboardUpdated: () -> Void = {}

    private var boxes: [String: LiveBox] = [:]
    private var counts: [String: Int] = [:]
    private var token: String?
    private var task: URLSessionWebSocketTask?
    private var loop: Task<Void, Never>?
    private var pricesReady = false
    private var connectedOnce = false

    func box(_ symbol: String) -> LiveBox {
        let key = symbol.uppercased()
        if let box = boxes[key] { return box }
        let box = LiveBox()
        boxes[key] = box
        return box
    }

    func price(_ symbol: String?) -> LivePrice? {
        symbol.flatMap { box($0).price }
    }

    func option(_ symbol: String?) -> LiveOptionQuote? {
        symbol.flatMap { box($0).option }
    }

    func start(token: String?) {
        guard token != self.token else { return }
        stop()
        self.token = token
        guard let token, AppConfig.wsURL.host != nil else { return }
        connectedOnce = false
        loop = Task { [weak self] in await self?.run(token: token) }
    }

    func stop() {
        loop?.cancel()
        loop = nil
        task?.cancel(with: .goingAway, reason: nil)
        task = nil
        pricesReady = false
        token = nil
    }

    func subscribe(_ symbols: [String]) {
        let fresh = symbols.map { $0.uppercased() }.filter {
            counts[$0, default: 0] += 1
            return counts[$0] == 1
        }
        if !fresh.isEmpty, pricesReady { send(SocketIOPacket.emit(Self.pricesNamespace, "subscribe", ["symbols": fresh])) }
    }

    func unsubscribe(_ symbols: [String]) {
        let gone = symbols.map { $0.uppercased() }.filter {
            let next = counts[$0, default: 0] - 1
            if next > 0 {
                counts[$0] = next
                return false
            }
            counts[$0] = nil
            return true
        }
        if !gone.isEmpty, pricesReady { send(SocketIOPacket.emit(Self.pricesNamespace, "unsubscribe", ["symbols": gone])) }
    }

    private var endpoint: URL {
        var components = URLComponents(url: AppConfig.wsURL, resolvingAgainstBaseURL: false)!
        components.scheme = components.scheme == "http" || components.scheme == "ws" ? "ws" : "wss"
        components.path = "/socket.io/"
        components.queryItems = [URLQueryItem(name: "EIO", value: "4"), URLQueryItem(name: "transport", value: "websocket")]
        return components.url!
    }

    private func run(token: String) async {
        var delay: Double = 1
        while !Task.isCancelled {
            let socket = URLSession.shared.webSocketTask(with: endpoint)
            task = socket
            socket.resume()
            await receive(socket, token: token)
            pricesReady = false
            if Task.isCancelled { break }
            try? await Task.sleep(for: .seconds(delay))
            delay = min(delay * 2, 10)
        }
    }

    private func receive(_ socket: URLSessionWebSocketTask, token: String) async {
        while !Task.isCancelled {
            guard let message = try? await socket.receive() else { return }
            guard case let .string(text) = message else { continue }
            handle(SocketIOPacket.parse(text), token: token)
        }
    }

    private func handle(_ packet: SocketIOPacket, token: String) {
        switch packet {
        case .open:
            send(SocketIOPacket.connect(Self.pricesNamespace, token: token))
            send(SocketIOPacket.connect(Self.eventsNamespace, token: token))
        case .ping:
            send("3")
        case let .connected(namespace) where namespace == Self.pricesNamespace:
            pricesReady = true
            let symbols = Array(counts.keys)
            if !symbols.isEmpty { send(SocketIOPacket.emit(Self.pricesNamespace, "subscribe", ["symbols": symbols])) }
        case let .connected(namespace) where namespace == Self.eventsNamespace:
            if connectedOnce { onAccountChanged() }
            connectedOnce = true
        case let .event(namespace, name, payload):
            handleEvent(namespace: namespace, name: name, payload: payload as? [String: Any])
        default:
            break
        }
    }

    private func handleEvent(namespace: String, name: String, payload: [String: Any]?) {
        switch (namespace, name) {
        case (Self.pricesNamespace, "price"):
            guard
                let payload,
                let symbol = payload["symbol"] as? String,
                let price = (payload["price"] as? String).flatMap(DecimalString.init)?.value,
                let at = (payload["at"] as? String).flatMap(ISO8601.parse)
            else { return }
            let next = LivePrice(price: price, at: at)
            let target = box(symbol)
            if target.price != next { target.price = next }
        case (Self.pricesNamespace, "option"):
            guard
                let payload,
                let symbol = payload["symbol"] as? String,
                let bid = (payload["bid"] as? String).flatMap(DecimalString.init)?.value,
                let ask = (payload["ask"] as? String).flatMap(DecimalString.init)?.value,
                let at = (payload["at"] as? String).flatMap(ISO8601.parse)
            else { return }
            box(symbol).option = LiveOptionQuote(
                bid: bid,
                ask: ask,
                mark: (payload["mark"] as? String).flatMap(DecimalString.init)?.value,
                bidSize: payload["bidSize"] as? Int,
                askSize: payload["askSize"] as? Int,
                at: at
            )
        case (Self.eventsNamespace, "order.filled"):
            UINotificationFeedbackGenerator().notificationOccurred(.success)
            onOrderFilled()
        case (Self.eventsNamespace, "notification.created"):
            onAccountChanged()
        case (Self.eventsNamespace, "leaderboard.updated"):
            onLeaderboardUpdated()
        default:
            break
        }
    }

    private func send(_ text: String?) {
        guard let text, let task else { return }
        task.send(.string(text)) { _ in }
    }
}

private struct LiveSymbols: ViewModifier {
    @Environment(AppData.self) private var data
    let symbols: [String]

    func body(content: Content) -> some View {
        let list = Array(Set(symbols.map { $0.uppercased() })).sorted()
        content.task(id: list) {
            guard !list.isEmpty else { return }
            data.live.subscribe(list)
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(86_400))
            }
            data.live.unsubscribe(list)
        }
    }
}

extension View {
    func liveSymbols(_ symbols: [String]) -> some View {
        modifier(LiveSymbols(symbols: symbols))
    }
}

enum LiveCandles {
    private static let eastern = TimeZone(identifier: "America/New_York")!

    private static func etDay(_ date: Date) -> DateComponents {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = eastern
        return calendar.dateComponents([.year, .month, .day], from: date)
    }

    private static func etWeekStart(_ date: Date) -> Date {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = eastern
        calendar.firstWeekday = 2
        return calendar.dateInterval(of: .weekOfYear, for: date)?.start ?? date
    }

    private static func sameBucket(_ start: Date, _ tick: Date, _ timeframe: Timeframe) -> Bool {
        switch timeframe {
        case .day: tick < start.addingTimeInterval(5 * 60)
        case .week: tick < start.addingTimeInterval(60 * 60)
        case .month, .quarter, .year: etDay(start) == etDay(tick)
        case .fiveYears: etWeekStart(start) == etWeekStart(tick)
        }
    }

    private static func bucketStart(_ tick: Date, _ timeframe: Timeframe) -> Date {
        let seconds: Double? = switch timeframe {
        case .day: 5 * 60
        case .week: 60 * 60
        default: nil
        }
        guard let seconds else { return tick }
        return Date(timeIntervalSince1970: (tick.timeIntervalSince1970 / seconds).rounded(.down) * seconds)
    }

    static func apply(_ candles: [CandleView], _ live: LivePrice?, _ timeframe: Timeframe) -> [CandleView] {
        guard let live, let last = candles.last, live.price > 0, live.at >= last.t else { return candles }
        let price = DecimalString(live.price)
        if sameBucket(last.t, live.at, timeframe) {
            let high = live.price > last.h.value ? price : last.h
            let low = live.price < last.l.value ? price : last.l
            if last.c == price, high == last.h, low == last.l { return candles }
            return candles.dropLast() + [CandleView(t: last.t, o: last.o, h: high, l: low, c: price, v: last.v)]
        }
        return candles + [CandleView(t: bucketStart(live.at, timeframe), o: price, h: price, l: price, c: price, v: DecimalString(0))]
    }
}
