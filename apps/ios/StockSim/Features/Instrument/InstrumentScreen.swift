import SwiftUI

struct InstrumentScreen: View {
    let id: String
    let symbol: String?

    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @State private var timeframe: Timeframe = .day
    @State private var chartKind: ChartKind = .line
    @State private var scrub: Int?

    var body: some View {
        let instrumentQ = data.instrument(id)
        let item = instrumentQ.data
        let marketSymbol = (item?.symbol ?? symbol).flatMap { OptionFmt.isOccSymbol($0) || item?.type == .option ? nil : $0 }
        let candlesQ = marketSymbol.map { data.candles($0, timeframe) }
        let quoteQ = marketSymbol.map { data.quote($0) }

        Group {
            if let item {
                content(item: item, candlesQ: candlesQ, quote: quoteQ?.data)
            } else {
                loading
            }
        }
        .background(Palette.bg)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if let item {
                ToolbarItem(placement: .topBarTrailing) { WatchButton(item: item) }
            }
        }
        .safeAreaInset(edge: .bottom) {
            if let item { tradeBar(item) }
        }
        .observe(instrumentQ, data.positions)
        .observe(quoteQ, every: .seconds(15))
        .observe(candlesQ, every: timeframe == .day ? .seconds(300) : nil)
        .onChange(of: candlesQ?.isSuccess ?? false) { _, ready in
            guard ready, let marketSymbol else { return }
            for tf in Timeframe.allCases { data.candles(marketSymbol, tf).load() }
        }
    }

    private var loading: some View {
        VStack(alignment: .leading, spacing: 12) {
            Skeleton(width: 110, height: 22)
            Skeleton(width: 170, height: 13)
            Skeleton(width: 150, height: 34, radius: 10).padding(.top, 8)
            ChartSkeleton().padding(.top, 16)
            Spacer()
        }
        .padding(.horizontal, 16)
        .padding(.top, 8)
    }

    private func content(item: InstrumentView, candlesQ: Query<[CandleView]>?, quote: QuoteView?) -> some View {
        let candles = candlesQ?.data ?? []
        let sym = Fmt.currencySymbol(item.currency)
        let scrubbed = scrub.flatMap { $0 < candles.count ? candles[$0] : nil }
        let price = scrubbed?.c.value ?? quote?.price.value ?? candles.last?.c.value
        let first = candles.first?.c.value
        let change = first.flatMap { f in price.map { $0 - f } }
        let changePct = first.flatMap { f in change.flatMap { Fmt.percentChange($0, of: f) } }
        let dir = change.map { $0 > 0 ? Direction.up : $0 < 0 ? .down : .flat } ?? .flat
        let low = candles.map(\.l.value).min()
        let high = candles.map(\.h.value).max()
        let volume = candles.reduce(Decimal(0)) { $0 + $1.v.value * $1.c.value }
        let positionQty = (data.positions.data ?? []).first { $0.instrumentId == id }?.quantity.value ?? 0

        return ScrollView {
            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 8) {
                    StockLogo(symbol: item.symbol, size: 36)
                    Text(item.symbol).textStyle(.section)
                    Text(item.exchange)
                        .textStyle(.micro, color: Palette.muted)
                        .padding(.horizontal, 10)
                        .padding(.vertical, 4)
                        .background(Palette.surface, in: .rect(cornerRadius: Radius.pill))
                }
                Text(item.name).textStyle(.body, color: Palette.muted).lineLimit(1)
                Text(price.map { sym + Fmt.number($0) } ?? "—")
                    .textStyle(.display, tabular: true)
                    .contentTransition(.numericText())
                    .padding(.top, 8)
                HStack(spacing: 0) {
                    if let change {
                        Text("\(Fmt.sign(dir))\(sym)\(Fmt.number(change)) (\(Fmt.pct(Fmt.number(changePct ?? 0))))")
                            .textStyle(.body, color: Palette.trend(dir), tabular: true)
                            .fontWeight(.medium)
                    } else {
                        Text("—").textStyle(.body, color: Palette.muted)
                    }
                    Text(" " + timeframe.periodLabel).textStyle(.caption, color: Palette.muted)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 16)

            Group {
                if candlesQ?.isLoading ?? true {
                    ChartSkeleton()
                } else {
                    PriceChart(candles: candles, kind: chartKind, mode: timeframe.scrubMode, scrub: $scrub)
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 12)
            .overlay(alignment: .bottom) { Hairline().padding(.horizontal, 16) }

            HStack(spacing: 8) {
                Picker("", selection: $timeframe) {
                    ForEach(Timeframe.allCases, id: \.self) { tf in
                        Text(tf.tabLabel).tag(tf)
                    }
                }
                .pickerStyle(.segmented)
                Button {
                    chartKind = chartKind == .candle ? .line : .candle
                } label: {
                    Image(systemName: chartKind == .candle ? "chart.xyaxis.line" : "chart.bar.xaxis")
                        .font(.system(size: 14, weight: .semibold))
                        .frame(width: 32, height: 24)
                }
                .buttonStyle(.bordered)
                .buttonBorderShape(.capsule)
                .tint(Palette.muted)
                .accessibilityLabel(chartKind == .candle ? "Line" : "Candle")
            }
            .padding(.horizontal, 16)
            .padding(.top, 12)
            .onChange(of: timeframe) { scrub = nil }

            LazyVGrid(columns: [GridItem(.flexible(), alignment: .leading), GridItem(.flexible(), alignment: .leading)], alignment: .leading, spacing: 16) {
                Stat(label: t("instrument.range\(timeframe.rawValue)"), value: low.flatMap { l in high.map { "\(sym)\(Fmt.number(l)) – \(sym)\(Fmt.number($0))" } } ?? "—")
                Stat(label: t("instrument.volume\(timeframe.rawValue)"), value: volume > 0 ? formatVolume(volume, sym) : "—")
                Stat(label: t("instrument.type"), value: item.type.rawValue)
                if positionQty > 0 {
                    Stat(label: t("instrument.inPortfolio"), value: t("common.units", ["n": Fmt.number(positionQty, 0)], count: positionQty.int))
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 24)

            MarketClosedCard(margin: EdgeInsets(top: 24, leading: 16, bottom: 0, trailing: 16))
        }
        .padding(.bottom, 8)
    }

    private func tradeBar(_ item: InstrumentView) -> some View {
        let positionQty = (data.positions.data ?? []).first { $0.instrumentId == id }?.quantity.value ?? 0
        return HStack(spacing: 8) {
            SecondaryButton { router.openOrder(id, side: .sell) } label: { Text(t("common.sell")) }
                .disabled(positionQty <= 0)
            PrimaryButton(title: t("common.buy")) { router.openOrder(id, side: .buy) }
        }
        .padding(.horizontal, 16)
        .padding(.top, 12)
        .padding(.bottom, 8)
        .background(.bar)
    }

    private func formatVolume(_ v: Decimal, _ sym: String) -> String {
        if v >= 1_000_000_000 { return sym + t("instrument.billion", ["v": Fmt.number(v / 1_000_000_000)]) }
        if v >= 1_000_000 { return sym + t("instrument.million", ["v": Fmt.number(v / 1_000_000)]) }
        if v >= 1_000 { return sym + t("instrument.thousand", ["v": Fmt.number(v / 1_000)]) }
        return sym + Fmt.number(v, 0)
    }
}

private struct Stat: View {
    let label: String
    let value: String

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).textStyle(.caption, color: Palette.muted)
            Text(value).textStyle(.body, tabular: true).lineLimit(1).minimumScaleFactor(0.8)
        }
        .padding(.trailing, 12)
    }
}

private struct WatchButton: View {
    let item: InstrumentView
    @Environment(AppData.self) private var data

    var body: some View {
        let watched = (data.watchlist.data ?? []).contains { $0.id == item.id }
        Button {
            Task {
                do {
                    if watched {
                        try await data.removeWatch(item.id)
                    } else {
                        try await data.addWatch(item)
                    }
                } catch {
                    ToastCenter.shared.show(t(watched ? "watchlist.removeFailed" : "watchlist.addFailed"))
                }
            }
        } label: {
            Image(systemName: watched ? "star.fill" : "star")
        }
        .tint(Palette.brand)
        .sensoryFeedback(.selection, trigger: watched)
        .observe(data.watchlist)
    }
}
