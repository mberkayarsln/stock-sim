import CryptoKit
import Foundation

struct LegacyStorage {
    let directory: URL

    static func candidates(bundleId: String = Bundle.main.bundleIdentifier ?? "com.stocksim.app") -> [LegacyStorage] {
        let fm = FileManager.default
        var dirs: [URL] = []
        if let support = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask).first {
            dirs.append(support.appendingPathComponent(bundleId).appendingPathComponent("RCTAsyncLocalStorage_V1"))
        }
        if let documents = fm.urls(for: .documentDirectory, in: .userDomainMask).first {
            dirs.append(documents.appendingPathComponent("RCTAsyncLocalStorage_V1"))
        }
        return dirs.map(LegacyStorage.init(directory:))
    }

    func value(for key: String) -> String? {
        let manifestURL = directory.appendingPathComponent("manifest.json")
        guard
            let data = try? Data(contentsOf: manifestURL),
            let manifest = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
            manifest.keys.contains(key)
        else { return nil }
        if let inline = manifest[key] as? String { return inline }
        let file = directory.appendingPathComponent(LegacyStorage.md5(key))
        return try? String(contentsOf: file, encoding: .utf8)
    }

    static func md5(_ key: String) -> String {
        Insecure.MD5.hash(data: Data(key.utf8)).map { String(format: "%02x", $0) }.joined()
    }

    static func refreshToken(fromSession json: String) -> String? {
        guard
            let data = json.data(using: .utf8),
            let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
        else { return nil }
        if let token = object["refresh_token"] as? String { return token }
        if let session = object["currentSession"] as? [String: Any] { return session["refresh_token"] as? String }
        return nil
    }
}
