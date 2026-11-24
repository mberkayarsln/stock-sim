import SwiftUI

enum ChangeRange: String, CaseIterable {
    case start, day, week, month

    var labelKey: String {
        switch self {
        case .start: "home.rangeStart"
        case .day: "home.rangeDay"
        case .week: "home.rangeWeek"
        case .month: "home.rangeMonth"
        }
    }
}

struct PortfolioTotals {
    var stocksValue: Decimal = 0
    var optionsValue: Decimal = 0
    var stockCount = 0
    var contractCount: Decimal = 0

    init(_ positions: [PositionView], price: (PositionView) -> Decimal?) {
        for p in positions {
            if p.option != nil { contractCount += p.quantity.value } else { stockCount += 1 }
            guard p.currency == "USD", let value = price(p) else { continue }
            let total = value * p.quantity.value * Decimal(p.multiplier ?? 1)
            if p.option != nil { optionsValue += total } else { stocksValue += total }
        }
    }

    var positionsValue: Decimal { stocksValue + optionsValue }
}

struct HomeScreen: View {
    @Environment(AppData.self) private var data
    @Environment(AuthStore.self) private var auth
    @Environment(Router.self) private var router
    @Environment(TaskGuide.self) private var guide
    @AppStorage("home.changeRange") private var range: ChangeRange = .start

    var body: some View {
        let portfolio = data.portfolio
        let positionsQ = data.positions
        let positions = positionsQ.data ?? []
        let hasOptions = positions.contains { $0.option != nil }

        List {
            TipCard(screen: .home)
                .padding(.horizontal, 16)
                .padding(.top, 8)
                .plainRow()
            equitySection(portfolio: portfolio, positions: positions)
            LeaderboardHomeCard().plainRow()
            cashRows(portfolio: portfolio, positions: positionsQ)
            holdings(positionsQ)
            lists
        }
        .listStyle(.plain)
        .scrollContentBackground(.hidden)
        .background(Palette.bg)
        .environment(\.defaultMinListRowHeight, 0)
        .refreshable {
            async let a: Void = portfolio.refetch()
            async let b: Void = positionsQ.refetch()
            _ = await (a, b)
        }
        .toolbar { header }
        .navigationBarTitleDisplayMode(.inline)
        .observe(portfolio, data.baselines, data.watchlist, data.notifications, data.profile)
        .observe(positionsQ, every: hasOptions ? .seconds(30) : nil)
        .observe(data.baselines, every: .seconds(600))
        .liveSymbols(positions.map(\.symbol))
    }

    private func price(_ p: PositionView) -> Decimal? {
        if p.option != nil { return data.live.option(p.symbol)?.mark ?? p.price?.value }
        return data.live.price(p.symbol)?.price ?? p.price?.value
    }

    @ToolbarContentBuilder
    private var header: some ToolbarContent {
        ToolbarItem(placement: .topBarLeading) {
            HomeGreeting()
        }
        .hiddenSharedBackground()
        ToolbarItem(placement: .topBarTrailing) {
            let unread = (data.notifications.data ?? []).contains { !$0.read }
            Button { router.push(.notifications) } label: {
                Image(systemName: "bell")
                    .overlay(alignment: .topTrailing) {
                        if unread {
                            Circle().fill(Palette.brand).frame(width: 7, height: 7)
                                .overlay(Circle().stroke(Palette.bg, lineWidth: 1.5))
                                .offset(x: 1, y: -1)
                        }
                    }
            }
            .tint(Palette.text)
            .tourTarget(.bell)
            .accessibilityLabel(t("notifications.title"))
        }
    }

    @ViewBuilder
    private func equitySection(portfolio: Query<PortfolioSummary>, positions: [PositionView]) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(t("home.accountValue")).textStyle(.caption, color: Palette.muted)
            if portfolio.isLoading {
                VStack(alignment: .leading, spacing: 10) {
                    Skeleton(width: 200, height: 38, radius: 10)
                    Skeleton(width: 150, height: 13)
                }
                .padding(.vertical, 4)
            } else {
                let totals = PortfolioTotals(positions, price: price)
                let cash = (portfolio.data?.byCurrency.first { $0.currency == "USD" })?.cash.value ?? 0
                let equity = cash + totals.positionsValue
                let base: Decimal? = switch range {
                case .start: AppConstants.startingCash
                case .day: data.baselines.data?.day.value
                case .week: data.baselines.data?.week.value
                case .month: data.baselines.data?.month.value
                }
                let (intPart, decPart) = Fmt.split(Fmt.number(equity))
                HStack(alignment: .firstTextBaseline, spacing: 0) {
                    Text("$" + intPart).foregroundStyle(Palette.text)
                    Text(Fmt.separators.decimal + decPart).foregroundStyle(Palette.muted)
                }
                .font(.system(size: 40, weight: .semibold))
                .tracking(-0.8)
                .monospacedDigit()
                .contentTransition(.numericText())

                Button {
                    let all = ChangeRange.allCases
                    range = all[(all.firstIndex(of: range)! + 1) % all.count]
                } label: {
                    HStack(spacing: 6) {
                        if let base {
                            let pnl = equity - base
                            let pnlPct = base == 0 ? 0 : pnl / base * 100
                            let dir = Fmt.direction(pnl, decimals: 2)
                            Text("\(Fmt.sign(dir))$\(Fmt.number(pnl)) (\(Fmt.pct(Fmt.number(pnlPct))))")
                                .textStyle(.caption, color: Palette.trend(dir), tabular: true)
                                .fontWeight(.medium)
                        } else {
                            Skeleton(width: 110, height: 13)
                        }
                        Text("· " + t(range.labelKey)).textStyle(.caption, color: Palette.muted)
                        Image(systemName: "chevron.up.chevron.down")
                            .font(.system(size: 10, weight: .semibold))
                            .foregroundStyle(Palette.muted)
                    }
                }
                .buttonStyle(.plain)
            }
        }
        .tourTarget(.equity)
        .padding(.horizontal, 16)
        .padding(.top, 20)
        .padding(.bottom, 16)
        .plainRow()
    }

    @ViewBuilder
    private func cashRows(portfolio: Query<PortfolioSummary>, positions: Query<[PositionView]>) -> some View {
        let buckets = portfolio.data?.byCurrency ?? []
        let totals = PortfolioTotals(positions.data ?? [], price: price)
        ForEach(Array(buckets.enumerated()), id: \.element.currency) { index, bucket in
            SummaryLine(
                title: t("currency.\(bucket.currency)"),
                subtitle: t("home.cash"),
                value: Fmt.currencySymbol(bucket.currency) + Fmt.number(bucket.cash.value),
                tour: index == 0 ? .cash : nil
            ) {
                CurrencyFlag(currency: bucket.currency, size: 36)
            }
        }
        if !positions.isLoading, totals.stockCount > 0 {
            SummaryLine(
                title: t("home.holdings"),
                subtitle: t("common.shares", ["n": totals.stockCount], count: totals.stockCount),
                value: "$" + Fmt.number(totals.stocksValue)
            ) {
                Illustration(name: "home-holdings", width: 36)
            }
        }
        if !positions.isLoading, totals.contractCount > 0 {
            SummaryLine(
                title: t("options.title"),
                subtitle: t("options.contracts", ["n": Fmt.number(totals.contractCount, 0)], count: totals.contractCount.int),
                value: "$" + Fmt.number(totals.optionsValue)
            ) {
                Illustration(name: "home-options", width: 36)
            }
        }
    }

    @ViewBuilder
    private func holdings(_ positionsQ: Query<[PositionView]>) -> some View {
        let positions = positionsQ.data ?? []
        Text(t("home.myAssets") + (positionsQ.isLoading ? "" : " · \(positions.count)"))
            .textStyle(.emphasis, tabular: true)
            .padding(.horizontal, 16)
            .padding(.top, 24)
            .padding(.bottom, 8)
            .plainRow()

        if positionsQ.isLoading {
            ListRowSkeleton(count: 3).plainRow()
        } else if positions.isEmpty {
            VStack(spacing: 6) {
                Illustration(name: "empty-portfolio", width: 96).padding(.bottom, 2)
                Text(t("home.emptyTitle")).textStyle(.emphasis)
                Text(t("home.emptyDesc")).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
                Button(t("home.emptyAction")) { router.tab = .discover }
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(Palette.brandText)
                    .frame(height: 40)
                    .buttonStyle(.plain)
            }
            .frame(maxWidth: .infinity)
            .padding(.horizontal, 24)
            .plainRow()
        } else {
            let pulseId = guide.active.flatMap { g in
                g.step == .pickStock && g.startsFromHoldings
                    ? positions.first { $0.option == nil && (g.type != "PARTIAL_SELL" || $0.quantity.value >= 2) }?.instrumentId
                    : nil
            }
            ForEach(positions) { position in
                PositionRow(position: position, price: price(position))
                    .contentShape(Rectangle())
                    .guideTarget(.pickStock, when: position.instrumentId == pulseId, shape: .rounded(12), outset: CGSize(width: 10, height: 10))
                    .onTapGesture {
                        if position.option != nil {
                            router.contract = ContractTarget(occ: position.symbol)
                        } else {
                            router.openInstrument(id: position.instrumentId, symbol: position.symbol)
                        }
                    }
                    .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                        Button(t("common.buy")) { router.openOrder(position.instrumentId, side: .buy) }
                            .tint(Palette.brand)
                        Button(t("common.sell")) { router.openOrder(position.instrumentId, side: .sell) }
                            .tint(Palette.muted)
                    }
                    .listRowInsets(EdgeInsets(top: 10, leading: 16, bottom: 10, trailing: 16))
                    .listRowBackground(Palette.bg)
                    .listRowSeparatorTint(Palette.border)
                    .alignmentGuide(.listRowSeparatorLeading) { _ in 0 }
            }
        }
    }

    @ViewBuilder
    private var lists: some View {
        Text(t("home.lists"))
            .textStyle(.emphasis)
            .padding(.horizontal, 16)
            .padding(.top, 28)
            .padding(.bottom, 8)
            .plainRow()
        let count = (data.watchlist.data ?? []).count
        HStack(spacing: 12) {
            Illustration(name: "home-watchlist", width: 40)
            VStack(alignment: .leading, spacing: 2) {
                Text(t("home.watchlist")).textStyle(.bodyMedium)
                Text(t("common.shares", ["n": count], count: count)).textStyle(.caption, color: Palette.muted, tabular: true)
            }
            Spacer(minLength: 0)
            Image(systemName: "chevron.right").font(.system(size: 14, weight: .semibold)).foregroundStyle(Palette.muted)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 10)
        .contentShape(Rectangle())
        .onTapGesture { router.push(.watchlist) }
        .overlay(alignment: .top) { Hairline() }
        .overlay(alignment: .bottom) { Hairline() }
        .padding(.bottom, 24)
        .plainRow()
    }
}

private struct HomeGreeting: View {
    @Environment(AppData.self) private var data
    @Environment(AuthStore.self) private var auth
    @Environment(Router.self) private var router

    var body: some View {
        let profile = data.profile.data
        let fromProfile = (profile?.firstName?.isEmpty == false || profile?.lastName?.isEmpty == false) ? (profile?.firstName, profile?.lastName) : nil
        let metadata = DisplayName.names(from: auth.session?.user.userMetadata)
        let source: (String?, String?)? = fromProfile ?? metadata.map { ($0.0, $0.1) }
        let name = DisplayName(first: source?.0, last: source?.1, fallback: t("common.investor"))
        let loading = source == nil && data.profile.isLoading

        HStack(spacing: 10) {
            Button { router.tab = .profile } label: {
                Avatar(avatar: profile?.avatar, initials: loading ? "" : name.initials, size: 32)
            }
            .buttonStyle(.plain)
            if loading {
                Skeleton(width: 120, height: 18)
            } else {
                Text(t("home.hello", ["name": name.first])).textStyle(.emphasis).lineLimit(1).fixedSize()
            }
        }
    }
}

private struct SummaryLine<Icon: View>: View {
    let title: String
    let subtitle: String
    let value: String
    var tour: TourTarget?
    @ViewBuilder let icon: () -> Icon

    var body: some View {
        HStack(spacing: 12) {
            icon()
            VStack(alignment: .leading, spacing: 2) {
                Text(title).textStyle(.bodyMedium)
                Text(subtitle).textStyle(.caption, color: Palette.muted, tabular: true)
            }
            Spacer(minLength: 0)
            Text(value).textStyle(.bodyMedium, tabular: true)
        }
        .frame(height: 60)
        .tourTarget(tour)
        .padding(.horizontal, 16)
        .plainRow()
    }
}

struct PositionRow: View {
    let position: PositionView
    let price: Decimal?

    var body: some View {
        let p = position
        let m = Decimal(p.multiplier ?? 1)
        let qty = p.quantity.value
        let symbol = Fmt.currencySymbol(p.currency)
        let value = price.map { $0 * qty * m }
        let pnl = price.map { ($0 - p.avgCost.value) * qty * m }
        let cost = p.avgCost.value * qty * m
        let pnlPct = pnl.flatMap { cost > 0 ? $0 / cost * 100 : nil }

        HStack(spacing: 12) {
            StockLogo(symbol: p.option?.underlying ?? p.symbol, size: 36)
                .overlay(alignment: .bottomTrailing) {
                    if let option = p.option { OptionKindBadge(kind: option.type).offset(x: 8, y: 4) }
                }
            VStack(alignment: .leading, spacing: 2) {
                Text(p.option.map(OptionFmt.title) ?? p.symbol)
                    .textStyle(.bodyMedium, tabular: true).fontWeight(.semibold).lineLimit(1)
                Text(t(p.option != nil ? "options.positionMeta" : "home.positionMeta", ["qty": Fmt.number(qty, 0), "avg": symbol + Fmt.number(p.avgCost.value)], count: qty.int))
                    .textStyle(.caption, color: Palette.muted, tabular: true).lineLimit(1)
            }
            Spacer(minLength: 0)
            VStack(alignment: .trailing, spacing: 2) {
                Text(value.map { symbol + Fmt.number($0) } ?? "—").textStyle(.bodyMedium, tabular: true)
                if let pnl {
                    let dir = Fmt.direction(pnl, decimals: 2)
                    Text(Fmt.sign(dir) + symbol + Fmt.number(pnl) + (pnlPct.map { " (\(Fmt.pct(Fmt.number($0))))" } ?? ""))
                        .textStyle(.caption, color: Palette.trend(dir), tabular: true)
                        .fontWeight(.medium)
                }
            }
        }
    }
}

struct OptionKindBadge: View {
    let kind: OptionKind

    var body: some View {
        let call = kind == .call
        Text(kind.rawValue)
            .font(.system(size: 9, weight: .bold))
            .tracking(0.2)
            .foregroundStyle(call ? Color.white : Palette.bg)
            .padding(.horizontal, 4)
            .frame(height: 16)
            .background(call ? Palette.brand : Palette.text, in: .rect(cornerRadius: 5))
            .overlay(RoundedRectangle(cornerRadius: 5).stroke(Palette.bg, lineWidth: 1.5))
    }
}

extension View {
    func plainRow() -> some View {
        listRowInsets(EdgeInsets())
            .listRowSeparator(.hidden)
            .listRowBackground(Color.clear)
    }
}

extension ToolbarContent {
    @ToolbarContentBuilder
    func hiddenSharedBackground() -> some ToolbarContent {
        if #available(iOS 26, *) {
            sharedBackgroundVisibility(.hidden)
        } else {
            self
        }
    }
}
