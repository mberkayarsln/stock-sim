import Observation
import SwiftUI
import UIKit

@MainActor
@Observable
final class ToastCenter {
    static let shared = ToastCenter()

    struct Item: Identifiable, Equatable {
        let id: Int
        let message: String
    }

    private(set) var items: [Item] = []
    @ObservationIgnored var hitRect: CGRect = .zero
    @ObservationIgnored private var nextId = 0
    @ObservationIgnored private var window: PassthroughWindow?

    func show(_ message: String) {
        let item = Item(id: nextId, message: message)
        nextId += 1
        withAnimation(.snappy(duration: 0.2)) { items.append(item) }
        Task {
            try? await Task.sleep(for: .milliseconds(3200))
            dismiss(item.id)
        }
    }

    func dismiss(_ id: Int) {
        withAnimation(.easeIn(duration: 0.18)) { items.removeAll { $0.id == id } }
    }

    func install(in scene: UIWindowScene) {
        guard window?.windowScene !== scene else { return }
        let overlay = PassthroughWindow(windowScene: scene)
        overlay.toastCenter = self
        overlay.windowLevel = .alert + 1
        overlay.backgroundColor = .clear
        let host = UIHostingController(rootView: ToastHost(center: self))
        host.view.backgroundColor = .clear
        overlay.rootViewController = host
        overlay.isHidden = false
        window = overlay
    }
}

final class PassthroughWindow: UIWindow {
    weak var toastCenter: ToastCenter?

    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        let rect = MainActor.assumeIsolated { toastCenter?.hitRect ?? .zero }
        guard rect.contains(point) else { return nil }
        return super.hitTest(point, with: event)
    }
}

private struct ToastHost: View {
    let center: ToastCenter

    var body: some View {
        VStack(spacing: Spacing.sm) {
            ForEach(center.items) { item in
                ToastCard(item: item) { center.dismiss(item.id) }
                    .transition(.move(edge: .top).combined(with: .opacity))
            }
        }
        .padding(.horizontal, Spacing.lg)
        .padding(.top, Spacing.sm)
        .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { center.hitRect = center.items.isEmpty ? .zero : $0 }
        .onChange(of: center.items.isEmpty) { _, empty in if empty { center.hitRect = .zero } }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    }
}

private struct ToastCard: View {
    let item: ToastCenter.Item
    let onDismiss: () -> Void
    @State private var offset: CGFloat = 0

    var body: some View {
        Text(item.message)
            .textStyle(.bodyMedium)
            .multilineTextAlignment(.center)
            .padding(.horizontal, Spacing.lg)
            .padding(.vertical, Spacing.md)
            .modifier(ToastBackground())
            .offset(y: offset)
            .opacity(Double(1 + min(offset, 0) / 120))
            .gesture(
                DragGesture(minimumDistance: 8)
                    .onChanged { offset = $0.translation.height < 0 ? $0.translation.height : $0.translation.height * 0.2 }
                    .onEnded { value in
                        if value.translation.height < -24 || value.velocity.height < -400 {
                            onDismiss()
                        } else {
                            withAnimation(.spring) { offset = 0 }
                        }
                    }
            )
    }
}

private struct ToastBackground: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 26, *) {
            content.glassEffect(.regular, in: .rect(cornerRadius: Radius.control))
        } else {
            content
                .background(Palette.raised, in: .rect(cornerRadius: Radius.control))
                .overlay(RoundedRectangle(cornerRadius: Radius.control).stroke(Palette.border))
        }
    }
}

struct SceneInstaller: UIViewRepresentable {
    let install: @MainActor (UIWindowScene) -> Void

    func makeUIView(context: Context) -> InstallerView {
        let view = InstallerView()
        view.install = install
        return view
    }

    func updateUIView(_ uiView: InstallerView, context: Context) {}

    final class InstallerView: UIView {
        var install: (@MainActor (UIWindowScene) -> Void)?

        override func didMoveToWindow() {
            super.didMoveToWindow()
            if let scene = window?.windowScene { install?(scene) }
        }
    }
}
