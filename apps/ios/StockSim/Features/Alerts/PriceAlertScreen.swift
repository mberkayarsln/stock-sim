import SwiftUI

struct PriceAlertScreen: View {
    let target: AlertTarget

    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @Environment(\.dismiss) private var dismiss
    @State private var input = ""
    @State private var creating = false
    @FocusState private var focused: Bool

    var body: some View {
        let instrumentQ = data.instrument(target.instrumentId)
        let symbol = instrumentQ.data?.symbol ?? target.symbol
        let quoteQ = symbol.map { data.quote($0) }
        let alertsQ = data.alerts(target.instrumentId)
        let entitlements = data.entitlements

        NavigationStack {
            content(symbol: symbol, quote: quoteQ?.data, alerts: alertsQ.data ?? [], quota: entitlements.data?.alerts)
                .background(Palette.bg)
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button { dismiss() } label: { Image(systemName: "xmark") }
                            .tint(Palette.muted)
                            .accessibilityLabel(t("common.close"))
                    }
                }
        }
        .observe(instrumentQ, alertsQ, entitlements)
        .observe(quoteQ, every: .seconds(15))
        .liveSymbols(symbol.map { [$0] } ?? [])
        .onAppear { focused = true }
    }

    private var value: Decimal? {
        Decimal(string: input.trimmingCharacters(in: .whitespaces).replacingOccurrences(of: ",", with: "."), locale: Locale(identifier: "en_US_POSIX"))
    }

    private func content(symbol: String?, quote: QuoteView?, alerts: [PriceAlertView], quota: Quota?) -> some View {
        let sym = Fmt.currencySymbol(data.instrument(target.instrumentId).data?.currency ?? "USD")
        let price = data.live.price(symbol)?.price ?? quote?.price.value ?? 0
        let amount = value ?? 0
        let valid = amount > 0 && price > 0 && amount != price
        let direction: AlertDirection = amount >= price ? .above : .below
        let full = quota.map { $0.limit != nil && $0.used >= $0.limit! } ?? false
        let money = { (n: Decimal) in sym + Fmt.number(n) }

        return ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                VStack(alignment: .leading, spacing: 12) {
                    Text(t("alert.targetPrice")).textStyle(.caption, color: Palette.muted)
                    HStack(spacing: 6) {
                        Text(sym).textStyle(.emphasis, color: Palette.muted)
                        TextField(price > 0 ? Fmt.number(price) : "0", text: $input)
                            .keyboardType(.decimalPad)
                            .font(.system(size: 20, weight: .semibold))
                            .focused($focused)
                    }
                    .padding(.horizontal, 14)
                    .frame(height: 52)
                    .background(Palette.bg, in: .rect(cornerRadius: Radius.control))
                    .overlay(RoundedRectangle(cornerRadius: Radius.control).stroke(Palette.border))

                    Text(valid ? t(direction == .above ? "alert.hintAbove" : "alert.hintBelow", ["price": money(amount)]) : t("alert.hint"))
                        .textStyle(.body, color: Palette.muted)

                    if full {
                        Button { router.showPro("ALERTS") } label: {
                            HStack(spacing: 8) {
                                Text(t("alert.create")).font(.system(size: 17, weight: .semibold))
                                ProBadge()
                            }
                            .frame(maxWidth: .infinity)
                        }
                        .secondaryStyle()
                        .controlSize(.large)
                    } else {
                        PrimaryButton(title: t("alert.create"), loading: creating, disabled: !valid) {
                            Task { await create(direction: direction, amount: amount) }
                        }
                    }

                    if let quota, let limit = quota.limit {
                        VStack(alignment: .leading, spacing: 6) {
                            QuotaPips(left: min(quota.used, limit), total: limit, label: t("pro.quota.alertsUsage", ["used": quota.used, "total": limit]))
                            if full { Text(t("pro.quota.alertsHint")).textStyle(.caption, color: Palette.muted) }
                        }
                    }
                }
                .padding(16)
                .background(Palette.surface, in: .rect(cornerRadius: Radius.card))

                VStack(alignment: .leading, spacing: 8) {
                    Text(t("alert.active")).textStyle(.emphasis)
                    if alerts.isEmpty {
                        VStack(spacing: 4) {
                            Illustration(name: "empty-alerts", width: 88)
                            Text(t("alert.empty")).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 8)
                    } else {
                        VStack(spacing: 0) {
                            Hairline()
                            ForEach(alerts) { alert in
                                HStack(spacing: 12) {
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(money(alert.targetPrice.value)).textStyle(.bodyMedium, tabular: true)
                                        Text(t(alert.direction == .above ? "alert.above" : "alert.below")).textStyle(.caption, color: Palette.muted)
                                    }
                                    Spacer()
                                    Button(t("alert.delete")) { delete(alert) }
                                        .font(.system(size: 15, weight: .medium))
                                        .foregroundStyle(Palette.down)
                                        .buttonStyle(.borderless)
                                }
                                .padding(.vertical, 12)
                                Hairline()
                            }
                        }
                    }
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 8)
        }
        .scrollDismissesKeyboard(.interactively)
        .toolbar {
            ToolbarItem(placement: .principal) {
                VStack(spacing: 0) {
                    Text(t("alert.title", ["symbol": symbol ?? ""])).font(.headline)
                    Text(t("alert.lastPrice", ["price": price > 0 ? money(price) : "—"]))
                        .textStyle(.caption, color: Palette.muted, tabular: true)
                }
            }
        }
    }

    private func create(direction: AlertDirection, amount: Decimal) async {
        guard !creating else { return }
        creating = true
        defer { creating = false }
        do {
            try await data.createAlert(CreateAlertInput(instrumentId: target.instrumentId, direction: direction, targetPrice: NSDecimalNumber(decimal: amount).stringValue))
            input = ""
            ToastCenter.shared.show(t("alert.created"))
        } catch {
            if let feature = ProError.feature(of: error) {
                data.entitlements.invalidate()
                router.showPro(feature)
            } else {
                ToastCenter.shared.show(t("alert.createFailed"))
            }
        }
    }

    private func delete(_ alert: PriceAlertView) {
        Task {
            do {
                try await data.deleteAlert(alert.id, instrumentId: target.instrumentId)
            } catch {
                ToastCenter.shared.show(t("alert.deleteFailed"))
            }
        }
    }
}
