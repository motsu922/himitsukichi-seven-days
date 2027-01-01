#if targetEnvironment(simulator)
import WebKit
import UIKit

// Opt-in smoke test. The CI runner captures each frame before allowing
// the same window and document to continue to the next orientation.
@MainActor
enum DisplayCheck {
    static func run(_ web: WKWebView) async {
        let directory = FileManager.default.temporaryDirectory
        // Exercise the app's custom URL scheme and iOS decoder. No audible
        // output, user gesture, saved camp or network request is required.
        let audio = try? await web.callAsyncJavaScript("""
            const decoder = new OfflineAudioContext(2, 1, 24000);
            for (const path of ['assets/fire.wav', 'assets/rain.wav', CampBGM.tracks.day]) {
                const response = await fetch(path);
                if (!response.ok) return false;
                const clip = await decoder.decodeAudioData(await response.arrayBuffer());
                if (clip.duration < 5 || !clip.getChannelData(0).some(n => Math.abs(n) > 0.0001)) return false;
            }
            return true;
            """, arguments: [:], in: nil, contentWorld: .page)
        guard audio as? Bool == true else {
            try? "Failed to decode bundled game audio".write(to: directory.appendingPathComponent("check-portrait.log"),
                                                              atomically: true, encoding: .utf8)
            return
        }
        let sequence: [(String, UIInterfaceOrientationMask)] = [
            ("portrait", .portrait), ("landscape", .landscapeRight), ("return", .portrait)
        ]
        for (name, mask) in sequence {
            guard let scene = web.window?.windowScene else { return }
            scene.requestGeometryUpdate(.iOS(interfaceOrientations: mask))
            var matched = false
            for _ in 0..<90 {
                try? await Task.sleep(nanoseconds: 500_000_000)
                guard let window = web.window else { return }
                let frame = web.convert(web.bounds, to: window)
                let size = window.bounds.size
                let safe = window.safeAreaInsets
                if (size.width > size.height) != (mask == .landscapeRight) { continue }
                let sample = try? await web.evaluateJavaScript("""
                    (() => {
                        const c = document.querySelector('#scene')
                        const canvas = c.getBoundingClientRect()
                        const controls = document.querySelector('#tempoRoot .tempoButtons')?.getBoundingClientRect()
                        // A new camp opens on the camper editor before the country picker.
                        const setup = document.querySelector('#ui #wardrobe, #ui .pack')?.getBoundingClientRect()
                        const tools = document.querySelector('#tools')?.getBoundingClientRect()
                        const inside = r => r && r.width > 0 && r.height > 0 &&
                            r.top >= \(safe.top) - 1 && r.left >= \(safe.left) - 1 &&
                            r.right <= c.clientWidth - \(safe.right) + 1 && r.bottom <= c.clientHeight - \(safe.bottom) + 1
                        const apart = (a, b) => a.right <= b.left || b.right <= a.left ||
                            a.bottom <= b.top || b.bottom <= a.top
                        const clear = inside(controls) && inside(setup) && inside(tools) &&
                            apart(controls, setup) && apart(tools, setup) && apart(controls, tools)
                        return [canvas.width, canvas.height, c.width, c.height, visualViewport.scale, clear ? 1 : 0, canvas.x, canvas.y]
                    })()
                    """)
                guard let values = sample as? [NSNumber], values.count == 8 else { continue }
                let v = values.map { $0.doubleValue }
                let log = "\(name) window \(size), view \(frame), safe \(safe), canvas \(v), audio decoded\n"
                try? log.write(to: directory.appendingPathComponent("check-\(name).log"), atomically: true, encoding: .utf8)
                guard abs(frame.minX) < 1, abs(frame.minY) < 1,
                      abs(frame.width - size.width) < 1, abs(frame.height - size.height) < 1,
                      abs(v[6]) < 1, abs(v[7]) < 1,
                      abs(v[0] - size.width) < 2, abs(v[1] - size.height) < 2,
                      v[2] >= v[0] * 1.7, abs(v[2]/v[0] - v[3]/v[1]) < 0.01,
                      abs(v[4] - 1) < 0.01, v[5] == 1 else { continue }
                try? log.write(to: directory.appendingPathComponent("check-\(name).ready"), atomically: true, encoding: .utf8)
                matched = true
                break
            }
            guard matched else { return }
            let captured = directory.appendingPathComponent("check-\(name).captured")
            for _ in 0..<120 {
                if FileManager.default.fileExists(atPath: captured.path) { break }
                try? await Task.sleep(nanoseconds: 1_000_000_000)
            }
        }
    }
}
#endif
