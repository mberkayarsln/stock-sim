import SwiftUI

struct LearnScreen: View {
    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @State private var expanded: Int? = 1
    @State private var milestone = false

    private static let milestoneKey = "pro.milestoneSeen"

    var body: some View {
        let overview = data.educationOverview
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                TipCard(screen: .learn)
                    .padding(.horizontal, 16)
                    .padding(.bottom, 8)

                if let data = overview.data {
                    content(data, refetch: { Task { await overview.refetch() } })
                } else if overview.isLoading {
                    ListRowSkeleton(count: 5)
                }
            }
            .padding(.bottom, 24)
        }
        .background(Palette.bg)
        .navigationTitle(t("learn.title"))
        .refreshable { await overview.refetch() }
        .observe(overview)
        .onChange(of: overview.data?.continue?.pro == true, initial: true) { _, invite in
            if invite, !UserDefaults.standard.bool(forKey: Self.milestoneKey) { milestone = true }
        }
        .fullScreenCover(isPresented: $milestone, onDismiss: {
            UserDefaults.standard.set(true, forKey: Self.milestoneKey)
        }) {
            let proLevels = (overview.data?.levels ?? []).filter(\.isPro)
            ProMilestoneView(next: Array(proLevels.prefix(3)), remaining: max(0, proLevels.count - 3)) { milestone = false }
        }
    }

    @ViewBuilder
    private func content(_ data: EducationOverview, refetch: @escaping () -> Void) -> some View {
        let proLevels = data.levels.filter(\.isPro)

        StreakCard(program: data.program, onUnlock: refetch)
            .padding(.horizontal, 16)
            .padding(.top, 12)
        Text(t("learn.completed", ["done": data.completedCount, "total": data.totalCount]))
            .textStyle(.caption, color: Palette.muted)
            .padding(.horizontal, 16)
            .padding(.top, 10)

        if let next = data.continue {
            VStack(alignment: .leading, spacing: 12) {
                if next.pro == true {
                    HStack(spacing: 12) {
                        Illustration(name: "pro-milestone", width: 56)
                        VStack(alignment: .leading, spacing: 4) {
                            Text(t("pro.milestone.title")).textStyle(.emphasis)
                            Text(t("pro.milestone.invite", ["n": proLevels.first?.n ?? 6, "title": proLevels.first?.title ?? ""]))
                                .textStyle(.body, color: Palette.muted)
                        }
                    }
                    PrimaryButton(title: t("pro.explore")) { router.showPaywall() }
                } else {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(t("learn.continueMeta", ["level": next.levelTitle, "code": next.code])).textStyle(.caption, color: Palette.muted)
                        Text(next.title).textStyle(.section)
                        Text(next.goal).textStyle(.body, color: Palette.muted)
                    }
                    PrimaryButton(title: t("learn.continue")) { router.openLesson(next.lessonId) }
                }
            }
            .padding(16)
            .background(Palette.surface, in: .rect(cornerRadius: Radius.card))
            .padding(.horizontal, 16)
            .padding(.top, 20)
        }

        Text(t("learn.levels"))
            .textStyle(.emphasis)
            .padding(.horizontal, 16)
            .padding(.top, 28)
            .padding(.bottom, 8)
        VStack(spacing: 0) {
            Hairline()
            ForEach(data.levels) { level in
                LevelRow(
                    level: level,
                    open: expanded == level.n,
                    onToggle: {
                        if level.isPro && level.locked {
                            showLevelLock(level)
                        } else {
                            withAnimation(.snappy) { expanded = expanded == level.n ? nil : level.n }
                        }
                    },
                    onLesson: { open($0, level: level) }
                )
                Hairline()
            }
        }

        Text(t("common.notAdvice"))
            .textStyle(.caption, color: Palette.muted)
            .padding(.horizontal, 16)
            .padding(.top, 20)
    }

    private func open(_ lesson: LessonListItem, level: LevelView) {
        if lesson.isPro {
            showLevelLock(level)
            return
        }
        guard !lesson.locked else { return }
        router.openLesson(lesson.id, toTask: lesson.taskPending)
    }

    private func showLevelLock(_ level: LevelView) {
        router.showPro("LESSONS", level: ProLevelContext(n: level.n, title: level.title, lessons: level.lessonCount))
    }
}

private struct LevelRow: View {
    let level: LevelView
    let open: Bool
    let onToggle: () -> Void
    let onLesson: (LessonListItem) -> Void

    var body: some View {
        let canOpen = !level.soon && (!level.locked || level.isPro)
        VStack(spacing: 0) {
            Button { if canOpen { onToggle() } } label: {
                HStack(spacing: 12) {
                    if level.n <= 16 {
                        Illustration(name: "level-\(level.n)", width: 40).opacity(level.soon || level.locked ? 0.45 : 1)
                    } else {
                        Text("\(level.n)")
                            .font(.system(size: 15, weight: .semibold))
                            .foregroundStyle(Palette.muted)
                            .frame(width: 36, height: 36)
                            .background(Palette.surface, in: .rect(cornerRadius: 10))
                    }
                    VStack(alignment: .leading, spacing: 2) {
                        Text(level.title).textStyle(.bodyMedium)
                        Text(level.soon ? level.sub : t("learn.levelProgress", ["done": level.completedCount, "total": level.lessonCount, "sub": level.sub]))
                            .textStyle(.caption, color: Palette.muted)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    if level.soon {
                        Text(t("learn.soon"))
                            .textStyle(.micro, color: Palette.muted)
                            .padding(.horizontal, 10)
                            .padding(.vertical, 4)
                            .background(Palette.surface, in: .rect(cornerRadius: 8))
                    } else if level.isPro {
                        ProBadge()
                    } else if level.locked {
                        Image(systemName: "lock").font(.system(size: 13, weight: .medium)).foregroundStyle(Palette.muted)
                    } else {
                        Image(systemName: "chevron.down")
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(Palette.muted)
                            .rotationEffect(.degrees(open ? 180 : 0))
                    }
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 10)
                .frame(minHeight: 64)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)

            if open && canOpen && !(level.isPro && level.locked) {
                VStack(spacing: 0) {
                    ForEach(level.lessons) { lesson in
                        Button { onLesson(lesson) } label: { LessonRow(lesson: lesson) }
                            .buttonStyle(.plain)
                            .disabled(lesson.locked && !lesson.isPro)
                    }
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 8)
            }
        }
    }
}

private struct LessonRow: View {
    let lesson: LessonListItem

    var body: some View {
        let fullyDone = lesson.completed && !lesson.taskPending
        HStack(spacing: 12) {
            ZStack {
                Circle()
                    .strokeBorder(lesson.completed || lesson.current ? Palette.brand : Palette.border, lineWidth: 1.5)
                    .background(Circle().fill(fullyDone ? Palette.brand : .clear))
                if fullyDone {
                    Image(systemName: "checkmark").font(.system(size: 8, weight: .heavy)).foregroundStyle(.white)
                } else if lesson.taskPending {
                    Image(systemName: "checkmark").font(.system(size: 8, weight: .heavy)).foregroundStyle(Palette.brand)
                } else if lesson.current {
                    Circle().fill(Palette.brand).frame(width: 8, height: 8)
                }
            }
            .frame(width: 18, height: 18)
            VStack(alignment: .leading, spacing: 2) {
                (Text(lesson.code).foregroundStyle(Palette.muted).monospacedDigit() + Text("  " + lesson.title).foregroundStyle(lesson.locked || lesson.isPro ? Palette.muted : Palette.text))
                    .font(.system(size: 15))
                Text(t("common.minutes", ["n": lesson.duration])).textStyle(.caption, color: Palette.muted, tabular: true)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            if lesson.isPro {
                ProBadge()
            } else if lesson.locked {
                Image(systemName: "lock").font(.system(size: 13, weight: .medium)).foregroundStyle(Palette.muted)
            }
        }
        .padding(.leading, 10)
        .frame(minHeight: 52)
        .contentShape(Rectangle())
    }
}
