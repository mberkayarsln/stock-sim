import Foundation
import Testing
@testable import StockSim

struct PushTests {
    @Test func parsesExpoBodyPayload() {
        #expect(PushTarget(userInfo: ["aps": ["alert": "x"], "body": ["type": "leaderboard"]]) == .leaderboard)
        #expect(PushTarget(userInfo: ["body": ["type": "priceAlert", "instrumentId": "i1", "symbol": "AAPL"]]) == .priceAlert(instrumentId: "i1", symbol: "AAPL"))
        #expect(PushTarget(userInfo: ["type": "order"]) == .order)
        #expect(PushTarget(userInfo: ["body": ["type": "priceAlert", "symbol": "AAPL"]]) == nil)
        #expect(PushTarget(userInfo: [:]) == nil)
    }

    @Test func installationIdReusesTheExpoKeychainEntry() throws {
        let suite = "installation-\(UUID().uuidString)"
        let defaults = try #require(UserDefaults(suiteName: suite))
        let installation = InstallationId(service: suite, defaults: defaults)
        defer {
            installation.remove()
            defaults.removePersistentDomain(forName: suite)
        }
        defaults.set("OWN-ID", forKey: InstallationId.defaultsKey)
        installation.store("EXPO-ID")
        #expect(installation.value() == "expo-id")
    }

    @Test func installationIdIsStableAndSurvivesClearedDefaults() throws {
        let suite = "installation-\(UUID().uuidString)"
        let defaults = try #require(UserDefaults(suiteName: suite))
        let installation = InstallationId(service: suite, defaults: defaults)
        defer {
            installation.remove()
            defaults.removePersistentDomain(forName: suite)
        }
        let first = installation.value()
        defaults.removePersistentDomain(forName: suite)
        #expect(installation.value() == first)
        #expect(first == first.lowercased())
    }
}
