import Foundation

struct DecimalString: Codable, Hashable, Sendable, Comparable, CustomStringConvertible {
    let value: Decimal

    init(_ value: Decimal) {
        self.value = value
    }

    init?(_ raw: String) {
        guard let value = Decimal(string: raw, locale: Locale(identifier: "en_US_POSIX")) else { return nil }
        self.value = value
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if let raw = try? container.decode(String.self) {
            guard let parsed = DecimalString(raw) else {
                throw DecodingError.dataCorruptedError(in: container, debugDescription: "Invalid decimal \(raw)")
            }
            self = parsed
            return
        }
        let number = try container.decode(Double.self)
        guard let parsed = DecimalString(String(number)) else {
            throw DecodingError.dataCorruptedError(in: container, debugDescription: "Invalid decimal \(number)")
        }
        self = parsed
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        try container.encode(description)
    }

    var description: String {
        NSDecimalNumber(decimal: value).stringValue
    }

    static func < (lhs: DecimalString, rhs: DecimalString) -> Bool {
        lhs.value < rhs.value
    }
}
