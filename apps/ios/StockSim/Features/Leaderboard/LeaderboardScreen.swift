import SwiftUI

struct LeaderboardScreen: View {
    @Environment(AppData.self) private var data
    @Environment(AuthStore.self) private var auth
    @Environment(Router.self) private var router
    @State private var period: LeaderboardPeriod = .week
    @State private var sheetOpen = false

    private static func promptKey(_ userId: String) -> String { "leaderboard_nickname_prompt:\(userId)" }

    var body: some View {
        let board = data.leaderboard(period)
        let view = board.data
        let rows = view?.started == true ? view?.rows ?? [] : []
        let userId = auth.session?.user.id.uuidString

        ScrollView {
            LazyVStack(alignment: .leading, spacing: 0) {
                Picker("", selection: $period) {
                    Text(t("leaderboard.week")).tag(LeaderboardPeriod.week)
                    Text(t("leaderboard.month")).tag(LeaderboardPeriod.month)
                    Text(t("leaderboard.year")).tag(LeaderboardPeriod.year)
                }
                .pickerStyle(.segmented)
                .padding(.horizontal, 16)
                .padding(.top, 12)

                if period == .week, let userId { WeekResultCard(userId: userId) }
                LeaderboardHero(period: period, view: view)
                LeaderboardStatus(view: view, updatedAt: view?.updatedAt)

                if board.isLoading {
                    skeleton
                } else if let view, view.started, !rows.isEmpty {
                    Text(listTitle(view)).textStyle(.section).padding(.horizontal, 16).padding(.top, 28).padding(.bottom, 12)
                    VStack(spacing: 0) {
                        ForEach(Array(rows.enumerated()), id: \.offset) { index, row in
                            if index > 0 { Hairline() }
                            RankingRow(rank: row.rank, name: row.name, avatar: row.avatar, returnPct: row.returnPct, me: row.me)
                        }
                    }
                    .clipShape(.rect(cornerRadius: 16))
                    .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(Palette.border))
                    .padding(.horizontal, 16)
                }
                if let view, !view.rows.isEmpty {
                    Text(t("leaderboard.disclaimer")).textStyle(.caption, color: Palette.muted).padding(.horizontal, 16).padding(.top, 16)
                }
            }
            .padding(.bottom, 32)
        }
        .background(Palette.bg)
        .navigationTitle(t("leaderboard.title"))
        .navigationBarTitleDisplayMode(.inline)
        .refreshable { await board.refetch() }
        .observe(board, every: .seconds(300))
        .observe(data.profile)
        .onAppear {
            guard let userId, let profile = data.profile.data, profile.nickname == nil, !profile.guest,
                  !UserDefaults.standard.bool(forKey: Self.promptKey(userId)) else { return }
            sheetOpen = true
        }
        .sheet(isPresented: $sheetOpen, onDismiss: {
            if let userId { UserDefaults.standard.set(true, forKey: Self.promptKey(userId)) }
        }) {
            NicknameSheet()
        }
    }

    private func listTitle(_ view: LeaderboardView) -> String {
        LeaderboardStatus.listTitle(view)
    }

    private var skeleton: some View {
        VStack(spacing: 0) {
            ForEach(Array([120, 88, 140, 96, 112, 80].enumerated()), id: \.offset) { index, width in
                if index > 0 { Hairline() }
                HStack(spacing: 12) {
                    Skeleton(width: rankSlot, height: rankSlot, radius: rankSlot / 2)
                    Skeleton(width: CGFloat(width), height: 12)
                    Spacer()
                    Skeleton(width: 72, height: 28, radius: 8)
                }
                .padding(.horizontal, 16)
                .frame(height: 60)
            }
        }
        .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(Palette.border))
        .padding(.horizontal, 16)
        .padding(.top, 28)
    }
}

private struct LeaderboardHero: View {
    let period: LeaderboardPeriod
    let view: LeaderboardView?

    var body: some View {
        let title = view.map { $0.ended ? LeaderboardStatus.listTitle($0) : nil } ?? nil
        let countdown: (label: String, at: Date)? = view.map { v in
            !v.started ? (t("leaderboard.statStartsIn"), v.startsAt) : v.ended ? (t("leaderboard.statNext"), v.nextStartsAt) : (t("leaderboard.statEndsIn"), v.endsAt)
        }
        VStack(spacing: 0) {
            HStack(spacing: 8) {
                Text(title ?? t(period == .week ? "leaderboard.heroWeek" : period == .month ? "leaderboard.heroMonth" : "leaderboard.heroYear"))
                    .font(.system(size: 26, weight: .heavy))
                    .tracking(-0.3)
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity, alignment: .leading)
                Trophy(size: 92)
            }
            .padding(.horizontal, 20)
            .padding(.top, 20)
            .padding(.bottom, 56)
            .background(Palette.hero, in: .rect(cornerRadius: 20))

            TimelineView(.everyMinute) { context in
                HStack(spacing: 0) {
                    stat(t("leaderboard.statPlayers"), icon: "person.3.fill", value: view.map { LeaderboardFmt.count($0.total) })
                    Rectangle().fill(Palette.border).frame(width: 1)
                    stat(countdown?.label ?? t("leaderboard.statEndsIn"), icon: "clock", value: countdown.map { LeaderboardFmt.duration($0.at.timeIntervalSince(context.date)) })
                }
                .fixedSize(horizontal: false, vertical: true)
            }
            .padding(.vertical, 16)
            .background(Palette.raised, in: .rect(cornerRadius: 16))
            .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(Palette.border, lineWidth: 0.5))
            .shadow(color: .black.opacity(0.08), radius: 12, y: 4)
            .padding(.horizontal, 16)
            .padding(.top, -36)
        }
        .padding(.horizontal, 16)
        .padding(.top, 16)
    }

    private func stat(_ label: String, icon: String, value: String?) -> some View {
        VStack(spacing: 8) {
            Text(label.uppercased()).font(.system(size: 11, weight: .medium)).tracking(1.2).foregroundStyle(Palette.muted).lineLimit(1)
            HStack(spacing: 8) {
                Image(systemName: icon).font(.system(size: 17)).foregroundStyle(Palette.brandText)
                if let value {
                    Text(value).font(.system(size: 20, weight: .bold)).monospacedDigit().foregroundStyle(Palette.text).lineLimit(1)
                } else {
                    Skeleton(width: 56, height: 18)
                }
            }
        }
        .padding(.horizontal, 8)
        .frame(maxWidth: .infinity)
    }
}

struct LeaderboardStatus: View {
    let view: LeaderboardView?
    let updatedAt: Date?

    @Environment(Router.self) private var router

    static func listTitle(_ view: LeaderboardView) -> String {
        guard view.ended else { return t("leaderboard.topPerformers") }
        return t(view.period == "WEEK" ? "leaderboard.weekWinners" : view.period == "MONTH" ? "leaderboard.monthWinners" : "leaderboard.yearWinners")
    }

    static func endedTitle(_ view: LeaderboardView) -> String {
        t(view.period == "WEEK" ? "leaderboard.weekEnded" : view.period == "MONTH" ? "leaderboard.monthEnded" : "leaderboard.yearEnded")
    }

    var body: some View {
        content
            .padding(20)
            .frame(maxWidth: .infinity, alignment: .leading)
            .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(Palette.border))
            .padding(.horizontal, 16)
            .padding(.top, 20)
    }

    @ViewBuilder
    private var content: some View {
        if let v = view {
            if v.guest {
                VStack(spacing: 16) {
                    message(art: "first-trade", title: t("guest.leaderboardTitle"), body: t("guest.leaderboardBody"))
                    PrimaryButton(title: t("guest.createAccount")) { router.push(.createAccount) }
                }
            } else if !v.started || (v.total == 0 && v.me == nil && !v.eligible && !v.ended) {
                message(art: "leaderboard-waiting", title: t("leaderboard.emptyTitle"), body: t("leaderboard.emptyBody"))
            } else if !v.eligible {
                VStack(alignment: .leading, spacing: 20) {
                    VStack(alignment: .leading, spacing: 14) {
                        ForEach(["leaderboard.rule1", "leaderboard.rule2", "leaderboard.rule3"], id: \.self) { key in
                            HStack(spacing: 14) {
                                Image(systemName: "checkmark")
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundStyle(Palette.up)
                                    .frame(width: 28, height: 28)
                                    .background(Palette.upSubtle, in: Circle())
                                Text(t(key)).font(.system(size: 16, weight: .medium)).foregroundStyle(Palette.text)
                            }
                        }
                    }
                    PrimaryButton(title: t("leaderboard.goDiscover")) { router.reset(to: .discover) }
                }
            } else if !v.visible {
                VStack(spacing: 16) {
                    message(art: "leaderboard-hidden", title: t("leaderboard.homeHidden"), body: t("leaderboard.hiddenBody"))
                    SecondaryButton { router.push(.settings) } label: {
                        Text(t("leaderboard.openSettings")).foregroundStyle(Palette.brandText)
                    }
                }
            } else if v.ended && v.me == nil {
                message(art: nil, title: Self.endedTitle(v), body: t("leaderboard.endedBody", ["when": LeaderboardFmt.when(v.nextStartsAt, withDate: v.period != "WEEK")]))
            } else if let me = v.me {
                let n = Decimal(string: me.returnPct, locale: Locale(identifier: "en_US_POSIX")) ?? 0
                VStack(alignment: .leading, spacing: 6) {
                    HStack {
                        Text(v.ended ? Self.endedTitle(v) : t("leaderboard.yourRank")).textStyle(.caption, color: Palette.muted)
                        Spacer()
                        if !v.ended { RefreshCountdown(updatedAt: updatedAt) }
                    }
                    .frame(minHeight: 24)
                    HStack(alignment: .firstTextBaseline, spacing: 12) {
                        HStack(alignment: .firstTextBaseline, spacing: 6) {
                            Text("\(me.rank).").font(.system(size: 32, weight: .semibold)).tracking(-0.64).monospacedDigit().foregroundStyle(Palette.text)
                            Text(t("leaderboard.rankWord")).textStyle(.body, color: Palette.muted)
                        }
                        Text(LeaderboardFmt.returnPct(me.returnPct)).textStyle(.emphasis, color: Palette.trend(Fmt.direction(n, decimals: 2)), tabular: true)
                        Text(LeaderboardFmt.profit(me.profit)).textStyle(.body, color: Palette.muted, tabular: true)
                    }
                }
            } else {
                message(art: "leaderboard-waiting", title: t("leaderboard.computingTitle"), body: t("leaderboard.computingBody"))
            }
        } else {
            VStack(alignment: .leading, spacing: 10) {
                Skeleton(width: 96, height: 12)
                Skeleton(width: 180, height: 28, radius: 8)
            }
        }
    }

    @ViewBuilder
    private func message(art: String?, title: String, body: String) -> some View {
        HStack(spacing: 14) {
            if let art { Illustration(name: art, width: 72) }
            VStack(alignment: .leading, spacing: 4) {
                Text(title).textStyle(.emphasis)
                Text(body).textStyle(.body, color: Palette.muted)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

struct NicknameForm: View {
    let withVisibility: Bool
    let onDone: () -> Void
    var onSkip: (() -> Void)?

    @Environment(AppData.self) private var data
    @State private var value = ""
    @State private var visible = true
    @State private var taken = false
    @State private var saving = false
    @State private var loaded = false

    private static let pattern = #"^[A-Za-z0-9_ÇĞİÖŞÜçğıöşüÂâÎîÛû]{3,20}$"#

    var body: some View {
        let profile = data.profile.data
        let valid = value.range(of: Self.pattern, options: .regularExpression) != nil
        let preview = value.isEmpty ? LeaderboardFmt.fallbackName(first: profile?.firstName, last: profile?.lastName, investor: t("common.investor")) : value

        VStack(alignment: .leading, spacing: 20) {
            VStack(alignment: .leading, spacing: 6) {
                Text(t("leaderboard.nickname")).textStyle(.caption, color: Palette.muted).fontWeight(.medium)
                TextField("yatirimci_ali", text: Binding(get: { value }, set: {
                    value = String($0.trimmingCharacters(in: .whitespaces).prefix(20))
                    taken = false
                }))
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .font(.system(size: 15))
                .padding(.horizontal, 14)
                .frame(height: 48)
                .background(Palette.surface, in: .rect(cornerRadius: 12))
                .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(taken ? Palette.down : Palette.border))
                Text(taken ? t("leaderboard.nicknameTaken") : t("leaderboard.nicknameRule"))
                    .textStyle(.caption, color: taken ? Palette.down : Palette.muted)
            }
            VStack(alignment: .leading, spacing: 6) {
                Text(t("leaderboard.preview")).textStyle(.caption, color: Palette.muted).fontWeight(.medium)
                RankingRow(rank: 12, name: preview, avatar: profile?.avatar, returnPct: "4.21", me: true)
                    .padding(.horizontal, -4)
                    .clipShape(.rect(cornerRadius: 12))
            }
            if withVisibility {
                Toggle(isOn: $visible) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(t("leaderboard.visible")).textStyle(.body)
                        Text(t("leaderboard.visibleHint")).textStyle(.caption, color: Palette.muted)
                    }
                }
                .tint(Palette.brand)
            }
            VStack(spacing: 4) {
                PrimaryButton(title: t("leaderboard.save"), loading: saving, disabled: !valid || taken) {
                    Task { await save() }
                }
                if let onSkip {
                    Button(t("leaderboard.skip"), action: onSkip)
                        .font(.system(size: 15, weight: .medium))
                        .foregroundStyle(Palette.brandText)
                        .frame(height: 44)
                }
            }
        }
        .observe(data.profile)
        .onChange(of: profile?.nickname, initial: true) {
            guard !loaded, let profile else { return }
            loaded = true
            value = profile.nickname ?? ""
            visible = profile.leaderboardVisible
        }
    }

    private func save() async {
        saving = true
        defer { saving = false }
        do {
            try await data.updateProfile(ProfilePatch(nickname: value, leaderboardVisible: withVisibility ? visible : nil))
            onDone()
        } catch let error as APIError where error.status == 409 {
            taken = true
        } catch {
            ToastCenter.shared.show(t("leaderboard.saveFailed"))
        }
    }
}

struct NicknameSheet: View {
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Text(t("leaderboard.sheetTitle")).textStyle(.section)
                NicknameForm(withVisibility: true, onDone: { dismiss() }, onSkip: { dismiss() })
            }
            .padding(16)
            .padding(.top, 8)
        }
        .scrollBounceBehavior(.basedOnSize)
        .presentationDetents([.large])
        .presentationDragIndicator(.visible)
        .background(Palette.bg)
    }
}

struct NicknameScreen: View {
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        ScrollView {
            NicknameForm(withVisibility: false, onDone: { dismiss() })
                .padding(16)
                .padding(.top, 8)
        }
        .scrollDismissesKeyboard(.interactively)
        .background(Palette.bg)
        .navigationTitle(t("leaderboard.nickname"))
        .navigationBarTitleDisplayMode(.inline)
    }
}
