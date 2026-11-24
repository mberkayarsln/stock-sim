import SwiftUI

private struct RiskLine: View {
    let label: String
    let hint: String
    let value: String
    var valueColor: Color = Palette.text

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text(label).textStyle(.body)
                Text(hint).textStyle(.caption, color: Palette.muted)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Text(value).textStyle(.body, color: valueColor, tabular: true).fontWeight(.semibold)
        }
    }
}

struct OptionBuyRiskBox: View {
    let underlying: String
    let isCall: Bool
    let breakEven: String
    let maxLoss: String

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            RiskLine(label: t("options.breakEven"), hint: t(isCall ? "options.breakEvenCall" : "options.breakEvenPut", ["symbol": underlying]), value: breakEven)
            RiskLine(label: t("options.maxLoss"), hint: t("options.maxLossHint"), value: maxLoss)
            Rectangle().fill(Palette.infoLine).frame(height: 1)
            Text(t("options.expiryNote")).textStyle(.caption, color: Palette.muted)
        }
        .padding(16)
        .background(Palette.info, in: .rect(cornerRadius: Radius.card))
    }
}

struct OptionCloseResultBox: View {
    let paid: String
    let result: Decimal
    let quantity: Int

    var body: some View {
        let dir = Fmt.direction(result, decimals: 2)
        let prefix = dir == .up ? "▲ +" : dir == .down ? "▼ −" : ""
        VStack(alignment: .leading, spacing: 12) {
            RiskLine(
                label: t("options.estimatedResult"),
                hint: t("options.estimatedResultHint", ["paid": paid]),
                value: prefix + "$" + Fmt.number(result),
                valueColor: Palette.trend(dir)
            )
            Rectangle().fill(Palette.infoLine).frame(height: 1)
            Text(t("options.closeNote", ["count": quantity], count: quantity)).textStyle(.caption, color: Palette.muted)
        }
        .padding(16)
        .background(Palette.info, in: .rect(cornerRadius: Radius.card))
    }
}
