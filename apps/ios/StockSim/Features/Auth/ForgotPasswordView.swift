import SwiftUI

struct ForgotPasswordView: View {
    @Environment(AuthStore.self) private var auth
    @Binding var path: [AuthRoute]

    private enum Step { case email, code, password }

    @State private var step: Step = .email
    @State private var email: String
    @State private var sentTo = ""
    @State private var code = ""
    @State private var codeError = false
    @State private var password = ""
    @State private var confirm = ""
    @State private var loading = false
    @State private var resent = false
    @FocusState private var emailFocused: Bool

    init(initialEmail: String, path: Binding<[AuthRoute]>) {
        _email = State(initialValue: initialEmail)
        _path = path
    }

    private var mismatch: Bool { !confirm.isEmpty && confirm != password }
    private var passwordValid: Bool { Validation.isStrongPassword(password) && password == confirm }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.xl) {
                switch step {
                case .email: emailStep
                case .code: codeStep
                case .password: passwordStep
                }
            }
            .padding(.horizontal, Spacing.xl)
            .padding(.top, Spacing.sm)
            .padding(.bottom, Spacing.xxl)
        }
        .background(Palette.bg)
        .navigationBarTitleDisplayMode(.inline)
        .navigationBarBackButtonHidden(step != .email)
        .toolbar {
            if step != .email {
                ToolbarItem(placement: .topBarLeading) {
                    Button(action: goBack) {
                        Image(systemName: "chevron.left")
                    }
                }
            }
        }
        .onAppear { if email.isEmpty { emailFocused = true } }
        .onDisappear { auth.recovering = false }
    }

    private var emailStep: some View {
        Group {
            VStack(alignment: .leading, spacing: Spacing.sm) {
                AuthTitle(t("forgot.title"))
                Text(t("forgot.subtitle")).textStyle(.body, color: Palette.muted).lineSpacing(4)
            }
            FieldBox(label: t("auth.email")) {
                TextField(t("auth.emailPlaceholder"), text: $email)
                    .keyboardType(.emailAddress)
                    .textContentType(.emailAddress)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .submitLabel(.send)
                    .focused($emailFocused)
                    .onSubmit(requestCode)
            }
            PrimaryButton(title: t("forgot.send"), loading: loading, disabled: !Validation.isValidEmail(email), action: requestCode)
            ResendFooter(prompt: t("forgot.remembered"), action: t("auth.signIn")) { path.removeLast() }
        }
    }

    private var codeStep: some View {
        Group {
            VStack(alignment: .leading, spacing: Spacing.sm) {
                AuthTitle(t("forgot.codeTitle"))
                (Text(t("forgot.codePrefix"))
                    + Text(sentTo).fontWeight(.semibold).foregroundStyle(Palette.text)
                    + Text(t("forgot.codeSuffix")))
                    .textStyle(.body, color: Palette.muted)
                    .lineSpacing(4)
            }
            VStack(alignment: .leading, spacing: 6) {
                CodeField(code: $code, error: codeError, disabled: loading, onSubmit: verifyCode)
                    .onChange(of: code) { codeError = false }
                if codeError {
                    Text(t("verify.invalid")).textStyle(.caption, color: Palette.down)
                }
            }
            PrimaryButton(
                title: t("forgot.continue"),
                loadingTitle: t("verify.verifying"),
                loading: loading,
                disabled: code.count != CodeField.length,
                action: verifyCode
            )
            ResendFooter(prompt: t("forgot.notReceived"), action: resent ? t("forgot.resent") : t("forgot.resend"), onTap: resend)
        }
    }

    private var passwordStep: some View {
        Group {
            VStack(alignment: .leading, spacing: Spacing.sm) {
                AuthTitle(t("forgot.passwordTitle"))
                Text(t("forgot.passwordSubtitle")).textStyle(.body, color: Palette.muted).lineSpacing(4)
            }
            VStack(alignment: .leading, spacing: Spacing.md) {
                FieldBox(label: t("security.newPassword")) {
                    PasswordField(placeholder: t("forgot.passwordPlaceholder"), text: $password, newPassword: true)
                }
                VStack(alignment: .leading, spacing: 0) {
                    FieldBox(label: t("security.confirmPassword"), error: mismatch ? t("security.mismatch") : nil) {
                        SecureField(t("forgot.confirmPlaceholder"), text: $confirm)
                            .textContentType(.newPassword)
                            .textInputAutocapitalization(.never)
                    }
                    PasswordRulesView(password: password)
                }
            }
            PrimaryButton(title: t("forgot.save"), loading: loading, disabled: !passwordValid, action: savePassword)
        }
    }

    private func requestCode() {
        guard Validation.isValidEmail(email), !loading else { return }
        let address = email.trimmingCharacters(in: .whitespaces)
        loading = true
        Task {
            defer { loading = false }
            do {
                try await auth.sendRecovery(email: address)
                sentTo = address
                code = ""
                codeError = false
                step = .code
            } catch {
                ToastCenter.shared.show(AuthErrors.message(error))
            }
        }
    }

    private func resend() {
        guard !loading else { return }
        Task {
            do {
                try await auth.sendRecovery(email: sentTo)
                resent = true
                try? await Task.sleep(for: .seconds(3))
                resent = false
            } catch {
                ToastCenter.shared.show(AuthErrors.message(error))
            }
        }
    }

    private func verifyCode() {
        guard code.count == CodeField.length, !loading else { return }
        loading = true
        auth.recovering = true
        Task {
            defer { loading = false }
            do {
                try await auth.verifyRecovery(email: sentTo, code: code)
                step = .password
            } catch where AuthErrors.isExpiredCode(error) {
                auth.recovering = false
                codeError = true
            } catch {
                auth.recovering = false
                ToastCenter.shared.show(AuthErrors.message(error))
            }
        }
    }

    private func savePassword() {
        guard passwordValid, !loading else { return }
        loading = true
        Task {
            defer { loading = false }
            do {
                try await auth.updatePassword(password)
                ToastCenter.shared.show(t("security.updated"))
                auth.recovering = false
            } catch {
                ToastCenter.shared.show(AuthErrors.message(error))
            }
        }
    }

    private func goBack() {
        switch step {
        case .email:
            path.removeLast()
        case .code:
            step = .email
        case .password:
            Task {
                await auth.signOutLocally()
                auth.recovering = false
                path.removeLast()
            }
        }
    }
}
