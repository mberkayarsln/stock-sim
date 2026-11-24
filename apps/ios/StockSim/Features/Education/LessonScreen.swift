import SwiftUI

struct LessonScreen: View {
    let target: LessonTarget

    @Environment(AppData.self) private var data
    @Environment(Router.self) private var router
    @Environment(TaskGuide.self) private var guide
    @Environment(\.dismiss) private var dismiss
    @State private var index = 0
    @State private var pick: (step: Int, option: Int)?
    @State private var done = false
    @State private var milestone: Int?
    @State private var wrongTick = 0
    @State private var jumped = false
    @State private var footerWidth: CGFloat = 0

    private enum Step {
        case card(LessonCard)
        case quiz(QuizQuestion, index: Int, total: Int)
        case task(LessonTask)
    }

    private static let milestoneDays = 14

    var body: some View {
        let lessonQ = data.lesson(target.id)
        Group {
            if let detail = lessonQ.data {
                if done {
                    doneView(detail)
                } else {
                    flow(detail)
                }
            } else if let error = lessonQ.error {
                errorView(error)
            } else {
                ProgressView().frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
        .background(Palette.bg)
        .observe(lessonQ, data.watchlist)
        .sensoryFeedback(.error, trigger: wrongTick)
        .onChange(of: lessonQ.data?.id, initial: true) {
            guard !jumped, target.toTask, let detail = lessonQ.data, detail.task != nil else { return }
            jumped = true
            index = steps(detail).count - 1
        }
    }

    private func steps(_ detail: LessonDetail) -> [Step] {
        var out = detail.cards.map(Step.card)
        for (i, quiz) in detail.quiz.enumerated() { out.append(.quiz(quiz, index: i, total: detail.quiz.count)) }
        if let task = detail.task { out.append(.task(task)) }
        return out
    }

    private func errorView(_ error: Error) -> some View {
        let pro = ProError.feature(of: error) == "LESSONS"
        let locked = (error as? APIError)?.status == 403
        return VStack(spacing: 16) {
            Illustration(name: pro ? "pro-locked-lessons" : locked ? "lesson-locked" : "load-error", width: 112)
            Text(pro ? t("pro.lock.lessonsTitle") : locked ? t("lesson.locked") : t("lesson.loadFailed"))
                .textStyle(.emphasis)
                .multilineTextAlignment(.center)
            Text(pro ? t("pro.lock.lessonsBody") : locked ? t("lesson.lockedDesc") : t("lesson.loadFailedDesc"))
                .textStyle(.body, color: Palette.muted)
                .multilineTextAlignment(.center)
            if pro {
                PrimaryButton(title: t("pro.explore")) { router.showPaywall() }
                Button(t("lesson.goBack")) { dismiss() }
                    .font(.system(size: 15, weight: .medium))
                    .foregroundStyle(Palette.brandText)
            } else {
                PrimaryButton(title: t("lesson.goBack")) { dismiss() }
            }
        }
        .padding(.horizontal, 32)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private func doneView(_ detail: LessonDetail) -> some View {
        VStack(spacing: 0) {
            VStack(spacing: 24) {
                Illustration(name: milestone != nil ? "milestone-14" : "lesson-complete", width: 240)
                VStack(spacing: 6) {
                    Text(milestone.map { t("celebrate.milestoneTitle", ["n": $0]) } ?? t("lesson.done"))
                        .font(.system(size: 32, weight: .semibold))
                        .tracking(-0.64)
                        .multilineTextAlignment(.center)
                    if let milestone {
                        Text(t("celebrate.milestoneBody", ["n": milestone])).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
                    }
                    Text("\(detail.code) \(detail.title)").textStyle(.emphasis, color: Palette.muted).fontWeight(.regular).multilineTextAlignment(.center)
                }
            }
            .padding(.horizontal, 24)
            .frame(maxHeight: .infinity)
            PrimaryButton(title: t("lesson.backToLearn")) {
                dismiss()
                router.reset(to: .learn)
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 28)
        }
        .sensoryFeedback(.success, trigger: done)
    }

    private func flow(_ detail: LessonDetail) -> some View {
        let steps = steps(detail)
        let current = min(index, max(steps.count - 1, 0))
        let isLast = current == steps.count - 1

        return VStack(spacing: 0) {
            HStack(spacing: 12) {
                Button { dismiss() } label: {
                    Image(systemName: "xmark").font(.system(size: 17, weight: .semibold)).foregroundStyle(Palette.text).frame(width: 44, height: 44)
                }
                .accessibilityLabel(t("common.close"))
                HStack(spacing: 4) {
                    ForEach(steps.indices, id: \.self) { i in
                        Capsule().fill(i <= current ? Palette.brand : Palette.border).frame(height: 4)
                    }
                }
                Text("\(current + 1)/\(steps.count)").textStyle(.caption, color: Palette.muted, tabular: true).frame(minWidth: 36, alignment: .trailing)
            }
            .padding(.leading, 8)
            .padding(.trailing, 16)
            .frame(height: 44)

            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    if !steps.isEmpty {
                        stepView(steps[current], detail: detail, stepIndex: current)
                    }
                }
                .padding(24)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .id(current)

            VStack(spacing: 8) {
                Text(t("common.notAdvice")).textStyle(.caption, color: Palette.muted).multilineTextAlignment(.center)
                if !steps.isEmpty {
                    footer(steps[current], detail: detail, stepIndex: current, isLast: isLast)
                }
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 16)
        }
    }

    @ViewBuilder
    private func stepView(_ step: Step, detail: LessonDetail, stepIndex: Int) -> some View {
        switch step {
        case let .card(card):
            HStack(spacing: 10) {
                Illustration(name: "level-\(detail.code.split(separator: ".").first ?? "1")", width: 32)
                Text(t("lesson.meta", ["code": detail.code, "title": detail.title, "minutes": t("common.minutes", ["n": detail.duration])]))
                    .textStyle(.caption, color: Palette.muted)
            }
            VStack(alignment: .leading, spacing: 12) {
                Text(card.title).font(.system(size: 28, weight: .semibold)).tracking(-0.56).foregroundStyle(Palette.text)
                Text(card.body).font(.system(size: 17)).lineSpacing(4).foregroundStyle(Palette.text)
            }
            if let visual = card.visual { LessonVisual(visual: visual) }
        case let .quiz(quiz, i, total):
            quizView(quiz, index: i, total: total, stepIndex: stepIndex, review: detail.completed)
        case let .task(task):
            Text(t("lesson.task")).textStyle(.caption, color: Palette.muted)
            Text(task.description).font(.system(size: 24, weight: .semibold)).tracking(-0.24).foregroundStyle(Palette.text)
            if detail.taskCompleted {
                HStack(spacing: 12) {
                    Image(systemName: "checkmark")
                        .font(.system(size: 12, weight: .bold))
                        .foregroundStyle(.white)
                        .frame(width: 24, height: 24)
                        .background(Palette.brand, in: Circle())
                    VStack(alignment: .leading, spacing: 2) {
                        Text(t("lesson.taskDone")).font(.system(size: 15, weight: .semibold)).foregroundStyle(Palette.brandText)
                        Text(t("lesson.taskDoneDesc")).textStyle(.caption)
                    }
                }
                .padding(16)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Palette.brandSubtle, in: .rect(cornerRadius: 12))
            } else {
                HStack(spacing: 12) {
                    Circle()
                        .strokeBorder(Palette.muted, style: StrokeStyle(lineWidth: 1.5, dash: [3, 3]))
                        .frame(width: 24, height: 24)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(t("lesson.waiting")).textStyle(.bodyMedium)
                        Text(t("lesson.taskHint")).textStyle(.caption, color: Palette.muted)
                    }
                }
                .padding(16)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Palette.surface, in: .rect(cornerRadius: 12))
                Text(t("lesson.taskOptional")).textStyle(.body, color: Palette.muted)
            }
        }
    }

    private func selected(_ quiz: QuizQuestion, stepIndex: Int, review: Bool) -> Int? {
        if review { return quiz.correct }
        return pick?.step == stepIndex ? pick?.option : nil
    }

    @ViewBuilder
    private func quizView(_ quiz: QuizQuestion, index i: Int, total: Int, stepIndex: Int, review: Bool) -> some View {
        let selected = selected(quiz, stepIndex: stepIndex, review: review)
        let correct = selected == quiz.correct
        let wrong = selected != nil && !correct

        Text(t("lesson.question", ["n": i + 1, "total": total])).textStyle(.caption, color: Palette.muted)
        Text(quiz.question).font(.system(size: 24, weight: .semibold)).tracking(-0.24).foregroundStyle(Palette.text)
        VStack(spacing: 8) {
            ForEach(quiz.options.indices, id: \.self) { option in
                let isSelected = selected == option
                let isCorrect = correct && isSelected
                let isWrong = wrong && isSelected
                Button {
                    if option != quiz.correct { wrongTick += 1 }
                    withAnimation(.snappy) { pick = (stepIndex, option) }
                } label: {
                    HStack(spacing: 12) {
                        Text(quiz.options[option]).font(.system(size: 17)).foregroundStyle(Palette.text).frame(maxWidth: .infinity, alignment: .leading)
                        if isCorrect {
                            Image(systemName: "checkmark").font(.system(size: 14, weight: .bold)).foregroundStyle(Palette.brandText)
                        } else if isWrong {
                            Image(systemName: "xmark").font(.system(size: 14, weight: .bold)).foregroundStyle(Palette.down)
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 12)
                    .frame(minHeight: 56)
                    .background(isCorrect ? Palette.brandSubtle : .clear, in: .rect(cornerRadius: 12))
                    .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(isCorrect ? Palette.brand : isWrong ? Palette.down : Palette.border, lineWidth: 1.5))
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .disabled(correct)
                .opacity(correct && !isSelected ? 0.4 : 1)
            }
        }
        if wrong {
            VStack(alignment: .leading, spacing: 6) {
                Text(t("lesson.wrong")).font(.system(size: 15, weight: .semibold)).foregroundStyle(Palette.text)
                Text(t("lesson.wrongDesc")).textStyle(.body, color: Palette.muted)
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Palette.surface, in: .rect(cornerRadius: 12))
        } else if correct {
            VStack(alignment: .leading, spacing: 6) {
                Text(t("lesson.correct")).font(.system(size: 15, weight: .semibold)).foregroundStyle(Palette.brandText)
                Text(quiz.explanation).textStyle(.body)
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Palette.brandSubtle, in: .rect(cornerRadius: 12))
        }
    }

    @ViewBuilder
    private func footer(_ step: Step, detail: LessonDetail, stepIndex: Int, isLast: Bool) -> some View {
        switch step {
        case let .task(task):
            if detail.taskCompleted {
                PrimaryButton(title: t("lesson.finish")) { finish() }
            } else {
                PrimaryButton(title: t("lesson.goToTask")) { goTask(task) }
                SecondaryButton { finish() } label: { Text(t("lesson.finish")) }
            }
        case let .quiz(quiz, _, _):
            let ok = selected(quiz, stepIndex: stepIndex, review: detail.completed) == quiz.correct
            PrimaryButton(title: isLast ? t("lesson.finish") : t("lesson.continue"), disabled: !ok) { goNext(isLast: isLast) }
        case .card:
            HStack(spacing: 8) {
                SecondaryButton { withAnimation { index = max(0, stepIndex - 1) } } label: { Text(t("common.back")) }
                    .disabled(stepIndex == 0)
                    .frame(width: max(0, (footerWidth - 8) / 3))
                PrimaryButton(title: isLast ? t("lesson.finish") : t("common.next")) { goNext(isLast: isLast) }
            }
            .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { footerWidth = $0 }
        }
    }

    private func goNext(isLast: Bool) {
        if isLast {
            finish()
        } else {
            withAnimation { index += 1 }
        }
    }

    private func finish() {
        done = true
        Task {
            if let result = try? await data.completeLesson(target.id), let day = result.programDay, day % Self.milestoneDays == 0 {
                milestone = day
            }
        }
    }

    private func goTask(_ task: LessonTask) {
        Task { try? await data.completeLesson(target.id) }
        guide.start(lessonId: target.id, task: task)
        let watchEmpty = (data.watchlist.data ?? []).isEmpty
        let destination = task.target == "watchlist" && watchEmpty ? "discover" : task.target
        dismiss()
        switch destination {
        case "watchlist":
            router.reset(to: .home)
            router.afterLesson = .watchlist
        case "discover":
            router.reset(to: .discover)
        case "orders":
            router.reset(to: .orders)
        default:
            router.reset(to: .home)
        }
    }
}
