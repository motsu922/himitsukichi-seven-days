import SwiftUI

@main
struct YAEIApp: App {
    var body: some Scene {
        WindowGroup {
            CampScreen()
        }
    }
}

private struct CampScreen: View {
    @State private var invitation: Invitation?
    @State private var failed = false
    @State private var reload = 0

    var body: some View {
        ZStack {
            // Fill the window with the landscape. Only the interactive UI
            // needs the safe area. Keep the keyboard's avoidance behavior.
            Color(red: 0.08, green: 0.19, blue: 0.16).ignoresSafeArea()
            GameView(invitation: invitation, failed: $failed)
                .id(reload)
                .ignoresSafeArea(.container)
        }
        .statusBarHidden()
        .onOpenURL { url in
            if let link = Invitation(url) { invitation = link }
        }
        .alert("ゲームを開けませんでした", isPresented: $failed) {
            Button("再読み込み") { reload += 1 }
        } message: {
            Text("端末に保存したゲームデータはそのままで、もう一度起動します。")
        }
    }
}

// yaei://visit#visit=… opens the same preview as a pasted invitation.
// The game still validates the snapshot and asks the player before entering.
struct Invitation: Identifiable {
    let id = UUID()
    let fragment: String

    init?(_ url: URL) {
        guard url.scheme == "yaei", url.host == "visit",
              let value = url.fragment, value.utf8.count <= 8040,
              value.range(of: #"\Avisit=[a-zA-Z0-9_-]{1,7993}(&book=[a-f0-9]{32})?\z"#, options: .regularExpression) != nil
        else { return nil }
        fragment = value
    }
}

private struct GameView: UIViewControllerRepresentable {
    let invitation: Invitation?
    @Binding var failed: Bool

    func makeUIViewController(context: Context) -> GameController {
        let controller = GameController()
        controller.onFailure = { failed = true }
        return controller
    }

    func updateUIViewController(_ controller: GameController, context: Context) {
        if let invitation { controller.receive(invitation) }
    }
}
