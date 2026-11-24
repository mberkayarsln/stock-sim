import Foundation
import Supabase

struct DisplayName {
    let full: String
    let first: String
    let initials: String

    init(first firstName: String?, last lastName: String?, fallback: String) {
        let first = firstName?.trimmingCharacters(in: .whitespaces) ?? ""
        let last = lastName?.trimmingCharacters(in: .whitespaces) ?? ""
        let full = [first, last].filter { !$0.isEmpty }.joined(separator: " ")
        let letters = first.isEmpty && last.isEmpty ? String(fallback.prefix(1)) : String(first.prefix(1)) + String(last.prefix(1))
        self.full = full.isEmpty ? fallback : full
        self.first = first.isEmpty ? (full.isEmpty ? fallback : full) : first
        initials = letters.uppercased(with: Locale(identifier: Fmt.isTurkish ? "tr_TR" : "en_US"))
    }

    static func names(from metadata: [String: AnyJSON]?) -> (String, String?)? {
        func text(_ key: String) -> String {
            metadata?[key]?.stringValue?.trimmingCharacters(in: .whitespaces) ?? ""
        }
        let given = text("given_name")
        if !given.isEmpty {
            let family = text("family_name")
            return (given, family.isEmpty ? nil : family)
        }
        let full = text("full_name").isEmpty ? text("name") : text("full_name")
        guard !full.isEmpty else { return nil }
        let parts = full.split(whereSeparator: \.isWhitespace).map(String.init)
        return parts.count > 1 ? (parts.dropLast().joined(separator: " "), parts.last) : (parts[0], nil)
    }
}

enum OptionFmt {
    static func isOccSymbol(_ symbol: String?) -> Bool {
        guard let symbol else { return false }
        return symbol.range(of: #"^[A-Z.]{1,6}\d{6}[CP]\d{8}$"#, options: .regularExpression) != nil
    }

    static func expirationLabel(_ iso: String) -> String {
        let parts = iso.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return iso }
        let month = DateFmt.months[parts[1] - 1]
        return Fmt.isTurkish ? "\(parts[2]) \(month)" : "\(month) \(parts[2])"
    }

    static func strikeLabel(_ strike: Decimal) -> String {
        let whole = Fmt.rounded(strike, 0) == strike
        return "$" + Fmt.number(strike, whole ? 0 : 2)
    }

    static func contractLabel(_ terms: OptionTerms) -> String {
        "\(strikeLabel(terms.strike.value)) \(terms.type == .call ? "Call" : "Put") · \(expirationLabel(terms.expiration))"
    }

    static func title(_ terms: OptionTerms) -> String {
        "\(terms.underlying) \(contractLabel(terms))"
    }

    static func daysToExpiration(_ expiration: String, now: Date = Date()) -> Int {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "America/New_York")!
        let today = calendar.dateComponents([.year, .month, .day], from: now)
        let parts = expiration.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3, let y = today.year, let m = today.month, let d = today.day else { return 0 }
        var utc = Calendar(identifier: .gregorian)
        utc.timeZone = TimeZone(identifier: "UTC")!
        guard
            let start = utc.date(from: DateComponents(year: y, month: m, day: d)),
            let end = utc.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2]))
        else { return 0 }
        return max(0, Int((end.timeIntervalSince(start) / 86_400).rounded()))
    }

    static func breakEven(_ terms: OptionTerms, premium: Decimal) -> Decimal {
        terms.type == .call ? terms.strike.value + premium : terms.strike.value - premium
    }
}
