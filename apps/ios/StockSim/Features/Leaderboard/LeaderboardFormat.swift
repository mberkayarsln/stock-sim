import Foundation

enum LeaderboardFmt {
    static func returnDecimals(_ abs: Decimal) -> Int {
        if abs == 0 { return 2 }
        if abs >= 1 { return 1 }
        let digits = -Int(floor(log10(abs.double))) + 1
        return min(6, max(2, digits))
    }

    static func returnPct(_ value: String) -> String {
        guard let n = Decimal(string: value, locale: Locale(identifier: "en_US_POSIX")) else { return "—" }
        let abs = n < 0 ? -n : n
        let sign = n > 0 ? "+" : n < 0 ? Fmt.minus : ""
        return sign + Fmt.pct(Fmt.number(abs, returnDecimals(abs)))
    }

    static func profit(_ value: String) -> String {
        guard let n = Decimal(string: value, locale: Locale(identifier: "en_US_POSIX")) else { return "—" }
        let sign = n > 0 ? "+" : n < 0 ? Fmt.minus : ""
        return sign + "$" + Fmt.number(n < 0 ? -n : n, 0)
    }

    static func count(_ n: Int) -> String {
        Fmt.number(Decimal(n), 0)
    }

    @MainActor
    static func duration(_ seconds: TimeInterval) -> String {
        let totalMin = max(Int((seconds / 60).rounded(.up)), 0)
        let d = totalMin / 1440
        let h = (totalMin % 1440) / 60
        let m = totalMin % 60
        if d > 0 { return t("leaderboard.days", ["d": d, "h": h]) }
        if h > 0 { return t("leaderboard.hours", ["h": h, "m": m]) }
        return t("leaderboard.minutes", ["m": m])
    }

    static func when(_ date: Date, withDate: Bool) -> String {
        let locale = Locale(identifier: Fmt.isTurkish ? "tr_TR" : "en_US")
        let day = withDate ? date.formatted(.dateTime.day().month(.abbreviated).locale(locale)) : date.formatted(.dateTime.weekday(.abbreviated).locale(locale))
        let clock = date.formatted(.dateTime.hour(.twoDigits(amPM: .omitted)).minute(.twoDigits).locale(Locale(identifier: "en_GB")))
        return "\(day) \(clock)"
    }

    static func fallbackName(first: String?, last: String?, investor: String) -> String {
        guard let first, !first.isEmpty else { return investor }
        guard let last, let initial = last.first else { return first }
        return "\(first) \(initial)."
    }
}
