import SwiftUI

struct OptionContractScreen: View {
    let occ: String

    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @Environment(\.dismiss) private var dismiss
    @State private var openGreek: String?
    @State private var resolving = false
    @State private var order: OrderTarget?

    var body: some View {
        let detailQ = data.optionDetail(occ)
        let detail = detailQ.data?.withLiveSizes(data.live.option(occ))
        let underlyingQ = detail.flatMap { data.lookup([$0.underlying]) }
        let held = (data.positions.data ?? []).first { $0.symbol == occ && $0.quantity.value > 0 }

        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 28) {
                    if let detail {
                        titleBlock(detail, underlying: underlyingQ?.data)
                        quoteBlock(detail)
                        statsBlock(detail)
                        greeksBlock(detail)
                        Button {
                            if data.entitlements.data?.limited == true {
                                router.showPro("LESSONS", optionLesson: true)
                            } else {
                                dismiss()
                                router.openLesson(AppConstants.optionLesson)
                            }
                        } label: {
                            Text(t("options.whatIsOption"))
                                .font(.system(size: 15, weight: .semibold))
                                .foregroundStyle(Palette.brandText)
                        }
                        .buttonStyle(.plain)
                        Text(t("options.indicativeLong")).textStyle(.caption, color: Palette.muted)
                    } else {
                        skeleton
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 16)
                .padding(.bottom, 24)
            }
            .background(Palette.bg)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button { dismiss() } label: { Image(systemName: "xmark") }
                        .tint(Palette.text)
                        .accessibilityLabel(t("common.close"))
                }
            }
            .safeAreaInset(edge: .bottom) {
                HStack(spacing: 12) {
                    SecondaryButton {
                        if let held { order = OrderTarget(instrumentId: held.instrumentId, side: .sell) }
                    } label: { Text(t("common.sell")) }
                    .disabled(held == nil)
                    PrimaryButton(title: t("common.buy"), loading: resolving, disabled: detail == nil) {
                        Task { await buy() }
                    }
                }
                .bottomBar()
            }
        }
        .observe(detailQ, every: .seconds(10))
        .observe(underlyingQ, data.positions, data.entitlements)
        .liveSymbols([occ])
        .presentationBackground(Palette.bg)
        .sheet(item: $order) { OrderScreen(target: $0).proHost() }
    }

    private func buy() async {
        guard !resolving else { return }
        resolving = true
        defer { resolving = false }
        do {
            let instrument = try await data.resolveOption(occ)
            order = OrderTarget(instrumentId: instrument.id, side: .buy)
        } catch {
            ToastCenter.shared.show(t("options.resolveFailed"))
        }
    }

    private func usd(_ value: DecimalString?) -> String {
        value.map { "$" + Fmt.number($0.value) } ?? "—"
    }

    private func count(_ value: Int?) -> String {
        value.map { Fmt.number(Decimal($0), 0) } ?? "—"
    }

    private func greek(_ value: Double?) -> String {
        guard let value else { return "—" }
        return (value < 0 ? Fmt.minus : "") + Fmt.number(Decimal(abs(value)), 4)
    }

    private var skeleton: some View {
        VStack(alignment: .leading, spacing: 28) {
            VStack(alignment: .leading, spacing: 8) {
                Skeleton(width: 220, height: 22)
                Skeleton(width: 120, height: 13)
            }
            VStack(spacing: 10) {
                HStack {
                    VStack(alignment: .leading, spacing: 8) {
                        Skeleton(width: 32, height: 13)
                        Skeleton(width: 84, height: 28)
                        Skeleton(width: 72, height: 13)
                    }
                    Spacer()
                    VStack(alignment: .trailing, spacing: 8) {
                        Skeleton(width: 32, height: 13)
                        Skeleton(width: 84, height: 28)
                        Skeleton(width: 72, height: 13)
                    }
                }
                Skeleton(height: 6, radius: 3)
            }
            skeletonGrid(8)
            skeletonGrid(4)
        }
    }

    private func skeletonGrid(_ count: Int) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Skeleton(width: 110, height: 20)
            grid((0..<count).map { _ in
                AnyView(VStack(alignment: .leading, spacing: 8) {
                    Skeleton(width: 56, height: 13)
                    Skeleton(width: 72, height: 15)
                })
            }, rowSpacing: 16)
        }
    }

    private func titleBlock(_ detail: OptionDetailView, underlying: [InstrumentView]?) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack(spacing: 0) {
                Button {
                    guard let stock = underlying?.first(where: { $0.symbol.uppercased() == detail.underlying.uppercased() }) else { return }
                    dismiss()
                    router.openInstrument(id: stock.id, symbol: stock.symbol)
                } label: {
                    Text(detail.underlying).underline()
                }
                .buttonStyle(.plain)
                Text(" " + OptionFmt.contractLabel(detail.terms))
            }
            .textStyle(.section)
            .lineLimit(1)
            let days = OptionFmt.daysToExpiration(detail.expiration)
            Text(t("options.daysLeft", ["count": days], count: days)).textStyle(.caption, color: Palette.muted)
        }
    }

    private func quoteBlock(_ d: OptionDetailView) -> some View {
        let bidSize = d.bidSize ?? 0
        let askSize = d.askSize ?? 0
        let bidShare = bidSize + askSize > 0 ? CGFloat(bidSize) / CGFloat(bidSize + askSize) : 0.5
        return VStack(spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(t("options.bid")).textStyle(.caption, color: Palette.muted)
                    Text(usd(d.bid)).font(.system(size: 28, weight: .semibold)).tracking(-0.3).monospacedDigit().foregroundStyle(Palette.up)
                    Text(t("options.contracts", ["n": count(d.bidSize)], count: bidSize)).textStyle(.caption, color: Palette.muted, tabular: true)
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 2) {
                    Text(t("options.ask")).textStyle(.caption, color: Palette.muted)
                    Text(usd(d.ask)).font(.system(size: 28, weight: .semibold)).tracking(-0.3).monospacedDigit().foregroundStyle(Palette.down)
                    Text(t("options.contracts", ["n": count(d.askSize)], count: askSize)).textStyle(.caption, color: Palette.muted, tabular: true)
                }
            }
            GeometryReader { geometry in
                HStack(spacing: 4) {
                    Capsule().fill(Palette.up).frame(width: max(0, (geometry.size.width - 4) * bidShare))
                    Capsule().fill(Palette.down)
                }
            }
            .frame(height: 6)
        }
    }

    private func statsBlock(_ d: OptionDetailView) -> some View {
        let stats: [(String, String)] = [
            (t("options.last"), usd(d.last)),
            (t("options.volume"), count(d.volume)),
            (t("options.previousClose"), usd(d.previousClose)),
            (t("options.high"), usd(d.high)),
            (t("options.low"), usd(d.low)),
            (t("options.openInterest"), count(d.openInterest)),
            (t("options.mark"), usd(d.mark)),
            (t("options.impliedVolatility"), d.impliedVolatility.map { Fmt.pct(Fmt.number(Decimal($0 * 100))) } ?? "—"),
        ]
        return VStack(alignment: .leading, spacing: 12) {
            Text(t("options.stats")).textStyle(.section)
            grid(stats.map { stat in
                AnyView(VStack(alignment: .leading, spacing: 2) {
                    Text(stat.0).textStyle(.caption, color: Palette.muted)
                    Text(stat.1).textStyle(.body, tabular: true)
                })
            }, rowSpacing: 16)
        }
    }

    private func greeksBlock(_ d: OptionDetailView) -> some View {
        let greeks: [(String, String, String?)] = [
            ("Delta", greek(d.delta), d.delta.map { t($0 >= 0 ? "options.deltaUp" : "options.deltaDown", ["v": Fmt.number(Decimal(abs($0)), 2)]) }),
            ("Gamma", greek(d.gamma), d.gamma.map { t("options.gammaHint", ["v": Fmt.number(Decimal(abs($0)), 2)]) }),
            ("Theta", greek(d.theta), d.theta.map { t("options.thetaHint", ["v": Fmt.number(Decimal(abs($0)), 2)]) }),
            ("Vega", greek(d.vega), d.vega.map { t("options.vegaHint", ["v": Fmt.number(Decimal(abs($0)), 3)]) }),
        ]
        let open = greeks.first { $0.0 == openGreek && $0.2 != nil }
        return VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .firstTextBaseline) {
                Text("Greeks").textStyle(.section)
                Spacer()
                Text(t("options.perShare")).textStyle(.caption, color: Palette.muted)
            }
            grid(greeks.map { g in
                AnyView(VStack(alignment: .leading, spacing: 2) {
                    Button {
                        withAnimation(.snappy) { openGreek = openGreek == g.0 ? nil : g.0 }
                    } label: {
                        HStack(spacing: 5) {
                            Text(g.0).textStyle(.caption, color: Palette.muted)
                            if g.2 != nil {
                                Image(systemName: openGreek == g.0 ? "questionmark.circle.fill" : "questionmark.circle")
                                    .font(.system(size: 13))
                                    .foregroundStyle(openGreek == g.0 ? Palette.brand : Palette.muted)
                            }
                        }
                    }
                    .buttonStyle(.plain)
                    .disabled(g.2 == nil)
                    .accessibilityLabel("\(g.0), \(t("options.explain"))")
                    Text(g.1).textStyle(.body, tabular: true).fontWeight(.medium)
                })
            }, rowSpacing: 20)
            if let open, let hint = open.2 {
                (Text(open.0 + ": ").fontWeight(.semibold) + Text(hint))
                    .textStyle(.body)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 12)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Palette.info, in: .rect(cornerRadius: Radius.control))
                    .onTapGesture { withAnimation(.snappy) { openGreek = nil } }
            }
        }
    }

    private func grid(_ cells: [AnyView], rowSpacing: CGFloat) -> some View {
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12, alignment: .leading), count: 3), alignment: .leading, spacing: rowSpacing) {
            ForEach(cells.indices, id: \.self) { cells[$0] }
        }
    }
}
