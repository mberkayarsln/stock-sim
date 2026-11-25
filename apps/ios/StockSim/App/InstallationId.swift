import Foundation
import Security

struct InstallationId {
    static let expoKey = "EXDeviceInstallationUUIDKey"
    static let defaultsKey = "push_installation_id"

    var service = Bundle.main.bundleIdentifier ?? "com.stocksim.app"
    var defaults = UserDefaults.standard

    func value() -> String {
        if let id = keychainValue() { return id.lowercased() }
        let id = defaults.string(forKey: Self.expoKey) ?? defaults.string(forKey: Self.defaultsKey) ?? UUID().uuidString
        store(id)
        defaults.set(id, forKey: Self.defaultsKey)
        return id.lowercased()
    }

    func keychainValue() -> String? {
        var query = baseQuery
        query[kSecMatchLimit] = kSecMatchLimitOne
        query[kSecReturnData] = true
        var result: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess, let data = result as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    func store(_ id: String) {
        var query = baseQuery
        query[kSecValueData] = Data(id.utf8)
        query[kSecAttrAccessible] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        SecItemAdd(query as CFDictionary, nil)
    }

    func remove() {
        SecItemDelete(baseQuery as CFDictionary)
    }

    private var baseQuery: [CFString: Any] {
        let key = Data(Self.expoKey.utf8)
        return [
            kSecClass: kSecClassGenericPassword,
            kSecAttrService: service,
            kSecAttrGeneric: key,
            kSecAttrAccount: key,
        ]
    }
}
