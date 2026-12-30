import StoreKit
import StoreKitTest
import XCTest

final class StoreHostTests: XCTestCase {
    // The two Swift sources under test are copied verbatim from ios/YAEI.
    // Fail before any purchase request if the local StoreKit fixture is missing.
    @MainActor
    func testSupportConsumable() async throws {
        let fixture = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "Support", withExtension: "storekit"))
        let session = try SKTestSession(contentsOf: fixture)
        session.resetToDefaultState()
        session.clearTransactions()
        session.disableDialogs = true
        session.storefront = "JPN"
        defer { session.clearTransactions() }

        let products = try await Product.products(for: ["jp.motsu922.yaei.support500"])
        let product = try XCTUnwrap(products.first)
        XCTAssertEqual(product.type, .consumable)
        XCTAssertEqual(product.price, 500)
        let info: [String: String] = try await call("supportInfo")
        XCTAssertEqual(info["price"], product.displayPrice)

        let first: [String: String] = try await call("supportBuy")
        let id = try XCTUnwrap(first["id"])
        try await expectUnfinished([id])
        // Re-reading before delivery must not implicitly finish a transaction.
        try await expectUnfinished([id])
        try await finish(id)
        try await expectUnfinished([])

        let repeatPurchase: [String: String] = try await call("supportBuy")
        let second = try XCTUnwrap(repeatPurchase["id"])
        XCTAssertNotEqual(second, id)
        try await expectUnfinished([second])
        try await finish(second)
        try await expectUnfinished([])

        session.askToBuyEnabled = true
        let previous = Set(session.allTransactions().map { $0.identifier })
        let pending: [String: String] = try await call("supportBuy")
        XCTAssertEqual(pending["pending"], "1")
        XCTAssertNil(pending["id"])
        try await expectUnfinished([])
        let request = try XCTUnwrap(session.allTransactions().first { !previous.contains($0.identifier) })
        try session.approveAskToBuyTransaction(identifier: request.identifier)
        for _ in 0..<100 {
            let ready: [String] = try await call("supportUnfinished")
            if let approved = ready.first {
                XCTAssertEqual(ready.count, 1)
                XCTAssertFalse([id, second].contains(approved))
                try await finish(approved)
                try await expectUnfinished([])
                return
            }
            try await Task.sleep(nanoseconds: 200_000_000)
        }
        XCTFail("Approved transaction was not recoverable")
    }

    @MainActor
    private func call<T>(_ action: String, _ body: [String: String] = [:]) async throws -> T {
        let (reply, error) = await SupportStore.handle(action, body)
        return try XCTUnwrap(reply as? T, error ?? "Unexpected reply from " + action)
    }

    @MainActor
    private func finish(_ id: String) async throws {
        let finished: Bool = try await call("supportFinish", ["id": id])
        XCTAssertTrue(finished)
    }

    @MainActor
    private func expectUnfinished(_ expected: [String]) async throws {
        var actual: [String] = []
        for _ in 0..<50 {
            actual = try await call("supportUnfinished")
            if actual == expected { return }
            try await Task.sleep(nanoseconds: 200_000_000)
        }
        XCTAssertEqual(actual, expected)
    }
}
