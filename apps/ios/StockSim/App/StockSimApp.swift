import SwiftUI

@main
struct StockSimApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) private var delegate
    @State private var auth: AuthStore
    @State private var data: AppData
    @State private var router = Router()
    @State private var guide = TaskGuide()
    @State private var tour = TourStore()
    @State private var theme = ThemeStore()
    @State private var l10n = L10n.shared

    init() {
        let auth = AuthStore()
        _auth = State(initialValue: auth)
        _data = State(initialValue: AppData(api: auth.api))
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(auth)
                .environment(data)
                .environment(router)
                .environment(guide)
                .environment(tour)
                .environment(theme)
                .preferredColorScheme(theme.value.scheme)
                .environment(l10n)
                .environment(\.locale, l10n.locale)
                .tint(Palette.brand)
                .task { await auth.start() }
                .onOpenURL { auth.handle(url: $0) }
        }
    }
}
