import SwiftUI

enum AuthRoute: Hashable {
    case signUp
    case verify(email: String)
    case forgot(email: String?)
    case legal(LegalTab)
}

struct AuthFlow: View {
    @State private var path: [AuthRoute] = []

    var body: some View {
        NavigationStack(path: $path) {
            SignInView(path: $path)
                .navigationDestination(for: AuthRoute.self) { route in
                    switch route {
                    case .signUp: SignUpView(path: $path)
                    case let .verify(email): VerifyEmailView(email: email)
                    case let .forgot(email): ForgotPasswordView(initialEmail: email ?? "", path: $path)
                    case let .legal(tab): LegalView(initialTab: tab)
                    }
                }
        }
    }
}
