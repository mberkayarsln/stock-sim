import SwiftUI

struct FirstTradeCelebration: ViewModifier {
    @Environment(AppData.self) private var data
    @Environment(AuthStore.self) private var auth
    @Environment(Router.self) private var router
    @Environment(TaskGuide.self) private var guide
    @Environment(TourStore.self) private var tour
    @State private var previous: Bool?
    @State private var pending = false

    private static func seenKey(_ userId: String) -> String { "first_trade_celebrated:\(userId)" }

    func body(content: Content) -> some View {
        let eligible = data.leaderboardSummary.data?.eligible
        let busy = guide.active != nil || guide.completed != nil || tour.active
        content
            .observe(data.leaderboardSummary)
            .onChange(of: eligible) { _, value in
                guard let value else { return }
                let was = previous
                previous = value
                guard was == false, value, let userId = auth.session?.user.id.uuidString,
                      !UserDefaults.standard.bool(forKey: Self.seenKey(userId)) else { return }
                pending = true
            }
            .onChange(of: auth.session?.user.id) {
                previous = nil
                pending = false
            }
            .sheet(isPresented: Binding(get: { pending && !busy }, set: { if !$0 { close() } })) {
                VStack(spacing: 0) {
                    Illustration(name: "first-trade", width: 120).padding(.bottom, 12)
                    VStack(spacing: 6) {
                        Text(t("celebrate.firstTradeTitle")).textStyle(.section).multilineTextAlignment(.center)
                        Text(t("celebrate.firstTradeBody")).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
                    }
                    .padding(.bottom, 24)
                    PrimaryButton(title: t("celebrate.seeLeaderboard")) {
                        close()
                        router.push(.leaderboard)
                    }
                    Button(t("celebrate.ok")) { close() }
                        .font(.system(size: 15, weight: .semibold))
                        .foregroundStyle(Palette.brandText)
                        .frame(height: 44)
                        .padding(.top, 4)
                }
                .padding(.horizontal, 16)
                .padding(.top, 24)
                .presentationDetents([.height(400)])
                .presentationDragIndicator(.visible)
                .sensoryFeedback(.success, trigger: pending)
            }
    }

    private func close() {
        pending = false
        if let userId = auth.session?.user.id.uuidString {
            UserDefaults.standard.set(true, forKey: Self.seenKey(userId))
        }
    }
}
