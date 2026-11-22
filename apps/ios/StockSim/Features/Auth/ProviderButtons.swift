import AuthenticationServices
import SwiftUI

struct ProviderButtons: View {
    @Environment(AuthStore.self) private var auth
    @Environment(\.colorScheme) private var scheme
    var appleLabel: SignInWithAppleButton.Label = .continue
    @State private var nonce = ""

    var body: some View {
        VStack(spacing: Spacing.sm) {
            SignInWithAppleButton(appleLabel) { request in
                let pair = AppleNonce.make()
                nonce = pair.raw
                request.requestedScopes = [.fullName, .email]
                request.nonce = pair.hashed
            } onCompletion: { result in
                switch result {
                case let .success(authorization):
                    guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential else { return }
                    let raw = nonce
                    Task {
                        do {
                            try await auth.signInWithApple(credential, nonce: raw)
                        } catch {
                            ToastCenter.shared.show(AuthErrors.message(error))
                        }
                    }
                case let .failure(error):
                    if !AuthErrors.isCancel(error) {
                        ToastCenter.shared.show(t("auth.appleFailed"))
                    }
                }
            }
            .signInWithAppleButtonStyle(scheme == .dark ? .white : .black)
            .frame(height: 52)
            .clipShape(Capsule())

            SecondaryButton {
                Task {
                    do {
                        try await auth.signInWithGoogle()
                    } catch where !AuthErrors.isCancel(error) {
                        ToastCenter.shared.show(AuthErrors.message(error))
                    } catch {}
                }
            } label: {
                HStack(spacing: Spacing.sm) {
                    GoogleMark()
                    Text(t("auth.continueGoogle"))
                }
            }
        }
    }
}
