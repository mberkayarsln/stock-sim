import SwiftUI

struct RootView: View {
    @Environment(AuthStore.self) private var auth
    @Environment(L10n.self) private var l10n
    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router

    var body: some View {
        Group {
            if auth.loading {
                ProgressView()
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .background(Palette.bg)
            } else if auth.isSignedIn {
                MainTabView()
                    .transition(.opacity)
            } else {
                AuthFlow()
                    .transition(.opacity)
            }
        }
        .animation(.easeInOut(duration: 0.2), value: auth.isSignedIn)
        .animation(.easeInOut(duration: 0.2), value: auth.loading)
        .onChange(of: auth.session?.user.id) {
            data.reset()
            router.reset()
        }
        .id(l10n.language)
        .background(SceneInstaller { ToastCenter.shared.install(in: $0) })
    }
}
