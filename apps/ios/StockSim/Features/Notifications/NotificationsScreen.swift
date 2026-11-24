import SwiftUI

struct NotificationsScreen: View {
    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @State private var filter: Filter = .all

    enum Filter: String, CaseIterable {
        case all, orders, alerts

        var label: String {
            switch self {
            case .all: "notifications.filterAll"
            case .orders: "notifications.filterOrders"
            case .alerts: "notifications.filterAlerts"
            }
        }

        func matches(_ kind: String) -> Bool {
            switch self {
            case .all: true
            case .orders: kind == "order" || kind == "expired"
            case .alerts: kind == "alert" || kind == "info" || kind == "leaderboard"
            }
        }
    }

    private static let day: TimeInterval = 24 * 60 * 60

    var body: some View {
        let query = data.notifications
        let items = query.data ?? []
        let unread = items.filter { !$0.read }.count
        let groups = NotificationsScreen.group(items.filter { filter.matches($0.kind) })

        List {
            VStack(alignment: .leading, spacing: 20) {
                Text(unread > 0 ? t("notifications.unread", ["n": unread]) : t("notifications.allRead"))
                    .textStyle(.body, color: Palette.muted, tabular: true)
                Picker("", selection: $filter) {
                    ForEach(Filter.allCases, id: \.self) { Text(t($0.label)).tag($0) }
                }
                .pickerStyle(.segmented)
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 4)
            .plainRow()

            if query.isLoading {
                ListRowSkeleton(count: 5).plainRow()
            } else if groups.isEmpty {
                EmptyState(art: "empty-notifications", title: t("notifications.empty"), desc: t("notifications.emptyDesc")).plainRow()
            } else {
                ForEach(groups, id: \.title) { group in
                    Text(t(group.title))
                        .textStyle(.caption, color: Palette.muted)
                        .fontWeight(.medium)
                        .padding(.horizontal, 16)
                        .padding(.top, 20)
                        .padding(.bottom, 6)
                        .plainRow()
                    ForEach(group.items) { item in
                        NotificationRow(item: item)
                            .contentShape(Rectangle())
                            .onTapGesture {
                                if !item.read { Task { await data.markNotificationRead(item.id) } }
                                if item.kind == "leaderboard" { router.push(.leaderboard) }
                            }
                            .separatedRow()
                    }
                }
            }
        }
        .listStyle(.plain)
        .scrollContentBackground(.hidden)
        .background(Palette.bg)
        .environment(\.defaultMinListRowHeight, 0)
        .refreshable { await query.refetch() }
        .navigationTitle(t("notifications.title"))
        .navigationBarTitleDisplayMode(.large)
        .toolbar {
            if unread > 0 {
                ToolbarItem(placement: .topBarTrailing) {
                    Button(t("notifications.markAll")) { Task { await data.markAllNotificationsRead() } }
                }
            }
        }
        .observe(query)
    }

    static func group(_ items: [NotificationView]) -> [(title: String, items: [NotificationView])] {
        var order: [String] = []
        var map: [String: [NotificationView]] = [:]
        for item in items {
            let age = Date().timeIntervalSince(item.createdAt)
            let key = age < day ? "notifications.groupToday" : age < 7 * day ? "notifications.groupWeek" : "notifications.groupEarlier"
            if map[key] == nil { order.append(key) }
            map[key, default: []].append(item)
        }
        return order.map { ($0, map[$0] ?? []) }
    }

    static func badge(_ item: NotificationView) -> String {
        switch item.kind {
        case "order": "notif-filled"
        case "alert": "notif-rejected"
        case "expired": "notif-expired"
        case "info": item.priceDirection == "down" ? "notif-price-down" : "notif-price"
        case "leaderboard": "notif-leaderboard"
        default: "notif-price"
        }
    }
}

private struct NotificationRow: View {
    let item: NotificationView

    var body: some View {
        HStack(alignment: .top, spacing: 14) {
            Illustration(name: NotificationsScreen.badge(item), width: 40)
            VStack(alignment: .leading, spacing: 2) {
                Text(item.title).textStyle(.bodyMedium).fontWeight(item.read ? .medium : .semibold)
                Text(item.body).textStyle(.caption, color: Palette.muted, tabular: true)
            }
            Spacer(minLength: 0)
            VStack(alignment: .trailing, spacing: 8) {
                Text(Date().timeIntervalSince(item.createdAt) < 86_400 ? DateFmt.shortTime(item.createdAt) : DateFmt.shortDate(item.createdAt))
                    .textStyle(.caption, color: Palette.muted, tabular: true)
                Circle().fill(item.read ? Color.clear : Palette.brand).frame(width: 8, height: 8)
            }
            .padding(.top, 2)
        }
    }
}
