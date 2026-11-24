import SwiftUI

struct TipCard: View {
    let screen: TipScreen

    @Environment(AppData.self) private var data
    @Environment(TourStore.self) private var tour
    @Environment(TaskGuide.self) private var guide

    var body: some View {
        let enabled = data.profile.data?.tourDone == true && !tour.active && guide.active == nil
        let tipQ = enabled ? data.tip(screen) : nil
        Group {
            if let tip = tipQ?.data?.tip {
                VStack(alignment: .leading, spacing: 8) {
                    HStack(spacing: 8) {
                        Image(systemName: "lightbulb")
                            .font(.system(size: 14, weight: .semibold))
                        Text(tip.title).font(.system(size: 15, weight: .semibold))
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    .foregroundStyle(Palette.brandText)
                    Text(tip.body).textStyle(.body).fixedSize(horizontal: false, vertical: true)
                    Button(t("tips.gotIt")) {
                        Task { await data.dismissTip(tip.id, screen: screen) }
                    }
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(Palette.brandText)
                    .buttonStyle(.borderless)
                    .frame(maxWidth: .infinity, alignment: .trailing)
                }
                .padding(14)
                .background(Palette.brandSubtle, in: .rect(cornerRadius: 14))
                .transition(.opacity)
            }
        }
        .animation(.easeInOut(duration: 0.2), value: tipQ?.data?.tip?.id)
        .observe(data.profile)
        .observe(tipQ)
    }
}
