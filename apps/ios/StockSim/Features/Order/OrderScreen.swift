import SwiftUI

struct OrderScreen: View {
    let target: OrderTarget

    @Environment(AppData.self) private var data
    @Environment(\.dismiss) private var dismiss
    @State private var side: OrderSide
    @State private var type: OrderType = .market
    @State private var tif: TimeInForce = .day
    @State private var qtyText = "1"
    @State private var limitInput = ""
    @State private var submitting = false
    @State private var rejection: String?
    @FocusState private var focused: Field?

    private enum Field {
        case quantity, limit
    }

    init(target: OrderTarget) {
        self.target = target
        _side = State(initialValue: target.side)
    }

    var body: some View {
        let instrumentQ = data.instrument(target.instrumentId)
        let quoteQ = instrumentQ.data.map { data.quote($0.symbol) }

        NavigationStack {
            Group {
                if let item = instrumentQ.data {
                    form(item: item, quote: quoteQ?.data)
                } else {
                    Color.clear
                }
            }
            .background(Palette.bg)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button { dismiss() } label: { Image(systemName: "xmark") }
                        .tint(Palette.muted)
                        .accessibilityLabel(t("common.close"))
                }
                ToolbarItemGroup(placement: .keyboard) {
                    Spacer()
                    Button(t("common.ok")) { focused = nil }
                }
            }
        }
        .observe(instrumentQ, data.portfolio, data.positions)
        .observe(quoteQ, every: .seconds(15))
        .sheet(isPresented: Binding(get: { rejection != nil }, set: { if !$0 { rejection = nil } })) {
            OrderRejectedSheet(reason: rejection ?? "") { rejection = nil }
        }
    }

    private var limit: Decimal? {
        let raw = limitInput.trimmingCharacters(in: .whitespaces).replacingOccurrences(of: ",", with: ".")
        return Decimal(string: raw, locale: Locale(identifier: "en_US_POSIX"))
    }

    private var limitString: String {
        limitInput.trimmingCharacters(in: .whitespaces).replacingOccurrences(of: ",", with: ".")
    }

    private func form(item: InstrumentView, quote: QuoteView?) -> some View {
        let calc = OrderMath(
            side: side,
            type: type,
            lastPrice: quote?.price.value ?? 0,
            limit: limit,
            bucket: (data.portfolio.data?.byCurrency ?? []).first { $0.currency == item.currency },
            position: (data.positions.data ?? []).first { $0.instrumentId == target.instrumentId },
            rawQty: Int(qtyText) ?? 0
        )
        let sym = Fmt.currencySymbol(item.currency)
        let money = { (n: Decimal) in sym + Fmt.number(n) }
        let qtyHint = side == .buy
            ? t("order.cashHint", ["cash": money(calc.cash), "max": calc.maxQty], count: calc.maxQty)
            : calc.sellable < calc.owned
                ? t("order.sellableHint", ["available": Fmt.number(calc.sellable, 0), "qty": Fmt.number(calc.owned, 0)])
                : t("order.ownedHint", ["qty": Fmt.number(calc.owned, 0)], count: calc.owned.int)

        return ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Picker("", selection: $side) {
                    Text(t("common.buy")).tag(OrderSide.buy)
                    Text(t("common.sell")).tag(OrderSide.sell)
                }
                .pickerStyle(.segmented)
                .controlSize(.large)

                VStack(spacing: 0) {
                    OrderRow(label: t("order.orderType")) {
                        Picker("", selection: $type) {
                            Text(t("order.market")).tag(OrderType.market)
                            Text(t("order.limit")).tag(OrderType.limit)
                        }
                        .pickerStyle(.segmented)
                        .frame(width: 152)
                    }
                    OrderRow(label: t("order.duration"), hint: tif == .day ? t("order.dayHint") : t("order.gtcHint")) {
                        Picker("", selection: $tif) {
                            Text(t("order.day")).tag(TimeInForce.day)
                            Text("GTC").tag(TimeInForce.gtc)
                        }
                        .pickerStyle(.segmented)
                        .frame(width: 152)
                    }
                    OrderRow(label: t("order.quantity"), hint: qtyHint, hintError: calc.overLimit) {
                        QuantityStepper(text: $qtyText, qty: calc.qty, cap: calc.cap, focused: $focused, field: .quantity)
                    }
                    if type == .limit {
                        OrderRow(label: t("order.limitPrice"), hint: t("order.last", ["price": calc.lastPrice > 0 ? money(calc.lastPrice) : "—"])) {
                            HStack(spacing: 4) {
                                Text(sym).font(.system(size: 17)).foregroundStyle(Palette.muted)
                                TextField("0", text: $limitInput)
                                    .keyboardType(.decimalPad)
                                    .multilineTextAlignment(.trailing)
                                    .font(.system(size: 17, weight: .semibold))
                                    .focused($focused, equals: .limit)
                            }
                            .padding(.horizontal, 12)
                            .frame(width: 152, height: 44)
                            .background(Palette.surface, in: .rect(cornerRadius: Radius.control))
                            .overlay(RoundedRectangle(cornerRadius: Radius.control).stroke(Palette.border))
                        }
                    }
                }

                MarketClosedCard()

                VStack(spacing: 0) {
                    SummaryRow(label: t("order.estimated"), value: money(calc.notional))
                    SummaryRow(label: t("order.commission", ["rate": Fmt.pct(Fmt.number(AppConstants.commissionRate * 100))]), value: money(calc.commission), border: true)
                    SummaryRow(label: side == .buy ? t("order.totalPay") : t("order.netProceeds"), value: money(calc.total), strong: true)
                }
                .padding(.horizontal, 16)
                .background(Palette.surface, in: .rect(cornerRadius: Radius.card))

                Text(type == .market ? t("order.marketNote") : side == .buy ? t("order.limitBuyNote") : t("order.limitSellNote"))
                    .textStyle(.caption, color: Palette.muted)
            }
            .padding(.horizontal, 16)
        }
        .scrollDismissesKeyboard(.interactively)
        .toolbar {
            ToolbarItem(placement: .principal) {
                VStack(spacing: 0) {
                    Text(t("order.title", ["symbol": item.symbol])).font(.headline)
                    Text(t("order.lastPrice", ["price": calc.lastPrice > 0 ? money(calc.lastPrice) : "—"]))
                        .textStyle(.caption, color: Palette.muted, tabular: true)
                }
            }
        }
        .safeAreaInset(edge: .bottom) {
            PrimaryButton(
                title: side == .buy ? t("order.submitBuy") : t("order.submitSell"),
                loading: submitting,
                disabled: !(calc.qty >= 1 && !calc.overLimit && !(type == .limit && !((limit ?? 0) > 0)))
            ) {
                Task { await submit(qty: calc.qty) }
            }
            .padding(.horizontal, 16)
            .padding(.top, 12)
            .padding(.bottom, 8)
        }
    }

    private func submit(qty: Int) async {
        guard !submitting else { return }
        submitting = true
        defer { submitting = false }
        do {
            let order = try await data.placeOrder(PlaceOrderInput(
                instrumentId: target.instrumentId,
                side: side,
                type: type,
                timeInForce: tif,
                quantity: String(qty),
                limitPrice: type == .limit ? limitString : nil
            ))
            if order.status == .rejected {
                rejection = order.rejectReason.map(OrderScreen.reasonText) ?? ""
                return
            }
            if order.status == .filled {
                ToastCenter.shared.show(t(side == .buy ? "order.buyFilled" : "order.sellFilled", ["qty": qty], count: qty))
            } else {
                ToastCenter.shared.show(t("order.submitted"))
            }
            dismiss()
        } catch let error as APIError {
            if error.status == 429 {
                ToastCenter.shared.show(t("order.rateLimited"))
            } else if error.body.contains("Option has expired") {
                ToastCenter.shared.show(t("options.expired"))
            } else {
                ToastCenter.shared.show(t("order.error", ["message": error.localizedDescription]))
            }
        } catch {
            ToastCenter.shared.show(t("order.error", ["message": error.localizedDescription]))
        }
    }

    static func reasonText(_ reason: String) -> String {
        switch reason {
        case "Insufficient funds": t("order.reasonFunds")
        case "Insufficient position": t("order.reasonPosition")
        case "No market price available": t("order.reasonNoPrice")
        default: reason
        }
    }
}

struct OrderMath {
    let lastPrice: Decimal
    let refPrice: Decimal
    let cash: Decimal
    let owned: Decimal
    let sellable: Decimal
    let maxQty: Int
    let cap: Int?
    let qty: Int
    let notional: Decimal
    let commission: Decimal
    let total: Decimal
    let overLimit: Bool

    init(side: OrderSide, type: OrderType, lastPrice: Decimal, limit: Decimal?, bucket: CurrencyBucket?, position: PositionView?, rawQty: Int) {
        self.lastPrice = lastPrice
        refPrice = type == .limit && (limit ?? 0) > 0 ? limit! : lastPrice
        cash = (bucket?.cash.value ?? 0) - (bucket?.reserved.value ?? 0)
        owned = position?.quantity.value ?? 0
        sellable = position?.available?.value ?? owned
        let unitCost = refPrice * (1 + AppConstants.commissionRate)
        if side == .buy {
            maxQty = refPrice > 0 ? max(0, (cash / unitCost).floored.int) : 0
        } else {
            maxQty = sellable.floored.int
        }
        let limitKnown = side == .sell || refPrice > 0
        cap = limitKnown ? max(1, maxQty) : nil
        qty = cap.map { min(rawQty, $0) } ?? rawQty
        notional = refPrice * Decimal(qty)
        commission = notional * AppConstants.commissionRate
        total = side == .buy ? notional + commission : notional - commission
        overLimit = limitKnown && qty > maxQty
    }
}

private struct OrderRow<Content: View>: View {
    let label: String
    var hint: String?
    var hintError = false
    @ViewBuilder let content: () -> Content

    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 0) {
                Text(label).textStyle(.body)
                if let hint {
                    Text(hint)
                        .textStyle(.caption, color: hintError ? Palette.down : Palette.muted, tabular: true)
                        .fontWeight(hintError ? .semibold : .regular)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.trailing, 16)
            content()
        }
        .padding(.vertical, 10)
        .overlay(alignment: .bottom) { Hairline() }
    }
}

private struct SummaryRow: View {
    let label: String
    let value: String
    var border = false
    var strong = false

    var body: some View {
        HStack {
            Text(label).textStyle(strong ? .emphasis : .body, color: strong ? Palette.text : Palette.muted)
            Spacer()
            Text(value).textStyle(strong ? .emphasis : .bodyMedium, tabular: true)
        }
        .padding(.vertical, 11)
        .overlay(alignment: .bottom) { if border { Hairline() } }
    }
}

private struct QuantityStepper<F: Hashable>: View {
    @Binding var text: String
    let qty: Int
    let cap: Int?
    var focused: FocusState<F?>.Binding
    let field: F
    @State private var lastStep = Date.distantPast
    @State private var streak = 0

    var body: some View {
        HStack(spacing: 4) {
            stepButton("minus", delta: -1).disabled(qty <= 1)
            TextField("", text: Binding(get: { shown }, set: { input($0) }))
                .keyboardType(.numberPad)
                .multilineTextAlignment(.center)
                .font(.system(size: 17, weight: .semibold).monospacedDigit())
                .focused(focused, equals: field)
                .onChange(of: focused.wrappedValue == field) { _, isFocused in
                    if !isFocused { text = String(max(1, Int(text) ?? 0)) }
                }
            stepButton("plus", delta: 1).disabled(cap.map { qty >= $0 } ?? false)
        }
        .frame(width: 152)
    }

    private var shown: String {
        if let cap, (Int(text) ?? 0) > cap { return String(cap) }
        return text
    }

    private func input(_ value: String) {
        var digits = String(value.filter(\.isNumber).prefix(7))
        while digits.count > 1, digits.hasPrefix("0") { digits.removeFirst() }
        if let cap, let n = Int(digits), n > cap { digits = String(cap) }
        text = digits
    }

    private func stepButton(_ symbol: String, delta: Int) -> some View {
        Button {
            let now = Date()
            streak = now.timeIntervalSince(lastStep) < 0.25 ? streak + 1 : 0
            lastStep = now
            let step = streak > 15 ? delta * 10 : delta
            let next = max(1, (Int(text) ?? 0) + step)
            text = String(cap.map { min($0, next) } ?? next)
        } label: {
            Image(systemName: symbol)
                .font(.system(size: 16, weight: .semibold))
                .foregroundStyle(Palette.text)
                .frame(width: 44, height: 44)
                .overlay(RoundedRectangle(cornerRadius: Radius.control).stroke(Palette.border))
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .buttonRepeatBehavior(.enabled)
        .sensoryFeedback(.selection, trigger: text)
    }
}

struct OrderRejectedSheet: View {
    let reason: String
    let onClose: () -> Void

    var body: some View {
        VStack(spacing: 0) {
            Illustration(name: "order-rejected", width: 96).padding(.bottom, 12).padding(.top, 24)
            VStack(spacing: 6) {
                Text(t("order.rejected")).textStyle(.section).multilineTextAlignment(.center)
                if !reason.isEmpty {
                    Text(reason).textStyle(.body, color: Palette.muted).multilineTextAlignment(.center)
                }
            }
            .padding(.bottom, 24)
            PrimaryButton(title: t("celebrate.ok"), action: onClose)
        }
        .padding(.horizontal, 16)
        .padding(.bottom, 12)
        .presentationDetents([.height(320)])
        .presentationDragIndicator(.visible)
    }
}
