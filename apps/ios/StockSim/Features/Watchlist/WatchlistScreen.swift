import SwiftUI

struct WatchlistScreen: View {
    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @Environment(TaskGuide.self) private var guide

    var body: some View {
        let watchlist = data.watchlist
        let items = watchlist.data ?? []
        let quotes = data.quotes(items.map(\.symbol))
        let quoteMap = Dictionary((quotes?.data ?? []).map { ($0.symbol.uppercased(), $0.price.value) }, uniquingKeysWith: { a, _ in a })

        List {
            Text(t("common.shares", ["n": items.count], count: items.count))
                .textStyle(.body, color: Palette.muted, tabular: true)
                .padding(.horizontal, 16)
                .padding(.bottom, 12)
                .plainRow()
            if watchlist.isLoading {
                ListRowSkeleton(count: 5).plainRow()
            } else if items.isEmpty {
                EmptyState(art: "empty-watchlist", title: t("watchlist.empty"), desc: t("watchlist.emptyDesc")).plainRow()
            } else {
                let pulse = guide.active.map { !$0.startsFromHoldings && ["VIEW_DETAIL", "ORDER_FILLED", "ORDER_PLACED"].contains($0.type) } ?? false
                ForEach(items) { item in
                    InstrumentRow(item: item, logoSize: 40) {
                        LivePriceText(symbol: item.symbol, currency: item.currency, fallback: quoteMap[item.symbol.uppercased()])
                    }
                    .contentShape(Rectangle())
                    .guideTarget(.pickStock, when: pulse && item.id == items.first?.id, shape: .rounded(12), outset: CGSize(width: 10, height: 14))
                    .onTapGesture { router.openInstrument(id: item.id, symbol: item.symbol) }
                    .swipeActions(edge: .trailing, allowsFullSwipe: true) {
                        Button(t("watchlist.remove"), role: .destructive) { remove(item.id) }
                    }
                    .separatedRow(vertical: 14)
                }
            }
        }
        .listStyle(.plain)
        .scrollContentBackground(.hidden)
        .background(Palette.bg)
        .environment(\.defaultMinListRowHeight, 0)
        .navigationTitle(t("watchlist.title"))
        .navigationBarTitleDisplayMode(.large)
        .observe(watchlist)
        .observe(quotes, every: .seconds(15))
        .liveSymbols(items.map(\.symbol))
    }

    private func remove(_ id: String) {
        Task {
            do {
                try await data.removeWatch(id)
            } catch {
                ToastCenter.shared.show(t("watchlist.removeFailed"))
            }
        }
    }
}
