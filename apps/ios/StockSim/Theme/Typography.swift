import SwiftUI

enum TextStyle {
    case display, title, section, emphasis, body, bodyMedium, caption, micro

    var size: CGFloat {
        switch self {
        case .display: 32
        case .title: 24
        case .section: 20
        case .emphasis: 17
        case .body, .bodyMedium: 15
        case .caption: 13
        case .micro: 11
        }
    }

    var weight: Font.Weight {
        switch self {
        case .display, .title, .section, .emphasis: .semibold
        case .bodyMedium, .micro: .medium
        case .body, .caption: .regular
        }
    }

    var tracking: CGFloat {
        switch self {
        case .display: -0.64
        case .title: -0.24
        default: 0
        }
    }
}

enum Spacing {
    static let xs: CGFloat = 4
    static let sm: CGFloat = 8
    static let md: CGFloat = 12
    static let lg: CGFloat = 16
    static let xl: CGFloat = 24
    static let xxl: CGFloat = 32
}

enum Radius {
    static let pill: CGFloat = 8
    static let control: CGFloat = 12
    static let card: CGFloat = 16
}

extension View {
    func textStyle(_ style: TextStyle, color: Color = Palette.text, tabular: Bool = false) -> some View {
        font(.system(size: style.size, weight: style.weight))
            .tracking(style.tracking)
            .foregroundStyle(color)
            .monospacedDigit(tabular)
    }

    @ViewBuilder
    fileprivate func monospacedDigit(_ enabled: Bool) -> some View {
        if enabled { monospacedDigit() } else { self }
    }
}
