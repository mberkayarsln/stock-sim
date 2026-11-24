import SwiftUI

struct SVGPaint: Sendable {
    var fill: String? = "text"
    var fillOpacity: Double = 1
    var opacity: Double = 1
    var stroke: String?
    var strokeWidth: CGFloat = 1
    var dash: [CGFloat] = []
    var cap: CGLineCap = .butt
    var join: CGLineJoin = .miter
}

struct SVGRun: Sendable {
    let text: String
    let size: CGFloat
    let weight: Int
    let color: String
}

enum SVGAnchor: Sendable {
    case start, middle, end
}

enum SVGNode: Sendable {
    case shape(Path, SVGPaint)
    case text(CGPoint, SVGAnchor, [SVGRun])
}

struct SVGDocument: Sendable {
    let size: CGSize
    let nodes: [SVGNode]
}

final class SVGParser: NSObject, XMLParserDelegate {
    private var size = CGSize(width: 1, height: 1)
    private var nodes: [SVGNode] = []
    private var textAttrs: [String: String]?
    private var spanAttrs: [String: String]?
    private var runs: [SVGRun] = []

    static func parse(_ xml: String) -> SVGDocument? {
        guard let data = xml.data(using: .utf8) else { return nil }
        let delegate = SVGParser()
        let parser = XMLParser(data: data)
        parser.delegate = delegate
        guard parser.parse() else { return nil }
        return SVGDocument(size: delegate.size, nodes: delegate.nodes)
    }

    private static func number(_ value: String?, _ fallback: CGFloat = 0) -> CGFloat {
        value.flatMap { Double($0) }.map { CGFloat($0) } ?? fallback
    }

    private static func token(_ value: String?) -> String? {
        guard let value, value != "none" else { return nil }
        if value.hasPrefix("var(--") { return String(value.dropFirst(6).dropLast()) }
        return value
    }

    private static func paint(_ a: [String: String], defaultFill: Bool = true) -> SVGPaint {
        var paint = SVGPaint()
        if let fill = a["fill"] {
            paint.fill = token(fill)
        } else if !defaultFill {
            paint.fill = nil
        }
        paint.fillOpacity = Double(a["fill-opacity"] ?? "") ?? 1
        paint.opacity = Double(a["opacity"] ?? "") ?? 1
        paint.stroke = token(a["stroke"])
        paint.strokeWidth = number(a["stroke-width"], 1)
        paint.dash = (a["stroke-dasharray"] ?? "").split(whereSeparator: { $0 == " " || $0 == "," }).compactMap { Double($0) }.map { CGFloat($0) }
        switch a["stroke-linecap"] {
        case "round": paint.cap = .round
        case "square": paint.cap = .square
        default: paint.cap = .butt
        }
        switch a["stroke-linejoin"] {
        case "round": paint.join = .round
        case "bevel": paint.join = .bevel
        default: paint.join = .miter
        }
        return paint
    }

    private func run(_ text: String, _ a: [String: String], inherit: [String: String]) {
        guard !text.isEmpty else { return }
        runs.append(SVGRun(
            text: text,
            size: Self.number(a["font-size"] ?? inherit["font-size"], 13),
            weight: Int(a["font-weight"] ?? inherit["font-weight"] ?? "400") ?? 400,
            color: Self.token(a["fill"] ?? inherit["fill"]) ?? "text"
        ))
    }

    func parser(_ parser: XMLParser, didStartElement name: String, namespaceURI: String?, qualifiedName: String?, attributes a: [String: String] = [:]) {
        let n = Self.number
        switch name {
        case "svg":
            let box = (a["viewBox"] ?? "").split(separator: " ").compactMap { Double($0) }
            if box.count == 4 { size = CGSize(width: box[2], height: box[3]) }
        case "rect":
            let rect = CGRect(x: n(a["x"], 0), y: n(a["y"], 0), width: n(a["width"], 0), height: n(a["height"], 0))
            let r = n(a["rx"], 0)
            nodes.append(.shape(r > 0 ? Path(roundedRect: rect, cornerRadius: r, style: .circular) : Path(rect), Self.paint(a)))
        case "circle":
            let r = n(a["r"], 0)
            nodes.append(.shape(Path(ellipseIn: CGRect(x: n(a["cx"], 0) - r, y: n(a["cy"], 0) - r, width: r * 2, height: r * 2)), Self.paint(a)))
        case "ellipse":
            let rx = n(a["rx"], 0), ry = n(a["ry"], 0)
            nodes.append(.shape(Path(ellipseIn: CGRect(x: n(a["cx"], 0) - rx, y: n(a["cy"], 0) - ry, width: rx * 2, height: ry * 2)), Self.paint(a)))
        case "line":
            var path = Path()
            path.move(to: CGPoint(x: n(a["x1"], 0), y: n(a["y1"], 0)))
            path.addLine(to: CGPoint(x: n(a["x2"], 0), y: n(a["y2"], 0)))
            nodes.append(.shape(path, Self.paint(a, defaultFill: false)))
        case "path":
            nodes.append(.shape(SVGPathData.parse(a["d"] ?? ""), Self.paint(a)))
        case "text":
            textAttrs = a
            runs = []
        case "tspan":
            spanAttrs = a
        default:
            break
        }
    }

    func parser(_ parser: XMLParser, foundCharacters string: String) {
        guard let textAttrs else { return }
        if let spanAttrs {
            run(string, spanAttrs, inherit: textAttrs)
        } else {
            run(string, textAttrs, inherit: [:])
        }
    }

    func parser(_ parser: XMLParser, didEndElement name: String, namespaceURI: String?, qualifiedName: String?) {
        switch name {
        case "tspan":
            spanAttrs = nil
        case "text":
            guard let a = textAttrs else { return }
            let anchor: SVGAnchor = a["text-anchor"] == "middle" ? .middle : a["text-anchor"] == "end" ? .end : .start
            nodes.append(.text(CGPoint(x: Self.number(a["x"]), y: Self.number(a["y"])), anchor, runs))
            textAttrs = nil
            runs = []
        default:
            break
        }
    }
}

enum SVGPathData {
    static func parse(_ d: String) -> Path {
        var tokens: [String] = []
        var current = ""
        for ch in d {
            if ch.isLetter && ch != "e" && ch != "E" {
                if !current.isEmpty { tokens.append(current) }
                tokens.append(String(ch))
                current = ""
            } else if ch == " " || ch == "," {
                if !current.isEmpty { tokens.append(current) }
                current = ""
            } else if ch == "-" && !current.isEmpty && !current.hasSuffix("e") {
                tokens.append(current)
                current = "-"
            } else if ch == "." && current.contains(".") {
                tokens.append(current)
                current = "."
            } else {
                current.append(ch)
            }
        }
        if !current.isEmpty { tokens.append(current) }

        var path = Path()
        var i = 0
        var command: Character = "M"
        var point = CGPoint.zero
        var start = CGPoint.zero
        var lastControl: CGPoint?

        func next() -> CGFloat {
            defer { i += 1 }
            return i < tokens.count ? CGFloat(Double(tokens[i]) ?? 0) : 0
        }

        while i < tokens.count {
            if let ch = tokens[i].first, ch.isLetter, tokens[i].count == 1 {
                command = ch
                i += 1
                if ch == "Z" || ch == "z" {
                    path.closeSubpath()
                    point = start
                    continue
                }
            }
            let relative = command.isLowercase
            let base = relative ? point : .zero
            let upper = command.uppercased()
            let previousControl = lastControl
            lastControl = nil
            switch upper {
            case "M":
                point = CGPoint(x: base.x + next(), y: base.y + next())
                path.move(to: point)
                start = point
                command = relative ? "l" : "L"
            case "L":
                point = CGPoint(x: base.x + next(), y: base.y + next())
                path.addLine(to: point)
            case "H":
                point = CGPoint(x: (relative ? point.x : 0) + next(), y: point.y)
                path.addLine(to: point)
            case "V":
                point = CGPoint(x: point.x, y: (relative ? point.y : 0) + next())
                path.addLine(to: point)
            case "Q":
                let c = CGPoint(x: base.x + next(), y: base.y + next())
                point = CGPoint(x: base.x + next(), y: base.y + next())
                path.addQuadCurve(to: point, control: c)
            case "C":
                let c1 = CGPoint(x: base.x + next(), y: base.y + next())
                let c2 = CGPoint(x: base.x + next(), y: base.y + next())
                point = CGPoint(x: base.x + next(), y: base.y + next())
                path.addCurve(to: point, control1: c1, control2: c2)
                lastControl = c2
            case "S":
                let c1 = previousControl.map { CGPoint(x: 2 * point.x - $0.x, y: 2 * point.y - $0.y) } ?? point
                let c2 = CGPoint(x: base.x + next(), y: base.y + next())
                point = CGPoint(x: base.x + next(), y: base.y + next())
                path.addCurve(to: point, control1: c1, control2: c2)
                lastControl = c2
            case "A":
                let rx = next(), ry = next(), rotation = next(), large = next() != 0, sweep = next() != 0
                let end = CGPoint(x: base.x + next(), y: base.y + next())
                addArc(&path, from: point, to: end, rx: rx, ry: ry, rotation: rotation, large: large, sweep: sweep)
                point = end
            default:
                i += 1
            }
        }
        return path
    }

    static func addArc(_ path: inout Path, from p1: CGPoint, to p2: CGPoint, rx: CGFloat, ry: CGFloat, rotation: CGFloat, large: Bool, sweep: Bool) {
        var rx = abs(rx), ry = abs(ry)
        guard rx > 0, ry > 0, p1 != p2 else {
            path.addLine(to: p2)
            return
        }
        let phi = rotation * .pi / 180
        let cosPhi = cos(phi), sinPhi = sin(phi)
        let dx = (p1.x - p2.x) / 2, dy = (p1.y - p2.y) / 2
        let x1 = cosPhi * dx + sinPhi * dy
        let y1 = -sinPhi * dx + cosPhi * dy
        let lambda = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry)
        if lambda > 1 {
            rx *= sqrt(lambda)
            ry *= sqrt(lambda)
        }
        let num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1
        let den = rx * rx * y1 * y1 + ry * ry * x1 * x1
        let coef = (large != sweep ? 1 : -1) * sqrt(max(0, num / den))
        let cx1 = coef * rx * y1 / ry
        let cy1 = -coef * ry * x1 / rx
        let center = CGPoint(x: cosPhi * cx1 - sinPhi * cy1 + (p1.x + p2.x) / 2, y: sinPhi * cx1 + cosPhi * cy1 + (p1.y + p2.y) / 2)

        func angle(_ ux: CGFloat, _ uy: CGFloat, _ vx: CGFloat, _ vy: CGFloat) -> CGFloat {
            atan2(ux * vy - uy * vx, ux * vx + uy * vy)
        }
        let theta = angle(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry)
        var delta = angle((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry)
        if !sweep && delta > 0 { delta -= 2 * .pi }
        if sweep && delta < 0 { delta += 2 * .pi }

        let transform = CGAffineTransform(translationX: center.x, y: center.y).rotated(by: phi).scaledBy(x: rx, y: ry)
        path.addArc(center: .zero, radius: 1, startAngle: .radians(theta), endAngle: .radians(theta + delta), clockwise: delta < 0, transform: transform)
    }
}

@MainActor
enum DiagramStore {
    private static var sources: [String: [String: String]]?
    private static var cache: [String: SVGDocument] = [:]

    static func parsed(_ xml: String) -> SVGDocument? {
        if let cached = cache[xml] { return cached }
        let doc = SVGParser.parse(xml)
        cache[xml] = doc
        return doc
    }

    static func document(_ type: String, english: Bool) -> SVGDocument? {
        let key = "\(english ? "en" : "tr"):\(type)"
        if let cached = cache[key] { return cached }
        if sources == nil {
            let url = Bundle.main.url(forResource: "Diagrams", withExtension: "json")
            sources = url.flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONDecoder().decode([String: [String: String]].self, from: $0) } ?? [:]
        }
        guard let entry = sources?[type], let xml = english ? entry["en"] ?? entry["tr"] : entry["tr"] else { return nil }
        let doc = SVGParser.parse(xml)
        cache[key] = doc
        return doc
    }
}

extension Palette {
    static func token(_ name: String) -> Color {
        switch name {
        case "bg": bg
        case "surface": surface
        case "raised": raised
        case "border": border
        case "text": text
        case "muted": muted
        case "up": up
        case "down": down
        case "brand": brand
        case "brandText": brandText
        case "brandSubtle": brandSubtle
        case "upSubtle": upSubtle
        case "downSubtle": downSubtle
        case "info": info
        case "infoLine": infoLine
        default: name.hasPrefix("#") ? Color(uiColor: UIColor(css: name)) : text
        }
    }
}

struct Diagram: View {
    let type: String

    var body: some View {
        if let doc = DiagramStore.document(type, english: L10n.currentCode.withLock { $0 } == Language.en.rawValue) {
            SVGCanvas(doc: doc)
        }
    }
}

struct SVGImage: View {
    let xml: String

    var body: some View {
        if let doc = DiagramStore.parsed(xml) {
            SVGCanvas(doc: doc)
        }
    }
}

struct SVGCanvas: View {
    let doc: SVGDocument

    var body: some View {
            Canvas { context, size in
                let scale = size.width / doc.size.width
                context.scaleBy(x: scale, y: scale)
                for node in doc.nodes {
                    switch node {
                    case let .shape(path, paint):
                        if let fill = paint.fill {
                            context.fill(path, with: .color(Palette.token(fill).opacity(paint.fillOpacity * paint.opacity)))
                        }
                        if let stroke = paint.stroke {
                            context.stroke(path, with: .color(Palette.token(stroke).opacity(paint.opacity)), style: StrokeStyle(lineWidth: paint.strokeWidth, lineCap: paint.cap, lineJoin: paint.join, dash: paint.dash))
                        }
                    case let .text(origin, anchor, runs):
                        var string = AttributedString()
                        for run in runs {
                            var part = AttributedString(run.text)
                            part.font = .system(size: run.size, weight: Self.weight(run.weight))
                            part.foregroundColor = Palette.token(run.color)
                            string += part
                        }
                        let resolved = context.resolve(Text(string))
                        let measured = resolved.measure(in: CGSize(width: CGFloat.infinity, height: .infinity))
                        let baseline = resolved.firstBaseline(in: measured)
                        let x = anchor == .middle ? origin.x - measured.width / 2 : anchor == .end ? origin.x - measured.width : origin.x
                        context.draw(resolved, at: CGPoint(x: x, y: origin.y - baseline), anchor: .topLeading)
                    }
                }
            }
            .aspectRatio(doc.size.width / doc.size.height, contentMode: .fit)
            .frame(maxWidth: .infinity)
            .accessibilityHidden(true)
    }

    private static func weight(_ value: Int) -> Font.Weight {
        switch value {
        case ..<350: .light
        case ..<450: .regular
        case ..<550: .medium
        case ..<650: .semibold
        default: .bold
        }
    }
}

struct LessonVisual: View {
    let visual: LessonVisualSpec

    var body: some View {
        if visual.type == "illustration" {
            if let name = visual.params?.name, !name.isEmpty {
                Illustration(name: name)
            }
        } else {
            Diagram(type: visual.type)
        }
    }
}
