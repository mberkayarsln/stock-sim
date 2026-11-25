import Foundation
import Observation
import SwiftUI

@MainActor
protocol AnyQuery: AnyObject {
    var key: String { get }
    func invalidate()
    func attach()
    func detach()
}

@MainActor
@Observable
final class Query<T: Sendable>: AnyQuery {
    let key: String
    private(set) var data: T?
    private(set) var error: Error?
    private(set) var fetching = false
    @ObservationIgnored private let fetcher: @Sendable () async throws -> T
    @ObservationIgnored private let staleTime: TimeInterval
    @ObservationIgnored private var updatedAt: Date?
    @ObservationIgnored private var stale = true
    @ObservationIgnored private var observers = 0
    @ObservationIgnored private var inFlight: Task<Void, Never>?
    @ObservationIgnored private var generation = 0

    init(key: String, staleTime: TimeInterval, fetcher: @escaping @Sendable () async throws -> T) {
        self.key = key
        self.staleTime = staleTime
        self.fetcher = fetcher
    }

    var isLoading: Bool { data == nil && error == nil }
    var isSuccess: Bool { data != nil }

    func attach() {
        observers += 1
        load()
    }

    func detach() {
        observers = max(0, observers - 1)
    }

    func load() {
        if data != nil, !stale, let updatedAt, Date().timeIntervalSince(updatedAt) < staleTime { return }
        Task { await refetch() }
    }

    func refetch() async {
        if let inFlight {
            await inFlight.value
            return
        }
        let gen = generation
        fetching = true
        let task = Task { @MainActor in
            do {
                let value = try await fetcher()
                guard gen == generation else { return }
                data = value
                error = nil
                updatedAt = Date()
                stale = false
            } catch is CancellationError {
            } catch {
                guard gen == generation else { return }
                self.error = error
            }
        }
        inFlight = task
        await task.value
        guard gen == generation else { return }
        inFlight = nil
        fetching = false
    }

    func reload() async {
        generation += 1
        inFlight?.cancel()
        inFlight = nil
        await refetch()
    }

    func invalidate() {
        stale = true
        if observers > 0 {
            Task { await refetch() }
        }
    }

    func set(_ value: T?) {
        generation += 1
        inFlight?.cancel()
        inFlight = nil
        fetching = false
        data = value
        updatedAt = Date()
        stale = false
    }

    func update(_ transform: (T) -> T) {
        guard let data else { return }
        set(transform(data))
    }
}

@MainActor
final class QueryClient {
    private var entries: [String: AnyQuery] = [:]

    func query<T: Sendable>(_ key: String, staleTime: TimeInterval = 0, fetcher: @escaping @Sendable () async throws -> T) -> Query<T> {
        if let existing = entries[key] as? Query<T> { return existing }
        let query = Query(key: key, staleTime: staleTime, fetcher: fetcher)
        entries[key] = query
        return query
    }

    func peek<T: Sendable>(_ key: String, as type: T.Type = T.self) -> Query<T>? {
        entries[key] as? Query<T>
    }

    func invalidate(_ prefixes: String...) {
        for (key, query) in entries where prefixes.contains(where: { key == $0 || key.hasPrefix($0 + "/") }) {
            query.invalidate()
        }
    }

    func clear() {
        entries.removeAll()
    }
}

private struct QueryObserver: ViewModifier {
    let queries: [AnyQuery]
    let interval: Duration?

    func body(content: Content) -> some View {
        content
            .task(id: queries.map { ObjectIdentifier($0) }) {
                queries.forEach { $0.attach() }
                while !Task.isCancelled {
                    try? await Task.sleep(for: interval ?? .seconds(86_400))
                    if Task.isCancelled { break }
                    if interval != nil { queries.forEach { $0.invalidate() } }
                }
                queries.forEach { $0.detach() }
            }
    }
}

extension View {
    func observe(_ queries: AnyQuery?..., every interval: Duration? = nil) -> some View {
        modifier(QueryObserver(queries: queries.compactMap { $0 }, interval: interval))
    }
}
