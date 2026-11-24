import Charts
import SwiftUI

enum ChartKind {
    case line, candle
}

struct PriceChart: View {
    let candles: [CandleView]
    let kind: ChartKind
    let mode: DateFmt.ScrubMode
    var height: CGFloat = 220
    @Binding var scrub: Int?

    static let axisGutter: CGFloat = 56

    @State private var rawSelection: Int?
    @State private var plotWidth: CGFloat = 0

    var body: some View {
        if candles.isEmpty {
            Text(t("chart.noData"))
                .textStyle(.caption, color: Palette.muted)
                .frame(maxWidth: .infinity)
                .frame(height: height)
        } else {
            content
        }
    }

    private var content: some View {
        let highs = candles.map(\.h.value)
        let lows = candles.map(\.l.value)
        let maxValue = highs.max() ?? 0
        let minValue = lows.min() ?? 0
        let mid = (maxValue + minValue) / 2
        let first = candles[0].c.value
        let last = candles[candles.count - 1].c.value
        let lineColor = last > first ? Palette.up : last < first ? Palette.down : Palette.muted
        let lower = minValue.double
        let upper = maxValue.double == lower ? lower + 1 : maxValue.double

        return ZStack(alignment: .topLeading) {
            DashedMidline()
                .stroke(Palette.border, style: StrokeStyle(lineWidth: 1, dash: [3, 3]))
                .allowsHitTesting(false)

            HStack(spacing: 0) {
                chart(lineColor: lineColor, lower: lower, upper: upper)
                    .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { plotWidth = $0 }
                Spacer(minLength: 0)
            }
            .padding(.trailing, PriceChart.axisGutter)

            VStack(alignment: .trailing) {
                Text(Fmt.number(maxValue))
                Spacer()
                Text(Fmt.number(mid))
                Spacer()
                Text(Fmt.number(minValue))
            }
            .textStyle(.micro, color: Palette.muted, tabular: true)
            .frame(maxWidth: .infinity, alignment: .trailing)
            .allowsHitTesting(false)
        }
        .frame(height: height)
        .sensoryFeedback(.impact(weight: .medium), trigger: scrub) { _, new in new != nil }
        .onChange(of: rawSelection) { _, value in
            scrub = value.map { min(max($0, 0), candles.count - 1) }
        }
    }

    private func chart(lineColor: Color, lower: Double, upper: Double) -> some View {
        let count = candles.count
        let bodyWidth = max(1, plotWidth / CGFloat(max(count, 1)) * 0.7)
        let minBody = (upper - lower) / Double(height)
        let xDomain: ClosedRange<Double> = kind == .candle ? -0.5...Double(count) - 0.5 : 0...Double(max(count - 1, 1))
        return Chart {
            switch kind {
            case .line:
                ForEach(Array(candles.enumerated()), id: \.offset) { index, candle in
                    LineMark(x: .value("i", index), y: .value("p", candle.c.value.double))
                        .foregroundStyle(lineColor)
                        .lineStyle(StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
                }
            case .candle:
                ForEach(Array(candles.enumerated()), id: \.offset) { index, candle in
                    let color = candle.o.value < candle.c.value ? Palette.up : Palette.down
                    RuleMark(x: .value("i", index), yStart: .value("l", candle.l.value.double), yEnd: .value("h", candle.h.value.double))
                        .foregroundStyle(color)
                        .lineStyle(StrokeStyle(lineWidth: 1))
                    let body = candleBody(candle, minimum: minBody, lower: lower, upper: upper)
                    RectangleMark(
                        x: .value("i", index),
                        yStart: .value("o", body.lowerBound),
                        yEnd: .value("c", body.upperBound),
                        width: .fixed(bodyWidth)
                    )
                    .foregroundStyle(color)
                }
            }
            if let scrub, scrub < count {
                RuleMark(x: .value("i", scrub))
                    .foregroundStyle(Palette.muted)
                    .lineStyle(StrokeStyle(lineWidth: 1))
                if kind == .line {
                    PointMark(x: .value("i", scrub), y: .value("p", candles[scrub].c.value.double))
                        .foregroundStyle(lineColor)
                        .symbolSize(60)
                }
            }
        }
        .chartXScale(domain: xDomain)
        .chartYScale(domain: lower...upper)
        .chartXAxis(.hidden)
        .chartYAxis(.hidden)
        .chartLegend(.hidden)
        .chartXSelection(value: $rawSelection)
        .chartOverlay { proxy in
            GeometryReader { geometry in
                if let scrub, scrub < count, let x = proxy.position(forX: scrub) {
                    ScrubDateLabel(text: DateFmt.scrub(candles[scrub].t, mode), x: x, width: geometry.size.width)
                }
            }
            .allowsHitTesting(false)
        }
    }
}

private func candleBody(_ candle: CandleView, minimum: Double, lower: Double, upper: Double) -> ClosedRange<Double> {
    let low = min(candle.o.value.double, candle.c.value.double)
    let high = max(candle.o.value.double, candle.c.value.double)
    guard high - low < minimum else { return low...high }
    let start = min(max((low + high) / 2 - minimum / 2, lower), upper - minimum)
    return start...(start + minimum)
}

private struct ScrubDateLabel: View {
    let text: String
    let x: CGFloat
    let width: CGFloat
    @State private var labelWidth: CGFloat = 0

    var body: some View {
        Text(text)
            .font(.system(size: 11, weight: .medium))
            .foregroundStyle(Palette.muted)
            .padding(.horizontal, 6)
            .padding(.vertical, 2)
            .background(Palette.surface, in: .rect(cornerRadius: 6))
            .fixedSize()
            .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { labelWidth = $0 }
            .offset(x: min(max(x - labelWidth / 2, 0), max(width - labelWidth, 0)))
    }
}

private struct DashedMidline: Shape {
    func path(in rect: CGRect) -> Path {
        Path { path in
            path.move(to: CGPoint(x: 0, y: rect.midY))
            path.addLine(to: CGPoint(x: rect.maxX, y: rect.midY))
        }
    }
}

struct ChartSkeleton: View {
    var height: CGFloat = 220
    @State private var bright = false

    private static let shape: [CGFloat] = [0.62, 0.54, 0.58, 0.46, 0.5, 0.4, 0.44, 0.34, 0.38, 0.3, 0.35, 0.26]

    var body: some View {
        ZStack(alignment: .topLeading) {
            DashedMidline()
                .stroke(Palette.border, style: StrokeStyle(lineWidth: 1, dash: [3, 3]))
            GeometryReader { geometry in
                let plotWidth = max(geometry.size.width - PriceChart.axisGutter, 0)
                let line = ChartSkeleton.line(width: plotWidth, height: height)
                ZStack {
                    line.closing(width: plotWidth, height: height).fill(Palette.surface)
                    line.stroke(Palette.border, style: StrokeStyle(lineWidth: 2, lineCap: .round))
                }
                .opacity(bright ? 1 : 0.45)
            }
            VStack(alignment: .trailing) {
                Skeleton(width: 44, height: 10, radius: 4, color: Palette.border)
                Spacer()
                Skeleton(width: 38, height: 10, radius: 4, color: Palette.border)
                Spacer()
                Skeleton(width: 44, height: 10, radius: 4, color: Palette.border)
            }
            .padding(.vertical, 2)
            .frame(maxWidth: .infinity, alignment: .trailing)
        }
        .frame(height: height)
        .onAppear {
            withAnimation(.easeInOut(duration: 0.8).repeatForever(autoreverses: true)) { bright = true }
        }
    }

    private static func line(width: CGFloat, height: CGFloat) -> Path {
        let top = height * 0.12
        let span = height * 0.76
        let step = width / CGFloat(shape.count - 1)
        let points = shape.enumerated().map { CGPoint(x: CGFloat($0.offset) * step, y: top + $0.element * span) }
        return Path { path in
            path.move(to: points[0])
            for i in 1..<points.count {
                let prev = points[i - 1]
                let cur = points[i]
                let midX = (prev.x + cur.x) / 2
                path.addCurve(to: cur, control1: CGPoint(x: midX, y: prev.y), control2: CGPoint(x: midX, y: cur.y))
            }
        }
    }
}

private extension Path {
    func closing(width: CGFloat, height: CGFloat) -> Path {
        var path = self
        path.addLine(to: CGPoint(x: width, y: height))
        path.addLine(to: CGPoint(x: 0, y: height))
        path.closeSubpath()
        return path
    }
}
