import SwiftUI

enum ProDate {
    static func format(_ date: Date?, withYear: Bool = false) -> String {
        guard let date else { return "" }
        let locale = Locale(identifier: Fmt.isTurkish ? "tr_TR" : "en_US")
        return withYear
            ? date.formatted(.dateTime.day().month(.abbreviated).year().locale(locale))
            : date.formatted(.dateTime.day().month(.abbreviated).locale(locale))
    }
}

struct ProfileScreen: View {
    @Environment(AppData.self) private var data
    @Environment(AuthStore.self) private var auth
    @Environment(Router.self) private var router
    @State private var avatarOpen = false
    @State private var confirmGuestSignOut = false
    @State private var confirmDelete = false
    @State private var deleting = false

    var body: some View {
        let profile = data.profile.data
        let entitlements = data.entitlements.data
        let pro = entitlements?.pro
        let limited = entitlements?.limited == true
        let guest = auth.isGuest
        let hasProfileName = !(profile?.firstName ?? "").isEmpty || !(profile?.lastName ?? "").isEmpty
        let meta = hasProfileName ? nil : DisplayName.names(from: auth.session?.user.userMetadata)
        let names = DisplayName(first: hasProfileName ? profile?.firstName : meta?.0, last: hasProfileName ? profile?.lastName : meta?.1, fallback: t("common.investor"))

        List {
            Section {
                HStack(spacing: 12) {
                    Button { avatarOpen = true } label: {
                        Avatar(avatar: profile?.avatar, initials: profile == nil ? "" : names.initials, size: 56)
                            .overlay(alignment: .bottomTrailing) {
                                Image(systemName: "pencil")
                                    .font(.system(size: 10, weight: .bold))
                                    .foregroundStyle(.white)
                                    .frame(width: 22, height: 22)
                                    .background(Palette.brand, in: Circle())
                                    .overlay(Circle().strokeBorder(Palette.bg, lineWidth: 2))
                                    .offset(x: 2, y: 2)
                            }
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(t("avatar.title"))
                    VStack(alignment: .leading, spacing: 2) {
                        if guest {
                            Text(t("guest.name")).textStyle(.emphasis)
                        } else if profile == nil {
                            Skeleton(width: 140, height: 18)
                        } else {
                            HStack(spacing: 8) {
                                Text(names.full).textStyle(.emphasis)
                                if pro?.active == true { ProBadge() }
                            }
                        }
                        Text(guest ? t("guest.noAccount") : profile?.email ?? auth.session?.user.email ?? "")
                            .textStyle(.caption, color: Palette.muted)
                            .lineLimit(1)
                    }
                }
                .listRowBackground(Color.clear)
                .listRowInsets(EdgeInsets(top: 8, leading: 4, bottom: 8, trailing: 4))
            }

            if guest {
                Section {
                    VStack(alignment: .leading, spacing: 12) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(t("guest.cardTitle")).textStyle(.bodyMedium).fontWeight(.semibold)
                            Text(t("guest.cardBody")).textStyle(.caption, color: Palette.muted)
                        }
                        PrimaryButton(title: t("guest.createAccount")) { router.push(.createAccount) }
                    }
                    .padding(.vertical, 8)
                    .listRowBackground(Palette.brandSubtle)
                }
            }

            if let entitlements, limited || pro?.active == true {
                Section {
                    Button { if pro?.active == true { router.push(.subscription) } else { router.showPaywall() } } label: {
                        HStack(spacing: 12) {
                            Illustration(name: "pro-badge", width: 44)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(pro?.active == true ? t("pro.profile.active") : t("pro.profile.upgrade")).textStyle(.body).fontWeight(.semibold)
                                Text(proSub(entitlements.pro)).textStyle(.caption, color: Palette.muted)
                            }
                            Spacer()
                            Image(systemName: "chevron.right").font(.system(size: 13, weight: .semibold)).foregroundStyle(Palette.muted)
                        }
                    }
                    .buttonStyle(.plain)
                }
                .surfaceRows()
            }

            if entitlements != nil {
                Section(t("pro.profile.portfolio")) {
                    Button {
                        if limited { router.showPro("RESET") } else { router.resetSheet = true }
                    } label: {
                        menuLabel(t("pro.reset.title")) { if limited { ProBadge() } }
                    }
                    .buttonStyle(.plain)
                }
                .surfaceRows()
            }

            Section {
                if !guest {
                    NavigationLink(value: AppRoute.personalInfo) { Text(t("profile.personal")).textStyle(.body) }
                    NavigationLink(value: AppRoute.security) { Text(t("profile.security")).textStyle(.body) }
                }
                NavigationLink(value: AppRoute.settings) { Text(t("profile.settings")).textStyle(.body) }
            }
            .surfaceRows()

            Section {
                Button {
                    if guest { confirmGuestSignOut = true } else { Task { await auth.signOut() } }
                } label: {
                    Text(t("profile.signOut")).font(.system(size: 15, weight: .semibold)).foregroundStyle(Palette.text).frame(maxWidth: .infinity)
                }
                .alignmentGuide(.listRowSeparatorLeading) { _ in 0 }
                if !guest {
                    Button { confirmDelete = true } label: {
                        Group {
                            if deleting { ProgressView().tint(Palette.down) } else { Text(t("profile.deleteAccount")).font(.system(size: 15, weight: .medium)) }
                        }
                        .foregroundStyle(Palette.down)
                        .frame(maxWidth: .infinity)
                    }
                    .disabled(deleting)
                }
            }
            .surfaceRows()
        }
        .listStyle(.insetGrouped)
        .groupedBackground()
        .navigationTitle(t("profile.title"))
        .observe(data.profile, data.entitlements)
        .sheet(isPresented: $avatarOpen) {
            AvatarSheet(selected: profile?.avatar) { avatar in
                avatarOpen = false
                Task {
                    do { try await data.updateProfile(ProfilePatch(avatar: .some(avatar))) } catch { ToastCenter.shared.show(t("avatar.saveFailed")) }
                }
            }
        }
        .alert(t("guest.signOutTitle"), isPresented: $confirmGuestSignOut) {
            Button(t("common.cancel"), role: .cancel) {}
            Button(t("profile.signOut"), role: .destructive) { Task { await auth.signOut() } }
        } message: {
            Text(t("guest.signOutBody"))
        }
        .alert(t("profile.deleteTitle"), isPresented: $confirmDelete) {
            Button(t("common.cancel"), role: .cancel) {}
            Button(t("profile.deleteConfirm"), role: .destructive) { Task { await deleteAccount() } }
        } message: {
            Text(t("profile.deleteMessage"))
        }
    }

    private func menuLabel<Trailing: View>(_ title: String, @ViewBuilder trailing: () -> Trailing) -> some View {
        HStack(spacing: 8) {
            Text(title).textStyle(.body)
            Spacer()
            trailing()
            Image(systemName: "chevron.right").font(.system(size: 13, weight: .semibold)).foregroundStyle(Palette.muted)
        }
        .contentShape(Rectangle())
    }

    private func proSub(_ pro: ProStatus) -> String {
        guard pro.active else { return t("pro.profile.freeSub") }
        if pro.trial {
            return t(pro.willRenew ? "pro.profile.trialSub" : "pro.profile.trialEndsSub", ["date": ProDate.format(pro.expiresAt)])
        }
        return t(pro.willRenew ? "pro.profile.renewSub" : "pro.profile.endsSub", ["date": ProDate.format(pro.expiresAt, withYear: true)])
    }

    private func deleteAccount() async {
        var appleCode: String?
        if auth.hasAppleIdentity {
            guard let code = await AppleAuthorization.code() else { return }
            appleCode = code
        }
        deleting = true
        defer { deleting = false }
        do {
            try await data.deleteAccount(appleCode: appleCode)
            await auth.signOutLocally()
        } catch {
            ToastCenter.shared.show(t("profile.deleteFailed"))
        }
    }
}

struct AvatarSheet: View {
    let selected: String?
    let onSelect: (String?) -> Void

    private static let order = ["bull", "bear", "owl", "turtle", "fox", "lion", "eagle", "whale", "rabbit", "panda"]

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text(t("avatar.title")).textStyle(.section)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 5), spacing: 12) {
                ForEach(Self.order, id: \.self) { name in
                    Button { onSelect(name) } label: {
                        Illustration(name: "avatar-\(name)")
                            .padding(2)
                            .overlay(Circle().strokeBorder(name == selected ? Palette.brand : .clear, lineWidth: 3))
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(t("avatar.\(name)"))
                }
            }
            if selected != nil {
                Button(t("avatar.remove")) { onSelect(nil) }
                    .font(.system(size: 15, weight: .medium))
                    .foregroundStyle(Palette.muted)
                    .frame(maxWidth: .infinity)
                    .frame(height: 44)
            }
        }
        .padding(.horizontal, 16)
        .padding(.top, 24)
        .frame(maxHeight: .infinity, alignment: .top)
        .presentationDetents([.height(selected != nil ? 300 : 250)])
        .presentationDragIndicator(.visible)
    }
}
