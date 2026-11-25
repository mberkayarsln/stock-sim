import Foundation
import RevenueCat

enum PlanId: String, Sendable {
    case yearly, monthly
}

struct PlanOffer: Identifiable {
    let id: PlanId
    let package: Package
    let price: String
    let amount: Decimal
    let monthlyPrice: String?
    let trial: Bool
}

enum PurchaseError: Error {
    case unavailable
}

@MainActor
enum Billing {
    private static var configuredFor: String?
    private static var cachedPlans: (at: Date, plans: [PlanOffer])?

    static var available: Bool { !AppConfig.revenueCatKey.isEmpty }

    static func appUserId(_ id: UUID) -> String { id.uuidString.lowercased() }

    static func identify(_ user: UUID?) async {
        guard available else { return }
        guard let userId = user.map(appUserId) else {
            if configuredFor != nil {
                configuredFor = nil
                cachedPlans = nil
                _ = try? await Purchases.shared.logOut()
            }
            return
        }
        guard configuredFor != userId else { return }
        if !Purchases.isConfigured {
            Purchases.logLevel = .warn
            Purchases.configure(withAPIKey: AppConfig.revenueCatKey, appUserID: userId)
        } else {
            _ = try? await Purchases.shared.logIn(userId)
        }
        configuredFor = userId
        cachedPlans = nil
    }

    static func loadPlans() async -> [PlanOffer] {
        guard available, Purchases.isConfigured else { return [] }
        if let cachedPlans, Date().timeIntervalSince(cachedPlans.at) < 600 { return cachedPlans.plans }
        guard let offering = try? await Purchases.shared.offerings().current else { return [] }
        let packages = [(PlanId.yearly, offering.annual), (.monthly, offering.monthly)].compactMap { id, package in package.map { (id, $0) } }
        let eligibility = await Purchases.shared.checkTrialOrIntroDiscountEligibility(productIdentifiers: packages.map(\.1.storeProduct.productIdentifier))
        let plans = packages.map { id, package in
            let product = package.storeProduct
            return PlanOffer(
                id: id,
                package: package,
                price: product.localizedPriceString,
                amount: product.price,
                monthlyPrice: id == .yearly ? product.localizedPricePerMonth : nil,
                trial: product.introductoryDiscount != nil && eligibility[product.productIdentifier]?.status != .ineligible
            )
        }
        cachedPlans = (Date(), plans)
        return plans
    }

    static func savingsPct(_ plans: [PlanOffer]) -> Int? {
        guard let yearly = plans.first(where: { $0.id == .yearly })?.amount,
              let monthly = plans.first(where: { $0.id == .monthly })?.amount, monthly > 0 else { return nil }
        let ratio = NSDecimalNumber(decimal: yearly / (monthly * 12)).doubleValue
        let pct = Int((1 - ratio) * 100 + 0.5)
        return pct > 0 ? pct : nil
    }

    static func buy(_ plan: PlanOffer) async throws -> Bool {
        guard available, Purchases.isConfigured else { throw PurchaseError.unavailable }
        do {
            let result = try await Purchases.shared.purchase(package: plan.package)
            if result.userCancelled { return false }
        } catch let error as ErrorCode where error == .purchaseCancelledError {
            return false
        }
        return true
    }

    static func restore() async throws {
        guard available, Purchases.isConfigured else { throw PurchaseError.unavailable }
        _ = try await Purchases.shared.restorePurchases()
    }

    static func manage() async -> Bool {
        guard available, Purchases.isConfigured else { return false }
        do {
            try await Purchases.shared.showManageSubscriptions()
            return true
        } catch {
            return false
        }
    }
}
