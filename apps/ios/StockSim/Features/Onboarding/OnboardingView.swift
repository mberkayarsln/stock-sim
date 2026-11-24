import SwiftUI

struct OnboardingView: View {
    let onDone: () -> Void

    @State private var page = 0

    private static let count = 4

    var body: some View {
        let last = page == Self.count - 1
        VStack(spacing: 0) {
            HStack {
                Spacer()
                Button(t("common.skip"), action: onDone)
                    .font(.system(size: 15, weight: .medium))
                    .foregroundStyle(Palette.muted)
                    .frame(height: 44)
                    .padding(.horizontal, 20)
            }
            TabView(selection: $page) {
                ForEach(0..<Self.count, id: \.self) { index in
                    VStack(alignment: .leading, spacing: 32) {
                        Illustration(name: "onboarding-\(index + 1)")
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                        VStack(alignment: .leading, spacing: 12) {
                            Text(t("onboarding.title\(index + 1)"))
                                .font(.system(size: 32, weight: .semibold))
                                .tracking(-0.64)
                                .foregroundStyle(Palette.text)
                            Text(t("onboarding.body\(index + 1)"))
                                .font(.system(size: 17))
                                .lineSpacing(3)
                                .foregroundStyle(Palette.muted)
                        }
                        .frame(maxWidth: .infinity, minHeight: 170, alignment: .topLeading)
                    }
                    .padding(.horizontal, 24)
                    .padding(.top, 8)
                    .tag(index)
                }
            }
            .tabViewStyle(.page(indexDisplayMode: .never))
            VStack(spacing: 20) {
                HStack(spacing: 6) {
                    ForEach(0..<Self.count, id: \.self) { index in
                        Capsule()
                            .fill(index == page ? Palette.brand : Palette.border)
                            .frame(width: index == page ? 20 : 6, height: 6)
                    }
                }
                .animation(.snappy, value: page)
                PrimaryButton(title: last ? t("onboarding.start") : t("common.next")) {
                    if last { onDone() } else { withAnimation { page += 1 } }
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 16)
            .padding(.bottom, 12)
        }
        .background(Palette.bg)
        .sensoryFeedback(.selection, trigger: page)
    }
}
