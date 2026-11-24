import SwiftUI

enum LeaderboardArt {
    static let trophy = """
    <svg viewBox="0 0 96 96">\
    <path d="M14 22l1.6 3.4L19 27l-3.4 1.6L14 32l-1.6-3.4L9 27l3.4-1.6L14 22z" fill="#FFFFFF" opacity="0.7"/>\
    <path d="M82 10l1.2 2.8L86 14l-2.8 1.2L82 18l-1.2-2.8L78 14l2.8-1.2L82 10z" fill="#FFFFFF" opacity="0.8"/>\
    <circle cx="80" cy="44" r="2.5" fill="#FFE08A"/>\
    <circle cx="18" cy="52" r="2" fill="#FFFFFF" opacity="0.6"/>\
    <path d="M30 28h-8c-3 0-4.6 2.8-3.8 5.8C20 41 25 47 32 48" fill="none" stroke="#F5C542" stroke-width="6" stroke-linecap="round"/>\
    <path d="M66 28h8c3 0 4.6 2.8 3.8 5.8C76 41 71 47 64 48" fill="none" stroke="#F5C542" stroke-width="6" stroke-linecap="round"/>\
    <path d="M28 18h40v22c0 12-9 21-20 21s-20-9-20-21V18z" fill="#F5C542"/>\
    <path d="M34 22h6v18c0 6 1.8 10.4 5 13.6C38.8 52 34 46.6 34 40V22z" fill="#FFE08A"/>\
    <path d="M48 28l2.6 5.4 5.9.8-4.3 4.1 1 5.9L48 41.4l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L48 28z" fill="#FFFFFF"/>\
    <rect x="43" y="60" width="10" height="10" fill="#E0A82E"/>\
    <rect x="34" y="69" width="28" height="8" rx="3" fill="#F5C542"/>\
    <rect x="28" y="77" width="40" height="9" rx="3.5" fill="#0B6E60"/>\
    </svg>
    """
}

struct Trophy: View {
    var size: CGFloat = 88

    var body: some View {
        SVGImage(xml: LeaderboardArt.trophy).frame(width: size, height: size)
    }
}

let rankSlot: CGFloat = 32

struct MeChip: View {
    var body: some View {
        Text(t("leaderboard.you"))
            .font(.system(size: 11, weight: .semibold))
            .foregroundStyle(Palette.brandText)
            .padding(.horizontal, 6)
            .frame(height: 20)
            .overlay(RoundedRectangle(cornerRadius: 6).strokeBorder(Palette.brand))
    }
}

struct RankBadge: View {
    let rank: Int

    var body: some View {
        if rank == 1 {
            Image(systemName: "trophy.fill")
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(Palette.medal1Text)
                .frame(width: rankSlot, height: rankSlot)
                .background(Palette.medal1, in: Circle())
        } else if rank <= 3 {
            Text("\(rank)")
                .font(.system(size: 15, weight: .bold))
                .monospacedDigit()
                .foregroundStyle(rank == 2 ? Palette.medal2Text : Palette.medal3Text)
                .frame(width: rankSlot, height: rankSlot)
                .background(rank == 2 ? Palette.medal2 : Palette.medal3, in: Circle())
        } else {
            Text("\(rank)")
                .font(.system(size: rank >= 1000 ? 15 : 17, weight: .bold))
                .monospacedDigit()
                .lineLimit(1)
                .foregroundStyle(Palette.brandText)
                .frame(minWidth: rankSlot)
        }
    }
}

struct ReturnPill: View {
    let value: String

    var body: some View {
        let n = Decimal(string: value, locale: Locale(identifier: "en_US_POSIX")) ?? 0
        let dir = Fmt.direction(n, decimals: LeaderboardFmt.returnDecimals(n < 0 ? -n : n))
        Text(LeaderboardFmt.returnPct(value))
            .font(.system(size: 15, weight: .semibold))
            .monospacedDigit()
            .foregroundStyle(Palette.trend(dir))
            .padding(.horizontal, 10)
            .frame(height: 30)
            .background(dir == .up ? Palette.upSubtle : dir == .down ? Palette.downSubtle : Palette.surface, in: .rect(cornerRadius: 8))
    }
}

struct RankingRow: View {
    let rank: Int
    let name: String
    let avatar: String?
    let returnPct: String
    let me: Bool

    var body: some View {
        HStack(spacing: 12) {
            RankBadge(rank: rank)
            Avatar(avatar: avatar, initials: Avatar.initials(of: name), size: 32)
            HStack(spacing: 8) {
                Text(name)
                    .font(.system(size: 16, weight: me || rank == 1 ? .semibold : .medium))
                    .foregroundStyle(Palette.text)
                    .lineLimit(1)
                if me { MeChip() }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            ReturnPill(value: returnPct)
        }
        .padding(.vertical, 10)
        .padding(.horizontal, 16)
        .frame(minHeight: 60)
        .background(me ? Palette.brandSubtle : rank == 1 ? Palette.medal1Row : .clear)
    }
}

struct RefreshCountdown: View {
    let updatedAt: Date?

    @Environment(AppData.self) private var data
    @State private var doneUntil: Date?
    @State private var seen: Date?

    var body: some View {
        TimelineView(.periodic(from: .now, by: 1)) { context in
            content(now: context.date)
        }
        .observe(data.marketStatus)
        .onChange(of: updatedAt, initial: true) { _, value in
            if let value, let seen, value != seen { doneUntil = Date().addingTimeInterval(1.5) }
            seen = value
        }
    }

    @ViewBuilder
    private func content(now: Date) -> some View {
        if let market = data.marketStatus.data {
            HStack(spacing: 6) {
                if !market.open {
                    Image(systemName: "moon.fill").font(.system(size: 11)).foregroundStyle(Palette.muted)
                    Text(t("leaderboard.refreshClosed")).textStyle(.caption, color: Palette.muted)
                } else if let doneUntil, now < doneUntil {
                    Image(systemName: "checkmark.circle.fill").font(.system(size: 14)).foregroundStyle(Palette.brand)
                    Text(t("leaderboard.refreshed")).textStyle(.caption, color: Palette.brandText).fontWeight(.medium)
                } else {
                    let second = Calendar.current.component(.second, from: now)
                    let remaining = (60 - second) % 60
                    ZStack {
                        Circle().stroke(Palette.border, lineWidth: 2)
                        Circle().trim(from: 0, to: CGFloat(remaining) / 60)
                            .stroke(Palette.brand, style: StrokeStyle(lineWidth: 2, lineCap: .round))
                            .rotationEffect(.degrees(-90))
                    }
                    .frame(width: 11, height: 11)
                    (Text(t("leaderboard.refreshIn") + " ").foregroundStyle(Palette.muted)
                        + Text(String(format: "0:%02d", remaining)).foregroundStyle(Palette.text).fontWeight(.medium))
                        .font(.system(size: 13))
                        .monospacedDigit()
                }
            }
            .frame(height: 24)
        }
    }
}

struct WeekResultCard: View {
    let userId: String

    @Environment(AppData.self) private var data
    @State private var dismissed: String?

    private static let showFor: TimeInterval = 7 * 86_400

    private static func seenKey(_ userId: String, _ key: String) -> String {
        "leaderboard_result_seen:\(userId):\(key)"
    }

    var body: some View {
        let latest = (data.notifications.data ?? []).first { $0.kind == "leaderboard" && $0.leaderboard != nil }
        let result = latest.flatMap { Date().timeIntervalSince($0.createdAt) < Self.showFor ? $0.leaderboard : nil }
        Group {
            if let result, dismissed != result.key, !UserDefaults.standard.bool(forKey: Self.seenKey(userId, result.key)) {
                let podium = result.rank <= 3
                let n = Decimal(string: result.returnPct, locale: Locale(identifier: "en_US_POSIX")) ?? 0
                HStack(spacing: 12) {
                    Illustration(name: podium ? "week-podium" : "week-rising", width: 72)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(t("leaderboard.resultTitle", ["rank": result.rank])).font(.system(size: 15, weight: .bold)).foregroundStyle(Palette.text)
                        (Text(t(podium ? "leaderboard.resultPodium" : "leaderboard.resultRising") + " ").foregroundStyle(Palette.muted)
                            + Text(LeaderboardFmt.returnPct(result.returnPct)).fontWeight(.semibold).foregroundStyle(Palette.trend(Fmt.direction(n, decimals: 2))))
                            .font(.system(size: 13))
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    Button {
                        UserDefaults.standard.set(true, forKey: Self.seenKey(userId, result.key))
                        withAnimation { dismissed = result.key }
                    } label: {
                        Image(systemName: "xmark").font(.system(size: 13, weight: .semibold)).foregroundStyle(Palette.muted).frame(width: 28, height: 28)
                    }
                    .buttonStyle(.plain)
                    .frame(maxHeight: .infinity, alignment: .top)
                    .accessibilityLabel(t("leaderboard.resultClose"))
                }
                .padding(.vertical, 12)
                .padding(.leading, 8)
                .padding(.trailing, 12)
                .background(podium ? Palette.medal1Row : Palette.brandSubtle, in: .rect(cornerRadius: 16))
                .padding(.horizontal, 16)
                .padding(.top, 16)
            }
        }
        .observe(data.notifications)
    }
}

struct LeaderboardHomeCard: View {
    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router

    var body: some View {
        Group {
            if let summary = data.leaderboardSummary.data {
                card(summary)
                    .padding(.horizontal, 16)
                    .padding(.bottom, 8)
            }
        }
        .observe(data.leaderboardSummary)
    }

    private func trophy(_ rank: Int) -> String {
        (1...3).contains(rank) ? "home-leaderboard-\(rank)" : "home-leaderboard"
    }

    @ViewBuilder
    private func card(_ s: LeaderboardSummary) -> some View {
        if s.guest {
            row(art: "first-trade", action: { router.push(.createAccount) }) {
                Text(t("guest.homeCard")).textStyle(.bodyMedium)
            }
        } else if !s.eligible {
            Button { router.push(.leaderboard) } label: {
                VStack(alignment: .leading, spacing: 12) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(t("leaderboard.weekly")).textStyle(.caption, color: Palette.muted)
                        Text(t("leaderboard.joinTitle")).textStyle(.bodyMedium).multilineTextAlignment(.leading)
                    }
                    Button { router.reset(to: .discover) } label: {
                        Text(t("leaderboard.goDiscover"))
                            .font(.system(size: 15, weight: .semibold))
                            .foregroundStyle(Palette.brandText)
                            .frame(maxWidth: .infinity)
                            .frame(height: 44)
                            .background(Palette.bg, in: .rect(cornerRadius: 12))
                            .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(Palette.border))
                    }
                    .buttonStyle(.plain)
                }
                .padding(16)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Palette.surface, in: .rect(cornerRadius: 16))
            }
            .buttonStyle(.plain)
        } else if !s.visible {
            row(art: "leaderboard-hidden", chevron: false, action: { router.push(.leaderboard) }) {
                Text(t("leaderboard.homeHidden")).textStyle(.bodyMedium)
            } trailing: {
                Button(t("leaderboard.settingsLink")) { router.push(.settings) }
                    .font(.system(size: 15, weight: .medium))
                    .foregroundStyle(Palette.brandText)
                    .buttonStyle(.plain)
            }
        } else {
            row(art: s.me.map { trophy($0.rank) }, artWidth: 44, action: { router.push(.leaderboard) }) {
                if let me = s.me {
                    let n = Decimal(string: me.returnPct, locale: Locale(identifier: "en_US_POSIX")) ?? 0
                    HStack(alignment: .firstTextBaseline, spacing: 10) {
                        Text("\(me.rank).").font(.system(size: 28, weight: .semibold)).tracking(-0.56).monospacedDigit().foregroundStyle(Palette.text)
                        Text(LeaderboardFmt.returnPct(me.returnPct)).font(.system(size: 15, weight: .semibold)).monospacedDigit()
                            .foregroundStyle(Palette.trend(Fmt.direction(n, decimals: 2)))
                        Text(LeaderboardFmt.profit(me.profit)).textStyle(.caption, color: Palette.muted, tabular: true)
                    }
                    Text(t("leaderboard.outOf", ["n": LeaderboardFmt.count(s.total)])).textStyle(.caption, color: Palette.muted, tabular: true)
                } else {
                    Text(t("leaderboard.computingTitle")).textStyle(.bodyMedium)
                }
            }
        }
    }

    private func row<Content: View>(art: String?, artWidth: CGFloat = 48, chevron: Bool = true, action: @escaping () -> Void, @ViewBuilder content: () -> Content) -> some View {
        row(art: art, artWidth: artWidth, chevron: chevron, action: action, content: content) { EmptyView() }
    }

    private func row<Content: View, Trailing: View>(art: String?, artWidth: CGFloat = 48, chevron: Bool = true, action: @escaping () -> Void, @ViewBuilder content: () -> Content, @ViewBuilder trailing: () -> Trailing) -> some View {
        Button(action: action) {
            HStack(spacing: 12) {
                if let art { Illustration(name: art, width: artWidth) }
                VStack(alignment: .leading, spacing: 4) {
                    Text(t("leaderboard.weekly")).textStyle(.caption, color: Palette.muted)
                    content()
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                trailing()
                if chevron {
                    Image(systemName: "chevron.right").font(.system(size: 14, weight: .semibold)).foregroundStyle(Palette.muted)
                }
            }
            .padding(16)
            .frame(minHeight: 44)
            .background(Palette.surface, in: .rect(cornerRadius: 16))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}
