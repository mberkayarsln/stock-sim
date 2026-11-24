import SwiftUI

struct InsightCard: View {
    let symbol: String

    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @State private var requested = false

    var body: some View {
        let entitlements = data.entitlements
        let limited = entitlements.data?.limited == true
        let query = data.insight(symbol)
        let cached = query.data != nil
        let run = entitlements.data != nil && (!limited || requested || cached)
        let quota = entitlements.data?.insights
        let left = quota?.limit.map { max(0, $0 - (quota?.used ?? 0)) }
        let locked = query.error.flatMap { ProError.feature(of: $0) } == "AI" || (limited && !run && left == 0)

        Group {
            if locked || (limited && !run && entitlements.data != nil) {
                gate(locked: locked, quota: quota, left: left)
            } else if entitlements.data == nil || (run && query.data == nil && query.error == nil) {
                skeleton
            } else if let insight = query.data ?? nil {
                content(insight, pro: entitlements.data?.pro.active == true)
            }
        }
        .padding(.horizontal, 16)
        .padding(.top, 32)
        .padding(.bottom, 24)
        .observe(entitlements)
        .modifier(InsightObserver(query: query, run: run))
        .onChange(of: query.data != nil) { _, loaded in
            if requested, loaded { entitlements.invalidate() }
        }
    }

    private func gate(locked: Bool, quota: Quota?, left: Int?) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 8) {
                Illustration(name: "insight-ai", width: 30)
                Text(t("insight.titleAi")).textStyle(.emphasis).frame(maxWidth: .infinity, alignment: .leading)
                if locked { Image(systemName: "lock").font(.system(size: 14)).foregroundStyle(Palette.muted) }
            }
            if locked {
                VStack(alignment: .leading, spacing: 2) {
                    Text(t("pro.ai.usedTitle", ["total": quota?.limit ?? 3])).textStyle(.body).fontWeight(.semibold)
                    Text(t("pro.ai.usedBody")).textStyle(.caption, color: Palette.muted)
                }
                gateButton(t("pro.explore")) { router.showPaywall() }
            } else {
                Text(t("pro.ai.desc")).textStyle(.body, color: Palette.muted)
                gateButton(t("pro.ai.analyze")) { requested = true }
                if let left, let limit = quota?.limit {
                    QuotaPips(left: left, total: limit, label: t("pro.quota.aiLeft", ["count": left], count: left))
                        .frame(maxWidth: .infinity)
                }
            }
            Text(t("pro.ai.notAdvice")).textStyle(.caption, color: Palette.muted)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Palette.surface, in: .rect(cornerRadius: 16))
    }

    private func gateButton(_ title: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(Palette.brandText)
                .frame(maxWidth: .infinity)
                .frame(height: 44)
                .background(Palette.bg, in: .rect(cornerRadius: 12))
                .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(Palette.border))
        }
        .buttonStyle(.plain)
    }

    private var skeleton: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Skeleton(width: 30, height: 30, radius: 15, color: Palette.border)
                Skeleton(width: 96, height: 17, color: Palette.border)
                Spacer()
                Skeleton(width: 72, height: 13, color: Palette.border)
            }
            VStack(alignment: .leading, spacing: 8) {
                Skeleton(height: 14, color: Palette.border)
                Skeleton(width: 220, height: 14, color: Palette.border)
            }
            VStack(alignment: .leading, spacing: 12) {
                ForEach([260, 220, 180], id: \.self) { width in
                    HStack(spacing: 10) {
                        Circle().fill(Palette.border).frame(width: 4, height: 4)
                        Skeleton(width: CGFloat(width), height: 14, color: Palette.border)
                    }
                }
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Palette.surface, in: .rect(cornerRadius: 16))
    }

    private func content(_ insight: InsightView, pro: Bool) -> some View {
        let ai = insight.source == "ai"
        return VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 8) {
                Illustration(name: ai ? "insight-ai" : "insight-rules", width: 30)
                Text(t(ai ? "insight.titleAi" : "insight.titleRules")).textStyle(.emphasis)
                if pro { ProBadge() }
                Spacer()
                Text(generatedAt(insight.generatedAt)).textStyle(.caption, color: Palette.muted, tabular: true)
            }
            Text(insight.summary).textStyle(.body)
            VStack(alignment: .leading, spacing: 8) {
                ForEach(insight.points, id: \.label) { point in
                    HStack(alignment: .firstTextBaseline, spacing: 10) {
                        Circle().fill(Palette.muted).frame(width: 4, height: 4).alignmentGuide(.firstTextBaseline) { $0[.bottom] + 5 }
                        (Text(point.label + ": ").fontWeight(.semibold) + Text(point.text))
                            .font(.system(size: 15))
                            .foregroundStyle(Palette.text)
                    }
                }
            }
            if let lesson = insight.relatedLesson {
                Button { router.openLesson(lesson.id) } label: {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(t(lesson.locked ? "insight.relatedLocked" : "insight.related")).textStyle(.caption, color: Palette.muted)
                        HStack {
                            Text("\(lesson.code) \(lesson.title)").textStyle(.bodyMedium, color: lesson.locked ? Palette.muted : Palette.text)
                            Spacer()
                            Image(systemName: lesson.locked ? "lock" : "chevron.right")
                                .font(.system(size: 13, weight: .semibold))
                                .foregroundStyle(Palette.muted)
                        }
                    }
                    .padding(12)
                    .background(Palette.bg, in: .rect(cornerRadius: 12))
                }
                .buttonStyle(.plain)
                .disabled(lesson.locked)
            }
            Text(t(ai ? "insight.disclaimerAi" : "insight.disclaimerRules")).textStyle(.caption, color: Palette.muted)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Palette.surface, in: .rect(cornerRadius: 16))
    }

    private func generatedAt(_ date: Date) -> String {
        let time = DateFmt.shortTime(date)
        if Calendar.current.isDateInToday(date) { return t("insight.today", ["time": time]) }
        let day = Calendar.current.component(.day, from: date)
        let month = DateFmt.months[Calendar.current.component(.month, from: date) - 1]
        return "\(day) \(month) \(time)"
    }
}

private struct InsightObserver: ViewModifier {
    let query: Query<InsightView?>
    let run: Bool

    func body(content: Content) -> some View {
        if run { content.observe(query) } else { content }
    }
}
