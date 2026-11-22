import Foundation
import SwiftUI

enum Direction {
    case up, down, flat
}

enum Fmt {
    static let minus = "−"

    static var isTurkish: Bool { L10n.currentCode.withLock { $0 } == Language.tr.rawValue }

    static func currencySymbol(_ currency: String) -> String {
        switch currency {
        case "USD": "$"
        case "TRY": "₺"
        case "EUR": "€"
        default: "\(currency) "
        }
    }

    static var separators: (group: String, decimal: String) {
        separators(turkish: isTurkish)
    }

    static func separators(turkish: Bool) -> (group: String, decimal: String) {
        turkish ? (".", ",") : (",", ".")
    }

    static func rounded(_ value: Decimal, _ decimals: Int) -> Decimal {
        var input = value
        var result = Decimal()
        NSDecimalRound(&result, &input, decimals, .plain)
        return result
    }

    static func number(_ value: Decimal, _ decimals: Int = 2, turkish: Bool = isTurkish) -> String {
        let magnitude = rounded(value < 0 ? -value : value, decimals)
        let raw = NSDecimalNumber(decimal: magnitude).stringValue
        let parts = raw.split(separator: ".", maxSplits: 1).map(String.init)
        let int = parts.first ?? "0"
        let frac = parts.count > 1 ? parts[1] : ""
        let (group, decimal) = separators(turkish: turkish)
        var grouped = ""
        for (i, ch) in int.reversed().enumerated() {
            if i > 0, i % 3 == 0 { grouped.append(contentsOf: group.reversed()) }
            grouped.append(ch)
        }
        grouped = String(grouped.reversed())
        guard decimals > 0 else { return grouped }
        let padded = (frac + String(repeating: "0", count: decimals)).prefix(decimals)
        return grouped + decimal + padded
    }

    static func number(_ value: DecimalString?, _ decimals: Int = 2) -> String {
        value.map { number($0.value, decimals) } ?? "—"
    }

    static func money(_ value: Decimal, _ currency: String = "USD") -> String {
        currencySymbol(currency) + number(value)
    }

    static func split(_ formatted: String, turkish: Bool = isTurkish) -> (String, String) {
        guard let range = formatted.range(of: separators(turkish: turkish).decimal, options: .backwards) else { return (formatted, "") }
        return (String(formatted[..<range.lowerBound]), String(formatted[range.upperBound...]))
    }

    static func pct(_ formatted: String, turkish: Bool = isTurkish) -> String {
        turkish ? "%\(formatted)" : "\(formatted)%"
    }

    static func direction(_ value: Decimal, decimals: Int? = nil) -> Direction {
        let n = decimals.map { rounded(value, $0) } ?? value
        if n == 0 { return .flat }
        return n > 0 ? .up : .down
    }

    static func sign(_ direction: Direction) -> String {
        switch direction {
        case .up: "+"
        case .down: minus
        case .flat: ""
        }
    }

    static func signedMoney(_ value: Decimal, _ currency: String = "USD") -> String {
        sign(direction(value, decimals: 2)) + money(value, currency)
    }

    static func percentChange(_ change: Decimal, of base: Decimal) -> Decimal? {
        base == 0 ? nil : change / base * 100
    }
}

extension Palette {
    static func trend(_ direction: Direction) -> Color {
        switch direction {
        case .up: up
        case .down: down
        case .flat: muted
        }
    }
}

extension Decimal {
    var double: Double { NSDecimalNumber(decimal: self).doubleValue }
    var floored: Decimal {
        var input = self
        var result = Decimal()
        NSDecimalRound(&result, &input, 0, .down)
        return result
    }

    var int: Int { NSDecimalNumber(decimal: self).intValue }
}

enum DateFmt {
    static let monthsTR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"]
    static let monthsEN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

    static var months: [String] { Fmt.isTurkish ? monthsTR : monthsEN }

    private static func two(_ n: Int) -> String { n < 10 ? "0\(n)" : "\(n)" }

    static func shortTime(_ date: Date) -> String {
        let c = Calendar.current.dateComponents([.hour, .minute], from: date)
        return "\(two(c.hour ?? 0)):\(two(c.minute ?? 0))"
    }

    static func shortDate(_ date: Date) -> String {
        let c = Calendar.current.dateComponents([.day, .month], from: date)
        return Fmt.isTurkish ? "\(two(c.day ?? 0)).\(two(c.month ?? 0))" : "\(two(c.month ?? 0))/\(two(c.day ?? 0))"
    }

    static func shortDateTime(_ date: Date) -> String {
        "\(shortDate(date)) \(shortTime(date))"
    }

    enum ScrubMode {
        case time, dateTime, date
    }

    static func scrub(_ date: Date, _ mode: ScrubMode) -> String {
        let c = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: date)
        let time = "\(two(c.hour ?? 0)):\(two(c.minute ?? 0))"
        let month = months[(c.month ?? 1) - 1]
        let day = Fmt.isTurkish ? "\(c.day ?? 0) \(month)" : "\(month) \(c.day ?? 0)"
        switch mode {
        case .time: return time
        case .dateTime: return "\(day), \(time)"
        case .date: return Fmt.isTurkish ? "\(day) \(c.year ?? 0)" : "\(day), \(c.year ?? 0)"
        }
    }
}

@MainActor
enum DurationFmt {
    static func format(_ interval: TimeInterval) -> String {
        let totalMin = max(Int((interval / 60).rounded(.up)), 0)
        let d = totalMin / 1440
        let h = (totalMin % 1440) / 60
        let m = totalMin % 60
        if d > 0 { return t("leaderboard.days", ["d": d, "h": h]) }
        if h > 0 { return t("leaderboard.hours", ["h": h, "m": m]) }
        return t("leaderboard.minutes", ["m": m])
    }
}
