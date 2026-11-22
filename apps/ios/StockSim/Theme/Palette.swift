import SwiftUI
import UIKit

enum Palette {
    static let bg = Color(light: "#FFFFFF", dark: "#0D1017")
    static let surface = Color(light: "#F7F8FA", dark: "#161B24")
    static let raised = Color(light: "#FFFFFF", dark: "#252C38")
    static let border = Color(light: "#E6E8EC", dark: "#252C38")
    static let text = Color(light: "#0D1421", dark: "#EDEFF2")
    static let muted = Color(light: "#5B6472", dark: "#8A94A6")
    static let up = Color(light: "#16C784", dark: "#1FD190")
    static let down = Color(light: "#EA3943", dark: "#F2545D")
    static let brand = Color(light: "#00C4A7", dark: "#00C4A7")
    static let brandText = Color(light: "#00A38C", dark: "#00C4A7")
    static let brandSubtle = Color(light: "rgba(0,196,167,0.12)", dark: "rgba(0,196,167,0.12)")
    static let upFlash = Color(light: "rgba(22,199,132,0.22)", dark: "rgba(31,209,144,0.22)")
    static let downFlash = Color(light: "rgba(234,57,67,0.18)", dark: "rgba(242,84,93,0.22)")
    static let medal1 = Color(light: "rgba(201,162,39,0.18)", dark: "rgba(217,185,90,0.18)")
    static let medal1Text = Color(light: "#7F6410", dark: "#D9B95A")
    static let medal2 = Color(light: "rgba(138,148,166,0.22)", dark: "rgba(174,182,196,0.18)")
    static let medal2Text = Color(light: "#4A5361", dark: "#AEB6C4")
    static let medal3 = Color(light: "rgba(176,112,64,0.18)", dark: "rgba(201,142,98,0.18)")
    static let medal3Text = Color(light: "#86502A", dark: "#C98E62")
    static let medal1Row = Color(light: "rgba(201,162,39,0.08)", dark: "rgba(217,185,90,0.08)")
    static let hero = Color(light: "#00A38C", dark: "#00A38C")
    static let upSubtle = Color(light: "rgba(22,199,132,0.12)", dark: "rgba(31,209,144,0.14)")
    static let downSubtle = Color(light: "rgba(234,57,67,0.10)", dark: "rgba(242,84,93,0.14)")
    static let itm = Color(light: "rgba(0,196,167,0.06)", dark: "rgba(0,196,167,0.07)")
    static let info = Color(light: "rgba(0,196,167,0.08)", dark: "rgba(0,196,167,0.10)")
    static let infoLine = Color(light: "rgba(0,196,167,0.16)", dark: "rgba(0,196,167,0.18)")
    static let overlay = Color(light: "rgba(13,20,33,0.40)", dark: "rgba(0,0,0,0.55)")
}

extension Color {
    init(light: String, dark: String) {
        let lightColor = UIColor(css: light)
        let darkColor = UIColor(css: dark)
        self.init(uiColor: UIColor { $0.userInterfaceStyle == .dark ? darkColor : lightColor })
    }
}

extension UIColor {
    convenience init(css: String) {
        let value = css.trimmingCharacters(in: .whitespaces)
        if value.hasPrefix("rgba(") {
            let parts = value.dropFirst(5).dropLast().split(separator: ",").map {
                Double($0.trimmingCharacters(in: .whitespaces)) ?? 0
            }
            self.init(red: parts[0] / 255, green: parts[1] / 255, blue: parts[2] / 255, alpha: parts.count > 3 ? parts[3] : 1)
            return
        }
        let hex = UInt32(value.dropFirst(), radix: 16) ?? 0
        self.init(
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255,
            alpha: 1
        )
    }
}
