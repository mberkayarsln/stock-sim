import SwiftUI

struct CodeField: View {
    static let length = 6

    @Binding var code: String
    var error = false
    var disabled = false
    let onSubmit: () -> Void
    @FocusState private var focused: Bool

    var body: some View {
        ZStack {
            TextField("", text: $code)
                .keyboardType(.numberPad)
                .textContentType(.oneTimeCode)
                .focused($focused)
                .disabled(disabled)
                .opacity(0.02)
                .onChange(of: code) { _, value in
                    let digits = String(value.filter(\.isNumber).prefix(CodeField.length))
                    if digits != value { code = digits }
                    if digits.count == CodeField.length { onSubmit() }
                }
            HStack(spacing: 8) {
                ForEach(0..<CodeField.length, id: \.self) { index in
                    cell(index)
                }
            }
            .allowsHitTesting(false)
        }
        .contentShape(Rectangle())
        .onTapGesture { focused = true }
        .onAppear { focused = true }
    }

    private func cell(_ index: Int) -> some View {
        let chars = Array(code)
        let caret = focused && index == min(chars.count, CodeField.length - 1) && chars.count < CodeField.length
        let border = error ? Palette.down : caret ? Palette.brand : Palette.border
        return ZStack {
            RoundedRectangle(cornerRadius: Radius.control)
                .fill(Palette.surface)
            RoundedRectangle(cornerRadius: Radius.control)
                .stroke(border, lineWidth: error || caret ? 1.5 : 1)
            if index < chars.count {
                Text(String(chars[index]))
                    .font(.system(size: 24, weight: .semibold))
                    .foregroundStyle(Palette.text)
            } else if caret {
                RoundedRectangle(cornerRadius: 1)
                    .fill(Palette.brand)
                    .frame(width: 2, height: 26)
            }
        }
        .frame(maxWidth: 48)
        .frame(height: 56)
    }
}
