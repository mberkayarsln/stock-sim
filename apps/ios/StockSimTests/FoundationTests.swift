import Foundation
import Testing
@testable import StockSim

@MainActor
struct L10nTests {
    private func make(_ pref: String? = nil) -> L10n {
        let defaults = UserDefaults(suiteName: UUID().uuidString)!
        if let pref { defaults.set(pref, forKey: L10n.storageKey) }
        return L10n(
            defaults: defaults,
            tables: [
                .en: ["common.units": "{{n}} shares", "common.units_one": "{{n}} share", "auth.signIn": "Sign in", "only.en": "English"],
                .tr: ["common.units": "{{n}} adet", "common.units_one": "{{n}} adet", "auth.signIn": "Giriş yap"],
            ],
            deviceLanguage: .tr
        )
    }

    @Test func resolvesSystemLanguage() {
        let l10n = make()
        #expect(l10n.language == .tr)
        #expect(l10n.t("auth.signIn") == "Giriş yap")
    }

    @Test func storedPreferenceWins() {
        #expect(make("en").t("auth.signIn") == "Sign in")
    }

    @Test func pluralsAndInterpolation() {
        let l10n = make("en")
        #expect(l10n.t("common.units", ["n": 1], count: 1) == "1 share")
        #expect(l10n.t("common.units", ["n": 3], count: 3) == "3 shares")
        #expect(l10n.t("common.units", ["n": 0], count: 0) == "0 shares")
    }

    @Test func fallsBackToEnglishThenKey() {
        let l10n = make("tr")
        #expect(l10n.t("only.en") == "English")
        #expect(l10n.t("missing.key") == "missing.key")
    }

    @Test func switchingLanguageUpdatesHeaderCode() {
        let l10n = make("en")
        l10n.setPref(.tr)
        #expect(L10n.currentCode.withLock { $0 } == "tr")
        l10n.setPref(.en)
        #expect(L10n.currentCode.withLock { $0 } == "en")
    }

    @Test func bundledTablesMatchKeys() {
        let en = L10n.load(.en, bundle: Bundle(for: AuthStore.self))
        let tr = L10n.load(.tr, bundle: Bundle(for: AuthStore.self))
        #expect(!en.isEmpty)
        #expect(Set(en.keys) == Set(tr.keys))
    }
}

struct InterpolationTests {
    @Test func replacesAllPlaceholders() {
        #expect(L10n.interpolate("{{a}} and {{ b }}", ["a": "x", "b": 2]) == "x and 2")
        #expect(L10n.interpolate("missing {{c}}!", [:]) == "missing !")
        #expect(L10n.interpolate("open {{a", ["a": 1]) == "open {{a")
    }
}

struct ValidationTests {
    @Test func email() {
        #expect(Validation.isValidEmail(" ayse@example.com "))
        #expect(!Validation.isValidEmail("ayse@example"))
        #expect(!Validation.isValidEmail("ayse example.com"))
    }

    @Test func password() {
        #expect(Validation.isStrongPassword("Parola123"))
        #expect(Validation.isStrongPassword("şifreÇ123"))
        #expect(!Validation.isStrongPassword("parola123"))
        #expect(!Validation.isStrongPassword("Parola"))
    }

    @Test func names() {
        #expect(Validation.nameError("Ayşe Nur") == nil)
        #expect(Validation.nameError("O'Brien") == nil)
        #expect(Validation.nameError("  ") == .required)
        #expect(Validation.nameError("Ayşe1") == .invalid)
        #expect(Validation.nameError(String(repeating: "a", count: 51)) == .tooLong)
        #expect(Validation.cleanName("  Ayşe   Nur ") == "Ayşe Nur")
    }
}

struct DecimalStringTests {
    @Test func decodesStringsExactly() throws {
        let values = try JSONDecoder().decode([DecimalString].self, from: Data(#"["0.1","123.456789","100000"]"#.utf8))
        #expect(values[0].value + values[0].value + values[0].value == Decimal(string: "0.3"))
        #expect(values[1].description == "123.456789")
        #expect(values[2].value == 100000)
    }

    @Test func decodesNumbers() throws {
        let value = try JSONDecoder().decode(DecimalString.self, from: Data("12.5".utf8))
        #expect(value.value == Decimal(string: "12.5"))
    }

    @Test func encodesAsString() throws {
        let data = try JSONEncoder().encode(DecimalString(Decimal(string: "1.25")!))
        #expect(String(decoding: data, as: UTF8.self) == #""1.25""#)
    }
}

struct LegacyStorageTests {
    @Test func readsInlineAndFileValues() throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let sessionKey = "sb-ref-auth-token"
        let manifest: [String: Any] = ["language_pref": "tr", sessionKey: NSNull()]
        try JSONSerialization.data(withJSONObject: manifest).write(to: dir.appendingPathComponent("manifest.json"))
        let session = #"{"access_token":"a","refresh_token":"r123","user":{"id":"u"}}"#
        try session.write(to: dir.appendingPathComponent(LegacyStorage.md5(sessionKey)), atomically: true, encoding: .utf8)

        let storage = LegacyStorage(directory: dir)
        #expect(storage.value(for: "language_pref") == "tr")
        #expect(storage.value(for: "missing") == nil)
        let json = try #require(storage.value(for: sessionKey))
        #expect(LegacyStorage.refreshToken(fromSession: json) == "r123")
    }

    @Test func md5MatchesAsyncStorage() {
        #expect(LegacyStorage.md5("abc") == "900150983cd24fb0d6963f7d28e17f72")
    }
}
