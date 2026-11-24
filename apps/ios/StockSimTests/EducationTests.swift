import Foundation
import SwiftUI
import Testing
@testable import StockSim

@MainActor
struct EducationTests {
    @Test func everyDiagramParsesInBothLanguages() throws {
        let url = try #require(Bundle.main.url(forResource: "Diagrams", withExtension: "json"))
        let types = try JSONDecoder().decode([String: [String: String]].self, from: Data(contentsOf: url)).keys
        #expect(types.count > 150)
        for type in types {
            for english in [false, true] {
                let doc = try #require(DiagramStore.document(type, english: english), "\(type)")
                #expect(!doc.nodes.isEmpty)
                #expect(doc.size.width > 0 && doc.size.height > 0)
            }
        }
    }

    @Test func mixedTextKeepsRunsAndAnchor() throws {
        let xml = #"<svg viewBox="0 0 342 236"><text x="312" y="209.5" font-size="13" font-weight="400" fill="var(--muted)" text-anchor="end">$1.500 / 40 = <tspan font-size="17" font-weight="600" fill="var(--brandText)">$37,50</tspan></text></svg>"#
        let doc = try #require(SVGParser.parse(xml))
        #expect(doc.size == CGSize(width: 342, height: 236))
        guard case let .text(origin, anchor, runs) = doc.nodes.first else {
            Issue.record("expected text")
            return
        }
        #expect(origin == CGPoint(x: 312, y: 209.5))
        #expect(anchor == .end)
        #expect(runs.map(\.text) == ["$1.500 / 40 = ", "$37,50"])
        #expect(runs.map(\.color) == ["muted", "brandText"])
        #expect(runs.map(\.weight) == [400, 600])
    }

    @Test func arcPathEndsAtTarget() {
        let path = SVGPathData.parse("M100 32 A76 76 0 1 1 27.7 84.5 L56.3 93.8 Z")
        let box = path.boundingRect
        #expect(abs(box.maxX - 176) < 1)
        #expect(abs(box.minY - 32) < 1)
        let half = SVGPathData.parse("M0 50 A50 50 0 0 1 100 50")
        #expect(abs(half.boundingRect.minY - 0) < 0.5)
        #expect(abs(half.boundingRect.maxY - 50) < 0.5)
    }

    @Test func overviewDecodes() throws {
        let json = """
        {"program":{"streak":3,"done":3,"finished":false,"next":{"day":4,"available":false,"unlocksAt":"2026-11-23T05:00:00.000Z"},"days":[{"day":1,"state":"done"},{"day":4,"state":"tomorrow"}],"missed":false},
         "completedCount":5,"totalCount":80,"continue":null,
         "levels":[{"n":1,"title":"Basics","sub":"5 lessons","soon":false,"locked":false,"lessonCount":5,"completedCount":5,
           "lessons":[{"id":"l-1-1","code":"1.1","title":"What","duration":3,"completed":true,"hasTask":true,"taskCompleted":false,"locked":false,"current":false}]}]}
        """
        let overview = try APIClient.decoder.decode(EducationOverview.self, from: Data(json.utf8))
        #expect(overview.program.next?.unlocksAt != nil)
        #expect(overview.levels[0].lessons[0].taskPending)
        #expect(overview.program.days[1].state == .tomorrow)
    }

    @Test func guideFinishRecordsCompletion() {
        let guide = TaskGuide()
        var finished: String?
        guide.onFinish = { finished = $0 }
        guide.start(lessonId: "l-2-1", task: LessonTask(type: "PARTIAL_SELL", description: "Sell some", target: "home", params: nil))
        #expect(guide.active?.startsFromHoldings == true)
        #expect(guide.active?.isOrderTask == true)
        guide.advance(.tradeButton)
        guide.finish()
        #expect(finished == "l-2-1")
        #expect(guide.active == nil)
        #expect(guide.completed?.lessonId == "l-2-1")
    }

    @Test func guideClearsOnTapOutsideZones() {
        let guide = TaskGuide()
        guide.start(lessonId: "l", task: LessonTask(type: "VIEW_DETAIL", description: "", target: "discover", params: nil))
        guide.handleTap(at: CGPoint(x: 5, y: 5))
        #expect(guide.active != nil)
        guide.zones[UUID()] = CGRect(x: 0, y: 100, width: 300, height: 60)
        guide.handleTap(at: CGPoint(x: 10, y: 120))
        #expect(guide.active != nil)
        guide.handleTap(at: CGPoint(x: 10, y: 10))
        #expect(guide.active == nil)
    }
}
