import Foundation

enum Validation {
    static let nameMaxLength = 50

    enum NameError {
        case required, invalid, tooLong
    }

    struct PasswordRules: Equatable {
        let length: Bool
        let digit: Bool
        let upper: Bool

        var all: Bool { length && digit && upper }
    }

    static func isValidEmail(_ email: String) -> Bool {
        email.trimmingCharacters(in: .whitespaces).wholeMatch(of: /[^\s@]+@[^\s@]+\.[^\s@]{2,}/) != nil
    }

    static func passwordRules(_ password: String) -> PasswordRules {
        PasswordRules(
            length: password.count >= 8,
            digit: password.contains(where: \.isNumber),
            upper: password.contains { "ABCDEFGHIJKLMNOPQRSTUVWXYZÇĞİÖŞÜ".contains($0) }
        )
    }

    static func isStrongPassword(_ password: String) -> Bool {
        passwordRules(password).all
    }

    static func cleanName(_ name: String) -> String {
        name.split(whereSeparator: \.isWhitespace).joined(separator: " ")
    }

    static func nameError(_ name: String) -> NameError? {
        let value = cleanName(name)
        if value.isEmpty { return .required }
        if value.count > nameMaxLength { return .tooLong }
        let letters = "A-Za-zÀ-ÖØ-öø-ɏ"
        let pattern = "^[\(letters)]+(?:[ '’.-][\(letters)]+)*\\.?$"
        return value.range(of: pattern, options: .regularExpression) == nil ? .invalid : nil
    }
}
