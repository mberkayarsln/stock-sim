import SwiftUI

struct StreakCard: View {
    let program: ProgramView
    let onUnlock: () -> Void

    @State private var firedFor: Date?

    private static let week = 7

    var body: some View {
        TimelineView(.everyMinute) { context in
            content(now: context.date)
        }
    }

    private func flame(_ streak: Int) -> String {
        streak >= 7 ? "streak-flame-3" : streak >= 3 ? "streak-flame-2" : "streak-flame-1"
    }

    private func content(now: Date) -> some View {
        let next = program.next
        let remaining = next?.unlocksAt.map { $0.timeIntervalSince(now) } ?? 0
        let waiting = next.map { !$0.available && remaining > 0 } ?? false
        let totalMin = max(Int((remaining / 60).rounded(.up)), 0)
        let meta: String? = next.map { next in
            waiting
                ? t("learn.programTomorrow", ["n": next.day, "time": t("learn.unlocksIn", ["h": totalMin / 60, "m": totalMin % 60])])
                : t("learn.programToday", ["n": next.day])
        }
        let weeks = [0, 1].compactMap { w -> (n: Int, days: [ProgramView.Day], done: Int)? in
            let days = Array(program.days.dropFirst(w * Self.week).prefix(Self.week))
            guard let first = days.first else { return nil }
            return (Int((Double(first.day) / Double(Self.week)).rounded(.up)), days, days.filter { $0.state == .done }.count)
        }

        return VStack(alignment: .leading, spacing: 16) {
            HStack(alignment: .bottom, spacing: 2) {
                if program.streak > 0 {
                    Illustration(name: flame(program.streak), width: 32)
                        .padding(.leading, -6)
                        .padding(.bottom, -2)
                }
                HStack(spacing: 6) {
                    if program.streak == 0 {
                        Image(systemName: "chart.line.uptrend.xyaxis")
                            .font(.system(size: 11, weight: .semibold))
                            .foregroundStyle(Palette.muted)
                    }
                    Text(program.streak > 0 ? t("learn.streak", ["count": program.streak], count: program.streak) : t("learn.noStreak"))
                        .font(.system(size: 13, weight: .semibold))
                        .monospacedDigit()
                        .foregroundStyle(program.streak > 0 ? Palette.brandText : Palette.muted)
                }
                .padding(.horizontal, 10)
                .frame(height: 24)
                .background(program.streak > 0 ? Palette.brandSubtle : Palette.bg, in: .rect(cornerRadius: 8))
            }

            Text(meta ?? t("learn.programDone")).textStyle(.caption, color: Palette.muted, tabular: true)

            ForEach(weeks, id: \.n) { week in
                VStack(spacing: 10) {
                    HStack(alignment: .firstTextBaseline) {
                        Text(t("learn.week", ["n": week.n])).textStyle(.body).fontWeight(.semibold)
                        Spacer()
                        Text("\(week.done)/\(Self.week)")
                            .textStyle(.caption, color: week.done == Self.week ? Palette.brandText : Palette.muted, tabular: true)
                    }
                    HStack(spacing: 4) {
                        ForEach(week.days, id: \.day) { day in
                            DayCircle(day: day.day, state: day.state).frame(maxWidth: .infinity)
                        }
                    }
                }
            }

            if program.missed, let next {
                HStack(spacing: 10) {
                    Illustration(name: "streak-broken", width: 44)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(t("learn.missedTitle")).font(.system(size: 13, weight: .semibold)).foregroundStyle(Palette.text)
                        Text(t("learn.missedBody", ["done": program.done, "next": next.day])).textStyle(.caption, color: Palette.muted)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .padding(12)
                .background(Palette.bg, in: .rect(cornerRadius: 12))
            }
        }
        .padding(16)
        .background(Palette.surface, in: .rect(cornerRadius: Radius.card))
        .onChange(of: remaining <= 0, initial: true) { _, elapsed in
            guard elapsed, let next, !next.available, let key = next.unlocksAt, firedFor != key else { return }
            firedFor = key
            onUnlock()
        }
    }
}

private struct DayCircle: View {
    let day: Int
    let state: ProgramDayState

    var body: some View {
        ZStack {
            switch state {
            case .done:
                Circle().fill(Palette.brand)
            case .today:
                Circle().fill(Palette.brandSubtle).overlay(Circle().strokeBorder(Palette.brand, lineWidth: 2))
            case .tomorrow:
                Circle().fill(Palette.bg).overlay(Circle().strokeBorder(Palette.brand, style: StrokeStyle(lineWidth: 1.5, dash: [3, 3])))
            case .locked:
                Circle().fill(Palette.bg)
            }
            if state == .done {
                Image(systemName: "checkmark").font(.system(size: 14, weight: .bold)).foregroundStyle(.white)
            } else {
                Text("\(day)")
                    .font(.system(size: 15, weight: .semibold))
                    .monospacedDigit()
                    .foregroundStyle(state == .today ? Palette.brandText : state == .tomorrow ? Palette.text : Palette.muted)
            }
        }
        .frame(width: 40, height: 40)
        .overlay(alignment: .bottomTrailing) {
            if state == .locked {
                Image(systemName: "lock.fill")
                    .font(.system(size: 8, weight: .semibold))
                    .foregroundStyle(Palette.muted)
                    .frame(width: 16, height: 16)
                    .background(Palette.surface, in: Circle())
                    .offset(x: 3, y: 3)
            }
        }
    }
}
