import Observation
import SwiftUI

enum TourTarget: String, Sendable {
    case equity, cash, bell
    case discover, learn, orders

    var tab: MainTab? {
        switch self {
        case .discover: .discover
        case .learn: .learn
        case .orders: .orders
        default: nil
        }
    }
}

@MainActor
@Observable
final class TourStore {
    static let steps: [TourTarget] = [.equity, .cash, .discover, .learn, .orders, .bell]

    var active = false
    var index = 0
    var frames: [TourTarget: CGRect] = [:]
    @ObservationIgnored var userId: String?
    @ObservationIgnored var onDone: ((String) -> Void)?

    var step: TourTarget { Self.steps[min(index, Self.steps.count - 1)] }

    static func localKey(_ userId: String) -> String { "tour_done:\(userId)" }

    static func isDoneLocally(_ userId: String) -> Bool {
        UserDefaults.standard.bool(forKey: localKey(userId))
    }

    func start(userId: String) {
        self.userId = userId
        index = 0
        active = true
    }

    func next() {
        if index >= Self.steps.count - 1 {
            stop()
        } else {
            index += 1
        }
    }

    func stop() {
        if let userId {
            UserDefaults.standard.set(true, forKey: Self.localKey(userId))
            onDone?(userId)
        }
        active = false
        index = 0
    }
}

private struct TourTargetModifier: ViewModifier {
    let target: TourTarget?
    @Environment(TourStore.self) private var tour

    func body(content: Content) -> some View {
        content.onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { frame in
            if let target { tour.frames[target] = frame }
        }
    }
}

extension View {
    func tourTarget(_ target: TourTarget?) -> some View {
        modifier(TourTargetModifier(target: target))
    }
}

struct TourOverlay: View {
    @Environment(TourStore.self) private var tour

    private let gap: CGFloat = 12

    var body: some View {
        if tour.active {
            GeometryReader { proxy in
                let origin = proxy.frame(in: .global).origin
                let size = proxy.size
                let rect = frame(for: tour.step, size: size, bottomInset: proxy.safeAreaInsets.bottom, origin: origin)
                let padding = padding(for: tour.step)
                ZStack(alignment: .topLeading) {
                    if let rect {
                        let hole = rect.insetBy(dx: -padding.width, dy: -padding.height)
                        let radius = min(radius(for: tour.step), hole.height / 2, hole.width / 2)
                        Path { path in
                            path.addRect(CGRect(origin: .zero, size: size))
                            path.addRoundedRect(in: hole, cornerSize: CGSize(width: radius, height: radius))
                        }
                        .fill(Color.black.opacity(0.5), style: FillStyle(eoFill: true))
                        .animation(.easeInOut(duration: 0.2), value: hole)
                        bubble(rect: rect, hole: hole, size: size)
                    } else {
                        Color.black.opacity(0.5)
                    }
                }
                .contentShape(Rectangle())
                .onTapGesture {}
            }
            .ignoresSafeArea()
            .transition(.opacity)
        }
    }

    private func padding(for target: TourTarget) -> CGSize {
        switch target {
        case .equity: CGSize(width: 10, height: 8)
        case .cash: CGSize(width: 10, height: 0)
        default: .zero
        }
    }

    private func radius(for target: TourTarget) -> CGFloat {
        switch target {
        case .equity, .cash: 14
        default: .infinity
        }
    }

    private static func tabFrames(in window: UIWindow?) -> [CGRect] {
        func bar(_ view: UIView) -> UITabBar? {
            (view as? UITabBar) ?? view.subviews.lazy.compactMap { bar($0) }.first
        }
        func controls(_ view: UIView) -> [UIView] {
            view is UIControl ? [view] : view.subviews.flatMap { controls($0) }
        }
        guard let window, let tabBar = bar(window) else { return [] }
        var frames: [CGRect] = []
        for control in controls(tabBar) {
            let frame = control.convert(control.bounds, to: nil)
            if frame.width > 0, !frames.contains(where: { abs($0.minX - frame.minX) < 1 }) { frames.append(frame) }
        }
        return frames.sorted { $0.minX < $1.minX }
    }

    private func frame(for target: TourTarget, size: CGSize, bottomInset: CGFloat, origin: CGPoint) -> CGRect? {
        if let tab = target.tab, let index = MainTab.allCases.firstIndex(of: tab) {
            let count = CGFloat(MainTab.allCases.count)
            let window = UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first
            let frames = Self.tabFrames(in: window)
            if frames.count == MainTab.allCases.count {
                return frames[index].offsetBy(dx: -origin.x, dy: -origin.y)
            }
            let inset = window?.safeAreaInsets.bottom ?? bottomInset
            if #available(iOS 26, *) {
                let margin: CGFloat = 21
                let width = (size.width - margin * 2) / count
                let barBottom = size.height - max(inset - 12, 12)
                return CGRect(x: margin + width * CGFloat(index), y: barBottom - 60, width: width, height: 60).insetBy(dx: 4, dy: 4)
            }
            let width = size.width / count
            return CGRect(x: width * CGFloat(index), y: size.height - inset - 49, width: width, height: 49).insetBy(dx: 4, dy: 2)
        }
        guard var global = tour.frames[target], global.width > 0, global.height > 0 else { return nil }
        if target == .bell {
            let side: CGFloat = 44
            global = CGRect(x: global.midX - side / 2, y: global.midY - side / 2, width: side, height: side)
        }
        return global.offsetBy(dx: -origin.x, dy: -origin.y)
    }

    private func bubble(rect: CGRect, hole: CGRect, size: CGSize) -> some View {
        let width = min(300, size.width - 32)
        let left = min(max(rect.midX - width / 2, 16), size.width - 16 - width)
        let below = rect.midY < size.height / 2
        let arrowX = min(max(rect.midX - left - 6, 14), width - 26)
        let last = tour.index == TourStore.steps.count - 1

        return VStack(alignment: .leading, spacing: 10) {
            Text(t("tour.\(tour.step.rawValue)"))
                .textStyle(.body, color: Palette.bg)
                .fixedSize(horizontal: false, vertical: true)
            HStack {
                if !last {
                    Button(t("common.skip")) { withAnimation { tour.stop() } }
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(Palette.bg.opacity(0.75))
                }
                Spacer()
                Text("\(tour.index + 1) / \(TourStore.steps.count)")
                    .textStyle(.caption, color: Palette.bg.opacity(0.6), tabular: true)
                Button(last ? t("common.ok") : t("common.next")) { withAnimation { tour.next() } }
                    .font(.system(size: 15, weight: .medium))
                    .foregroundStyle(Palette.text)
                    .padding(.horizontal, 14)
                    .frame(height: 36)
                    .background(Palette.bg, in: .rect(cornerRadius: 9))
            }
        }
        .padding(.top, 14)
        .padding(.horizontal, 16)
        .padding(.bottom, 10)
        .frame(width: width, alignment: .leading)
        .background(alignment: below ? .topLeading : .bottomLeading) {
            ZStack(alignment: below ? .topLeading : .bottomLeading) {
                RoundedRectangle(cornerRadius: 14).fill(Palette.text)
                Rectangle().fill(Palette.text)
                    .frame(width: 12, height: 12)
                    .rotationEffect(.degrees(45))
                    .offset(x: arrowX, y: below ? -6 : 6)
            }
            .shadow(color: .black.opacity(0.18), radius: 12, y: 8)
        }
        .alignmentGuide(.top) { d in below ? -(hole.maxY + gap) : -(hole.minY - gap - d.height) }
        .alignmentGuide(.leading) { _ in -left }
        .id(tour.index)
        .transition(.opacity)
    }
}
