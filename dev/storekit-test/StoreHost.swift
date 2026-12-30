import SwiftUI

// This test-only app gives StoreKit a foreground scene on the simulator.
@main
struct StoreHost: App {
    var body: some Scene {
        WindowGroup { Text("YAEI StoreKit Test") }
    }
}
