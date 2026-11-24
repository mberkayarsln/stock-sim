import Observation
import SwiftUI

enum GuideStep: Sendable {
    case pickStock, watchStar, tradeButton, orderLimit, orderSubmit, chartToggle, timeframe
}

struct ActiveGuide: Equatable, Sendable {
    let lessonId: String
    let type: String
    let description: String
    let side: OrderSide
    let orderType: OrderType?
    let count: Int?
    var step: GuideStep

    var isOrderTask: Bool { ["ORDER_FILLED", "ORDER_PLACED", "BUY_MORE", "PARTIAL_SELL", "DIVERSIFY"].contains(type) }
    var startsFromHoldings: Bool { type == "BUY_MORE" || type == "PARTIAL_SELL" || side == .sell }
}

struct CompletedGuide: Identifiable, Equatable, Sendable {
    let id = UUID()
    let lessonId: String
    let description: String
}

@MainActor
@Observable
final class TaskGuide {
    var active: ActiveGuide?
    var completed: CompletedGuide?
    @ObservationIgnored var zones: [UUID: CGRect] = [:]
    @ObservationIgnored var onFinish: ((String) -> Void)?

    func start(lessonId: String, task: LessonTask) {
        active = ActiveGuide(
            lessonId: lessonId,
            type: task.type,
            description: task.description,
            side: task.params?.side ?? .buy,
            orderType: task.params?.orderType,
            count: task.params?.count,
            step: .pickStock
        )
    }

    func advance(_ step: GuideStep) {
        active?.step = step
    }

    func clear() {
        active = nil
        zones = [:]
    }

    func finish() {
        guard let active else { return }
        onFinish?(active.lessonId)
        clear()
        completed = CompletedGuide(lessonId: active.lessonId, description: active.description)
    }

    func reset() {
        clear()
        completed = nil
    }

    func handleTap(at point: CGPoint) {
        guard active != nil, !zones.isEmpty else { return }
        if !zones.values.contains(where: { $0.contains(point) }) { clear() }
    }
}

enum GuideTint {
    case brand, light
}

enum GuideShape {
    case capsule, circle(CGFloat), rounded(CGFloat)

    static var button: GuideShape {
        if #available(iOS 26, *) { .capsule } else { .rounded(Radius.control) }
    }

    static var segment: GuideShape {
        if #available(iOS 26, *) { .capsule } else { .rounded(8) }
    }

    var path: AnyShape {
        switch self {
        case .capsule: AnyShape(Capsule())
        case .circle: AnyShape(Circle())
        case let .rounded(radius): AnyShape(RoundedRectangle(cornerRadius: radius))
        }
    }

    var side: CGFloat? {
        if case let .circle(side) = self { side } else { nil }
    }
}

private struct GuidePulse: View {
    let shape: GuideShape
    let tint: GuideTint
    @State private var on = false

    var body: some View {
        shape.path
            .fill(tint == .light ? Color.white.opacity(0.35) : Palette.brandSubtle)
            .opacity(on ? 1 : 0.15)
            .frame(width: shape.side, height: shape.side)
            .allowsHitTesting(false)
            .onAppear {
                withAnimation(.easeInOut(duration: 0.7).repeatForever(autoreverses: true)) { on = true }
            }
    }
}

private struct GuideZone: ViewModifier {
    let enabled: Bool
    var outset = CGSize.zero
    @Environment(TaskGuide.self) private var guide
    @State private var id = UUID()
    @State private var current = CGRect.zero

    func body(content: Content) -> some View {
        content
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { frame in
                current = frame.insetBy(dx: -outset.width, dy: -outset.height)
                if enabled { guide.zones[id] = current }
            }
            .onChange(of: enabled) { _, on in
                guide.zones[id] = on && current.width > 0 ? current : nil
            }
            .onDisappear { guide.zones[id] = nil }
    }
}

private struct GuideTargetModifier: ViewModifier {
    let step: GuideStep
    let when: Bool
    let shape: GuideShape
    let outset: CGSize
    let tint: GuideTint
    @Environment(TaskGuide.self) private var guide

    func body(content: Content) -> some View {
        let on = when && guide.active?.step == step
        content
            .overlay {
                if on {
                    GuidePulse(shape: shape, tint: tint)
                        .padding(.horizontal, -outset.width)
                        .padding(.vertical, -outset.height)
                }
            }
            .modifier(GuideZone(enabled: on, outset: outset))
    }
}

private struct GuideSafeModifier: ViewModifier {
    @Environment(TaskGuide.self) private var guide

    func body(content: Content) -> some View {
        content.modifier(GuideZone(enabled: guide.active != nil))
    }
}

private struct GuideBoundary: ViewModifier {
    @Environment(TaskGuide.self) private var guide

    func body(content: Content) -> some View {
        content.background(GuideTapInstaller(guide: guide))
    }
}

private struct GuideTapInstaller: UIViewRepresentable {
    let guide: TaskGuide

    func makeUIView(context: Context) -> InstallerView {
        let view = InstallerView()
        view.guide = guide
        view.isUserInteractionEnabled = false
        return view
    }

    func updateUIView(_ uiView: InstallerView, context: Context) {
        uiView.guide = guide
    }

    final class InstallerView: UIView, UIGestureRecognizerDelegate {
        weak var guide: TaskGuide?
        private var recognizer: UITapGestureRecognizer?

        override func didMoveToWindow() {
            super.didMoveToWindow()
            if let recognizer {
                recognizer.view?.removeGestureRecognizer(recognizer)
                self.recognizer = nil
            }
            guard let window else { return }
            let tap = UITapGestureRecognizer(target: self, action: #selector(tapped(_:)))
            tap.cancelsTouchesInView = false
            tap.delaysTouchesBegan = false
            tap.delaysTouchesEnded = false
            tap.delegate = self
            window.addGestureRecognizer(tap)
            recognizer = tap
        }

        @objc private func tapped(_ tap: UITapGestureRecognizer) {
            guide?.handleTap(at: tap.location(in: nil))
        }

        func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool {
            true
        }
    }
}

extension View {
    func guideTarget(_ step: GuideStep, when: Bool = true, shape: GuideShape = .button, outset: CGSize = .zero, tint: GuideTint = .brand) -> some View {
        modifier(GuideTargetModifier(step: step, when: when, shape: shape, outset: outset, tint: tint))
    }

    func guideSafe() -> some View {
        modifier(GuideSafeModifier())
    }

    func guideBoundary() -> some View {
        modifier(GuideBoundary())
    }
}
