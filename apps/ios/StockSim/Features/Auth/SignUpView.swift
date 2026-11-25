import SwiftUI

struct SignUpView: View {
    @Environment(AuthStore.self) private var auth
    @Binding var path: [AuthRoute]

    @State private var firstName = ""
    @State private var lastName = ""
    @State private var email = ""
    @State private var password = ""
    @State private var agree = false
    @State private var loading = false
    @State private var submitted = false
    @State private var touched: Set<Field> = []
    @FocusState private var focus: Field?

    private enum Field: Hashable { case firstName, lastName, email, password }

    private func nameMessage(_ value: String) -> String? {
        switch Validation.nameError(value) {
        case .required: t("validation.required")
        case .invalid: t("validation.nameInvalid")
        case .tooLong: t("validation.nameTooLong")
        case nil: nil
        }
    }

    private func error(_ field: Field) -> String? {
        switch field {
        case .firstName: return nameMessage(firstName)
        case .lastName: return nameMessage(lastName)
        case .email:
            let trimmed = email.trimmingCharacters(in: .whitespaces)
            if trimmed.isEmpty { return t("validation.emailRequired") }
            return Validation.isValidEmail(trimmed) ? nil : t("validation.emailInvalid")
        case .password:
            if password.isEmpty { return t("validation.passwordRequired") }
            return Validation.isStrongPassword(password) ? nil : t("validation.passwordWeak")
        }
    }

    private func visible(_ field: Field) -> String? {
        touched.contains(field) || submitted ? error(field) : nil
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                VStack(alignment: .leading, spacing: Spacing.sm) {
                    Text(t("auth.createAccount"))
                        .font(.system(size: 28, weight: .semibold))
                        .tracking(-0.56)
                        .foregroundStyle(Palette.text)
                    Text(t("auth.createSubtitle")).textStyle(.body, color: Palette.muted)
                }

                ProviderButtons(appleLabel: .signUp)

                OrDivider(label: t("auth.orEmail"))

                VStack(alignment: .leading, spacing: Spacing.md) {
                    HStack(alignment: .top, spacing: Spacing.md) {
                        FieldBox(label: t("auth.firstName"), error: visible(.firstName)) {
                            TextField("", text: $firstName)
                                .textContentType(.givenName)
                                .submitLabel(.next)
                                .focused($focus, equals: .firstName)
                                .onSubmit { focus = .lastName }
                        }
                        FieldBox(label: t("auth.lastName"), error: visible(.lastName)) {
                            TextField("", text: $lastName)
                                .textContentType(.familyName)
                                .submitLabel(.next)
                                .focused($focus, equals: .lastName)
                                .onSubmit { focus = .email }
                        }
                    }
                    FieldBox(label: t("auth.email"), error: visible(.email)) {
                        TextField(t("auth.emailPlaceholder"), text: $email)
                            .keyboardType(.emailAddress)
                            .textContentType(.emailAddress)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .submitLabel(.next)
                            .focused($focus, equals: .email)
                            .onSubmit { focus = .password }
                    }
                    VStack(alignment: .leading, spacing: 0) {
                        FieldBox(label: t("auth.password"), error: visible(.password)) {
                            PasswordField(placeholder: t("auth.passwordCreate"), text: $password, newPassword: true)
                                .submitLabel(.done)
                                .focused($focus, equals: .password)
                        }
                        PasswordRulesView(password: password, highlightMissing: visible(.password) != nil)
                    }
                }

                agreement

                PrimaryButton(title: t("auth.createAccount"), loading: loading, action: signUp)

                Button {
                    path.removeLast()
                } label: {
                    (Text(t("auth.haveAccount")).foregroundStyle(Palette.muted)
                        + Text(t("auth.signIn")).foregroundStyle(Palette.brandText).fontWeight(.medium))
                        .font(.system(size: 15))
                }
                .frame(maxWidth: .infinity)
                .padding(.top, Spacing.sm)
            }
            .padding(.horizontal, Spacing.xl)
            .padding(.bottom, Spacing.xxl)
        }
        .scrollDismissesKeyboard(.interactively)
        .background(Palette.bg)
        .navigationBarTitleDisplayMode(.inline)
        .onChange(of: focus) { old, _ in
            if let old { touched.insert(old) }
        }
    }

    private var agreement: some View {
        let agreeError = submitted && !agree ? t("validation.agreeRequired") : nil
        return VStack(alignment: .leading, spacing: Spacing.sm) {
            HStack(alignment: .top, spacing: Spacing.md) {
                Button {
                    agree.toggle()
                } label: {
                    Image(systemName: agree ? "checkmark.square.fill" : "square")
                        .font(.system(size: 22))
                        .foregroundStyle(agree ? Palette.brand : agreeError != nil ? Palette.down : Palette.muted)
                }
                Text(agreementText)
                    .font(.system(size: TextStyle.caption.size))
                    .foregroundStyle(Palette.muted)
                    .lineSpacing(3)
                    .environment(\.openURL, OpenURLAction { url in
                        path.append(.legal(url.host == "privacy" ? .privacy : .terms))
                        return .handled
                    })
            }
            if let agreeError {
                Text(agreeError).textStyle(.caption, color: Palette.down)
            }
        }
    }

    private var agreementText: AttributedString {
        var text = AttributedString(t("auth.agreePrefix"))
        var terms = AttributedString(t("auth.agreeTerms"))
        terms.link = URL(string: "stocksim-legal://terms")
        terms.foregroundColor = Palette.brandText
        var privacy = AttributedString(t("auth.agreePrivacy"))
        privacy.link = URL(string: "stocksim-legal://privacy")
        privacy.foregroundColor = Palette.brandText
        text += terms
        text += AttributedString(t("auth.agreeAnd"))
        text += privacy
        text += AttributedString(t("auth.agreeSuffix"))
        return text
    }

    private func signUp() {
        submitted = true
        guard [Field.firstName, .lastName, .email, .password].allSatisfy({ error($0) == nil }), agree, !loading else { return }
        let address = email.trimmingCharacters(in: .whitespaces)
        loading = true
        Task {
            defer { loading = false }
            do {
                let outcome = try await auth.signUp(
                    email: address,
                    password: password,
                    firstName: Validation.cleanName(firstName),
                    lastName: Validation.cleanName(lastName)
                )
                switch outcome {
                case .signedIn:
                    break
                case .needsCode:
                    path.removeLast()
                    path.append(.verify(email: address))
                case .alreadyRegistered:
                    ToastCenter.shared.show(t("authError.userExists"))
                }
            } catch {
                ToastCenter.shared.show(AuthErrors.message(error))
            }
        }
    }
}
