import SwiftUI

struct DiscoverScreen: View {
    static let popular = ["AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "TSLA", "AMD"]

    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @Environment(TaskGuide.self) private var guide
    @State private var query = ""
    @State private var searching = false
    @State private var debounced = ""
    @State private var recent: [InstrumentView] = []

    var body: some View {
        List {
            if searching || !query.trimmingCharacters(in: .whitespaces).isEmpty {
                SearchResults(query: debounced, recent: $recent, open: open)
            } else {
                popular
            }
        }
        .listStyle(.plain)
        .scrollContentBackground(.hidden)
        .background(Palette.bg)
        .environment(\.defaultMinListRowHeight, 0)
        .navigationTitle(t("discover.title"))
        .searchable(text: $query, isPresented: $searching, placement: .navigationBarDrawer(displayMode: .always), prompt: t("discover.search"))
        .textInputAutocapitalization(.characters)
        .autocorrectionDisabled()
        .task(id: query) {
            try? await Task.sleep(for: .milliseconds(250))
            if !Task.isCancelled { debounced = query.trimmingCharacters(in: .whitespaces) }
        }
    }

    private func open(_ item: InstrumentView) {
        recent = Array(([item] + recent.filter { $0.id != item.id }).prefix(8))
        router.openInstrument(id: item.id, symbol: item.symbol)
    }

    @ViewBuilder
    private var popular: some View {
        let lookup = data.lookup(DiscoverScreen.popular)
        let quotes = data.quotes(DiscoverScreen.popular)
        let list = lookup?.data ?? []
        let ordered = DiscoverScreen.popular.compactMap { symbol in list.first { $0.symbol == symbol } }
        let quoteMap = Dictionary((quotes?.data ?? []).map { ($0.symbol.uppercased(), $0.price.value) }, uniquingKeysWith: { a, _ in a })
        let watched = Set((data.watchlist.data ?? []).map(\.id))
        let held = Set((data.positions.data ?? []).filter { $0.quantity.value > 0 }.map(\.instrumentId))
        let pulseId = guide.active.flatMap { g in
            g.step == .pickStock && !g.startsFromHoldings
                ? ordered.first { g.type == "WATCH_ADD" ? !watched.contains($0.id) : g.type == "DIVERSIFY" ? !held.contains($0.id) : true }?.id
                : nil
        }

        TipCard(screen: .discover)
            .padding(.horizontal, 16)
            .padding(.top, 16)
            .plainRow()

        Text(t("discover.popular"))
            .textStyle(.emphasis)
            .padding(.horizontal, 16)
            .padding(.top, 12)
            .padding(.bottom, 8)
            .plainRow()
            .observe(lookup, data.watchlist, data.positions)
            .observe(quotes, every: .seconds(15))
            .liveSymbols(ordered.map(\.symbol))

        if lookup?.isLoading ?? true {
            ListRowSkeleton(count: 8).plainRow()
        } else {
            ForEach(ordered) { item in
                let isWatched = watched.contains(item.id)
                InstrumentRow(item: item, starred: isWatched) {
                    LivePriceText(symbol: item.symbol, currency: item.currency, fallback: quoteMap[item.symbol.uppercased()])
                }
                .contentShape(Rectangle())
                .guideTarget(.pickStock, when: item.id == pulseId, shape: .rounded(12), outset: CGSize(width: 10, height: 12))
                .onTapGesture { router.openInstrument(id: item.id, symbol: item.symbol) }
                .swipeActions(edge: .trailing, allowsFullSwipe: true) {
                    Button(isWatched ? t("watchlist.remove") : t("watchlist.add")) { toggle(item, watched: isWatched) }
                        .tint(isWatched ? Palette.down : Palette.brand)
                }
                .separatedRow()
            }
        }
    }

    private func toggle(_ item: InstrumentView, watched: Bool) {
        UINotificationFeedbackGenerator().notificationOccurred(.success)
        Task {
            do {
                if watched { try await data.removeWatch(item.id) } else { try await data.addWatch(item) }
            } catch {
                ToastCenter.shared.show(t(watched ? "watchlist.removeFailed" : "watchlist.addFailed"))
            }
        }
    }
}

private struct SearchResults: View {
    let query: String
    @Binding var recent: [InstrumentView]
    let open: (InstrumentView) -> Void
    @Environment(AppData.self) private var data

    var body: some View {
        let search = data.search(query)
        let results = search?.data ?? []
        Group {
            if query.isEmpty {
                if recent.isEmpty {
                    EmptyState(art: "empty-search", title: t("search.emptyTitle"), desc: t("search.emptyDesc")).plainRow()
                } else {
                    HStack {
                        Text(t("search.recent")).textStyle(.bodyMedium).fontWeight(.semibold)
                        Spacer()
                        Button(t("search.clear")) { recent = [] }
                            .font(.system(size: 15, weight: .medium))
                            .foregroundStyle(Palette.brandText)
                            .buttonStyle(.borderless)
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 8)
                    .plainRow()
                    rows(recent)
                }
            } else if search?.isLoading ?? false {
                ListRowSkeleton(count: 6).plainRow()
            } else if results.isEmpty {
                EmptyState(art: "empty-search", title: t("search.noResults", ["q": query]), desc: t("search.noResultsDesc")).plainRow()
            } else {
                rows(results)
            }
        }
        .observe(search)
    }

    private func rows(_ items: [InstrumentView]) -> some View {
        ForEach(items) { item in
            InstrumentRow(item: item, starred: false) {
                Text(item.exchange).textStyle(.caption, color: Palette.muted)
            }
            .contentShape(Rectangle())
            .onTapGesture { open(item) }
            .separatedRow(vertical: 10)
        }
    }
}

struct InstrumentRow<Trailing: View>: View {
    let item: InstrumentView
    var starred = false
    var logoSize: CGFloat = 36
    @ViewBuilder let trailing: () -> Trailing

    var body: some View {
        HStack(spacing: 12) {
            StockLogo(symbol: item.symbol, size: logoSize)
            VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: 4) {
                    Text(item.symbol).textStyle(.bodyMedium).fontWeight(.semibold)
                    if starred {
                        Image(systemName: "star.fill").font(.system(size: 11)).foregroundStyle(Palette.brand)
                    }
                }
                Text(item.name).textStyle(.caption, color: Palette.muted).lineLimit(1)
            }
            Spacer(minLength: 0)
            trailing()
        }
    }
}

struct LivePriceText: View {
    let symbol: String
    let currency: String
    let fallback: Decimal?
    @Environment(AppData.self) private var data

    var body: some View {
        let price = data.live.box(symbol).price?.price ?? fallback
        Text(price.map { Fmt.currencySymbol(currency) + Fmt.number($0) } ?? "—")
            .textStyle(.bodyMedium, tabular: true)
            .contentTransition(.numericText())
            .animation(.default, value: price)
    }
}

extension View {
    func separatedRow(vertical: CGFloat = 12) -> some View {
        listRowInsets(EdgeInsets(top: vertical, leading: 16, bottom: vertical, trailing: 16))
            .listRowBackground(Palette.bg)
            .listRowSeparatorTint(Palette.border)
            .alignmentGuide(.listRowSeparatorLeading) { _ in 0 }
    }
}
