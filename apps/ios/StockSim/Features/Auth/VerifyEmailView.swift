import SwiftUI

struct VerifyEmailView: View {
    @Environment(AuthStore.self) private var auth
    let email: String

    @State private var code = ""
    @State private var codeError = false
    @State private var loading = false
    @State private var resent = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.xl) {
                VStack(alignment: .leading, spacing: Spacing.sm) {
                    AuthTitle(t("verify.title"))
                    (Text(t("verify.subtitlePrefix"))
                        + Text(email).fontWeight(.semibold).foregroundStyle(Palette.text)
                        + Text(t("verify.subtitleSuffix")))
                        .textStyle(.body, color: Palette.muted)
                        .lineSpacing(4)
                }
                VStack(alignment: .leading, spacing: 6) {
                    CodeField(code: $code, error: codeError, disabled: loading, onSubmit: verify)
                        .onChange(of: code) { codeError = false }
                    if codeError {
                        Text(t("verify.invalid")).textStyle(.caption, color: Palette.down)
                    }
                }
                PrimaryButton(
                    title: t("verify.submit"),
                    loadingTitle: t("verify.verifying"),
                    loading: loading,
                    disabled: code.count != CodeField.length,
                    action: verify
                )
                ResendFooter(prompt: t("verify.notReceived"), action: resent ? t("verify.resent") : t("verify.resend"), onTap: resend)
            }
            .padding(.horizontal, Spacing.xl)
            .padding(.top, Spacing.sm)
            .padding(.bottom, Spacing.xxl)
        }
        .background(Palette.bg)
        .navigationBarTitleDisplayMode(.inline)
    }

    private func verify() {
        guard code.count == CodeField.length, !loading else { return }
        loading = true
        Task {
            defer { loading = false }
            do {
                try await auth.verifySignup(email: email, code: code)
            } catch where AuthErrors.isExpiredCode(error) {
                codeError = true
            } catch {
                ToastCenter.shared.show(AuthErrors.message(error))
            }
        }
    }

    private func resend() {
        guard !loading else { return }
        Task {
            do {
                try await auth.resendSignup(email: email)
                resent = true
                try? await Task.sleep(for: .seconds(3))
                resent = false
            } catch {
                ToastCenter.shared.show(AuthErrors.message(error))
            }
        }
    }
}

struct AuthTitle: View {
    let text: String

    init(_ text: String) {
        self.text = text
    }

    var body: some View {
        Text(text)
            .font(.system(size: 28, weight: .semibold))
            .tracking(-0.56)
            .foregroundStyle(Palette.text)
    }
}

struct ResendFooter: View {
    let prompt: String
    let action: String
    let onTap: () -> Void

    var body: some View {
        Button(action: onTap) {
            (Text(prompt).foregroundStyle(Palette.muted)
                + Text(action).foregroundStyle(Palette.brandText).fontWeight(.medium))
                .font(.system(size: 15))
        }
        .frame(maxWidth: .infinity)
        .padding(.top, Spacing.lg)
    }
}
