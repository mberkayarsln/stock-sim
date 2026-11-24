import SwiftUI

struct OrdersScreen: View {
    @Environment(AppData.self) private var data
    @State private var tab: Tab = .pending
    @State private var cancelling: Set<String> = []

    enum Tab {
        case pending, history
    }

    var body: some View {
        let ordersQ = data.orders
        let all = ordersQ.data ?? []
        let pending = all.filter(\.isOpen)
        let history = all.filter { !$0.isOpen }
        let marketSymbols = Array(Set(pending.filter { $0.type == .market && $0.option == nil }.map(\.symbol)))
        let quotesQ = data.quotes(marketSymbols)
        let lastPrice = Dictionary((quotesQ?.data ?? []).map { ($0.symbol.uppercased(), $0.price.value) }, uniquingKeysWith: { a, _ in a })

        List {
            Section {
                TipCard(screen: .orders)
                    .padding(.horizontal, 16)
                    .padding(.top, 16)
                    .padding(.bottom, 4)
                    .plainRow()
                if ordersQ.isLoading {
                    ListRowSkeleton(count: 5).plainRow()
                } else if tab == .pending {
                    if pending.isEmpty {
                        EmptyOrders(title: t("orders.emptyPending"), desc: t("orders.emptyPendingDesc")).plainRow()
                    } else {
                        ForEach(pending) { order in
                            pendingRow(order, lastPrice: lastPrice)
                        }
                    }
                } else if history.isEmpty {
                    EmptyOrders(title: t("orders.emptyHistory"), desc: t("orders.emptyHistoryDesc")).plainRow()
                } else {
                    ForEach(history) { order in
                        HistoryRow(order: order).orderRow()
                    }
                }
            } header: {
                Picker("", selection: $tab) {
                    Text(t("orders.pending") + (pending.isEmpty ? "" : " · \(pending.count)")).tag(Tab.pending)
                    Text(t("orders.history")).tag(Tab.history)
                }
                .pickerStyle(.segmented)
                .padding(.horizontal, 16)
                .padding(.top, 4)
                .padding(.bottom, 12)
                .background(Palette.bg)
                .textCase(nil)
                .listRowInsets(EdgeInsets())
            }
        }
        .listStyle(.plain)
        .scrollContentBackground(.hidden)
        .background(Palette.bg)
        .environment(\.defaultMinListRowHeight, 0)
        .refreshable { await ordersQ.refetch() }
        .navigationTitle(t("orders.title"))
        .observe(ordersQ)
        .observe(quotesQ, every: .seconds(15))
    }

    private func pendingRow(_ order: OrderView, lastPrice: [String: Decimal]) -> some View {
        let busy = cancelling.contains(order.id)
        return HStack(alignment: .top, spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                OrderTitle(order: order)
                Text(OrdersScreen.meta(order)).textStyle(.caption, color: Palette.muted, tabular: true)
                Text(DateFmt.shortDateTime(order.createdAt)).textStyle(.caption, color: Palette.muted, tabular: true)
            }
            .opacity(busy ? 0.5 : 1)
            Spacer(minLength: 0)
            VStack(alignment: .trailing) {
                Text(pendingAmount(order, lastPrice: lastPrice))
                    .textStyle(.bodyMedium, tabular: true)
                    .opacity(busy ? 0.5 : 1)
                Spacer(minLength: 0)
                if busy {
                    HStack(spacing: 6) {
                        ProgressView().controlSize(.small)
                        Text(t("orders.cancelling")).textStyle(.bodyMedium, color: Palette.muted)
                    }
                } else {
                    Button(t("orders.cancel")) { cancel(order) }
                        .font(.system(size: 15, weight: .medium))
                        .foregroundStyle(Palette.brandText)
                        .buttonStyle(.borderless)
                }
            }
        }
        .orderRow()
        .swipeActions(edge: .trailing, allowsFullSwipe: true) {
            if !busy {
                Button(t("orders.cancel"), role: .destructive) { cancel(order) }
            }
        }
    }

    private func pendingAmount(_ order: OrderView, lastPrice: [String: Decimal]) -> String {
        let sym = Fmt.currencySymbol(order.currency)
        let m = Decimal(order.multiplier ?? 1)
        if order.type == .limit, let limit = order.limitPrice {
            return sym + Fmt.number(limit.value * order.quantity.value * m)
        }
        if order.option == nil, let price = lastPrice[order.symbol.uppercased()] {
            return "≈ " + sym + Fmt.number(price * order.quantity.value)
        }
        return t("orders.marketPrice")
    }

    private func cancel(_ order: OrderView) {
        guard !cancelling.contains(order.id) else { return }
        cancelling.insert(order.id)
        Task {
            do {
                try await data.cancelOrder(order.id)
                ToastCenter.shared.show(t("orders.cancelled", ["symbol": OrdersScreen.title(order)]))
            } catch {
                ToastCenter.shared.show(t("orders.cancelFailed"))
                cancelling.remove(order.id)
            }
        }
    }

    static func title(_ order: OrderView) -> String {
        order.option.map(OptionFmt.title) ?? order.symbol
    }

    static func meta(_ order: OrderView) -> String {
        let sym = Fmt.currencySymbol(order.currency)
        let type = t(order.type == .limit ? "orders.typeLimit" : "orders.typeMarket")
        let price = order.type == .limit ? order.limitPrice.map { " @ \(sym)\(Fmt.number($0.value))" } ?? "" : ""
        return t(order.option != nil ? "orders.optionMeta" : "orders.meta", ["type": type, "qty": Fmt.number(order.quantity.value, 0), "price": price], count: order.quantity.value.int)
    }
}

private struct OrderTitle: View {
    let order: OrderView

    var body: some View {
        HStack(spacing: 8) {
            Text(OrdersScreen.title(order))
                .textStyle(.bodyMedium, tabular: true)
                .fontWeight(.semibold)
                .lineLimit(1)
            Text(t(order.side == .buy ? "orders.sideBUY" : "orders.sideSELL"))
                .font(.system(size: 11, weight: .semibold))
                .tracking(0.4)
                .foregroundStyle(Palette.muted)
                .padding(.horizontal, 6)
                .padding(.vertical, 2)
                .background(Palette.surface, in: .rect(cornerRadius: 6))
        }
    }
}

private struct HistoryRow: View {
    let order: OrderView

    var body: some View {
        let done = order.status == .filled
        let sym = Fmt.currencySymbol(order.currency)
        HStack(alignment: .top, spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                OrderTitle(order: order)
                Text(OrdersScreen.meta(order)).textStyle(.caption, color: Palette.muted, tabular: true)
                HStack(spacing: 6) {
                    Circle().fill(done ? Palette.brand : Palette.muted).frame(width: 6, height: 6)
                    Text(statusLabel).textStyle(.caption, color: done ? Palette.text : Palette.muted).fontWeight(.medium)
                    Text("· " + DateFmt.shortDateTime(order.filledAt ?? order.cancelledAt ?? order.createdAt))
                        .textStyle(.caption, color: Palette.muted, tabular: true)
                }
            }
            Spacer(minLength: 0)
            VStack(alignment: .trailing, spacing: 4) {
                Text(done ? order.filledPrice.map { sym + Fmt.number($0.value * (order.filledQuantity ?? order.quantity).value * Decimal(order.multiplier ?? 1)) } ?? "—" : "—")
                    .textStyle(.bodyMedium, color: done ? Palette.text : Palette.muted, tabular: true)
                if let pnl = order.realizedPnl?.value {
                    let dir = Fmt.direction(pnl, decimals: 2)
                    Text(Fmt.sign(dir) + sym + Fmt.number(pnl))
                        .textStyle(.caption, color: Palette.trend(dir), tabular: true)
                        .fontWeight(.medium)
                }
            }
        }
    }

    private var statusLabel: String {
        let key = "orders.status\(order.status.rawValue)"
        let value = t(key)
        return value == key ? order.status.rawValue : value
    }
}

private struct EmptyOrders: View {
    let title: String
    let desc: String

    var body: some View {
        VStack(spacing: 8) {
            Illustration(name: "empty-orders", width: 140).padding(.bottom, 8)
            Text(title).textStyle(.emphasis)
            Text(desc).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 48)
        .padding(.horizontal, 24)
    }
}

private extension View {
    func orderRow() -> some View {
        listRowInsets(EdgeInsets(top: 12, leading: 16, bottom: 12, trailing: 16))
            .listRowBackground(Palette.bg)
            .listRowSeparatorTint(Palette.border)
            .alignmentGuide(.listRowSeparatorLeading) { _ in 0 }
    }
}
