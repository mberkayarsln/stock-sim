import SwiftUI

struct Illustration: View {
    let name: String
    var width: CGFloat?

    var body: some View {
        Image(name)
            .resizable()
            .aspectRatio(contentMode: .fit)
            .frame(width: width)
            .accessibilityHidden(true)
    }
}

struct StockLogo: View {
    let symbol: String
    var size: CGFloat = 40
    @State private var failed = false

    var body: some View {
        ZStack {
            if failed {
                Circle().fill(Palette.surface)
                Text(String(symbol.prefix(4)))
                    .font(.system(size: max(9, size * 0.27), weight: .semibold))
                    .foregroundStyle(Palette.muted)
            } else {
                Circle().fill(.white)
                AsyncImage(url: AppConfig.apiURL.appendingPathComponent("market/logos/\(symbol)")) { phase in
                    switch phase {
                    case let .success(image):
                        image.resizable().aspectRatio(contentMode: .fit)
                    case .failure:
                        Color.clear.onAppear { failed = true }
                    default:
                        Color.clear
                    }
                }
                .frame(width: size * 0.72, height: size * 0.72)
            }
        }
        .frame(width: size, height: size)
        .clipShape(Circle())
        .overlay(Circle().stroke(Palette.border, lineWidth: 1))
        .id(symbol)
    }
}

struct CurrencyFlag: View {
    let currency: String
    var size: CGFloat = 36

    var body: some View {
        Group {
            switch currency {
            case "USD": Canvas { ctx, s in usFlag(ctx, s) }
            case "TRY": Canvas { ctx, s in trFlag(ctx, s) }
            case "EUR": Canvas { ctx, s in euFlag(ctx, s) }
            default:
                ZStack {
                    Palette.surface
                    Text(Fmt.currencySymbol(currency)).textStyle(.bodyMedium).fontWeight(.semibold)
                }
            }
        }
        .frame(width: size, height: size)
        .clipShape(Circle())
        .overlay(Circle().stroke(Palette.border, lineWidth: 1))
    }

    private func scaled(_ ctx: GraphicsContext, _ size: CGSize) -> GraphicsContext {
        var ctx = ctx
        ctx.scaleBy(x: size.width / 36, y: size.height / 36)
        return ctx
    }

    private func star(_ cx: CGFloat, _ cy: CGFloat, _ outer: CGFloat) -> Path {
        Path { path in
            for i in 0..<10 {
                let r = i % 2 == 0 ? outer : outer * 0.4
                let angle = .pi / 5 * CGFloat(i) - .pi / 2
                let point = CGPoint(x: cx + r * cos(angle), y: cy + r * sin(angle))
                if i == 0 { path.move(to: point) } else { path.addLine(to: point) }
            }
            path.closeSubpath()
        }
    }

    private func usFlag(_ base: GraphicsContext, _ size: CGSize) {
        let ctx = scaled(base, size)
        let stripe: CGFloat = 36 / 13
        ctx.fill(Path(CGRect(x: 0, y: 0, width: 36, height: 36)), with: .color(.white))
        for i in 0..<7 {
            ctx.fill(Path(CGRect(x: 0, y: CGFloat(i) * 2 * stripe, width: 36, height: stripe)), with: .color(Color(uiColor: UIColor(css: "#B22234"))))
        }
        ctx.fill(Path(CGRect(x: 0, y: 0, width: 17, height: stripe * 7)), with: .color(Color(uiColor: UIColor(css: "#3C3B6E"))))
        for row in 0..<3 {
            for col in 0..<3 {
                let cx = 4 + CGFloat(col) * 4.5
                let cy = 4 + CGFloat(row) * 5.5
                ctx.fill(Path(ellipseIn: CGRect(x: cx - 1, y: cy - 1, width: 2, height: 2)), with: .color(.white))
            }
        }
    }

    private func trFlag(_ base: GraphicsContext, _ size: CGSize) {
        let ctx = scaled(base, size)
        let red = Color(uiColor: UIColor(css: "#E30A17"))
        ctx.fill(Path(CGRect(x: 0, y: 0, width: 36, height: 36)), with: .color(red))
        ctx.fill(Path(ellipseIn: CGRect(x: 15 - 8.5, y: 18 - 8.5, width: 17, height: 17)), with: .color(.white))
        ctx.fill(Path(ellipseIn: CGRect(x: 17.2 - 6.8, y: 18 - 6.8, width: 13.6, height: 13.6)), with: .color(red))
        ctx.fill(star(24.6, 18, 3.6), with: .color(.white))
    }

    private func euFlag(_ base: GraphicsContext, _ size: CGSize) {
        let ctx = scaled(base, size)
        ctx.fill(Path(CGRect(x: 0, y: 0, width: 36, height: 36)), with: .color(Color(uiColor: UIColor(css: "#003399"))))
        for i in 0..<12 {
            let a = CGFloat.pi * 2 * CGFloat(i) / 12
            ctx.fill(star(18 + 9.5 * cos(a), 18 + 9.5 * sin(a), 1.9), with: .color(Color(uiColor: UIColor(css: "#FFCC00"))))
        }
    }
}

struct Avatar: View {
    static let names: Set<String> = ["bull", "bear", "owl", "turtle", "fox", "lion", "eagle", "whale", "rabbit", "panda"]

    let avatar: String?
    let initials: String
    let size: CGFloat

    var body: some View {
        if let avatar, Avatar.names.contains(avatar) {
            Illustration(name: "avatar-\(avatar)", width: size)
        } else {
            Text(initials)
                .font(.system(size: (size * 0.36).rounded(), weight: .semibold))
                .foregroundStyle(Palette.brandText)
                .frame(width: size, height: size)
                .background(Palette.brandSubtle, in: Circle())
        }
    }

    static func initials(of name: String) -> String {
        let parts = name.split(whereSeparator: \.isWhitespace).map(String.init)
        let letters = parts.count > 1 ? String(parts[0].prefix(1)) + String(parts[parts.count - 1].prefix(1)) : String((parts.first ?? "").prefix(2))
        return letters.uppercased(with: Locale(identifier: Fmt.isTurkish ? "tr_TR" : "en_US"))
    }
}

struct Skeleton: View {
    var width: CGFloat?
    var height: CGFloat = 14
    var radius: CGFloat = 8
    var color: Color = Palette.surface
    @State private var bright = false

    var body: some View {
        RoundedRectangle(cornerRadius: radius)
            .fill(color)
            .frame(width: width, height: height)
            .opacity(bright ? 1 : 0.5)
            .onAppear {
                withAnimation(.easeInOut(duration: 0.8).repeatForever(autoreverses: true)) { bright = true }
            }
    }
}

struct ListRowSkeleton: View {
    var count = 6

    var body: some View {
        VStack(spacing: 0) {
            Hairline()
            ForEach(0..<count, id: \.self) { _ in
                HStack {
                    VStack(alignment: .leading, spacing: 8) {
                        Skeleton(width: 64, height: 14)
                        Skeleton(width: 130, height: 11)
                    }
                    Spacer()
                    Skeleton(width: 70, height: 14)
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 14)
            }
        }
    }
}

struct MarketClosedCard: View {
    @Environment(AppData.self) private var data
    var margin = EdgeInsets()

    var body: some View {
        let status = data.marketStatus
        VStack(spacing: 0) {
            if let value = status.data, !value.open {
                TimelineView(.periodic(from: .now, by: 60)) { context in
                    let left = value.nextOpen.timeIntervalSince(context.date)
                    HStack(spacing: 12) {
                        Illustration(name: "market-closed", width: 56)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(t("market.closedTitle")).textStyle(.bodyMedium).fontWeight(.semibold)
                            Text(left > 0 ? t("market.opensIn", ["time": DurationFmt.format(left)]) : t("market.opensSoon"))
                                .textStyle(.caption, color: Palette.muted, tabular: true)
                        }
                        Spacer(minLength: 0)
                    }
                    .padding(.vertical, 10)
                    .padding(.leading, 8)
                    .padding(.trailing, 16)
                    .background(Palette.surface, in: .rect(cornerRadius: Radius.card))
                    .padding(margin)
                }
            }
        }
        .observe(status, every: .seconds(60))
    }
}

struct Hairline: View {
    var body: some View {
        Rectangle().fill(Palette.border).frame(height: 1)
    }
}

struct QuotaPips: View {
    let left: Int
    let total: Int
    let label: String

    var body: some View {
        HStack(spacing: 8) {
            HStack(spacing: 3) {
                ForEach(0..<total, id: \.self) { i in
                    Circle().fill(i < left ? Palette.brand : Palette.border).frame(width: 6, height: 6)
                }
            }
            Text(label).textStyle(.caption, color: Palette.muted)
        }
    }
}

struct ProBadge: View {
    var medium = false

    var body: some View {
        HStack(spacing: medium ? 4 : 3) {
            Image(systemName: "sparkle").font(.system(size: medium ? 10 : 8, weight: .black))
            Text("PRO").font(.system(size: medium ? 13 : 11, weight: .bold)).tracking(0.5)
        }
        .foregroundStyle(Color(uiColor: UIColor(css: "#0D1421")))
        .padding(.leading, medium ? 7 : 5)
        .padding(.trailing, medium ? 8 : 6)
        .frame(height: medium ? 24 : 18)
        .background(Color(uiColor: UIColor(css: "#00C4A7")), in: .rect(cornerRadius: medium ? 8 : 6))
    }
}

struct EmptyState: View {
    let art: String
    let title: String
    let desc: String

    var body: some View {
        VStack(spacing: 8) {
            Illustration(name: art, width: 140).padding(.bottom, 8)
            Text(title).textStyle(.emphasis).multilineTextAlignment(.center)
            Text(desc).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 48)
        .padding(.horizontal, 24)
    }
}

enum ProError {
    static func feature(of error: Error) -> String? {
        guard let error = error as? APIError, error.status == 403,
              let object = try? JSONSerialization.jsonObject(with: Data(error.body.utf8)) as? [String: Any],
              object["code"] as? String == "PRO_REQUIRED"
        else { return nil }
        return object["feature"] as? String
    }
}
