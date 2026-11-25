import AuthenticationServices
import CryptoKit
import Foundation
import Observation
import Supabase

@MainActor
@Observable
final class AuthStore {
    static let migratedKey = "legacy_session_migrated"

    let client: SupabaseClient
    let api: APIClient
    private(set) var session: Session?
    private(set) var loading = true
    var recovering = false
    @ObservationIgnored private var started = false
    @ObservationIgnored private var migrating = false

    init(client: SupabaseClient? = nil) {
        let supabase = client ?? SupabaseClient(
            supabaseURL: AppConfig.supabaseURL,
            supabaseKey: AppConfig.supabaseAnonKey,
            options: SupabaseClientOptions(
                auth: .init(redirectToURL: AppConfig.authRedirect, flowType: .pkce, emitLocalSessionAsInitialSession: true)
            )
        )
        self.client = supabase
        api = APIClient(token: { try? await supabase.auth.session.accessToken })
    }

    var isSignedIn: Bool { session != nil && !recovering }
    var isGuest: Bool { session?.user.isAnonymous == true }

    var hasAppleIdentity: Bool {
        guard let user = session?.user else { return false }
        let providers = user.appMetadata["providers"]?.arrayValue?.compactMap(\.stringValue) ?? []
        return providers.contains("apple") || (user.identities ?? []).contains { $0.provider == "apple" }
    }

    func start() async {
        guard !started else { return }
        started = true
        await migrateLegacySession()
        for await (_, next) in client.auth.authStateChanges {
            session = next
            loading = false
        }
    }

    func retryMigration() async {
        guard !loading, session == nil else { return }
        await migrateLegacySession()
    }

    func handle(url: URL) {
        client.auth.handle(url)
    }

    func signIn(email: String, password: String) async throws {
        try await client.auth.signIn(email: email, password: password)
    }

    func signUp(email: String, password: String, firstName: String, lastName: String) async throws -> SignUpOutcome {
        let response = try await client.auth.signUp(
            email: email,
            password: password,
            data: [
                "given_name": .string(firstName),
                "family_name": .string(lastName),
                "full_name": .string("\(firstName) \(lastName)"),
            ]
        )
        return SignUpOutcome(response)
    }

    func verifySignup(email: String, code: String) async throws {
        try await client.auth.verifyOTP(email: email, token: code, type: .signup)
    }

    func resendSignup(email: String) async throws {
        try await client.auth.resend(email: email, type: .signup)
    }

    func sendRecovery(email: String) async throws {
        try await client.auth.resetPasswordForEmail(email)
    }

    func verifyRecovery(email: String, code: String) async throws {
        try await client.auth.verifyOTP(email: email, token: code, type: .recovery)
    }

    func updatePassword(_ password: String) async throws {
        try await client.auth.update(user: UserAttributes(password: password))
    }

    func reauthenticate(password: String) async throws {
        guard let email = session?.user.email else { return }
        try await client.auth.signIn(email: email, password: password)
    }

    func finishUpgrade() async {
        _ = try? await client.auth.refreshSession()
    }

    func continueAsGuest() async throws {
        try await client.auth.signInAnonymously()
    }

    func signInWithGoogle(link: Bool = false) async throws {
        if link {
            let response = try await client.auth.getLinkIdentityURL(provider: .google, redirectTo: AppConfig.authRedirect)
            let callback = try await WebAuth.start(url: response.url, scheme: AppConfig.authRedirect.scheme ?? "stocksim")
            try await client.auth.session(from: callback)
        } else {
            try await client.auth.signInWithOAuth(provider: .google, redirectTo: AppConfig.authRedirect)
        }
    }

    func signInWithApple(_ credential: ASAuthorizationAppleIDCredential, nonce: String, link: Bool = false) async throws {
        guard let tokenData = credential.identityToken, let idToken = String(data: tokenData, encoding: .utf8) else {
            throw AppleSignInError.missingToken
        }
        let credentials = OpenIDConnectCredentials(provider: .apple, idToken: idToken, nonce: nonce)
        if link {
            try await client.auth.linkIdentityWithIdToken(credentials: credentials)
        } else {
            try await client.auth.signInWithIdToken(credentials: credentials)
        }
        guard let given = credential.fullName?.givenName, !given.isEmpty else { return }
        let family = credential.fullName?.familyName
        let full = [given, family].compactMap { $0 }.joined(separator: " ")
        var data: [String: AnyJSON] = ["given_name": .string(given), "full_name": .string(full)]
        if let family { data["family_name"] = .string(family) }
        try await client.auth.update(user: UserAttributes(data: data))
        try await client.auth.refreshSession()
    }

    @ObservationIgnored var beforeSignOut: (@MainActor () async -> Void)?

    func signOut() async {
        await beforeSignOut?()
        try? await client.auth.signOut()
    }

    func signOutLocally() async {
        try? await client.auth.signOut(scope: .local)
    }

    private func migrateLegacySession() async {
        let defaults = UserDefaults.standard
        guard !migrating, !defaults.bool(forKey: AuthStore.migratedKey) else { return }
        migrating = true
        defer { migrating = false }
        let ref = AppConfig.supabaseURL.host?.split(separator: ".").first.map(String.init) ?? ""
        let key = "sb-\(ref)-auth-token"
        for storage in LegacyStorage.candidates() {
            if defaults.string(forKey: L10n.storageKey) == nil,
               let pref = storage.value(for: L10n.storageKey).flatMap(LanguagePref.init(rawValue:)) {
                L10n.shared.setPref(pref)
            }
            guard
                client.auth.currentSession == nil,
                let json = storage.value(for: key),
                let refreshToken = LegacyStorage.refreshToken(fromSession: json)
            else { continue }
            do {
                try await client.auth.refreshSession(refreshToken: refreshToken)
            } catch {
                guard AuthErrors.isPermanent(error) else { return }
            }
            break
        }
        defaults.set(true, forKey: AuthStore.migratedKey)
    }
}

enum SignUpOutcome: Equatable {
    case signedIn, needsCode, alreadyRegistered

    init(_ response: AuthResponse) {
        if response.session != nil {
            self = .signedIn
        } else {
            self = response.user.identities?.isEmpty == true ? .alreadyRegistered : .needsCode
        }
    }
}

enum AppleSignInError: Error {
    case missingToken
}

enum AppleNonce {
    static func make() -> (raw: String, hashed: String) {
        let raw = UUID().uuidString
        let hashed = SHA256.hash(data: Data(raw.utf8)).map { String(format: "%02x", $0) }.joined()
        return (raw, hashed)
    }
}
