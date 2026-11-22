import Observation
import SwiftUI

enum AppRoute: Hashable {
    case instrument(id: String, symbol: String?)
}

struct OrderTarget: Identifiable, Hashable {
    let instrumentId: String
    let side: OrderSide

    var id: String { "\(instrumentId):\(side.rawValue)" }
}

@MainActor
@Observable
final class Router {
    var tab: MainTab = .home
    var paths: [MainTab: [AppRoute]] = [:]
    var order: OrderTarget?

    func push(_ route: AppRoute) {
        paths[tab, default: []].append(route)
    }

    func path(for tab: MainTab) -> Binding<[AppRoute]> {
        Binding(get: { self.paths[tab] ?? [] }, set: { self.paths[tab] = $0 })
    }

    func openInstrument(id: String, symbol: String?) {
        push(.instrument(id: id, symbol: symbol))
    }

    func openOrder(_ instrumentId: String, side: OrderSide) {
        order = OrderTarget(instrumentId: instrumentId, side: side)
    }

    func reset() {
        tab = .home
        paths = [:]
        order = nil
    }
}

extension View {
    func appDestinations() -> some View {
        navigationDestination(for: AppRoute.self) { route in
            switch route {
            case let .instrument(id, symbol):
                InstrumentScreen(id: id, symbol: symbol)
            }
        }
    }
}
