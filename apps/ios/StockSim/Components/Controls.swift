import SwiftUI

struct PrimaryButton: View {
    let title: String
    var loadingTitle: String?
    var loading = false
    var disabled = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: Spacing.sm) {
                if loading { ProgressView().tint(.white) }
                if !loading || loadingTitle != nil {
                    Text(loading ? loadingTitle ?? title : title)
                        .font(.system(size: TextStyle.emphasis.size, weight: .semibold))
                }
            }
            .frame(maxWidth: .infinity)
        }
        .prominentStyle()
        .controlSize(.large)
        .disabled(disabled || loading)
    }
}

struct SecondaryButton<Label: View>: View {
    let action: () -> Void
    @ViewBuilder let label: () -> Label

    var body: some View {
        Button(action: action) {
            label()
                .font(.system(size: TextStyle.emphasis.size, weight: .semibold))
                .foregroundStyle(Palette.text)
                .frame(maxWidth: .infinity)
        }
        .secondaryStyle()
        .controlSize(.large)
    }
}

extension View {
    @ViewBuilder
    func prominentStyle() -> some View {
        if #available(iOS 26, *) {
            buttonStyle(.glassProminent).tint(Palette.brand)
        } else {
            buttonStyle(.borderedProminent).tint(Palette.brand).buttonBorderShape(.roundedRectangle(radius: Radius.control))
        }
    }

    @ViewBuilder
    func secondaryStyle() -> some View {
        if #available(iOS 26, *) {
            buttonStyle(.glass)
        } else {
            buttonStyle(.bordered).tint(Palette.muted).buttonBorderShape(.roundedRectangle(radius: Radius.control))
        }
    }
}

extension View {
    func bottomBar() -> some View {
        padding(.horizontal, 16)
            .padding(.top, 12)
            .padding(.bottom, 8)
            .background(Palette.bg)
    }

    @ViewBuilder
    func circleSurface() -> some View {
        if #available(iOS 26, *) {
            glassEffect(.regular.interactive(), in: .circle)
        } else {
            background(Palette.surface, in: Circle())
        }
    }

    func groupedBackground() -> some View {
        scrollContentBackground(.hidden).background(Palette.bg)
    }

    func surfaceRows() -> some View {
        listRowBackground(Palette.surface).listRowSeparatorTint(Palette.border)
    }
}

struct FieldBox<Content: View>: View {
    let label: String
    var error: String?
    @ViewBuilder let content: () -> Content

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(label).textStyle(.caption, color: Palette.muted)
            content()
                .font(.system(size: 15))
                .foregroundStyle(Palette.text)
                .padding(.horizontal, 14)
                .frame(height: 48)
                .background(Palette.surface, in: .rect(cornerRadius: Radius.control))
                .overlay(RoundedRectangle(cornerRadius: Radius.control).stroke(error == nil ? Palette.border : Palette.down))
            if let error {
                Text(error).textStyle(.caption, color: Palette.down)
            }
        }
    }
}

struct PasswordField: View {
    let placeholder: String
    @Binding var text: String
    var newPassword = false
    @State private var visible = false

    var body: some View {
        HStack(spacing: 0) {
            Group {
                if visible {
                    TextField(placeholder, text: $text)
                } else {
                    SecureField(placeholder, text: $text)
                }
            }
            .textContentType(newPassword ? .newPassword : .password)
            .textInputAutocapitalization(.never)
            .autocorrectionDisabled()
            Button(visible ? t("common.hide") : t("common.show")) { visible.toggle() }
                .font(.system(size: 15, weight: .medium))
                .foregroundStyle(Palette.brandText)
                .padding(.leading, Spacing.sm)
        }
    }
}

struct PasswordRulesView: View {
    let password: String
    var highlightMissing = false

    var body: some View {
        let rules = Validation.passwordRules(password)
        HStack(spacing: 14) {
            rule(t("auth.ruleLength"), ok: rules.length)
            rule(t("auth.ruleDigit"), ok: rules.digit)
            rule(t("auth.ruleUpper"), ok: rules.upper)
        }
        .padding(.top, Spacing.xs)
    }

    private func rule(_ label: String, ok: Bool) -> some View {
        let color = ok ? Palette.brandText : highlightMissing ? Palette.down : Palette.muted
        return HStack(spacing: 4) {
            Image(systemName: ok ? "checkmark" : "circle.fill")
                .font(.system(size: ok ? 11 : 4, weight: .bold))
                .frame(width: 12)
            Text(label).fontWeight(ok ? .medium : .regular)
        }
        .font(.system(size: TextStyle.caption.size))
        .foregroundStyle(color)
    }
}

struct OrDivider: View {
    let label: String

    var body: some View {
        HStack(spacing: Spacing.md) {
            Rectangle().fill(Palette.border).frame(height: 1)
            Text(label).textStyle(.caption, color: Palette.muted).fixedSize()
            Rectangle().fill(Palette.border).frame(height: 1)
        }
    }
}

struct GoogleMark: View {
    var body: some View {
        Text("G").font(.system(size: 17, weight: .bold))
    }
}
