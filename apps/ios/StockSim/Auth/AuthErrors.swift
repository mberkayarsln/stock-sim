import AuthenticationServices
import Foundation
import Supabase

enum AuthErrors {
    private static let keys: [String: String] = [
        "invalid_credentials": "authError.invalidCredentials",
        "email_not_confirmed": "authError.emailNotConfirmed",
        "user_already_exists": "authError.userExists",
        "email_exists": "authError.userExists",
        "weak_password": "authError.weakPassword",
        "same_password": "authError.samePassword",
        "reauthentication_needed": "authError.reauthNeeded",
        "email_address_invalid": "authError.invalidEmail",
        "validation_failed": "authError.invalidEmail",
        "over_email_send_rate_limit": "authError.rateLimit",
        "over_request_rate_limit": "authError.rateLimit",
        "over_sms_send_rate_limit": "authError.rateLimit",
    ]

    static func code(of error: Error) -> String? {
        (error as? AuthError)?.errorCode.rawValue
    }

    static func status(of error: Error) -> Int? {
        if case let .api(_, _, _, response) = error as? AuthError { return response.statusCode }
        return nil
    }

    static func isPermanent(_ error: Error) -> Bool {
        guard let status = status(of: error) else { return false }
        return (400..<500).contains(status) && status != 408 && status != 429
    }

    static func isCancel(_ error: Error) -> Bool {
        if let auth = error as? ASAuthorizationError, auth.code == .canceled { return true }
        if let web = error as? ASWebAuthenticationSessionError, web.code == .canceledLogin { return true }
        return error is CancellationError
    }

    static func isIdentityTaken(_ error: Error) -> Bool {
        let code = code(of: error)
        return code == "identity_already_exists" || code == "email_exists"
    }

    static func isExpiredCode(_ error: Error) -> Bool {
        code(of: error) == "otp_expired" || status(of: error) == 403
    }

    @MainActor
    static func message(_ error: Error) -> String {
        if let code = code(of: error), let key = keys[code] { return t(key) }
        if let status = status(of: error), status >= 500 { return t("authError.server") }
        if error is URLError { return t("authError.network") }
        return t("authError.generic")
    }
}
