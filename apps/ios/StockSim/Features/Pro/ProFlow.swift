import SwiftUI

private let proMint = Color(light: "#00C4A7", dark: "#00C4A7")
private let proInk = Color(light: "#0D1421", dark: "#0D1421")

private let proPerks: [(art: String, key: String)] = [
    ("pro-perk-options", "options"),
    ("insight-ai", "ai"),
    ("pro-perk-alerts", "alerts"),
    ("pro-perk-lessons", "lessons"),
    ("pro-perk-reset", "reset"),
]

private struct ProHost: ViewModifier {
    @Environment(Router.self) private var router
    @State private var id = UUID()

    func body(content: Content) -> some View {
        content
            .onAppear {
                if !router.proHosts.contains(id) { router.proHosts.append(id) }
            }
            .onDisappear {
                router.proHosts.removeAll { $0 == id }
            }
            .sheet(item: Binding(
                get: { router.proHosts.last == id ? router.pro : nil },
                set: { if $0 == nil, router.proHosts.last == id { router.pro = nil } }
            )) { _ in
                ProFlowSheet()
            }
    }
}

extension View {
    func proHost() -> some View {
        modifier(ProHost())
    }
}

private struct ProFlowSheet: View {
    @Environment(Router.self) private var router
    @State private var compactHeight: CGFloat = 460

    var body: some View {
        let stage = router.pro
        let compact = stage.map { if case .lock = $0 { true } else { $0 == .account } } ?? false
        Group {
            switch stage {
            case let .lock(lock):
                ProLockView(lock: lock)
                    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { compactHeight = $0 }
                    .frame(maxHeight: .infinity, alignment: .top)
            case .account:
                ProAccountView()
                    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { compactHeight = $0 }
                    .frame(maxHeight: .infinity, alignment: .top)
            case .welcome:
                ProWelcomeView()
            case .paywall, nil:
                PaywallView()
            }
        }
        .presentationDetents(compact ? [.height(compactHeight)] : [.large])
        .presentationDragIndicator(compact ? .visible : .hidden)
        .interactiveDismissDisabled(stage == .welcome)
        .animation(.snappy, value: stage)
        .background(Palette.bg)
    }
}

private struct ProLockView: View {
    let lock: ProLock

    @Environment(Router.self) private var router

    private static let art = ["OPTIONS": "pro-locked-options", "AI": "insight-ai", "ALERTS": "pro-locked-alerts", "LESSONS": "pro-locked-lessons", "RESET": "pro-reset"]

    var body: some View {
        let copy = copy()
        VStack(spacing: 0) {
            Illustration(name: Self.art[lock.feature] ?? "pro-locked-lessons", width: 72)
            VStack(spacing: 8) {
                if let eyebrow = copy.eyebrow { Text(eyebrow).textStyle(.caption, color: Palette.muted).fontWeight(.medium) }
                Text(copy.title).textStyle(.section).multilineTextAlignment(.center)
                Text(copy.body).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
                if let note = copy.note { Text(note).textStyle(.caption, color: Palette.muted).multilineTextAlignment(.center) }
            }
            .padding(.top, 16)
            VStack(spacing: 4) {
                PrimaryButton(title: t("pro.explore")) { router.pro = .paywall }
                Button(t("pro.notNow")) { router.pro = nil }
                    .font(.system(size: 15, weight: .medium))
                    .foregroundStyle(Palette.brandText)
                    .frame(height: 44)
            }
            .padding(.top, 24)
        }
        .padding(.horizontal, 16)
        .padding(.top, 28)
        .padding(.bottom, 12)
        .fixedSize(horizontal: false, vertical: true)
    }

    private func copy() -> (eyebrow: String?, title: String, body: String, note: String?) {
        if lock.feature == "LESSONS", lock.optionLesson {
            return (t("pro.lock.optionLessonEyebrow"), t("pro.lock.optionLessonTitle"), t("pro.lock.optionLessonBody"), nil)
        }
        if lock.feature == "LESSONS", let level = lock.level {
            return (
                t("pro.lock.levelEyebrow", ["n": level.n, "count": level.lessons], count: level.lessons),
                t("pro.lock.levelTitle", ["title": level.title]),
                t("pro.lock.levelBody", ["title": level.title]),
                nil
            )
        }
        let key = lock.feature.lowercased()
        return (nil, t("pro.lock.\(key)Title"), t("pro.lock.\(key)Body"), lock.feature == "OPTIONS" ? t("pro.lock.optionsNote") : nil)
    }
}

private struct PaywallView: View {
    @Environment(Router.self) private var router
    @Environment(AppData.self) private var data
    @State private var plan: PlanId = .yearly
    @State private var plans: [PlanOffer] = []
    @State private var busy: String?
    @State private var failed = false
    @State private var legal: LegalTab?

    var body: some View {
        let save = Billing.savingsPct(plans)
        let yearly = plans.first { $0.id == .yearly }
        let monthly = plans.first { $0.id == .monthly }
        let selected = plans.first { $0.id == plan }
        let trial = selected?.trial ?? true
        let rows: [(id: PlanId, title: String, sub: String, price: String, per: String, tag: Bool)] = [
            (.yearly, t("pro.yearly"), t("pro.yearlySub", ["monthly": yearly?.monthlyPrice ?? t("pro.priceMonthly")]), yearly?.price ?? t("pro.priceYearly"), t("pro.perYear"), yearly == nil || save != nil),
            (.monthly, t("pro.monthly"), t("pro.monthlySub"), monthly?.price ?? t("pro.priceMonthly"), t("pro.perMonth"), false),
        ]
        let price = rows.first { $0.id == plan }?.price ?? ""

        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 8) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Stock Sim Pro").font(.system(size: 13, weight: .semibold)).foregroundStyle(proInk)
                        Text(t("pro.heroTitle")).font(.system(size: 22, weight: .semibold)).tracking(-0.2).foregroundStyle(proInk)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    Illustration(name: "pro-hero-plain", width: 80)
                }
                .padding(.vertical, 14)
                .padding(.leading, 20)
                .padding(.trailing, 12)
                .background(proMint, in: .rect(cornerRadius: 20))
                .padding(.horizontal, 16)

                VStack(spacing: 0) {
                    ForEach(proPerks, id: \.key) { perk in
                        HStack(spacing: 12) {
                            Illustration(name: perk.art, width: 36)
                            VStack(alignment: .leading, spacing: 1) {
                                Text(t("pro.perks.\(perk.key)Title")).textStyle(.body).fontWeight(.semibold)
                                Text(t("pro.perks.\(perk.key)Sub")).textStyle(.caption, color: Palette.muted)
                            }
                            .frame(maxWidth: .infinity, alignment: .leading)
                        }
                        .frame(minHeight: 46)
                        .padding(.vertical, 4)
                    }
                }
                .padding(.horizontal, 16)
                .padding(.top, 14)

                VStack(spacing: 8) {
                    ForEach(rows, id: \.id) { row in
                        let chosen = row.id == plan
                        Button { plan = row.id } label: {
                            HStack(spacing: 12) {
                                Circle()
                                    .strokeBorder(chosen ? Palette.brand : Palette.border, lineWidth: 2)
                                    .frame(width: 22, height: 22)
                                    .overlay { if chosen { Circle().fill(Palette.brand).frame(width: 10, height: 10) } }
                                VStack(alignment: .leading, spacing: 2) {
                                    HStack(spacing: 8) {
                                        Text(row.title).textStyle(.emphasis)
                                        if row.tag {
                                            Text(save.map { t("pro.saveValue", ["pct": $0]) } ?? t("pro.save"))
                                                .font(.system(size: 11, weight: .bold))
                                                .foregroundStyle(proInk)
                                                .padding(.horizontal, 6)
                                                .frame(height: 20)
                                                .background(proMint, in: .rect(cornerRadius: 6))
                                        }
                                    }
                                    Text(row.sub).textStyle(.caption, color: Palette.muted, tabular: true)
                                }
                                .frame(maxWidth: .infinity, alignment: .leading)
                                HStack(alignment: .firstTextBaseline, spacing: 1) {
                                    Text(row.price).textStyle(.emphasis, tabular: true)
                                    Text(row.per).textStyle(.caption, color: Palette.muted)
                                }
                            }
                            .padding(.vertical, 10)
                            .padding(.horizontal, 14)
                            .frame(minHeight: 64)
                            .background(chosen ? Palette.brandSubtle : .clear, in: .rect(cornerRadius: 14))
                            .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(chosen ? Palette.brand : Palette.border, lineWidth: 2))
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .disabled(busy != nil)
                        .opacity(busy != nil ? 0.4 : 1)
                        .accessibilityAddTraits(chosen ? [.isSelected] : [])
                    }
                }
                .padding(.horizontal, 16)
                .padding(.top, 16)
                .sensoryFeedback(.selection, trigger: plan)
            }
            .padding(.top, 52)
            .padding(.bottom, 24)
        }
        .overlay(alignment: .topTrailing) {
            Button { router.pro = nil } label: {
                Image(systemName: "xmark")
                    .font(.system(size: 13, weight: .bold))
                    .foregroundStyle(Palette.text)
                    .frame(width: 30, height: 30)
                    .background(Palette.surface, in: Circle())
                    .frame(width: 44, height: 44)
            }
            .buttonStyle(.plain)
            .padding(.top, 8)
            .padding(.trailing, 8)
            .accessibilityLabel(t("common.close"))
        }
        .safeAreaInset(edge: .bottom) {
            VStack(spacing: 10) {
                if failed {
                    HStack(spacing: 10) {
                        Image(systemName: "exclamationmark.circle.fill").foregroundStyle(Palette.down)
                        Text(t("pro.purchaseFailed")).textStyle(.caption).fontWeight(.medium)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    .padding(.vertical, 10)
                    .padding(.horizontal, 12)
                    .background(Palette.downSubtle, in: .rect(cornerRadius: 12))
                }
                PrimaryButton(title: trial ? t("pro.startTrial") : t("pro.subscribe"), loading: busy == "buy", disabled: busy != nil) {
                    Task { await start(selected) }
                }
                Text(t("pro.\(trial ? "fine" : "fineNoTrial")\(plan == .yearly ? "Yearly" : "Monthly")", ["price": price]))
                    .textStyle(.caption, color: Palette.muted)
                    .multilineTextAlignment(.center)
                HStack(spacing: 16) {
                    Button(t("pro.restore")) { Task { await restore() } }.disabled(busy != nil)
                    Button(t("pro.terms")) { legal = .terms }
                    Button(t("pro.privacy")) { legal = .privacy }
                }
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(Palette.brandText)
                .opacity(busy != nil ? 0.4 : 1)
            }
            .padding(.horizontal, 16)
            .padding(.top, 12)
            .padding(.bottom, 8)
            .background(Palette.bg)
            .overlay(alignment: .top) { Hairline() }
        }
        .task {
            plans = await Billing.loadPlans()
        }
        .sheet(item: $legal) { tab in
            NavigationStack {
                LegalView(initialTab: tab)
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) {
                            Button(t("common.close")) { legal = nil }
                        }
                    }
            }
        }
    }

    private func start(_ selected: PlanOffer?) async {
        if data.profile.data?.guest == true {
            router.pro = .account
            return
        }
        guard let selected else {
            ToastCenter.shared.show(t("pro.comingSoon"))
            return
        }
        failed = false
        busy = "buy"
        defer { busy = nil }
        do {
            guard try await Billing.buy(selected) else { return }
            try await data.syncPro()
            router.pro = .welcome
        } catch {
            failed = true
        }
    }

    private func restore() async {
        guard Billing.available else {
            ToastCenter.shared.show(t("pro.comingSoon"))
            return
        }
        busy = "restore"
        defer { busy = nil }
        do {
            try await Billing.restore()
            if try await data.syncPro().active {
                router.pro = .welcome
            } else {
                ToastCenter.shared.show(t("pro.restoreNone"))
            }
        } catch {
            ToastCenter.shared.show(t("pro.restoreFailed"))
        }
    }
}

private struct ProAccountView: View {
    @Environment(Router.self) private var router
    @State private var legal: LegalTab?

    var body: some View {
        VStack(spacing: 0) {
            Illustration(name: "pro-account", width: 72)
            VStack(spacing: 8) {
                Text(t("pro.account.title")).textStyle(.section).multilineTextAlignment(.center)
                Text(t("pro.account.body")).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
            }
            .padding(.top, 16)
            VStack(spacing: 8) {
                LinkAccountButtons { router.pro = .paywall }
                Button(t("common.cancel")) { router.pro = nil }
                    .font(.system(size: 15, weight: .medium))
                    .foregroundStyle(Palette.brandText)
                    .frame(height: 44)
            }
            .padding(.top, 24)
            HStack(spacing: 4) {
                Button(t("pro.terms")) { legal = .terms }
                Text("·").foregroundStyle(Palette.muted)
                Button(t("pro.privacy")) { legal = .privacy }
            }
            .font(.system(size: 13, weight: .medium))
            .foregroundStyle(Palette.brandText)
        }
        .padding(.horizontal, 16)
        .padding(.top, 28)
        .padding(.bottom, 12)
        .fixedSize(horizontal: false, vertical: true)
        .sheet(item: $legal) { tab in
            NavigationStack {
                LegalView(initialTab: tab)
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) {
                            Button(t("common.close")) { legal = nil }
                        }
                    }
            }
        }
    }
}

private struct ProWelcomeView: View {
    @Environment(Router.self) private var router
    @Environment(AppData.self) private var data

    var body: some View {
        let pro = data.entitlements.data?.pro
        let date = ProDate.format(pro?.expiresAt, withYear: pro?.trial != true)
        VStack(spacing: 0) {
            Illustration(name: "pro-welcome-plain", width: 136)
                .frame(maxWidth: .infinity)
                .padding(.top, 32)
                .padding(.bottom, 28)
                .background(proMint)
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    VStack(alignment: .leading, spacing: 8) {
                        ProBadge()
                        Text(t("pro.welcome.title")).font(.system(size: 28, weight: .semibold)).tracking(-0.3).foregroundStyle(Palette.text)
                        Text(pro?.trial == true ? t("pro.welcome.trial", ["date": date]) : t("pro.welcome.active", ["date": date]))
                            .textStyle(.body, color: Palette.muted)
                    }
                    VStack(alignment: .leading, spacing: 0) {
                        Text(t("pro.welcome.unlocked")).textStyle(.caption, color: Palette.muted).fontWeight(.medium).padding(.bottom, 4)
                        ForEach(proPerks, id: \.key) { perk in
                            HStack(spacing: 12) {
                                Illustration(name: perk.art, width: 32)
                                Text(t("pro.perks.\(perk.key)Title")).textStyle(.body)
                            }
                            .frame(minHeight: 44)
                        }
                    }
                }
                .padding(.horizontal, 16)
                .padding(.top, 24)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            PrimaryButton(title: t("pro.welcome.start")) { router.pro = nil }
                .padding(.horizontal, 16)
                .padding(.vertical, 16)
        }
        .observe(data.entitlements)
        .sensoryFeedback(.success, trigger: true)
    }
}

struct ProMilestoneView: View {
    let next: [LevelView]
    let remaining: Int
    let onClose: () -> Void

    @Environment(Router.self) private var router

    var body: some View {
        VStack(spacing: 0) {
            ScrollView {
                VStack(spacing: 24) {
                    Illustration(name: "pro-milestone", width: 120)
                    VStack(spacing: 8) {
                        Text(t("pro.milestone.eyebrow")).textStyle(.caption, color: Palette.brandText).fontWeight(.semibold)
                        Text(t("pro.milestone.title")).textStyle(.title).multilineTextAlignment(.center)
                        Text(t("pro.milestone.body")).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
                    }
                    VStack(alignment: .leading, spacing: 0) {
                        HStack {
                            Text(t("pro.milestone.next")).textStyle(.bodyMedium).fontWeight(.semibold)
                            Spacer()
                            ProBadge()
                        }
                        .padding(.bottom, 10)
                        ForEach(next) { level in
                            Hairline()
                            HStack(spacing: 12) {
                                Illustration(name: "level-\(level.n)", width: 32).opacity(0.55)
                                Text(level.title).textStyle(.body).frame(maxWidth: .infinity, alignment: .leading)
                                Text(t("pro.milestone.level", ["n": level.n])).textStyle(.caption, color: Palette.muted, tabular: true)
                            }
                            .padding(.vertical, 10)
                        }
                        Text(t("pro.milestone.more", ["count": remaining], count: remaining))
                            .textStyle(.caption, color: Palette.muted)
                            .padding(.top, 10)
                    }
                    .padding(16)
                    .background(Palette.surface, in: .rect(cornerRadius: 16))
                }
                .padding(.horizontal, 16)
                .padding(.top, 24)
                .padding(.bottom, 24)
            }
            VStack(spacing: 4) {
                PrimaryButton(title: t("pro.explore")) {
                    onClose()
                    Task {
                        try? await Task.sleep(for: .milliseconds(450))
                        router.showPaywall()
                    }
                }
                Button(t("pro.milestone.back"), action: onClose)
                    .font(.system(size: 15, weight: .medium))
                    .foregroundStyle(Palette.brandText)
                    .frame(height: 44)
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 12)
        }
        .background(Palette.bg)
    }
}

struct SubscriptionScreen: View {
    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.openURL) private var openURL
    @State private var plans: [PlanOffer] = []

    private static let manageURL = URL(string: "https://apps.apple.com/account/subscriptions")!
    private static let recheckDelays: [Double] = [0, 3, 3, 4, 5, 5, 10, 15, 15]
    private static let limits = ["options", "ai", "alerts", "lessons", "reset"]

    var body: some View {
        let pro = data.entitlements.data?.pro
        let active = pro?.active == true
        let state = !active ? "free" : pro?.trial == true ? (pro?.willRenew == true ? "trial" : "trialCanceled") : pro?.willRenew == true ? "active" : "canceled"
        let stopped = state == "canceled" || state == "trialCanceled"
        let date = ProDate.format(pro?.expiresAt, withYear: true)
        let plan = pro?.plan == "monthly" ? PlanId.monthly : pro?.plan == "yearly" ? PlanId.yearly : nil
        let own = plan.flatMap { id in plans.first { $0.id == id } }
        let yearly = plans.first { $0.id == .yearly }
        let save = Billing.savingsPct(plans)
        let toYearly = active && plan == .monthly && !stopped
        let planTitle = !active ? t("pro.sub.free") : plan.map { t("pro.sub.planTitle.\($0.rawValue)") } ?? "Stock Sim Pro"
        let planLine = state == "active" && own != nil ? "\(own!.price)\(t(plan == .yearly ? "pro.perYear" : "pro.perMonth"))" : t("pro.sub.\(state)Plan")

        List {
            if data.entitlements.data == nil {
                Section { Skeleton(height: 120, radius: 16).listRowInsets(EdgeInsets()).listRowBackground(Palette.bg) }
            } else {
                Section {
                    VStack(alignment: .leading, spacing: 12) {
                        HStack(spacing: 12) {
                            Illustration(name: "pro-badge", width: 44)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(t("pro.sub.current")).textStyle(.caption, color: Palette.muted)
                                Text(planTitle).textStyle(.section)
                            }
                        }
                        Text(planLine).textStyle(.body, color: Palette.muted, tabular: true)
                        if active {
                            Hairline()
                            VStack(alignment: .leading, spacing: 4) {
                                HStack(spacing: 8) {
                                    Circle().fill(stopped ? Palette.muted : Palette.brand).frame(width: 8, height: 8)
                                    Text(t("pro.sub.\(state)Main", ["date": date])).textStyle(.body).fontWeight(.semibold)
                                }
                                if state != "active" {
                                    Text(t("pro.sub.\(state)Sub", ["date": date])).textStyle(.caption, color: Palette.muted).padding(.leading, 16)
                                }
                            }
                        }
                    }
                    .padding(.vertical, 6)
                }
                .surfaceRows()

                Section(active ? t("pro.sub.included") : t("pro.sub.onFree")) {
                    ForEach(Self.limits, id: \.self) { key in
                        HStack(spacing: 12) {
                            if active {
                                Image(systemName: "checkmark").font(.system(size: 13, weight: .bold)).foregroundStyle(Palette.brandText)
                            }
                            Text(t(active ? "pro.perks.\(key)Title" : "pro.sub.limit.\(key)")).textStyle(.body)
                            Spacer()
                            if !active { Text(t("pro.sub.limitValue.\(key)")).textStyle(.body, color: Palette.muted) }
                        }
                    }
                    if !active {
                        PrimaryButton(title: t("pro.explore")) { router.showPaywall() }
                            .listRowInsets(EdgeInsets(top: 12, leading: 0, bottom: 0, trailing: 0))
                            .listRowBackground(Color.clear)
                    }
                }
                .surfaceRows()

                Section {
                    if toYearly {
                        Button { Task { await openManage(renewedBefore: pro?.willRenew == true) } } label: {
                            VStack(alignment: .leading, spacing: 2) {
                                HStack(spacing: 8) {
                                    Text(t("pro.sub.toYearly")).textStyle(.body, color: Palette.brandText).fontWeight(.medium)
                                    if let save {
                                        Text(t("pro.saveValue", ["pct": save]))
                                            .font(.system(size: 11, weight: .bold))
                                            .foregroundStyle(proInk)
                                            .padding(.horizontal, 6)
                                            .frame(height: 20)
                                            .background(proMint, in: .rect(cornerRadius: 6))
                                    }
                                }
                                if let yearly, let monthly = yearly.monthlyPrice {
                                    Text(t("pro.sub.toYearlySub", ["price": yearly.price, "monthly": monthly])).textStyle(.caption, color: Palette.muted, tabular: true)
                                }
                            }
                        }
                    }
                    if active {
                        Button { Task { await openManage(renewedBefore: pro?.willRenew == true) } } label: {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(t("pro.sub.manage")).textStyle(.body, color: Palette.brandText).fontWeight(.medium)
                                Text(t("pro.sub.manageHint")).textStyle(.caption, color: Palette.muted)
                            }
                        }
                    }
                    Button { Task { await restore() } } label: {
                        Text(t("pro.restore")).textStyle(.body, color: Palette.brandText).fontWeight(.medium)
                    }
                }
                .surfaceRows()
            }
        }
        .listStyle(.insetGrouped)
        .groupedBackground()
        .navigationTitle(t("pro.sub.title"))
        .navigationBarTitleDisplayMode(.inline)
        .observe(data.entitlements)
        .task(id: active) {
            if active { plans = await Billing.loadPlans() }
        }
        .task { _ = try? await data.syncPro() }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active { Task { _ = try? await data.syncPro() } }
        }
    }

    private func openManage(renewedBefore: Bool) async {
        guard await Billing.manage() else {
            openURL(Self.manageURL)
            return
        }
        for wait in Self.recheckDelays {
            if wait > 0 { try? await Task.sleep(for: .seconds(wait)) }
            guard let status = try? await data.syncPro() else { continue }
            if renewedBefore, status.active, !status.willRenew {
                ToastCenter.shared.show(t("pro.sub.canceledToast", ["date": ProDate.format(status.expiresAt, withYear: !status.trial)]))
                return
            }
            if status.willRenew != renewedBefore || !status.active { return }
        }
    }

    private func restore() async {
        guard Billing.available else {
            ToastCenter.shared.show(t("pro.comingSoon"))
            return
        }
        do {
            try await Billing.restore()
            ToastCenter.shared.show(t(try await data.syncPro().active ? "pro.restoreDone" : "pro.restoreNone"))
        } catch {
            ToastCenter.shared.show(t("pro.restoreFailed"))
        }
    }
}

extension LegalTab: Identifiable {
    var id: String { rawValue }
}
