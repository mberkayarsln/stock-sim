import SwiftUI

struct RootView: View {
    @Environment(AuthStore.self) private var auth
    @Environment(L10n.self) private var l10n
    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @Environment(TaskGuide.self) private var guide
    @Environment(TourStore.self) private var tour
    @Environment(\.scenePhase) private var scenePhase
    @State private var onboarded: String?

    private static func onboardingKey(_ userId: String) -> String { "onboarding_done:\(userId)" }

    var body: some View {
        Group {
            if auth.loading {
                ProgressView()
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .background(Palette.bg)
            } else if auth.isSignedIn, let userId = auth.session?.user.id.uuidString {
                switch onboardingState(userId) {
                case .loading:
                    ProgressView()
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .background(Palette.bg)
                        .observe(data.profile)
                case .show:
                    OnboardingView { finishOnboarding(userId) }
                        .transition(.opacity)
                case .done:
                    MainTabView()
                        .transition(.opacity)
                        .task(id: "\(userId):\(l10n.language)") {
                            try? await Task.sleep(for: .milliseconds(1500))
                            while tour.active && !Task.isCancelled { try? await Task.sleep(for: .seconds(1)) }
                            guard !Task.isCancelled else { return }
                            await Push.shared.register(api: auth.api, key: "\(userId):\(l10n.language)")
                        }
                }
            } else {
                AuthFlow()
                    .transition(.opacity)
            }
        }
        .animation(.easeInOut(duration: 0.2), value: auth.isSignedIn)
        .animation(.easeInOut(duration: 0.2), value: auth.loading)
        .animation(.easeInOut(duration: 0.2), value: onboarded)
        .task(id: auth.isSignedIn ? auth.session?.accessToken : nil) {
            data.live.start(token: auth.isSignedIn ? auth.session?.accessToken : nil)
        }
        .task(id: auth.isSignedIn ? auth.session?.user.id : nil) {
            await Billing.identify(auth.isSignedIn ? auth.session?.user.id : nil)
        }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active { Task { await auth.retryMigration() } }
        }
        .onChange(of: auth.session?.user.id) {
            data.reset()
            router.reset()
            guide.reset()
            tour.active = false
        }
        .onAppear {
            auth.beforeSignOut = { [api = auth.api] in
                await Push.shared.unregister(api: api)
                await Billing.identify(nil)
            }
            guide.onFinish = { [data] lessonId in
                Task { await data.completeTask(lessonId) }
            }
            tour.onDone = { [data] _ in
                Task {
                    await data.markFirstRun("tour")
                    data.profile.invalidate()
                }
            }
        }
        .id(l10n.language)
        .background(SceneInstaller { ToastCenter.shared.install(in: $0) })
    }

    private enum OnboardingState {
        case loading, show, done
    }

    private func onboardingState(_ userId: String) -> OnboardingState {
        if onboarded == userId || UserDefaults.standard.bool(forKey: Self.onboardingKey(userId)) { return .done }
        if data.profile.error != nil { return .done }
        guard let profile = data.profile.data else { return .loading }
        if profile.onboardingDone {
            UserDefaults.standard.set(true, forKey: Self.onboardingKey(userId))
            return .done
        }
        return .show
    }

    private func finishOnboarding(_ userId: String) {
        UserDefaults.standard.set(true, forKey: Self.onboardingKey(userId))
        data.profile.update { profile in
            var profile = profile
            profile.onboardingDone = true
            return profile
        }
        onboarded = userId
        Task { await data.markFirstRun("onboarding") }
    }
}
