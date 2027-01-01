import AVFAudio
import StoreKit
import UIKit
import WebKit

@MainActor
final class GameController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    var onFailure: (() -> Void)?
    private var purchaseUpdates: Task<Void, Never>?
    deinit { purchaseUpdates?.cancel() }
    private var ready = false
    private var lastViewport = CGSize.zero
    private var lastInsets = UIEdgeInsets.zero
    private var pending: Invitation?
    private var received: UUID?

    override func viewDidLoad() {
        super.viewDidLoad()
        let center = NotificationCenter.default
        for name in [ProcessInfo.thermalStateDidChangeNotification,
                     Notification.Name.NSProcessInfoPowerStateDidChange,
                     UIApplication.willResignActiveNotification,
                     UIApplication.didEnterBackgroundNotification,
                     UIApplication.didBecomeActiveNotification] {
            center.addObserver(self, selector: #selector(powerChanged(_:)), name: name, object: nil)
        }
        for name in [AVAudioSession.interruptionNotification, AVAudioSession.mediaServicesWereResetNotification] {
            center.addObserver(self, selector: #selector(audioChanged(_:)), name: name, object: nil)
        }
    }

    // WebKit owns playback. Forward iOS interruptions without changing the
    // audio category, taking over another app's session or overriding mute.
    @objc private func audioChanged(_ note: Notification) {
        if note.name == AVAudioSession.mediaServicesWereResetNotification {
            notifyAudio(interrupted: false, resume: false)
            return
        }
        guard let info = note.userInfo, let value = info[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: value) else { return }
        switch type {
        case .began:
            let reason = info[AVAudioSessionInterruptionReasonKey] as? UInt
            if reason == AVAudioSession.InterruptionReason.routeDisconnected.rawValue {
                // Don't switch to the speaker when headphones disconnect.
                notifyAudio(interrupted: false, resume: false)
            } else if reason == nil || reason == AVAudioSession.InterruptionReason.default.rawValue {
                notifyAudio(interrupted: true)
            }
            // App suspension is handled by syncPower. Its delayed notification
            // can arrive after foregrounding without a matching end event.
        case .ended:
            let options = AVAudioSession.InterruptionOptions(rawValue: info[AVAudioSessionInterruptionOptionKey] as? UInt ?? 0)
            notifyAudio(interrupted: false, resume: options.contains(.shouldResume))
        @unknown default: break
        }
    }

    private func notifyAudio(interrupted: Bool, resume: Bool = true) {
        guard ready, let web = viewIfLoaded as? WKWebView else { return }
        web.evaluateJavaScript("""
            window.yaeiAudioInterrupted = \(interrupted);
            window.dispatchEvent(new CustomEvent('yaeiaudiochange', {detail: {resume: \(resume)}}));
            void 0
            """, completionHandler: nil)
    }

    @objc private nonisolated func powerChanged(_ note: Notification) {
        // ProcessInfo notifications may be posted off the UI thread.
        Task { @MainActor [weak self] in self?.syncPower() }
    }

    private func syncPower() {
        guard ready, let web = viewIfLoaded as? WKWebView else { return }
        let info = ProcessInfo.processInfo
        let level: Int
        switch info.thermalState {
        case .nominal: level = 0
        case .fair: level = 1
        case .serious: level = 2
        case .critical: level = 3
        @unknown default: level = 2
        }
        // Apply the same temporary limits in Low Power Mode. Leave the
        // player's saved quality alone so it returns when the phone cools.
        let budget = max(level, info.isLowPowerModeEnabled ? 2 : 0)
        let inactive = UIApplication.shared.applicationState != .active
        web.evaluateJavaScript("""
            if (window.yaeiInactive !== \(inactive)) {
                window.yaeiInactive = \(inactive);
                // An interruption may never send its end. Let the next
                // deliberate input recover audio when we return in that state.
                const stale = !window.yaeiInactive && window.yaeiAudioInterrupted === true;
                if (stale) window.yaeiAudioInterrupted = false;
                window.dispatchEvent(new CustomEvent('yaeiaudiochange', {detail: {resume: !stale}}));
            }
            window.yaeiThermal = \(budget);
            document.documentElement.toggleAttribute('data-power-saving', window.yaeiThermal > 0);
            window.dispatchEvent(new CustomEvent('yaeithermal', {detail: window.yaeiThermal}));
            if (!window.yaeiInactive) window.dispatchEvent(new Event('yaeiviewport'));
            void 0
            """, completionHandler: nil)
    }

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.ignoresViewportScaleLimits = false
        config.mediaTypesRequiringUserActionForPlayback = []
        config.setURLSchemeHandler(GameResources(), forURLScheme: GameResources.scheme)

        let scripts = config.userContentController
        let actions = NativeActions()
        actions.presenter = self
        scripts.addScriptMessageHandler(actions, contentWorld: .page, name: "yaei")
        if let file = Bundle.main.url(forResource: "NativeActions", withExtension: "js"),
           let source = try? String(contentsOf: file, encoding: .utf8) {
            scripts.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }

        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.scrollsToTop = false
        web.scrollView.bounces = false
        web.scrollView.bouncesZoom = false
        web.scrollView.minimumZoomScale = 1
        web.scrollView.maximumZoomScale = 1
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        web.allowsBackForwardNavigationGestures = false
        web.allowsLinkPreview = false
        #if DEBUG
        web.isInspectable = true
        #endif
        // Ask to Buy can be approved after the sheet has closed. Reconcile
        // through the same verified, unfinished transaction path as a relaunch.
        purchaseUpdates?.cancel()
        purchaseUpdates = Task { @MainActor [weak web] in
            for await result in StoreKit.Transaction.updates {
                guard !Task.isCancelled, let web else { break }
                guard case .verified(let transaction) = result,
                      transaction.productID == SupportStore.productID,
                      let url = web.url, GameResources.isGame(url) else { continue }
                web.evaluateJavaScript("window.dispatchEvent(new Event('yaeipurchases')); void 0", completionHandler: nil)
            }
        }
        view = web
        web.load(URLRequest(url: GameResources.entry))
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        syncViewport()
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        syncViewport()
    }

    override func viewWillTransition(to size: CGSize, with coordinator: UIViewControllerTransitionCoordinator) {
        super.viewWillTransition(to: size, with: coordinator)
        coordinator.animate(alongsideTransition: nil) { [weak self] _ in
            // The final safe area can arrive after WebKit's first resize.
            self?.syncViewport(force: true)
        }
    }

    private func syncViewport(force: Bool = false) {
        guard ready, let web = viewIfLoaded as? WKWebView, let window = web.window,
              web.bounds.width > 1, web.bounds.height > 1 else { return }
        // SwiftUI may zero the web view's own safe area when it expands.
        // Use the actual window, intersected with the currently visible game.
        let frame = web.convert(web.bounds, to: window)
        let safe = window.bounds.inset(by: window.safeAreaInsets).intersection(frame)
        guard !safe.isEmpty else { return }
        let insets = UIEdgeInsets(top: safe.minY - frame.minY, left: safe.minX - frame.minX,
                                  bottom: frame.maxY - safe.maxY, right: frame.maxX - safe.maxX)
        guard force || web.bounds.size != lastViewport || insets != lastInsets else { return }
        lastViewport = web.bounds.size
        lastInsets = insets
        // Let the game read the laid-out canvas on its next frame. Never
        // reload or replace the view, including while a map or editor is open.
        web.evaluateJavaScript("""
            (() => {
                const style = document.documentElement.style;
                style.setProperty('--safe-top', '\(insets.top)px');
                style.setProperty('--safe-right', '\(insets.right)px');
                style.setProperty('--safe-bottom', '\(insets.bottom)px');
                style.setProperty('--safe-left', '\(insets.left)px');
                window.dispatchEvent(new Event('yaeiviewport'));
            })()
            """, completionHandler: nil)
    }

    func receive(_ invitation: Invitation) {
        guard invitation.id != received else { return }
        received = invitation.id
        pending = invitation
        showInvitation()
    }

    private func showInvitation() {
        guard ready, let invitation = pending, let web = viewIfLoaded as? WKWebView else { return }
        pending = nil
        web.callAsyncJavaScript("""
            if (location.hash === "#" + fragment) {
                window.dispatchEvent(new HashChangeEvent("hashchange"));
            } else {
                location.hash = fragment;
            }
            """, arguments: ["fragment": invitation.fragment], in: nil, in: .page, completionHandler: nil)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        // Give a cold-start invitation priority over resuming a saved outing.
        webView.evaluateJavaScript("""
            window.dispatchEvent(new CustomEvent('yaeilaunch', {detail: \(pending != nil)}));
            typeof Game !== 'undefined' && typeof Visits !== 'undefined' && !!document.querySelector('#ui button')
            """) { [weak self] result, _ in
            guard let self else { return }
            guard result as? Bool == true else { self.onFailure?(); return }
            self.ready = true
            self.syncPower()
            self.syncViewport(force: true)
            self.showInvitation()
            #if targetEnvironment(simulator)
            if ProcessInfo.processInfo.arguments.contains("-YAEIDisplayCheck") {
                Task { await DisplayCheck.run(webView) }
            }
            #endif
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if (error as? URLError)?.code != .cancelled { onFailure?() }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as? URLError)?.code != .cancelled { onFailure?() }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        ready = false
        webView.load(URLRequest(url: GameResources.entry))
    }

    // Keep navigation inside the game. User-tapped reference links and X
    // compose links open externally, including target="_blank" anchors.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url else { return .cancel }
        if GameResources.isGame(url), url.path == GameResources.entry.path,
           action.targetFrame?.isMainFrame == true { return .allow }
        if action.navigationType == .linkActivated, action.sourceFrame.isMainFrame, url.scheme == "https" {
            UIApplication.shared.open(url, options: [:], completionHandler: nil)
        }
        return .cancel
    }

    // Cloud save asks for confirmation before replacing or deleting a save.
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo) async -> Bool {
        guard frame.isMainFrame, presentedViewController == nil else { return false }
        return await withCheckedContinuation { continuation in
            let prompt = UIAlertController(title: "Y△EI", message: message, preferredStyle: .alert)
            prompt.addAction(UIAlertAction(title: "キャンセル", style: .cancel) { _ in continuation.resume(returning: false) })
            prompt.addAction(UIAlertAction(title: "続ける", style: .default) { _ in continuation.resume(returning: true) })
            present(prompt, animated: true)
        }
    }
}
