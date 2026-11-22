import SwiftUI

enum LegalTab: String, Hashable, CaseIterable {
    case terms, privacy
}

struct LegalView: View {
    @Environment(L10n.self) private var l10n
    @State private var tab: LegalTab
    private static let sectionCount = 4
    private static let updated = DateComponents(calendar: .current, year: 2026, month: 9, day: 1).date ?? .now

    init(initialTab: LegalTab = .terms) {
        _tab = State(initialValue: initialTab)
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.xl) {
                Picker("", selection: $tab) {
                    Text(t("legal.terms")).tag(LegalTab.terms)
                    Text(t("legal.privacy")).tag(LegalTab.privacy)
                }
                .pickerStyle(.segmented)

                VStack(alignment: .leading, spacing: Spacing.md) {
                    Text(t("legal.updated", ["date": LegalView.updated.formatted(.dateTime.month(.wide).year().locale(l10n.locale))]))
                        .textStyle(.caption, color: Palette.muted)
                    Text(t("legal.notice"))
                        .textStyle(.body)
                        .lineSpacing(4)
                        .padding(14)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(Palette.brandSubtle, in: .rect(cornerRadius: Radius.control))
                }

                ForEach(1...LegalView.sectionCount, id: \.self) { index in
                    VStack(alignment: .leading, spacing: 6) {
                        Text("\(index). \(t("legal.\(tab.rawValue)Title\(index)"))").textStyle(.emphasis)
                        Text(t("legal.\(tab.rawValue)Body\(index)", ["email": AppConfig.supportEmail]))
                            .textStyle(.body, color: Palette.muted)
                            .lineSpacing(6)
                    }
                }

                Link(destination: URL(string: "mailto:\(AppConfig.supportEmail)")!) {
                    (Text(t("legal.questions")).foregroundStyle(Palette.muted)
                        + Text(AppConfig.supportEmail).foregroundStyle(Palette.brandText).fontWeight(.medium))
                        .font(.system(size: 15))
                        .multilineTextAlignment(.leading)
                }
            }
            .padding(Spacing.lg)
        }
        .background(Palette.bg)
        .navigationTitle(t("legal.title"))
        .navigationBarTitleDisplayMode(.inline)
    }
}
