import Foundation
import Observation
import os

enum Language: String, Sendable {
    case en, tr
}

enum LanguagePref: String, Sendable, CaseIterable {
    case system, en, tr
}

@MainActor
@Observable
final class L10n {
    static let shared = L10n()
    static let storageKey = "language_pref"
    nonisolated static let currentCode = OSAllocatedUnfairLock(initialState: Language.en.rawValue)

    private(set) var pref: LanguagePref
    private(set) var language: Language
    @ObservationIgnored private let tables: [Language: [String: String]]
    @ObservationIgnored private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard, tables: [Language: [String: String]]? = nil, deviceLanguage: Language = L10n.deviceLanguage()) {
        self.defaults = defaults
        self.tables = tables ?? [.en: L10n.load(.en), .tr: L10n.load(.tr)]
        let stored = defaults.string(forKey: L10n.storageKey).flatMap(LanguagePref.init(rawValue:)) ?? .system
        pref = stored
        let resolved = stored == .system ? deviceLanguage : Language(rawValue: stored.rawValue) ?? .en
        language = resolved
        L10n.currentCode.withLock { $0 = resolved.rawValue }
    }

    var locale: Locale {
        Locale(identifier: language == .tr ? "tr_TR" : "en_US")
    }

    func setPref(_ next: LanguagePref) {
        pref = next
        let resolved = next == .system ? L10n.deviceLanguage() : Language(rawValue: next.rawValue) ?? .en
        language = resolved
        defaults.set(next.rawValue, forKey: L10n.storageKey)
        L10n.currentCode.withLock { $0 = resolved.rawValue }
    }

    func t(_ key: String, _ args: [String: CustomStringConvertible] = [:], count: Int? = nil) -> String {
        var values = args
        if let count { values["count"] = count }
        let template = lookup(key, count: count, in: language) ?? lookup(key, count: count, in: .en) ?? key
        return L10n.interpolate(template, values)
    }

    private func lookup(_ key: String, count: Int?, in lang: Language) -> String? {
        guard let table = tables[lang] else { return nil }
        if let count {
            let suffix = count == 1 ? "_one" : "_other"
            if let plural = table[key + suffix] { return plural }
        }
        return table[key]
    }

    nonisolated static func interpolate(_ template: String, _ values: [String: CustomStringConvertible]) -> String {
        guard template.contains("{{") else { return template }
        var result = ""
        var rest = Substring(template)
        while let open = rest.range(of: "{{") {
            result += rest[..<open.lowerBound]
            let after = rest[open.upperBound...]
            guard let close = after.range(of: "}}") else {
                result += rest[open.lowerBound...]
                return result
            }
            let name = after[..<close.lowerBound].trimmingCharacters(in: .whitespaces)
            result += values[name].map { String(describing: $0) } ?? ""
            rest = after[close.upperBound...]
        }
        return result + rest
    }

    nonisolated static func deviceLanguage() -> Language {
        Locale.preferredLanguages.first?.hasPrefix("tr") == true ? .tr : .en
    }

    nonisolated static func load(_ language: Language, bundle: Bundle = .main) -> [String: String] {
        guard
            let url = bundle.url(forResource: language.rawValue, withExtension: "json"),
            let data = try? Data(contentsOf: url),
            let table = try? JSONDecoder().decode([String: String].self, from: data)
        else { return [:] }
        return table
    }
}

@MainActor
func t(_ key: String, _ args: [String: CustomStringConvertible] = [:], count: Int? = nil) -> String {
    L10n.shared.t(key, args, count: count)
}
