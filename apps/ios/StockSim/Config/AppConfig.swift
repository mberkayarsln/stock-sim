import Foundation

enum AppConfig {
    static let apiURL = url("API_URL")
    static let wsURL = url("WS_URL")
    static let supabaseURL = url("SUPABASE_URL")
    static let supabaseAnonKey = string("SUPABASE_ANON_KEY")
    static let revenueCatKey = string("REVENUECAT_IOS_KEY")
    static let authRedirect = URL(string: "stocksim://auth-callback")!
    static let supportEmail = "support@stockmarketsimulator.app"

    private static func string(_ key: String) -> String {
        (Bundle.main.object(forInfoDictionaryKey: key) as? String) ?? ""
    }

    private static func url(_ key: String) -> URL {
        URL(string: string(key)) ?? URL(string: "https://invalid.local")!
    }
}
