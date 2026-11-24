import Foundation

struct APIError: Error, LocalizedError, Sendable {
    let status: Int
    let body: String

    var errorDescription: String? { "\(status) \(body)" }
}

final class APIClient: Sendable {
    typealias TokenProvider = @Sendable () async -> String?

    let baseURL: URL
    private let session: URLSession
    private let token: TokenProvider
    private let language: @Sendable () -> String

    init(
        baseURL: URL = AppConfig.apiURL,
        session: URLSession = .shared,
        token: @escaping TokenProvider,
        language: @escaping @Sendable () -> String = { L10n.currentCode.withLock { $0 } }
    ) {
        self.baseURL = baseURL
        self.session = session
        self.token = token
        self.language = language
    }

    static let decoder: JSONDecoder = {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .custom { decoder in
            let container = try decoder.singleValueContainer()
            let raw = try container.decode(String.self)
            if let date = ISO8601.parse(raw) { return date }
            throw DecodingError.dataCorruptedError(in: container, debugDescription: "Invalid date \(raw)")
        }
        return decoder
    }()

    static let encoder: JSONEncoder = {
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        return encoder
    }()

    func get<T: Decodable & Sendable>(_ path: String, query: [String: String] = [:]) async throws -> T {
        try await send("GET", path, query: query, body: Optional<Empty>.none)
    }

    func post<T: Decodable & Sendable, B: Encodable & Sendable>(_ path: String, body: B) async throws -> T {
        try await send("POST", path, body: body)
    }

    func patch<T: Decodable & Sendable, B: Encodable & Sendable>(_ path: String, body: B) async throws -> T {
        try await send("PATCH", path, body: body)
    }

    func delete(_ path: String) async throws {
        let _: Empty = try await send("DELETE", path, body: Optional<Empty>.none)
    }

    func send<T: Decodable & Sendable, B: Encodable & Sendable>(
        _ method: String,
        _ path: String,
        query: [String: String] = [:],
        body: B?
    ) async throws -> T {
        var request = URLRequest(url: url(path, query: query))
        request.httpMethod = method
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(language(), forHTTPHeaderField: "Accept-Language")
        if let token = await token() {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        if let body {
            request.httpBody = try APIClient.encoder.encode(body)
        }
        let (data, response) = try await session.data(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else {
            throw APIError(status: status, body: String(decoding: data, as: UTF8.self))
        }
        if status == 204 || data.isEmpty, let type = T.self as? EmptyRepresentable.Type, let empty = type.emptyValue as? T {
            return empty
        }
        return try APIClient.decoder.decode(T.self, from: data)
    }

    private func url(_ path: String, query: [String: String]) -> URL {
        var components = URLComponents(url: baseURL.appendingPathComponent(path), resolvingAgainstBaseURL: false)!
        if !query.isEmpty {
            components.queryItems = query.sorted { $0.key < $1.key }.map { URLQueryItem(name: $0.key, value: $0.value) }
        }
        return components.url!
    }
}

struct Empty: Codable, Sendable {}

protocol EmptyRepresentable {
    static var emptyValue: Self { get }
}

extension Empty: EmptyRepresentable {
    static var emptyValue: Empty { Empty() }
}

extension Optional: EmptyRepresentable {
    static var emptyValue: Optional<Wrapped> { nil }
}

enum ISO8601 {
    nonisolated(unsafe) private static let fractional: ISO8601DateFormatter = {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return formatter
    }()

    nonisolated(unsafe) private static let plain: ISO8601DateFormatter = {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime]
        return formatter
    }()

    nonisolated(unsafe) private static let dateOnly: ISO8601DateFormatter = {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withFullDate]
        return formatter
    }()

    static func parse(_ raw: String) -> Date? {
        fractional.date(from: raw) ?? plain.date(from: raw) ?? dateOnly.date(from: raw)
    }
}
