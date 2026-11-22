import SwiftUI

struct SignInView: View {
    @Environment(AuthStore.self) private var auth
    @Binding var path: [AuthRoute]

    @State private var email = ""
    @State private var password = ""
    @State private var loading = false
    @State private var guestLoading = false
    @State private var touchedEmail = false
    @State private var touchedPassword = false
    @State private var submitted = false
    @FocusState private var focus: Field?

    private enum Field { case email, password }

    private var emailError: String? {
        let trimmed = email.trimmingCharacters(in: .whitespaces)
        if trimmed.isEmpty { return t("validation.emailRequired") }
        return Validation.isValidEmail(trimmed) ? nil : t("validation.emailInvalid")
    }

    private var passwordError: String? {
        password.isEmpty ? t("validation.passwordRequired") : nil
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.xl) {
                HStack(spacing: Spacing.sm) {
                    Image("Logo").resizable().frame(width: 32, height: 32).clipShape(.rect(cornerRadius: 8))
                    Text("Stock Market Simulator").textStyle(.emphasis)
                }

                VStack(alignment: .leading, spacing: Spacing.sm) {
                    Text(t("auth.headline")).textStyle(.display)
                    Text(t("auth.subtitle")).textStyle(.body, color: Palette.muted)
                }
                .padding(.top, Spacing.lg)

                ProviderButtons()

                OrDivider(label: t("auth.orEmail"))

                VStack(alignment: .leading, spacing: Spacing.md) {
                    FieldBox(label: t("auth.email"), error: (touchedEmail || submitted) ? emailError : nil) {
                        TextField(t("auth.emailPlaceholder"), text: $email)
                            .keyboardType(.emailAddress)
                            .textContentType(.emailAddress)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .submitLabel(.next)
                            .focused($focus, equals: .email)
                            .onSubmit { focus = .password }
                    }
                    FieldBox(label: t("auth.password"), error: (touchedPassword || submitted) ? passwordError : nil) {
                        PasswordField(placeholder: t("auth.passwordPlaceholder"), text: $password)
                            .submitLabel(.go)
                            .focused($focus, equals: .password)
                            .onSubmit(signIn)
                    }
                    HStack {
                        Spacer()
                        Button(t("auth.forgot")) {
                            focus = nil
                            let trimmed = email.trimmingCharacters(in: .whitespaces)
                            path.append(.forgot(email: Validation.isValidEmail(trimmed) ? trimmed : nil))
                        }
                        .font(.system(size: 15, weight: .medium))
                        .foregroundStyle(Palette.brandText)
                    }
                }

                PrimaryButton(title: t("auth.signIn"), loading: loading, action: signIn)

                VStack(spacing: Spacing.lg) {
                    Button {
                        path.append(.signUp)
                    } label: {
                        (Text(t("auth.noAccount")).foregroundStyle(Palette.muted)
                            + Text(t("auth.signUp")).foregroundStyle(Palette.brandText).fontWeight(.medium))
                            .font(.system(size: 15))
                    }
                    Button(action: guest) {
                        if guestLoading {
                            ProgressView()
                        } else {
                            Text(t("guest.continue")).underline().textStyle(.bodyMedium, color: Palette.muted)
                        }
                    }
                    .frame(minHeight: 24)
                    .disabled(guestLoading)
                }
                .frame(maxWidth: .infinity)
                .padding(.top, Spacing.lg)
            }
            .padding(.horizontal, Spacing.xl)
            .padding(.top, Spacing.sm)
            .padding(.bottom, Spacing.xxl)
        }
        .scrollDismissesKeyboard(.interactively)
        .background(Palette.bg)
        .toolbar(.hidden, for: .navigationBar)
        .onChange(of: focus) { old, _ in
            if old == .email { touchedEmail = true }
            if old == .password { touchedPassword = true }
        }
    }

    private func signIn() {
        submitted = true
        guard emailError == nil, passwordError == nil, !loading else { return }
        let address = email.trimmingCharacters(in: .whitespaces)
        loading = true
        Task {
            defer { loading = false }
            do {
                try await auth.signIn(email: address, password: password)
            } catch where AuthErrors.code(of: error) == "email_not_confirmed" {
                path.append(.verify(email: address))
            } catch {
                ToastCenter.shared.show(AuthErrors.message(error))
            }
        }
    }

    private func guest() {
        guard !guestLoading else { return }
        guestLoading = true
        Task {
            defer { guestLoading = false }
            do {
                try await auth.continueAsGuest()
            } catch {
                ToastCenter.shared.show(AuthErrors.message(error))
            }
        }
    }
}
