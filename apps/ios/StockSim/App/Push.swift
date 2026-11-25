import Observation
import UIKit
import UserNotifications

enum PushTarget: Equatable {
    case order
    case leaderboard
    case priceAlert(instrumentId: String, symbol: String)

    init?(userInfo: [AnyHashable: Any]) {
        let data = (userInfo["body"] as? [String: Any]) ?? (userInfo["data"] as? [String: Any]) ?? userInfo.reduce(into: [String: Any]()) { result, pair in
            if let key = pair.key as? String { result[key] = pair.value }
        }
        switch data["type"] as? String {
        case "order": self = .order
        case "leaderboard": self = .leaderboard
        case "priceAlert":
            guard let id = data["instrumentId"] as? String, let symbol = data["symbol"] as? String else { return nil }
            self = .priceAlert(instrumentId: id, symbol: symbol)
        default: return nil
        }
    }
}

private struct ExpoTokenRequest: Encodable, Sendable {
    let type = "apns"
    let deviceId: String
    let development: Bool
    let appId: String
    let deviceToken: String
    let projectId: String
}

private struct ExpoTokenResponse: Decodable, Sendable {
    struct Payload: Decodable, Sendable {
        let expoPushToken: String
    }
    let data: Payload
}

private struct PushTokenBody: Encodable, Sendable {
    let token: String
}

@MainActor
@Observable
final class Push {
    static let shared = Push()

    var pending: PushTarget?

    @ObservationIgnored private var tokenWaiter: CheckedContinuation<Data?, Never>?
    @ObservationIgnored private var registeredKey: String?

    private static let tokenKey = "push_token"
    private static let projectId = "25de4df7-28e8-4cb8-a99a-c91a41cfe104"
    private static let expoURL = URL(string: "https://exp.host/--/api/v2/push/getExpoPushToken")!

    private static var development: Bool {
        #if DEBUG
        true
        #else
        false
        #endif
    }

    private static var storedToken: String? {
        UserDefaults.standard.string(forKey: tokenKey)
            ?? LegacyStorage.candidates().lazy.compactMap { $0.value(for: tokenKey) }.first
    }

    func register(api: APIClient, key: String) async {
        guard registeredKey != key else { return }
        registeredKey = key
        let center = UNUserNotificationCenter.current()
        var status = await center.notificationSettings().authorizationStatus
        if status == .notDetermined {
            _ = try? await center.requestAuthorization(options: [.alert, .sound, .badge])
            status = await center.notificationSettings().authorizationStatus
        }
        guard status == .authorized || status == .provisional || status == .ephemeral else { return }
        guard let device = await deviceToken() else { return }
        do {
            let token = try await expoToken(device)
            let previous = Self.storedToken
            let _: Empty = try await api.post("/notifications/push-token", body: PushTokenBody(token: token))
            UserDefaults.standard.set(token, forKey: Self.tokenKey)
            if let previous, previous != token {
                let _: Empty? = try? await api.send("DELETE", "/notifications/push-token", body: PushTokenBody(token: previous))
            }
        } catch {
            registeredKey = nil
        }
    }

    func unregister(api: APIClient) async {
        registeredKey = nil
        guard let token = Self.storedToken else { return }
        let _: Empty? = try? await api.send("DELETE", "/notifications/push-token", body: PushTokenBody(token: token))
        UserDefaults.standard.removeObject(forKey: Self.tokenKey)
    }

    func didRegister(_ token: Data?) {
        tokenWaiter?.resume(returning: token)
        tokenWaiter = nil
    }

    private func deviceToken() async -> Data? {
        tokenWaiter?.resume(returning: nil)
        return await withCheckedContinuation { continuation in
            tokenWaiter = continuation
            UIApplication.shared.registerForRemoteNotifications()
        }
    }

    private func expoToken(_ device: Data) async throws -> String {
        let body = ExpoTokenRequest(
            deviceId: InstallationId().value(),
            development: Self.development,
            appId: Bundle.main.bundleIdentifier ?? "com.stocksim.app",
            deviceToken: device.map { String(format: "%02x", $0) }.joined(),
            projectId: Self.projectId
        )
        var request = URLRequest(url: Self.expoURL)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "content-type")
        request.httpBody = try JSONEncoder().encode(body)
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            throw URLError(.badServerResponse)
        }
        return try JSONDecoder().decode(ExpoTokenResponse.self, from: data).data.expoPushToken
    }
}

final class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        MainActor.assumeIsolated { Push.shared.didRegister(deviceToken) }
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        MainActor.assumeIsolated { Push.shared.didRegister(nil) }
    }

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        [.banner, .list]
    }

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping @Sendable () -> Void) {
        let target = PushTarget(userInfo: response.notification.request.content.userInfo)
        Task { @MainActor in
            Push.shared.pending = target
            completionHandler()
        }
    }
}
