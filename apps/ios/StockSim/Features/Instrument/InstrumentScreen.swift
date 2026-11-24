import SwiftUI

struct InstrumentScreen: View {
    let id: String
    let symbol: String?

    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @Environment(TaskGuide.self) private var guide
    @State private var timeframe: Timeframe = .day
    @State private var chartKind: ChartKind = .line
    @State private var scrub: Int?
    @State private var tradeHeight: CGFloat = 50
    @State private var liveSeries: (base: [CandleView], candles: [CandleView])?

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
                ToolbarItemGroup(placement: .topBarTrailing) {
                    let hasAlerts = !(data.alerts(id).data ?? []).isEmpty
                    Button { router.alert = AlertTarget(instrumentId: id, symbol: item.symbol) } label: {
                        Image(systemName: hasAlerts ? "bell.fill" : "bell")
                    }
                    .tint(Palette.brand)
                    WatchButton(item: item)
                }
            }
        }
        .safeAreaInset(edge: .bottom) {
            if let item { tradeBar(item) }
        }
        .observe(instrumentQ, data.positions, data.alerts(id))
        .liveSymbols(marketSymbol.map { [$0] } ?? [])
        .onChange(of: data.live.price(marketSymbol)) { _, live in
            guard let base = candlesQ?.data, let live else { return }
            let current = liveSeries.flatMap { $0.base == base ? $0.candles : nil } ?? base
            liveSeries = (base, LiveCandles.apply(current, live, timeframe))
        }
        .observe(quoteQ, every: .seconds(15))
        .observe(candlesQ, every: timeframe == .day ? .seconds(300) : nil)
        .onChange(of: item?.type == .option || OptionFmt.isOccSymbol(item?.symbol ?? symbol)) { _, isOption in
            guard isOption, let occ = item?.symbol ?? symbol else { return }
            router.paths[router.tab]?.removeLast()
            router.contract = ContractTarget(occ: occ)
        }
        .onChange(of: item?.id, initial: true) { _, loaded in
            guard loaded != nil, let g = guide.active, g.step == .pickStock else { return }
            switch g.type {
            case "VIEW_DETAIL": guide.finish()
            case "WATCH_ADD": guide.advance(.watchStar)
            case "TOGGLE_CHART": guide.advance(.chartToggle)
            case "CHANGE_TIMEFRAME": guide.advance(.timeframe)
            default: if g.isOrderTask { guide.advance(.tradeButton) }
            }
        }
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
        let base = candlesQ?.data ?? []
        let candles = liveSeries.flatMap { $0.base == base ? $0.candles : nil } ?? base
        let sym = Fmt.currencySymbol(item.currency)
        let scrubbed = scrub.flatMap { $0 < candles.count ? candles[$0] : nil }
        let price = scrubbed?.c.value ?? data.live.price(item.symbol)?.price ?? quote?.price.value ?? candles.last?.c.value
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
                .overlay {
                    GeometryReader { proxy in
                        let count = CGFloat(Timeframe.allCases.count)
                        let index = CGFloat(Timeframe.allCases.firstIndex(of: .year) ?? 0)
                        Color.clear
                            .frame(width: proxy.size.width / count, height: proxy.size.height)
                            .guideTarget(.timeframe, shape: .segment, outset: CGSize(width: -2, height: -2))
                            .offset(x: proxy.size.width / count * index)
                    }
                    .allowsHitTesting(false)
                }
                Button {
                    let wasLine = chartKind == .line
                    chartKind = chartKind == .candle ? .line : .candle
                    if let g = guide.active, g.type == "TOGGLE_CHART", g.step == .chartToggle, wasLine { guide.finish() }
                } label: {
                    Image(systemName: chartKind == .candle ? "chart.xyaxis.line" : "chart.bar.xaxis")
                        .font(.system(size: 14, weight: .semibold))
                        .frame(width: 32, height: 24)
                }
                .buttonStyle(.bordered)
                .buttonBorderShape(.capsule)
                .tint(Palette.muted)
                .accessibilityLabel(chartKind == .candle ? "Line" : "Candle")
                .guideTarget(.chartToggle, shape: .capsule)
            }
            .padding(.horizontal, 16)
            .padding(.top, 12)
            .onChange(of: timeframe) { _, tf in
                scrub = nil
                if let g = guide.active, g.type == "CHANGE_TIMEFRAME", g.step == .timeframe, tf == .year { guide.finish() }
            }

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

            TipCard(screen: .instrument)
                .padding(.horizontal, 16)
                .padding(.top, 24)

            MarketClosedCard(margin: EdgeInsets(top: 24, leading: 16, bottom: 0, trailing: 16))
            InsightCard(symbol: item.symbol)
        }
        .padding(.bottom, 8)
    }

    private func tradeBar(_ item: InstrumentView) -> some View {
        let positionQty = (data.positions.data ?? []).first { $0.instrumentId == id }?.quantity.value ?? 0
        return HStack(spacing: 8) {
            SecondaryButton { openOrder(.sell) } label: { Text(t("common.sell")) }
                .disabled(positionQty <= 0)
                .guideTarget(.tradeButton, when: guide.active?.side == .sell)
            PrimaryButton(title: t("common.buy")) { openOrder(.buy) }
                .guideTarget(.tradeButton, when: guide.active?.side == .buy, tint: .light)
                .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { tradeHeight = $0 }
            if item.type == .stock || item.type == .etf {
                Menu {
                    Button(t("options.title"), systemImage: "list.bullet.rectangle") {
                        router.push(.optionChain(symbol: item.symbol))
                    }
                } label: {
                    Image(systemName: "ellipsis")
                        .font(.system(size: 17, weight: .semibold))
                        .foregroundStyle(Palette.text)
                        .frame(width: tradeHeight, height: tradeHeight)
                        .contentShape(Circle())
                }
                .menuStyle(.button)
                .buttonStyle(.plain)
                .circleSurface()
                .accessibilityLabel(t("options.moreActions"))
            }
        }
        .bottomBar()
    }

    private func openOrder(_ side: OrderSide) {
        if let g = guide.active, g.step == .tradeButton, g.side == side {
            guide.advance(g.orderType == .limit ? .orderLimit : .orderSubmit)
        }
        router.openOrder(id, side: side)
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
    @Environment(TaskGuide.self) private var guide

    var body: some View {
        let watched = (data.watchlist.data ?? []).contains { $0.id == item.id }
        Button {
            Task {
                do {
                    if watched {
                        try await data.removeWatch(item.id)
                    } else {
                        try await data.addWatch(item)
                        if let g = guide.active, g.type == "WATCH_ADD", g.step == .watchStar { guide.finish() }
                    }
                } catch {
                    ToastCenter.shared.show(t(watched ? "watchlist.removeFailed" : "watchlist.addFailed"))
                }
            }
        } label: {
            Image(systemName: watched ? "star.fill" : "star")
                .guideTarget(.watchStar, shape: .circle(36), outset: CGSize(width: 12, height: 12))
        }
        .tint(Palette.brand)
        .sensoryFeedback(.selection, trigger: watched)
        .observe(data.watchlist)
    }
}
