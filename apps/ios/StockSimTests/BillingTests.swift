import Foundation
import Testing
@testable import StockSim

private actor Calls {
    private var count = 0

    func next() -> Int {
        count += 1
        return count
    }
}

@MainActor
struct BillingTests {
    @Test func purchaserIdMatchesBackendCasing() throws {
        let id = try #require(UUID(uuidString: "AB12CDEF-0000-4000-8000-ABCDEF123456"))
        #expect(Billing.appUserId(id) == "ab12cdef-0000-4000-8000-abcdef123456")
    }

    @Test func reloadIgnoresAnOlderRequestInFlight() async {
        let calls = Calls()
        let query = Query<String>(key: "pro", staleTime: 30) {
            if await calls.next() == 1 {
                try? await Task.sleep(for: .milliseconds(200))
                return "free"
            }
            return "pro"
        }
        let older = Task { await query.refetch() }
        try? await Task.sleep(for: .milliseconds(50))
        await query.reload()
        #expect(query.data == "pro")
        await older.value
        #expect(query.data == "pro")
        #expect(query.fetching == false)
    }
}
