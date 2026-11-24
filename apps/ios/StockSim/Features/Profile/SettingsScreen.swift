import AuthenticationServices
import SwiftUI

struct SettingsScreen: View {
    @Environment(AppData.self) private var data
    @Environment(AuthStore.self) private var auth
    @Environment(Router.self) private var router
    @Environment(TourStore.self) private var tour
    @Environment(ThemeStore.self) private var theme
    @Environment(L10n.self) private var l10n

    var body: some View {
        @Bindable var theme = theme
        let profile = data.profile.data

        List {
            Section(t("settings.appearance")) {
                LabeledContent(t("settings.theme")) {
                    Picker("", selection: $theme.value) {
                        Text(t("settings.light")).tag(ThemeOverride.light)
                        Text(t("settings.dark")).tag(ThemeOverride.dark)
                        Text(t("settings.system")).tag(ThemeOverride.system)
                    }
                    .pickerStyle(.segmented)
                    .frame(width: 200)
                }
                LabeledContent(t("settings.language")) {
                    Picker("", selection: Binding(get: { l10n.pref }, set: { l10n.setPref($0) })) {
                        Text("English").tag(LanguagePref.en)
                        Text("Türkçe").tag(LanguagePref.tr)
                        Text(t("settings.system")).tag(LanguagePref.system)
                    }
                    .pickerStyle(.segmented)
                    .frame(width: 200)
                }
            }
            .surfaceRows()

            Section(t("settings.notifications")) {
                toggle(t("settings.orderFilled"), hint: t("settings.orderFilledHint"), on: profile?.notifyOrders ?? true) {
                    ProfilePatch(notifyOrders: $0)
                }
                toggle(t("settings.priceAlert"), hint: t("settings.priceAlertHint"), on: profile?.notifyPriceAlerts ?? true) {
                    ProfilePatch(notifyPriceAlerts: $0)
                }
            }
            .surfaceRows()

            if profile?.guest != true {
                Section(t("leaderboard.title")) {
                    NavigationLink(value: AppRoute.nickname) {
                        LabeledContent(t("leaderboard.nickname"), value: profile?.nickname ?? t("leaderboard.notSet"))
                    }
                    toggle(t("leaderboard.visible"), hint: t("leaderboard.visibleHint"), on: profile?.leaderboardVisible ?? true) {
                        ProfilePatch(leaderboardVisible: $0)
                    }
                }
                .surfaceRows()
            }

            Section(t("settings.other")) {
                Button { replayTour() } label: { row(t("settings.replayTour")) }
                NavigationLink(value: AppRoute.help) { Text(t("settings.help")) }
                NavigationLink(value: AppRoute.legal) { Text(t("settings.legal")) }
            }
            .surfaceRows()
        }
        .listStyle(.insetGrouped)
        .groupedBackground()
        .foregroundStyle(Palette.text)
        .navigationTitle(t("settings.title"))
        .navigationBarTitleDisplayMode(.inline)
        .observe(data.profile)
    }

    private func row(_ title: String) -> some View {
        HStack {
            Text(title)
            Spacer()
            Image(systemName: "chevron.right").font(.system(size: 13, weight: .semibold)).foregroundStyle(Palette.muted)
        }
        .contentShape(Rectangle())
    }

    private func toggle(_ title: String, hint: String, on: Bool, patch: @escaping (Bool) -> ProfilePatch) -> some View {
        Toggle(isOn: Binding(get: { on }, set: { value in
            Task {
                do { try await data.updateProfile(patch(value)) } catch { ToastCenter.shared.show(t("settings.saveFailed")) }
            }
        })) {
            VStack(alignment: .leading, spacing: 2) {
                Text(title).textStyle(.body)
                Text(hint).textStyle(.caption, color: Palette.muted)
            }
        }
        .tint(Palette.brand)
    }

    private func replayTour() {
        guard let userId = auth.session?.user.id.uuidString else { return }
        router.reset(to: .home)
        Task {
            try? await Task.sleep(for: .milliseconds(500))
            withAnimation { tour.start(userId: userId) }
        }
    }
}

struct PersonalInfoScreen: View {
    @Environment(AppData.self) private var data
    @State private var firstName = ""
    @State private var lastName = ""
    @State private var dirty = false
    @State private var saved = false
    @State private var saving = false
    @State private var loaded = false

    var body: some View {
        let firstError = dirty ? message(Validation.nameError(firstName)) : nil
        let lastError = dirty ? message(Validation.nameError(lastName)) : nil
        let canSave = dirty && firstError == nil && lastError == nil && !saving

        Form {
            Section {
                field(t("personal.firstName"), text: $firstName, error: firstError)
                field(t("personal.lastName"), text: $lastName, error: lastError)
            }
            .surfaceRows()
            Section {
                LabeledContent(t("personal.email"), value: data.profile.data?.email ?? "")
            }
            .surfaceRows()
            if saved {
                Section {
                    Text(t("personal.saved")).textStyle(.bodyMedium, color: Palette.brandText)
                }
                .listRowBackground(Palette.brandSubtle)
            }
        }
        .groupedBackground()
        .navigationTitle(t("personal.title"))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .confirmationAction) {
                Button(t("personal.save")) { Task { await save() } }
                    .disabled(!canSave)
            }
        }
        .observe(data.profile)
        .onChange(of: data.profile.data?.email, initial: true) {
            guard !loaded, let profile = data.profile.data else { return }
            loaded = true
            firstName = profile.firstName ?? ""
            lastName = profile.lastName ?? ""
        }
    }

    private func field(_ label: String, text: Binding<String>, error: String?) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(label).textStyle(.caption, color: Palette.muted)
            TextField(label, text: Binding(get: { text.wrappedValue }, set: {
                text.wrappedValue = $0
                dirty = true
                saved = false
            }))
            .textContentType(label == t("personal.firstName") ? .givenName : .familyName)
            if let error { Text(error).textStyle(.caption, color: Palette.down) }
        }
    }

    private func message(_ code: Validation.NameError?) -> String? {
        switch code {
        case .required: t("validation.required")
        case .invalid: t("validation.nameInvalid")
        case .tooLong: t("validation.nameTooLong")
        case nil: nil
        }
    }

    private func save() async {
        let clean = { (s: String) in s.trimmingCharacters(in: .whitespaces).split(whereSeparator: \.isWhitespace).joined(separator: " ") }
        saving = true
        defer { saving = false }
        do {
            try await data.updateProfile(ProfilePatch(firstName: clean(firstName), lastName: clean(lastName)))
            dirty = false
            saved = true
        } catch {
            ToastCenter.shared.show(t("settings.saveFailed"))
        }
    }
}

struct SecurityScreen: View {
    @Environment(AppData.self) private var data
    @Environment(AuthStore.self) private var auth
    @State private var current = ""
    @State private var currentError: String?
    @State private var next = ""
    @State private var confirm = ""
    @State private var show = false
    @State private var pending = false

    var body: some View {
        let providers = auth.session?.user.appMetadata["providers"]?.arrayValue?.compactMap(\.stringValue) ?? []
        let hasPassword = data.profile.data?.hasPassword ?? providers.contains("email")
        let rules = [
            (t("security.ruleLength"), next.count >= 8),
            (t("security.ruleDigit"), next.range(of: #"\d"#, options: .regularExpression) != nil),
            (t("security.ruleUpper"), next.range(of: "[A-ZÇĞİÖŞÜ]", options: .regularExpression) != nil),
        ]
        let mismatch = !confirm.isEmpty && confirm != next
        let valid = (!hasPassword || !current.isEmpty) && rules.allSatisfy(\.1) && next == confirm && !pending

        Form {
            Section {
                if hasPassword {
                    secure(t("security.currentPassword"), text: Binding(get: { current }, set: { current = $0; currentError = nil }), reveal: false, content: .password)
                    if let currentError { Text(currentError).textStyle(.caption, color: Palette.down) }
                }
                secure(t("security.newPassword"), text: $next, reveal: show, content: .newPassword)
                secure(t("security.confirmPassword"), text: $confirm, reveal: show, content: .newPassword)
                if mismatch { Text(t("security.mismatch")).textStyle(.caption, color: Palette.down) }
            } header: {
                Text(t(hasPassword ? "security.change" : "security.set"))
            } footer: {
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: 6) {
                        ForEach(rules, id: \.0) { rule in
                            HStack(spacing: 8) {
                                Image(systemName: rule.1 ? "checkmark.circle.fill" : "circle")
                                    .foregroundStyle(rule.1 ? Palette.brand : Palette.muted)
                                Text(rule.0).foregroundStyle(rule.1 ? Palette.brandText : Palette.muted)
                            }
                            .font(.system(size: 13))
                        }
                    }
                    Spacer()
                    Button(show ? t("security.hide") : t("security.show")) { show.toggle() }
                        .font(.system(size: 15, weight: .medium))
                        .foregroundStyle(Palette.brandText)
                }
                .padding(.top, 8)
            }
            .surfaceRows()
            Section {
                PrimaryButton(title: t("security.submit"), loading: pending, disabled: !valid) {
                    Task { await submit(hasPassword: hasPassword) }
                }
                .listRowInsets(EdgeInsets())
                .listRowBackground(Color.clear)
            }
        }
        .groupedBackground()
        .navigationTitle(t("security.title"))
        .navigationBarTitleDisplayMode(.inline)
        .observe(data.profile)
    }

    @ViewBuilder
    private func secure(_ label: String, text: Binding<String>, reveal: Bool, content: UITextContentType) -> some View {
        Group {
            if reveal { TextField(label, text: text) } else { SecureField(label, text: text) }
        }
        .textContentType(content)
        .textInputAutocapitalization(.never)
        .autocorrectionDisabled()
    }

    private func submit(hasPassword: Bool) async {
        pending = true
        defer { pending = false }
        if hasPassword {
            do {
                try await auth.reauthenticate(password: current)
            } catch {
                if AuthErrors.code(of: error) == "invalid_credentials" {
                    currentError = t("security.currentWrong")
                } else {
                    ToastCenter.shared.show(AuthErrors.message(error))
                }
                return
            }
        }
        do {
            try await auth.updatePassword(next)
        } catch {
            ToastCenter.shared.show(AuthErrors.message(error))
            return
        }
        data.profile.invalidate()
        current = ""
        next = ""
        confirm = ""
        ToastCenter.shared.show(t("security.updated"))
    }
}

struct HelpScreen: View {
    @State private var query = ""
    @State private var open: Int?

    private static let supportEmail = "support@stockmarketsimulator.app"
    private static let faqCount = 4

    var body: some View {
        let rate = Fmt.pct(Fmt.number(AppConstants.commissionRate * 100))
        let all = (1...Self.faqCount).map { (q: t("help.q\($0)"), a: t("help.a\($0)", ["rate": rate])) }
        let locale = Locale(identifier: Fmt.isTurkish ? "tr_TR" : "en_US")
        let needle = query.trimmingCharacters(in: .whitespaces).lowercased(with: locale)
        let faq = needle.isEmpty ? all : all.filter { $0.q.lowercased(with: locale).contains(needle) || $0.a.lowercased(with: locale).contains(needle) }
        let contact = [
            (t("help.emailTitle"), t("help.emailSub", ["email": Self.supportEmail]), mail(nil)),
            (t("help.bugTitle"), t("help.bugSub"), mail(t("help.bugSubject"))),
            (t("help.ideaTitle"), t("help.ideaSub"), mail(t("help.ideaSubject"))),
        ]

        List {
            Section(t("help.faq")) {
                if faq.isEmpty {
                    VStack(spacing: 4) {
                        Illustration(name: "empty-search", width: 88)
                        Text(t("help.noResults")).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 8)
                } else {
                    ForEach(Array(faq.enumerated()), id: \.element.q) { index, item in
                        DisclosureGroup(isExpanded: Binding(get: { open == index }, set: { open = $0 ? index : nil })) {
                            Text(item.a).textStyle(.body, color: Palette.muted)
                        } label: {
                            Text(item.q).textStyle(.body)
                        }
                    }
                }
            }
            .surfaceRows()
            Section(t("help.contact")) {
                ForEach(contact, id: \.0) { item in
                    Link(destination: item.2) {
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(item.0).textStyle(.body)
                                Text(item.1).textStyle(.caption, color: Palette.muted).lineLimit(1)
                            }
                            Spacer()
                            Image(systemName: "chevron.right").font(.system(size: 13, weight: .semibold)).foregroundStyle(Palette.muted)
                        }
                    }
                }
            }
            .surfaceRows()
        }
        .listStyle(.insetGrouped)
        .groupedBackground()
        .tint(Palette.muted)
        .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: t("help.search"))
        .navigationTitle(t("help.title"))
        .navigationBarTitleDisplayMode(.inline)
        .onChange(of: query) { open = nil }
    }

    private func mail(_ subject: String?) -> URL {
        var components = URLComponents()
        components.scheme = "mailto"
        components.path = Self.supportEmail
        if let subject { components.queryItems = [URLQueryItem(name: "subject", value: subject)] }
        return components.url ?? URL(string: "mailto:\(Self.supportEmail)")!
    }
}

struct CreateAccountScreen: View {
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                Illustration(name: "welcome", width: 200).frame(maxWidth: .infinity)
                VStack(alignment: .leading, spacing: 8) {
                    Text(t("guest.createTitle")).textStyle(.title)
                    Text(t("guest.createBody")).textStyle(.body, color: Palette.muted)
                }
                LinkAccountButtons { dismiss() }
                Text(t("guest.createNote")).textStyle(.caption, color: Palette.muted)
            }
            .padding(.horizontal, 24)
            .padding(.bottom, 32)
        }
        .background(Palette.bg)
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct LinkAccountButtons: View {
    let onLinked: () -> Void

    @Environment(AuthStore.self) private var auth
    @Environment(AppData.self) private var data
    @Environment(\.colorScheme) private var scheme
    @State private var busy: String?
    @State private var nonce = ""

    var body: some View {
        VStack(spacing: 10) {
            SignInWithAppleButton(.continue) { request in
                let pair = AppleNonce.make()
                nonce = pair.raw
                request.requestedScopes = [.fullName, .email]
                request.nonce = pair.hashed
            } onCompletion: { result in
                guard case let .success(authorization) = result, let credential = authorization.credential as? ASAuthorizationAppleIDCredential else {
                    if case let .failure(error) = result, !AuthErrors.isCancel(error) { ToastCenter.shared.show(t("auth.appleFailed")) }
                    return
                }
                let raw = nonce
                Task { await link("apple") { try await auth.signInWithApple(credential, nonce: raw, link: true) } }
            }
            .signInWithAppleButtonStyle(scheme == .dark ? .white : .black)
            .frame(height: 52)
            .clipShape(Capsule())
            .disabled(busy != nil)

            SecondaryButton {
                Task { await link("google") { try await auth.signInWithGoogle(link: true) } }
            } label: {
                HStack(spacing: Spacing.sm) {
                    if busy == "google" { ProgressView() } else { GoogleMark() }
                    Text(t("guest.withGoogle"))
                }
            }
            .disabled(busy != nil)
        }
    }

    private func link(_ provider: String, _ action: () async throws -> Void) async {
        guard busy == nil else { return }
        busy = provider
        defer { busy = nil }
        do {
            try await action()
            await auth.finishUpgrade()
            data.reset()
            ToastCenter.shared.show(t("guest.upgraded"))
            onLinked()
        } catch {
            if AuthErrors.isCancel(error) { return }
            ToastCenter.shared.show(AuthErrors.isIdentityTaken(error) ? t("guest.identityTaken") : AuthErrors.message(error))
        }
    }
}

struct ResetPortfolioSheet: View {
    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @Environment(\.dismiss) private var dismiss
    @State private var confirming = false
    @State private var running = false

    var body: some View {
        let positionCount = (data.positions.data ?? []).filter { $0.quantity.value > 0 }.count
        let orderCount = (data.orders.data ?? []).count
        let removed = [
            t("pro.reset.positions", ["count": positionCount], count: positionCount),
            t("pro.reset.orders", ["count": orderCount], count: orderCount),
            t("pro.reset.leaderboard"),
        ]
        let kept = [t("pro.reset.keepLessons"), t("pro.reset.keepWatchlist"), t("pro.reset.keepProfile")]

        ScrollView {
            VStack(spacing: 0) {
                VStack(spacing: 8) {
                    Illustration(name: "pro-reset", width: 56)
                    Text(t("pro.reset.title")).textStyle(.section).padding(.top, 4)
                    Text(t("pro.reset.body")).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
                }
                box(t("pro.reset.removed")) {
                    ForEach(removed, id: \.self) { item($0, icon: "xmark", color: Palette.down) }
                    item(t("pro.reset.cash"), icon: "arrow.clockwise", color: Palette.muted)
                }
                .padding(.top, 20)
                box(t("pro.reset.kept")) {
                    ForEach(kept, id: \.self) { item($0, icon: "checkmark", color: Palette.brandText) }
                }
                .padding(.top, 8)
                VStack(spacing: 4) {
                    Button { confirming = true } label: {
                        Group {
                            if running { ProgressView().tint(.white) } else { Text(t("pro.reset.action")).font(.system(size: 17, weight: .semibold)) }
                        }
                        .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .buttonBorderShape(.capsule)
                    .controlSize(.large)
                    .tint(Palette.down)
                    .disabled(running)
                    Button(t("common.cancel")) { dismiss() }
                        .font(.system(size: 15, weight: .medium))
                        .foregroundStyle(Palette.brandText)
                        .frame(height: 44)
                        .disabled(running)
                }
                .padding(.top, 20)
            }
            .padding(.horizontal, 16)
            .padding(.top, 24)
        }
        .scrollBounceBehavior(.basedOnSize)
        .presentationDetents([.large])
        .presentationDragIndicator(.visible)
        .presentationBackground(Palette.bg)
        .interactiveDismissDisabled(running)
        .observe(data.positions, data.orders)
        .alert(t("pro.reset.confirmTitle"), isPresented: $confirming) {
            Button(t("common.cancel"), role: .cancel) {}
            Button(t("pro.reset.action"), role: .destructive) { Task { await run() } }
        } message: {
            Text(t("pro.reset.confirmBody", ["positions": positionCount, "orders": orderCount]))
        }
    }

    private func box<Content: View>(_ title: String, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title).font(.system(size: 13, weight: .semibold)).foregroundStyle(Palette.muted).padding(.bottom, 4)
            content()
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Palette.surface, in: .rect(cornerRadius: 14))
    }

    private func item(_ text: String, icon: String, color: Color) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 10) {
            Image(systemName: icon).font(.system(size: 12, weight: .bold)).foregroundStyle(color).frame(width: 16)
            Text(text).textStyle(.body)
        }
        .padding(.vertical, 4)
    }

    private func run() async {
        running = true
        defer { running = false }
        do {
            try await data.resetPortfolio()
            dismiss()
            router.reset(to: .home)
            ToastCenter.shared.show(t("pro.reset.done"))
        } catch {
            if let feature = ProError.feature(of: error) {
                data.entitlements.invalidate()
                router.showPro(feature)
            } else {
                ToastCenter.shared.show(t("pro.reset.failed"))
            }
        }
    }
}
