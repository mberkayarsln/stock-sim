import Observation
import SwiftUI

enum ThemeOverride: String, CaseIterable, Sendable {
    case light, dark, system

    var scheme: ColorScheme? {
        switch self {
        case .light: .light
        case .dark: .dark
        case .system: nil
        }
    }
}

@MainActor
@Observable
final class ThemeStore {
    static let storageKey = "theme_override"

    var value: ThemeOverride {
        didSet { UserDefaults.standard.set(value.rawValue, forKey: Self.storageKey) }
    }

    init() {
        value = UserDefaults.standard.string(forKey: Self.storageKey).flatMap(ThemeOverride.init) ?? .system
    }
}
