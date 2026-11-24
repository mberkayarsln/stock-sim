import Foundation
import SwiftUI
import Testing
@testable import StockSim

@MainActor
struct ProfileTests {
    @Test func returnFormatting() {
        guard !Fmt.isTurkish else { return }
        #expect(LeaderboardFmt.returnPct("4.21") == "+4.2%")
        #expect(LeaderboardFmt.returnPct("-0.0345") == "−0.035%")
        #expect(LeaderboardFmt.returnPct("0") == "0.00%")
        #expect(LeaderboardFmt.profit("-1234.5") == "−$1,235")
        #expect(LeaderboardFmt.fallbackName(first: "Ada", last: "Lovelace", investor: "Investor") == "Ada L.")
        #expect(LeaderboardFmt.fallbackName(first: nil, last: "X", investor: "Investor") == "Investor")
    }

    @Test func patchEncodesOnlySetFieldsAndExplicitNullAvatar() throws {
        let clear = try JSONSerialization.jsonObject(with: JSONEncoder().encode(ProfilePatch(avatar: .some(nil)))) as? [String: Any]
        #expect(clear?.count == 1)
        #expect(clear?["avatar"] is NSNull)
        let set = try JSONSerialization.jsonObject(with: JSONEncoder().encode(ProfilePatch(notifyOrders: false, avatar: .some("owl")))) as? [String: Any]
        #expect(set?["avatar"] as? String == "owl")
        #expect(set?["notifyOrders"] as? Bool == false)
        #expect(set?["nickname"] == nil)
        #expect(ProfilePatch(notifyOrders: true).touchesLeaderboard == false)
        #expect(ProfilePatch(leaderboardVisible: true).touchesLeaderboard)
    }

    @Test func smoothCurvesAndCompactNumbers() throws {
        let star = SVGPathData.parse("M48 28l2.6 5.4 5.9.8-4.3 4.1 1 5.9L48 41.4z")
        #expect(abs(star.boundingRect.maxX - 56.5) < 0.01)
        let cup = SVGPathData.parse("M28 18h40v22c0 12-9 21-20 21s-20-9-20-21V18z")
        #expect(abs(cup.boundingRect.maxY - 61) < 0.5)
        #expect(abs(cup.boundingRect.minX - 28) < 0.01)
        let doc = try #require(SVGParser.parse(LeaderboardArt.trophy))
        #expect(doc.nodes.count == 12)
    }
}
