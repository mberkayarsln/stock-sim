import SwiftUI

struct OptionChainScreen: View {
    let symbol: String

    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @Environment(\.dismiss) private var dismiss
    @State private var expiration: String?
    @State private var side: OptionKind = .call
    @State private var centered: String?

    private enum Item: Identifiable {
        case row(OptionChainRowView, itm: Bool)
        case price(Decimal)

        var id: String {
            switch self {
            case let .row(row, _): row.symbol
            case .price: "price"
            }
        }
    }

    var body: some View {
        let expirationsQ = data.optionExpirations(symbol)
        let chainQ = expiration.map { data.optionChain(symbol, expiration: $0, type: side) }
        let items = build(chainQ?.data)
        let noExpirations = expirationsQ.data?.isEmpty == true
        let loading = expirationsQ.isLoading || (expiration != nil && chainQ?.isLoading == true)
        let key = "\(expiration ?? ""):\(side.rawValue)"

        Group {
            if noExpirations {
                VStack(spacing: 10) {
                    Text(t("options.emptyTitle")).textStyle(.emphasis).multilineTextAlignment(.center)
                    Text(t("options.emptyBody")).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
                    Button(t("options.backToStock")) { dismiss() }
                        .secondaryStyle()
                        .padding(.top, 8)
                }
                .padding(.horizontal, 32)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            } else {
                VStack(spacing: 0) {
                    header(expirations: expirationsQ)
                    ScrollViewReader { proxy in
                        List {
                            if loading {
                                ForEach(0..<8, id: \.self) { _ in skeletonRow }
                            } else {
                                ForEach(items) { item in row(item) }
                            }
                        }
                        .listStyle(.plain)
                        .scrollContentBackground(.hidden)
                        .contentMargins(.top, 0, for: .scrollContent)
                        .environment(\.defaultMinListRowHeight, 0)
                        .onChange(of: items.map(\.id), initial: true) {
                            guard centered != key, items.contains(where: { $0.id == "price" }) else { return }
                            centered = key
                            Task { proxy.scrollTo("price", anchor: .center) }
                        }
                        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { _ in
                            guard centered == key else { return }
                            proxy.scrollTo("price", anchor: .center)
                        }
                    }
                }
            }
        }
        .background(Palette.bg)
        .navigationTitle(t("options.chainTitle", ["symbol": symbol]))
        .navigationBarTitleDisplayMode(.inline)
        .observe(expirationsQ)
        .observe(chainQ, every: .seconds(20))
        .liveSymbols([symbol] + (chainQ?.data?.rows.map(\.symbol) ?? []))
        .onChange(of: expirationsQ.data, initial: true) { _, list in
            if expiration == nil, let first = list?.first { expiration = first }
        }
    }

    private func build(_ chain: OptionChainView?) -> [Item] {
        guard let chain else { return [] }
        let underlying = data.live.price(symbol)?.price ?? chain.underlyingPrice?.value
        let rows = chain.rows
            .map { $0.withLive(data.live.option($0.symbol)) }
            .sorted { $0.strike.value > $1.strike.value }
        var out: [Item] = []
        var placed = underlying == nil
        for row in rows {
            let strike = row.strike.value
            if !placed, let price = underlying, strike < price {
                out.append(.price(price))
                placed = true
            }
            let itm = underlying.map { side == .call ? strike < $0 : strike > $0 } ?? false
            out.append(.row(row, itm: itm))
        }
        if !placed, let price = underlying { out.append(.price(price)) }
        return out
    }

    private func header(expirations: Query<[String]>) -> some View {
        VStack(spacing: 0) {
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    if expirations.isLoading {
                        ForEach(0..<4, id: \.self) { _ in Skeleton(width: 72, height: 36, radius: 8) }
                    } else {
                        ForEach(expirations.data ?? [], id: \.self) { exp in
                            let active = exp == expiration
                            Button { expiration = exp } label: {
                                Text(OptionFmt.expirationLabel(exp))
                                    .textStyle(.body)
                                    .fontWeight(active ? .semibold : .regular)
                                    .padding(.horizontal, 14)
                                    .frame(height: 36)
                                    .background(active ? Palette.surface : .clear, in: .rect(cornerRadius: Radius.pill))
                                    .overlay(RoundedRectangle(cornerRadius: Radius.pill).stroke(active ? Palette.surface : Palette.border))
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }
                .padding(.horizontal, 16)
                .padding(.top, 8)
                .padding(.bottom, 12)
            }
            Picker("", selection: $side) {
                Text("Call").tag(OptionKind.call)
                Text("Put").tag(OptionKind.put)
            }
            .pickerStyle(.segmented)
            .padding(.horizontal, 16)
            MarketClosedCard(margin: EdgeInsets(top: 12, leading: 16, bottom: 0, trailing: 16))
            HStack(spacing: 6) {
                Text(t("options.indicativeNote")).textStyle(.caption, color: Palette.muted).frame(maxWidth: .infinity, alignment: .leading)
                RoundedRectangle(cornerRadius: 3).fill(Palette.itm).frame(width: 12, height: 12)
                    .overlay(RoundedRectangle(cornerRadius: 3).stroke(Palette.brandSubtle))
                Text(t("options.inTheMoney")).textStyle(.caption, color: Palette.muted)
            }
            .padding(.horizontal, 16)
            .padding(.top, 12)
            .padding(.bottom, 8)
            columns(strike: Text(t("options.strike")), bid: Text(t("options.bid")), ask: Text(t("options.ask")), last: Text(t("options.last")), chevron: false)
                .textStyle(.caption, color: Palette.muted)
                .frame(height: 36)
                .padding(.horizontal, 16)
                .overlay(alignment: .bottom) { Hairline() }
        }
        .background(Palette.bg)
    }

    private func columns(strike: Text, bid: Text, ask: Text, last: Text, chevron: Bool) -> some View {
        HStack(spacing: 0) {
            strike.frame(maxWidth: .infinity, alignment: .leading)
            bid.frame(maxWidth: .infinity, alignment: .trailing)
            ask.frame(maxWidth: .infinity, alignment: .trailing)
            last.frame(maxWidth: .infinity, alignment: .trailing)
            Group {
                if chevron {
                    Image(systemName: "chevron.right").font(.system(size: 12, weight: .semibold)).foregroundStyle(Palette.muted)
                }
            }
            .frame(width: 20, alignment: .trailing)
        }
    }

    private func usd(_ value: DecimalString?) -> String {
        value.map { "$" + Fmt.number($0.value) } ?? "—"
    }

    @ViewBuilder
    private func row(_ item: Item) -> some View {
        switch item {
        case let .price(price):
            (Text(t("options.underlyingPrice", ["symbol": symbol]) + " • ").foregroundStyle(Palette.muted)
                + Text("$" + Fmt.number(price)).fontWeight(.semibold).foregroundStyle(Palette.text))
                .font(.system(size: 13))
                .monospacedDigit()
                .frame(maxWidth: .infinity)
                .frame(height: 36)
                .background(Palette.surface)
                .listRowInsets(EdgeInsets())
                .listRowSeparator(.hidden)
                .id("price")
        case let .row(row, itm):
            columns(
                strike: Text(usd(row.strike)).fontWeight(.medium),
                bid: Text(usd(row.bid)).foregroundStyle(Palette.up),
                ask: Text(usd(row.ask)).foregroundStyle(Palette.down),
                last: Text(usd(row.last)),
                chevron: true
            )
            .font(.system(size: 15))
            .monospacedDigit()
            .foregroundStyle(Palette.text)
            .frame(height: 56)
            .contentShape(Rectangle())
            .onTapGesture { router.contract = ContractTarget(occ: row.symbol) }
            .listRowInsets(EdgeInsets(top: 0, leading: 16, bottom: 0, trailing: 16))
            .listRowBackground(itm ? Palette.itm : Palette.bg)
            .listRowSeparatorTint(Palette.border)
            .alignmentGuide(.listRowSeparatorLeading) { _ in 0 }
        }
    }

    private var skeletonRow: some View {
        HStack {
            Skeleton(width: 52, height: 13).frame(maxWidth: .infinity, alignment: .leading)
            Skeleton(width: 44, height: 13).frame(maxWidth: .infinity, alignment: .trailing)
            Skeleton(width: 44, height: 13).frame(maxWidth: .infinity, alignment: .trailing)
            Skeleton(width: 44, height: 13).frame(maxWidth: .infinity, alignment: .trailing)
            Color.clear.frame(width: 20)
        }
        .frame(height: 56)
        .listRowInsets(EdgeInsets(top: 0, leading: 16, bottom: 0, trailing: 16))
        .listRowBackground(Palette.bg)
    }
}
