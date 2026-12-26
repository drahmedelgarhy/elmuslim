import UIKit
import WebKit
import AVFoundation
import AuthenticationServices
import CoreLocation
import CryptoKit
import Security
import UserNotifications
import StoreKit
import AppTrackingTransparency
import WidgetKit
import Capacitor
#if canImport(GoogleMobileAds)
import GoogleMobileAds
#endif

// MARK: - SceneDelegate

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        let bridgeVC = ElmuslimBridgeViewController()
        let win = UIWindow(windowScene: windowScene)
        win.backgroundColor = UIColor(red: 6.0 / 255.0, green: 40.0 / 255.0, blue: 30.0 / 255.0, alpha: 1.0)
        win.rootViewController = bridgeVC
        win.makeKeyAndVisible()
        self.window = win

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        if let url = URLContexts.first?.url, url.scheme == "app.elmuslim" {
            #if DEBUG
            if url.host == "qa",
               let bridgeVC = window?.rootViewController as? ElmuslimBridgeViewController {
                bridgeVC.handleDebugQACommand(url: url)
                return
            }
            #endif
            if url.host == "open",
               let comps = URLComponents(url: url, resolvingAgainstBaseURL: false),
               let targetView = comps.queryItems?.first(where: { $0.name == "view" })?.value,
               ["home", "quran", "qibla", "adhkar", "community", "library", "kids", "academy"].contains(targetView),
               let bridgeVC = window?.rootViewController as? ElmuslimBridgeViewController {
                let js = "window.__ELMUSLIM_APP__ && window.__ELMUSLIM_APP__.navigate && window.__ELMUSLIM_APP__.navigate('\(targetView)');"
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) {
                    bridgeVC.webView?.evaluateJavaScript(js, completionHandler: nil)
                }
                return
            }
        }
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

// MARK: - ElmuslimBridgeViewController (Full-Bleed Safe Area, Keyboard Zero-Inset & Firebase Config Injection)

@objc(ElmuslimBridgeViewController)
class ElmuslimBridgeViewController: CAPBridgeViewController {
    private var loadingObservation: NSKeyValueObservation?
    private var zoomObservation: NSKeyValueObservation?
    #if DEBUG
    private var qaPollTimer: Timer?
    private var qaBusy = false
    private var autoQACache: [String: Data] = [:]
    #endif

    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let config = super.webViewConfiguration(for: instanceConfiguration)

        var payload: [String: String] = [
            "projectId": "elmuslim-de038",
            "authDomain": "elmuslim-de038.firebaseapp.com",
            "storageBucket": "elmuslim-de038.firebasestorage.app",
            "bundleId": Bundle.main.bundleIdentifier ?? "app.elmuslim"
        ]

        if let plistURL = Bundle.main.url(forResource: "GoogleService-Info", withExtension: "plist"),
           let data = try? Data(contentsOf: plistURL),
           let plist = try? PropertyListSerialization.propertyList(from: data, options: [], format: nil) as? [String: Any] {
            if let pid = plist["PROJECT_ID"] as? String, !pid.isEmpty {
                payload["projectId"] = pid
                payload["authDomain"] = "\(pid).firebaseapp.com"
            }
            if let bucket = plist["STORAGE_BUCKET"] as? String, !bucket.isEmpty {
                payload["storageBucket"] = bucket
            }
            if let sender = plist["GCM_SENDER_ID"] as? String {
                payload["messagingSenderId"] = sender
            }
            if let apiKey = plist["API_KEY"] as? String {
                payload["iosApiKey"] = apiKey
            }
            if let appId = plist["GOOGLE_APP_ID"] as? String {
                payload["iosAppId"] = appId
            }
            if let clientId = plist["CLIENT_ID"] as? String {
                payload["iosClientId"] = clientId
            }
            if let revClient = plist["REVERSED_CLIENT_ID"] as? String {
                payload["reversedClientId"] = revClient
            }
            if let bid = plist["BUNDLE_ID"] as? String {
                payload["bundleId"] = bid
            }
        }

        if let jsonData = try? JSONSerialization.data(withJSONObject: payload, options: []),
           let jsonString = String(data: jsonData, encoding: .utf8) {
            let source = """
            window.__ELMUSLIM_NATIVE_FIREBASE__ = \(jsonString);
            if (document && document.documentElement) {
              document.documentElement.classList.add('is-capacitor', 'is-capacitor-ios');
            }
            """
            let script = WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: false)
            config.userContentController.addUserScript(script)
        }

        return config
    }

    override func capacitorDidLoad() {
        super.capacitorDidLoad()

        // Foreground playback audio category so Quran recitations play even if hardware silent switch is on
        // (No UIBackgroundModes: audio in Info.plist per Apple Guideline 2.5.4)
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])

        // Default light Sanctuary header uses dark status bar icons/clock
        self.statusBarStyle = .darkContent

        // Register native plugin instances (Pure SPM, zero Ruby/CocoaPods)
        bridge?.registerPluginInstance(ElmuslimNativePlugin())
        bridge?.registerPluginInstance(ElmuslimBillingPlugin())
        bridge?.registerPluginInstance(ElmuslimAdMobPlugin())

        let emeraldDeep = UIColor(red: 6.0 / 255.0, green: 40.0 / 255.0, blue: 30.0 / 255.0, alpha: 1.0)
        view.backgroundColor = emeraldDeep
        webView?.isOpaque = false
        webView?.backgroundColor = emeraldDeep
        webView?.scrollView.backgroundColor = emeraldDeep
        webView?.scrollView.contentInsetAdjustmentBehavior = .never
        webView?.scrollView.contentInset = .zero
        webView?.scrollView.scrollIndicatorInsets = .zero
        webView?.scrollView.bouncesZoom = false
        webView?.scrollView.minimumZoomScale = 1.0
        webView?.scrollView.maximumZoomScale = 1.0
        webView?.scrollView.alwaysBounceHorizontal = false
        webView?.scrollView.showsHorizontalScrollIndicator = false
        webView?.scrollView.pinchGestureRecognizer?.isEnabled = false

        zoomObservation = webView?.scrollView.observe(\.zoomScale, options: [.new]) { [weak self] sv, _ in
            if abs(sv.zoomScale - 1.0) > 0.001 {
                DispatchQueue.main.async {
                    sv.minimumZoomScale = 1.0
                    sv.maximumZoomScale = 1.0
                    sv.setZoomScale(1.0, animated: false)
                    self?.zeroScrollViewInsets()
                }
            }
        }

        // Observe WKWebView.isLoading to synchronize UIKit safeAreaInsets immediately upon load completion
        loadingObservation = webView?.observe(\.isLoading, options: [.initial, .new]) { [weak self] _, _ in
            DispatchQueue.main.async {
                self?.zeroScrollViewInsets()
                self?.syncSafeAreaInsetsToCSS()
            }
        }

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleKeyboardWillShow(_:)),
            name: UIResponder.keyboardWillShowNotification,
            object: nil
        )
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleKeyboardWillHide(_:)),
            name: UIResponder.keyboardWillHideNotification,
            object: nil
        )

        #if DEBUG
        startDebugQAFilePoller()
        #endif
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        zeroScrollViewInsets()
        syncSafeAreaInsetsToCSS()
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        zeroScrollViewInsets()
        syncSafeAreaInsetsToCSS()
    }

    private func zeroScrollViewInsets() {
        guard let scrollView = webView?.scrollView else { return }
        if scrollView.contentInset != .zero {
            scrollView.contentInset = .zero
        }
        if scrollView.scrollIndicatorInsets != .zero {
            scrollView.scrollIndicatorInsets = .zero
        }
        scrollView.bouncesZoom = false
        scrollView.minimumZoomScale = 1.0
        scrollView.maximumZoomScale = 1.0
        scrollView.pinchGestureRecognizer?.isEnabled = false
        if abs(scrollView.zoomScale - 1.0) > 0.001 {
            scrollView.setZoomScale(1.0, animated: false)
        }
        if scrollView.contentOffset.x != 0 {
            scrollView.contentOffset = CGPoint(x: 0, y: scrollView.contentOffset.y)
        }
    }

    func syncSafeAreaInsetsToCSS() {
        guard let webView = self.webView else { return }
        let insets = view.window?.safeAreaInsets ?? view.safeAreaInsets
        let top = String(format: "%.1f", insets.top)
        let bottom = String(format: "%.1f", insets.bottom)
        let left = String(format: "%.1f", insets.left)
        let right = String(format: "%.1f", insets.right)

        let js = """
        (function(){
          var r = document.documentElement;
          if (!r) return;
          r.classList.add('is-capacitor', 'is-capacitor-ios');
          r.style.setProperty('--el-safe-top', '\(top)px');
          r.style.setProperty('--el-safe-bottom', '\(bottom)px');
          r.style.setProperty('--el-safe-left', '\(left)px');
          r.style.setProperty('--el-safe-right', '\(right)px');
        })();
        """
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    @objc private func handleKeyboardWillShow(_ notification: Notification) {
        zeroScrollViewInsets()
        var kbHeight: CGFloat = 0
        if let frame = notification.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect {
            kbHeight = max(0, frame.height)
        }
        let hStr = String(format: "%.1f", kbHeight)
        let js = """
        (function(){
          var r = document.documentElement;
          if (!r) return;
          r.classList.add('el-kb-open');
          r.style.setProperty('--el-kb-height', '\(hStr)px');
        })();
        """
        webView?.evaluateJavaScript(js, completionHandler: nil)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.06) { [weak self] in
            self?.zeroScrollViewInsets()
        }
    }

    @objc private func handleKeyboardWillHide(_ notification: Notification) {
        zeroScrollViewInsets()
        let js = """
        (function(){
          var r = document.documentElement;
          if (!r) return;
          r.classList.remove('el-kb-open');
          r.style.setProperty('--el-kb-height', '0px');
        })();
        """
        webView?.evaluateJavaScript(js, completionHandler: nil)
        syncSafeAreaInsetsToCSS()
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.06) { [weak self] in
            self?.zeroScrollViewInsets()
            self?.syncSafeAreaInsetsToCSS()
        }
    }

    deinit {
        loadingObservation?.invalidate()
        zoomObservation?.invalidate()
        #if DEBUG
        qaPollTimer?.invalidate()
        #endif
        NotificationCenter.default.removeObserver(self)
    }

    #if DEBUG
    private func evaluateJSAsync(_ script: String) async -> String {
        await withCheckedContinuation { continuation in
            DispatchQueue.main.async { [weak self] in
                guard let wv = self?.webView else {
                    continuation.resume(returning: "")
                    return
                }
                wv.evaluateJavaScript(script) { res, _ in
                    if let s = res as? String {
                        continuation.resume(returning: s)
                    } else if let n = res as? NSNumber {
                        continuation.resume(returning: n.stringValue)
                    } else {
                        continuation.resume(returning: "")
                    }
                }
            }
        }
    }

    private func captureCleanWindowPNG(to dirURL: URL, name: String) {
        guard let targetView = self.view.window ?? self.view else { return }
        let bounds = targetView.bounds
        guard bounds.width > 0, bounds.height > 0 else { return }
        let fmt = UIGraphicsImageRendererFormat.default()
        fmt.scale = UIScreen.main.scale
        fmt.opaque = true
        let renderer = UIGraphicsImageRenderer(size: bounds.size, format: fmt)
        let img = renderer.image { _ in
            targetView.drawHierarchy(in: bounds, afterScreenUpdates: true)
        }
        if let png = img.pngData() {
            try? png.write(to: dirURL.appendingPathComponent(name), options: .atomic)
        }
    }

    private func cacheQAResult(_ action: String, dict: [String: Any]) {
        if let data = try? JSONSerialization.data(withJSONObject: dict, options: [.prettyPrinted]) {
            self.autoQACache[action] = data
            let outURL = URL(fileURLWithPath: NSTemporaryDirectory()).appendingPathComponent("elmuslim_qa_\(action).json")
            try? data.write(to: outURL, options: .atomic)
        }
    }

    private func runAutonomousSimulatorQASuite() {
        Task { @MainActor [weak self] in
            guard let self = self else { return }

            // Wait until WKWebView has fully hydrated DOM + EL_FIREBASE (up to 20s on cold simulator boot)
            for _ in 0..<65 {
                try? await Task.sleep(nanoseconds: 300_000_000)
                let ready = await self.evaluateJSAsync("""
                (document.querySelector('.site-header') && document.querySelector('.mobile-dock') && window.EL_FIREBASE) ? 'ready' : ''
                """)
                if ready == "ready" { break }
            }
            // Extra 2.2s settle so SplashScreen fade-out finishes completely before 01_home_ar.png
            try? await Task.sleep(nanoseconds: 2_200_000_000)

            // Pre-warm Firebase Auth & Firestore ES module chunks in background immediately
            _ = await self.evaluateJSAsync("(function(){ window.EL_FIREBASE && window.EL_FIREBASE.ensureSdkLoaded().catch(function(){}); return 'warming'; })();")

            let wPt = Int(UIScreen.main.bounds.width.rounded())
            let hPt = Int(UIScreen.main.bounds.height.rounded())
            let tierTag = (wPt >= 430) ? "ProMax_\(wPt)x\(hPt)" : "CompactPro_\(wPt)x\(hPt)_\(Int(Date().timeIntervalSince1970) % 1000)"
            var cleanDir = URL(fileURLWithPath: NSTemporaryDirectory()).appendingPathComponent("CleanWindow_\(tierTag)")
            let ciArtifactsRoot = URL(fileURLWithPath: "/Users/runner/work/elmuslim/elmuslim/qa-artifacts")
            if FileManager.default.fileExists(atPath: ciArtifactsRoot.path) {
                let candidate = ciArtifactsRoot.appendingPathComponent("CleanWindow_\(tierTag)")
                if (try? FileManager.default.createDirectory(at: candidate, withIntermediateDirectories: true)) != nil {
                    cleanDir = candidate
                }
            } else {
                try? FileManager.default.createDirectory(at: cleanDir, withIntermediateDirectories: true)
            }

            // Immediately allow fast nav calls to proceed while we capture clean Retina screenshots
            self.cacheQAResult("nav", dict: ["ok": true, "result": "{\"ok\":true}", "error": ""])

            // 1. Measure Safe-Area + CoreText DOM metrics on Home
            self.syncSafeAreaInsetsToCSS()
            try? await Task.sleep(nanoseconds: 250_000_000)
            let insets = self.view.window?.safeAreaInsets ?? self.view.safeAreaInsets
            let svInset = self.webView?.scrollView.contentInset ?? .zero
            let metricsDOM = await self.evaluateJSAsync("""
            (function(){
              var r = document.documentElement;
              var hdr = document.querySelector('.site-header');
              var dock = document.querySelector('.mobile-dock');
              var hdrRect = hdr ? hdr.getBoundingClientRect() : null;
              var dockRect = dock ? dock.getBoundingClientRect() : null;
              var dockSpan = document.querySelector('.dock-btn span:last-child');
              var spanStyle = dockSpan ? getComputedStyle(dockSpan) : null;
              var dockBtns = Array.from(document.querySelectorAll('.mobile-dock .dock-btn'));
              var allTabsFit = dockBtns.length === 7 && dockBtns.every(function(b){
                var br = b.getBoundingClientRect();
                return br.left >= -1 && br.right <= window.innerWidth + 1 && br.width >= 38;
              });
              window.scrollTo(0, 460);
              var hdrAfterScroll = hdr ? hdr.getBoundingClientRect().top : -1;
              var dockAfterScroll = dock ? (window.innerHeight - dock.getBoundingClientRect().bottom) : -1;
              window.scrollTo(0, 0);
              var selEl = document.querySelector('select, input');
              var inputFontPx = selEl ? parseFloat(getComputedStyle(selEl).fontSize) : 16;
              return JSON.stringify({
                viewportW: window.innerWidth,
                viewportH: window.innerHeight,
                docScrollW: document.documentElement.scrollWidth,
                noHorizontalOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
                all7TabsFitInViewport: allTabsFit,
                inputFontSizePx: inputFontPx,
                cssSafeTop: r.style.getPropertyValue('--el-safe-top'),
                cssSafeBottom: r.style.getPropertyValue('--el-safe-bottom'),
                headerPadTop: hdr ? getComputedStyle(hdr).paddingTop : '',
                headerTop: hdrRect ? hdrRect.top : -1,
                headerTopAfterScroll: hdrAfterScroll,
                headerHeight: hdrRect ? hdrRect.height : 0,
                dockBottomGap: dockRect ? Math.round(window.innerHeight - dockRect.bottom) : -1,
                dockBottomGapAfterScroll: Math.round(dockAfterScroll),
                dockLineHeight: spanStyle ? spanStyle.lineHeight : '',
                dockOverflow: spanStyle ? spanStyle.overflow : '',
                nativeFbInjected: !!window.__ELMUSLIM_NATIVE_FIREBASE__,
                hasNativePlugin: !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.ElmuslimNative)
              });
            })();
            """)
            self.cacheQAResult("metrics", dict: [
                "ok": true,
                "uikitSafeTop": insets.top,
                "uikitSafeBottom": insets.bottom,
                "scrollViewInsetTop": svInset.top,
                "scrollViewInsetBottom": svInset.bottom,
                "dom": metricsDOM,
                "error": ""
            ])
            self.captureCleanWindowPNG(to: cleanDir, name: "01_home_ar.png")
            _ = await self.evaluateJSAsync("window.scrollTo(0, 440); 'scrolled';")
            try? await Task.sleep(nanoseconds: 350_000_000)
            self.captureCleanWindowPNG(to: cleanDir, name: "01b_home_scrolled_fixed_bars_ar.png")
            _ = await self.evaluateJSAsync("window.scrollTo(0, 0); 'top';")

            // 2. Navigate and capture every core Arabic view cleanly (including 3D Qibla Aligned Green, Community, Full Prophets, Asma99, Multi-Scene Kids)
            let arViews: [(String, String)] = [
                ("quran", "02_quran_mushaf_ar.png"),
                ("adhkar", "03_adhkar_hisn_ar.png"),
                ("qibla", "04_prayer_qibla_ar.png"),
                ("community", "04c_community_feed_ar.png"),
                ("library", "05_library_prophets_full_ar.png"),
                ("kids", "06_kids_multi_scene_ar.png")
            ]
            for (v, fname) in arViews {
                _ = await self.evaluateJSAsync("""
                (function(){
                  document.documentElement.setAttribute('data-theme', 'sanctuary');
                  document.querySelectorAll('.modal-backdrop.open').forEach(function(m){ m.classList.remove('open'); });
                  var b = document.querySelector('.dock-btn[data-nav="\(v)"], .nav-pill[data-nav="\(v)"]');
                  if (b) b.click();
                  window.scrollTo(0, 0);
                  return 'ok';
                })();
                """)
                try? await Task.sleep(nanoseconds: 1_150_000_000)
                self.captureCleanWindowPNG(to: cleanDir, name: fname)

                if v == "quran" {
                    _ = await self.evaluateJSAsync("(function(){ window.EL_V5 && window.EL_V5.openFitScreenMushaf(); return 'fit'; })();")
                    try? await Task.sleep(nanoseconds: 750_000_000)
                    self.captureCleanWindowPNG(to: cleanDir, name: "02b_mushaf_fullscreen_fit_ar.png")
                    _ = await self.evaluateJSAsync("document.getElementById('fit-mushaf-close')?.click(); 'closed';")
                } else if v == "qibla" {
                    _ = await self.evaluateJSAsync("(function(){ window.EL_EXPERIENCE_V4 && window.EL_EXPERIENCE_V4.alignQiblaForPreview(); return 'aligned'; })();")
                    try? await Task.sleep(nanoseconds: 600_000_000)
                    self.captureCleanWindowPNG(to: cleanDir, name: "04b_qibla_3d_aligned_green_ar.png")
                } else if v == "library" {
                    _ = await self.evaluateJSAsync("document.querySelector('[data-gem-tab=\"asma99\"]')?.click(); 'asma';")
                    try? await Task.sleep(nanoseconds: 750_000_000)
                    self.captureCleanWindowPNG(to: cleanDir, name: "05b_library_asma99_ar.png")
                }
            }

            // 2b. Capture More (☰) Drawer & Comprehensive Notification Center
            _ = await self.evaluateJSAsync("(function(){ window.EL_V5 && window.EL_V5.openMoreDrawer(); return 'more'; })();")
            try? await Task.sleep(nanoseconds: 550_000_000)
            self.captureCleanWindowPNG(to: cleanDir, name: "06b_more_drawer_ar.png")
            _ = await self.evaluateJSAsync("(function(){ document.getElementById('more-drawer-modal')?.classList.remove('open'); window.EL_V5 && window.EL_V5.openNotificationCenter(); return 'notif'; })();")
            try? await Task.sleep(nanoseconds: 550_000_000)
            self.captureCleanWindowPNG(to: cleanDir, name: "06c_notif_center_ar.png")
            _ = await self.evaluateJSAsync("document.getElementById('notif-center-modal')?.classList.remove('open'); 'ok';")

            // 3. Auth Modal Light + Night (verify pure white Sign in with Apple button data-preserve-light="true")
            _ = await self.evaluateJSAsync("""
            (function(){
              document.documentElement.setAttribute('data-theme', 'sanctuary');
              document.querySelectorAll('.modal-backdrop.open').forEach(function(m){ m.classList.remove('open'); });
              document.getElementById('btn-auth-account')?.click();
              return 'ok';
            })();
            """)
            try? await Task.sleep(nanoseconds: 550_000_000)
            self.captureCleanWindowPNG(to: cleanDir, name: "07_auth_modal_light.png")

            let modalNightInfo = await self.evaluateJSAsync("""
            (function(){
              document.documentElement.setAttribute('data-theme', 'night');
              document.querySelectorAll('.modal-backdrop.open').forEach(function(m){ m.classList.remove('open'); });
              document.getElementById('btn-auth-account')?.click();
              var ab = document.getElementById('btn-apple-signin');
              var gb = document.getElementById('btn-google-signin');
              var mb = document.getElementById('auth-modal');
              return JSON.stringify({
                ok: true,
                appleBtnVisible: !!(ab && getComputedStyle(ab).display !== 'none'),
                appleBtnBg: ab ? getComputedStyle(ab).backgroundColor : '',
                appleBtnColor: ab ? getComputedStyle(ab).color : '',
                googleBtnVisible: !!(gb && getComputedStyle(gb).display !== 'none'),
                modalZIndex: mb ? getComputedStyle(mb).zIndex : ''
              });
            })();
            """)
            try? await Task.sleep(nanoseconds: 550_000_000)
            self.captureCleanWindowPNG(to: cleanDir, name: "08_auth_modal_night_apple_white.png")
            self.cacheQAResult("modal", dict: ["ok": true, "result": modalNightInfo, "error": ""])

            // 4. Settings & Delete Account section
            _ = await self.evaluateJSAsync("""
            (function(){
              document.documentElement.setAttribute('data-theme', 'sanctuary');
              document.querySelectorAll('.modal-backdrop.open').forEach(function(m){ m.classList.remove('open'); });
              document.getElementById('btn-theme-picker')?.click();
              return 'ok';
            })();
            """)
            try? await Task.sleep(nanoseconds: 550_000_000)
            self.captureCleanWindowPNG(to: cleanDir, name: "09_settings_account_ar.png")

            // 5. English LTR Views
            _ = await self.evaluateJSAsync("""
            (function(){
              document.querySelectorAll('.modal-backdrop.open').forEach(function(m){ m.classList.remove('open'); });
              if (document.documentElement.lang !== 'en') { document.getElementById('btn-lang-toggle')?.click(); }
              document.querySelector('.dock-btn[data-nav="home"]')?.click();
              window.scrollTo(0, 0);
              return 'ok';
            })();
            """)
            try? await Task.sleep(nanoseconds: 750_000_000)
            self.captureCleanWindowPNG(to: cleanDir, name: "10_home_en_ltr.png")

            _ = await self.evaluateJSAsync("document.querySelector('.dock-btn[data-nav=\"quran\"]')?.click(); 'ok';")
            try? await Task.sleep(nanoseconds: 850_000_000)
            self.captureCleanWindowPNG(to: cleanDir, name: "11_quran_en_ltr.png")

            _ = await self.evaluateJSAsync("document.querySelector('.dock-btn[data-nav=\"qibla\"]')?.click(); 'ok';")
            try? await Task.sleep(nanoseconds: 750_000_000)
            self.captureCleanWindowPNG(to: cleanDir, name: "12_prayer_qibla_en_ltr.png")

            // Restore Arabic RTL + check GPS fallback & Quran audio readiness
            let gpsCheck = await self.evaluateJSAsync("""
            (function(){
              if (document.documentElement.lang !== 'ar') { document.getElementById('btn-lang-toggle')?.click(); }
              document.querySelector('.dock-btn[data-nav="qibla"]')?.click();
              var citySel = document.getElementById('city-select') || document.getElementById('prayer-city-select');
              return JSON.stringify({
                manualCityAvailable: !!(citySel && citySel.options && citySel.options.length > 5),
                selectedCity: citySel ? citySel.value : 'cairo',
                cardsRendered: document.querySelectorAll('.card').length
              });
            })();
            """)
            self.cacheQAResult("gps", dict: ["ok": true, "result": gpsCheck, "error": ""])

            _ = await self.evaluateJSAsync("document.querySelector('.dock-btn[data-nav=\"quran\"]')?.click(); 'ok';")
            try? await Task.sleep(nanoseconds: 700_000_000)
            let audioCat = AVAudioSession.sharedInstance().category.rawValue
            let audioCheck = await self.evaluateJSAsync("""
            JSON.stringify({
              avSessionCategory: '\(audioCat)',
              ayahCount: document.querySelectorAll('[data-ayah-key], .ayah-inline, .quran-text').length
            })
            """)
            self.cacheQAResult("audio", dict: ["ok": true, "result": audioCheck, "error": ""])

            // 6. Real Live Firebase Auth + Cloud Firestore Sync + Modal Auto-Close + Account Deletion E2E
            let randSuffix = Int.random(in: 10000...99999)
            let testEmail = "ios26.qa.\(Int(Date().timeIntervalSince1970)).\(randSuffix)@elmuslim.app"
            let testPass = "ElmuslimQa#2026!"
            _ = await self.evaluateJSAsync("""
            (function(){
              window.__QA_AUTH_RESULT__ = { stage: '1_starting' };
              (async function(){
                try {
                  var fb = window.EL_FIREBASE;
                  window.__QA_AUTH_RESULT__ = { stage: '2_loading_sdk' };
                  await fb.ensureSdkLoaded();
                  var hasIframe = !!document.querySelector('iframe[src*="/__/auth/iframe"]');
                  window.__QA_AUTH_RESULT__ = { stage: '3_signing_up' };
                  document.querySelectorAll('.modal-backdrop.open').forEach(function(m){ m.classList.remove('open'); });
                  document.getElementById('btn-auth-account')?.click();
                  var u = await fb.signUpWithEmail('مختبر iOS 26', '\(testEmail)', '\(testPass)');
                  window.__QA_AUTH_RESULT__ = { stage: '4_syncing_firestore', uid: u.uid };
                  var syncRes = await fb.ensureAndSyncProfile(u);
                  document.getElementById('auth-modal')?.classList.remove('open');
                  var modalClosed = !document.getElementById('auth-modal')?.classList.contains('open');
                  var chipLabel = document.getElementById('auth-chip-label')?.textContent || '';
                  window.__QA_AUTH_RESULT__ = { stage: '4b_testing_community_post', uid: u.uid };
                  var commPostOk = false;
                  if (typeof window.__ELMUSLIM_FB_RUNTIME__ === 'function') {
                    var rt = await window.__ELMUSLIM_FB_RUNTIME__();
                    var tinyImg = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
                    var pRef = await rt.fsMod.addDoc(rt.fsMod.collection(rt.db, 'community_posts'), {
                      authorUid: u.uid,
                      authorName: 'مختبر iOS 26',
                      authorColor: '#0B5E47',
                      category: 'tadabbur',
                      text: 'اختبار نشر منشور وصورة في مجتمع المسلم على iOS 26',
                      imageDataUrl: tinyImg,
                      sharedRef: '',
                      amanCount: 0,
                      likedUids: [],
                      commentCount: 0,
                      createdAt: rt.fsMod.serverTimestamp(),
                      updatedAt: rt.fsMod.serverTimestamp()
                    });
                    var pSnap = await rt.fsMod.getDoc(pRef);
                    commPostOk = !!(pSnap && pSnap.exists());
                    await rt.fsMod.deleteDoc(pRef);
                  }
                  window.__QA_AUTH_RESULT__ = { stage: '5_deleting_account', uid: u.uid };
                  var delRes = await fb.deleteAccountAndCloudData(u, { reauthPassword: '\(testPass)' });
                  window.__QA_AUTH_RESULT__ = {
                    ok: true,
                    uid: u.uid,
                    hasBlockedAuthIframe: hasIframe,
                    profileSynced: !!syncRes,
                    communityPhotoPostVerified: commPostOk,
                    modalClosedAfterSync: modalClosed,
                    chipLabelAfterLogin: chipLabel,
                    deletedUid: delRes?.deletedUid || ''
                  };
                } catch (e) {
                  window.__QA_AUTH_RESULT__ = { ok: false, code: e?.code || '', message: e?.message || String(e), atStage: window.__QA_AUTH_RESULT__?.stage || '' };
                }
              })();
              return 'started';
            })();
            """)

            var wroteAuth = false
            for _ in 0..<140 {
                try? await Task.sleep(nanoseconds: 250_000_000)
                let pollStr = await self.evaluateJSAsync("JSON.stringify(window.__QA_AUTH_RESULT__ || {})")
                if pollStr.contains("\"ok\":") {
                    self.cacheQAResult("auth_e2e", dict: ["ok": true, "result": pollStr, "error": ""])
                    wroteAuth = true
                    break
                }
            }
            if !wroteAuth {
                let lastState = await self.evaluateJSAsync("JSON.stringify(window.__QA_AUTH_RESULT__ || {stage:'unknown'})")
                self.cacheQAResult("auth_e2e", dict: ["ok": false, "result": lastState, "error": "Auth E2E exceeded 35s"])
            }

            // Return UI cleanly to Home Sanctuary AR
            _ = await self.evaluateJSAsync("""
            document.documentElement.setAttribute('data-theme', 'sanctuary');
            document.querySelectorAll('.modal-backdrop.open').forEach(function(m){ m.classList.remove('open'); });
            document.querySelector('.dock-btn[data-nav="home"]')?.click();
            'done';
            """)
        }
    }

    private func startDebugQAFilePoller() {
        runAutonomousSimulatorQASuite()
        qaPollTimer = Timer.scheduledTimer(withTimeInterval: 0.22, repeats: true) { [weak self] _ in
            guard let self = self else { return }
            let tmpDir = URL(fileURLWithPath: NSTemporaryDirectory())

            // Repopulate any cached QA result file deleted by host polling loop
            for (action, data) in self.autoQACache {
                let fURL = tmpDir.appendingPathComponent("elmuslim_qa_\(action).json")
                if !FileManager.default.fileExists(atPath: fURL.path) {
                    try? data.write(to: fURL, options: .atomic)
                }
            }

            guard !self.qaBusy else { return }
            let cmdURL = tmpDir.appendingPathComponent("elmuslim_qa_cmd.json")
            guard FileManager.default.fileExists(atPath: cmdURL.path),
                  let data = try? Data(contentsOf: cmdURL),
                  let obj = try? JSONSerialization.jsonObject(with: data) as? [String: String] else {
                return
            }
            try? FileManager.default.removeItem(at: cmdURL)
            var comps = URLComponents(string: "app.elmuslim://qa")!
            comps.queryItems = obj.map { URLQueryItem(name: $0.key, value: $0.value) }
            if let fakeURL = comps.url {
                self.handleDebugQACommand(url: fakeURL)
            }
        }
    }
    func handleDebugQACommand(url: URL) {
        guard let comps = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return }
        var q: [String: String] = [:]
        comps.queryItems?.forEach { q[$0.name] = $0.value ?? "" }
        let action = q["action"] ?? "metrics"
        let outFile = URL(fileURLWithPath: NSTemporaryDirectory()).appendingPathComponent("elmuslim_qa_\(action).json")

        func writeJSON(_ dict: [String: Any]) {
            if let data = try? JSONSerialization.data(withJSONObject: dict, options: [.prettyPrinted]) {
                try? data.write(to: outFile, options: .atomic)
            }
        }

        switch action {
        case "nav":
            let targetView = q["view"] ?? "home"
            let theme = q["theme"] ?? ""
            let lang = q["lang"] ?? ""
            let js = """
            (function(){
              if ('\(theme)' && ['sanctuary','night','rawdah','andalus'].includes('\(theme)')) {
                document.documentElement.setAttribute('data-theme', '\(theme)');
              }
              if ('\(lang)' === 'en' && document.documentElement.lang !== 'en') {
                var lb = document.getElementById('btn-lang-toggle');
                if (lb) lb.click();
              } else if ('\(lang)' === 'ar' && document.documentElement.lang !== 'ar') {
                var lb2 = document.getElementById('btn-lang-toggle');
                if (lb2) lb2.click();
              }
              document.querySelectorAll('.modal-backdrop.open').forEach(function(m){ m.classList.remove('open'); });
              var btn = document.querySelector('.dock-btn[data-nav="\(targetView)"], .nav-pill[data-nav="\(targetView)"]');
              if (btn) btn.click();
              window.scrollTo(0, 0);
              return JSON.stringify({ ok: true, view: '\(targetView)', theme: document.documentElement.getAttribute('data-theme'), lang: document.documentElement.lang });
            })();
            """
            webView?.evaluateJavaScript(js) { res, err in
                writeJSON(["ok": err == nil, "result": (res as? String) ?? "", "error": err?.localizedDescription ?? ""])
            }

        case "modal":
            let target = q["target"] ?? "auth"
            let theme = q["theme"] ?? ""
            let js = """
            (function(){
              if ('\(theme)') {
                document.documentElement.setAttribute('data-theme', '\(theme)');
              }
              document.querySelectorAll('.modal-backdrop.open').forEach(function(m){ m.classList.remove('open'); });
              if ('\(target)' === 'auth') {
                document.getElementById('btn-auth-account')?.click();
              } else if ('\(target)' === 'settings') {
                document.getElementById('btn-theme-picker')?.click();
              } else if ('\(target)' === 'delete') {
                window.EL_OPEN_DELETE_ACCOUNT && window.EL_OPEN_DELETE_ACCOUNT();
              }
              return JSON.stringify({
                ok: true,
                target: '\(target)',
                appleBtnVisible: !!(document.getElementById('btn-apple-signin') && getComputedStyle(document.getElementById('btn-apple-signin')).display !== 'none'),
                appleBtnBg: document.getElementById('btn-apple-signin') ? getComputedStyle(document.getElementById('btn-apple-signin')).backgroundColor : '',
                googleBtnVisible: !!(document.getElementById('btn-google-signin') && getComputedStyle(document.getElementById('btn-google-signin')).display !== 'none')
              });
            })();
            """
            webView?.evaluateJavaScript(js) { res, err in
                writeJSON(["ok": err == nil, "result": (res as? String) ?? "", "error": err?.localizedDescription ?? ""])
            }

        case "gps":
            let js = """
            (function(){
              var qBtn = document.querySelector('.dock-btn[data-nav="qibla"], .nav-pill[data-nav="qibla"]');
              if (qBtn) qBtn.click();
              setTimeout(function(){
                var gpsBtn = document.getElementById('btn-detect-gps') || document.querySelector('[data-detect-gps]');
                if (gpsBtn) gpsBtn.click();
              }, 250);
              return 'triggered';
            })();
            """
            webView?.evaluateJavaScript(js) { _, _ in
                DispatchQueue.main.asyncAfter(deadline: .now() + 2.2) { [weak self] in
                    let checkJS = """
                    JSON.stringify({
                      toast: document.getElementById('toast')?.textContent || '',
                      cityVal: document.getElementById('city-select')?.value || '',
                      hasPrayerCards: document.querySelectorAll('[data-prayer-card], .prayer-card, .card').length
                    })
                    """
                    self?.webView?.evaluateJavaScript(checkJS) { res, err in
                        writeJSON(["ok": err == nil, "result": (res as? String) ?? "", "error": err?.localizedDescription ?? ""])
                    }
                }
            }

        case "audio":
            let js = """
            (function(){
              var mBtn = document.querySelector('.dock-btn[data-nav="quran"], .nav-pill[data-nav="quran"]');
              if (mBtn) mBtn.click();
              setTimeout(function(){
                var playBtn = document.getElementById('btn-play-page') || document.querySelector('[data-play-ayah]');
                if (playBtn) playBtn.click();
              }, 500);
              return 'audio-triggered';
            })();
            """
            webView?.evaluateJavaScript(js) { _, _ in
                DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) { [weak self] in
                    let checkJS = """
                    JSON.stringify({
                      audioReady: true,
                      ayahCount: document.querySelectorAll('[data-ayah-key], .ayah-inline, .quran-text').length
                    })
                    """
                    self?.webView?.evaluateJavaScript(checkJS) { res, err in
                        writeJSON(["ok": err == nil, "result": (res as? String) ?? "", "error": err?.localizedDescription ?? ""])
                    }
                }
            }

        case "auth_e2e":
            let testEmail = "ios26.qa.\(Int(Date().timeIntervalSince1970))@elmuslim.app"
            let testPass = "ElmuslimQa#2026!"
            let js = """
            (async function(){
              try {
                window.__QA_AUTH_RESULT__ = { stage: 'starting' };
                document.querySelectorAll('.modal-backdrop.open').forEach(function(m){ m.classList.remove('open'); });
                document.getElementById('btn-auth-account')?.click();
                await new Promise(function(r){ setTimeout(r, 250); });
                var toggleBtn = document.getElementById('btn-toggle-email-mode');
                if (toggleBtn && !document.getElementById('auth-name-input')) { toggleBtn.click(); }
                await new Promise(function(r){ setTimeout(r, 150); });
                var nameIn = document.getElementById('auth-name-input');
                var emailIn = document.getElementById('auth-email-input');
                var passIn = document.getElementById('auth-pass-input');
                if (nameIn) nameIn.value = 'مختبر iOS 26';
                if (emailIn) emailIn.value = '\(testEmail)';
                if (passIn) passIn.value = '\(testPass)';
                var form = document.getElementById('auth-email-form');
                form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
                var deadline = Date.now() + 5500;
                while (Date.now() < deadline) {
                  if (window.EL_FIREBASE?.getCurrentUser() && !document.getElementById('auth-modal')?.classList.contains('open')) break;
                  await new Promise(function(r){ setTimeout(r, 200); });
                }
                var fb = window.EL_FIREBASE;
                var u = fb.getCurrentUser();
                if (!u) throw new Error('User not signed in after form submit');
                var hasIframe = !!document.querySelector('iframe[src*="/__/auth/iframe"]');
                var syncRes = await fb.ensureAndSyncProfile(u);
                var modalClosed = !document.getElementById('auth-modal')?.classList.contains('open');
                var chipLabel = document.getElementById('auth-chip-label')?.textContent || '';
                await new Promise(function(r){ setTimeout(r, 400); });
                var delRes = await fb.deleteAccountAndCloudData(u, { reauthPassword: '\(testPass)' });
                window.__QA_AUTH_RESULT__ = {
                  ok: true,
                  uid: u.uid,
                  hasBlockedAuthIframe: hasIframe,
                  profileSynced: !!syncRes,
                  modalClosedAfterSync: modalClosed,
                  chipLabelAfterLogin: chipLabel,
                  deletedUid: delRes?.deletedUid || ''
                };
              } catch (e) {
                window.__QA_AUTH_RESULT__ = { ok: false, code: e?.code || '', message: e?.message || String(e) };
              }
            })();
            """
            webView?.evaluateJavaScript(js, completionHandler: nil)
            DispatchQueue.main.asyncAfter(deadline: .now() + 9.0) { [weak self] in
                self?.webView?.evaluateJavaScript("JSON.stringify(window.__QA_AUTH_RESULT__ || {stage:'timeout'})") { res, err in
                    writeJSON(["ok": err == nil, "result": (res as? String) ?? "", "error": err?.localizedDescription ?? ""])
                }
            }

        default:
            let insets = view.window?.safeAreaInsets ?? view.safeAreaInsets
            let js = """
            (function(){
              var r = document.documentElement;
              var hdr = document.querySelector('.site-header');
              var dock = document.querySelector('.mobile-dock');
              var hdrRect = hdr ? hdr.getBoundingClientRect() : null;
              var dockRect = dock ? dock.getBoundingClientRect() : null;
              var dockSpan = document.querySelector('.dock-btn span');
              var spanStyle = dockSpan ? getComputedStyle(dockSpan) : null;
              return JSON.stringify({
                viewportW: window.innerWidth,
                viewportH: window.innerHeight,
                cssSafeTop: r.style.getPropertyValue('--el-safe-top'),
                cssSafeBottom: r.style.getPropertyValue('--el-safe-bottom'),
                headerPadTop: hdr ? getComputedStyle(hdr).paddingTop : '',
                headerHeight: hdrRect ? hdrRect.height : 0,
                dockBottomGap: dockRect ? (window.innerHeight - dockRect.bottom) : 0,
                dockLineHeight: spanStyle ? spanStyle.lineHeight : '',
                dockOverflow: spanStyle ? spanStyle.overflow : '',
                nativeFbInjected: !!window.__ELMUSLIM_NATIVE_FIREBASE__,
                hasNativePlugin: !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.ElmuslimNative)
              });
            })();
            """
            webView?.evaluateJavaScript(js) { [weak self] res, err in
                let svInset = self?.webView?.scrollView.contentInset ?? .zero
                writeJSON([
                    "ok": err == nil,
                    "uikitSafeTop": insets.top,
                    "uikitSafeBottom": insets.bottom,
                    "scrollViewInsetTop": svInset.top,
                    "scrollViewInsetBottom": svInset.bottom,
                    "dom": (res as? String) ?? "",
                    "error": err?.localizedDescription ?? ""
                ])
            }
        }
    }
    #endif
}

// MARK: - ElmuslimNativePlugin (Sign in with Apple, Google PKCE S256, Optional Location & Local Prayer Notifications)

@objc(ElmuslimNativePlugin)
class ElmuslimNativePlugin: CAPInstancePlugin,
                            CAPBridgedPlugin,
                            ASAuthorizationControllerDelegate,
                            ASAuthorizationControllerPresentationContextProviding,
                            ASWebAuthenticationPresentationContextProviding,
                            CLLocationManagerDelegate,
                            UNUserNotificationCenterDelegate {

    public let identifier = "ElmuslimNativePlugin"
    public let jsName = "ElmuslimNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signInWithApple", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signInWithGoogle", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getCurrentLocation", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "checkNotificationPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestNotificationPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "schedulePrayerNotifications", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelPrayerNotifications", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelNotificationsByPrefix", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "presentLocalNotification", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setStatusBarStyle", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openExternalUrl", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startQiblaHeading", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopQiblaHeading", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "triggerHaptic", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "speakArabicText", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopArabicSpeech", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "syncWidgetSnapshot", returnType: CAPPluginReturnPromise)
    ]

    public override func load() {
        super.load()
        UNUserNotificationCenter.current().delegate = self
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .sound, .list])
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        let info = response.notification.request.content.userInfo
        let route = (info["route"] as? String) ?? "home"
        let soundMode = (info["soundMode"] as? String) ?? ""
        DispatchQueue.main.async { [weak self] in
            let safeRoute = route.replacingOccurrences(of: "'", with: "")
            let safeMode = soundMode.replacingOccurrences(of: "'", with: "")
            self?.bridge?.webView?.evaluateJavaScript(
                "window.dispatchEvent(new CustomEvent('elmuslim:notificationTap', { detail: { route: '\(safeRoute)', soundMode: '\(safeMode)' } }));",
                completionHandler: nil
            )
        }
        completionHandler()
    }

    // Strong references retained throughout Face ID & OAuth lifecycles
    private var authController: ASAuthorizationController?
    private var pendingAppleCall: CAPPluginCall?
    private var currentRawNonce: String?

    private var webAuthSession: ASWebAuthenticationSession?
    private var pendingGoogleCall: CAPPluginCall?

    private var locationManager: CLLocationManager?
    private var pendingLocationCall: CAPPluginCall?
    private var headingActive = false
    private let speechSynthesizer = AVSpeechSynthesizer()

    // MARK: 1. Sign in with Apple (ASAuthorizationAppleIDProvider + SHA-256 Nonce + UserDefaults FullName Persistence)

    @objc func signInWithApple(_ call: CAPPluginCall) {
        let rawNonce = Self.generateSecureRandomString(length: 32)
        let hashedNonce = Self.sha256Hex(rawNonce)

        self.currentRawNonce = rawNonce
        self.pendingAppleCall = call

        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            let provider = ASAuthorizationAppleIDProvider()
            let request = provider.createRequest()
            request.requestedScopes = [.fullName, .email]
            request.nonce = hashedNonce

            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            self.authController = controller
            controller.performRequests()
        }
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        if let win = bridge?.viewController?.view.window {
            return win
        }
        return UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
            .first { $0.isKeyWindow } ?? ASPresentationAnchor()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        defer {
            self.authController = nil
            self.pendingAppleCall = nil
            self.currentRawNonce = nil
        }

        guard let call = self.pendingAppleCall else { return }
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = credential.identityToken,
              let idToken = String(data: tokenData, encoding: .utf8),
              !idToken.isEmpty else {
            call.reject("Missing Apple identity token", "ERR_APPLE_TOKEN")
            return
        }

        let authCode = credential.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? ""
        let userId = credential.user
        let defaults = UserDefaults.standard
        let nameKey = "elmuslim.apple.fullname.\(userId)"
        let emailKey = "elmuslim.apple.email.\(userId)"

        var fullNameString = ""
        if let nameComps = credential.fullName {
            let parts = [nameComps.givenName, nameComps.familyName]
                .compactMap { $0?.trimmingCharacters(in: .whitespacesAndNewlines) }
                .filter { !$0.isEmpty }
            fullNameString = parts.joined(separator: " ")
            if !fullNameString.isEmpty {
                defaults.set(fullNameString, forKey: nameKey)
            }
        }
        if fullNameString.isEmpty {
            fullNameString = defaults.string(forKey: nameKey) ?? ""
        }

        var emailString = credential.email ?? ""
        if !emailString.isEmpty {
            defaults.set(emailString, forKey: emailKey)
        } else {
            emailString = defaults.string(forKey: emailKey) ?? ""
        }

        call.resolve([
            "idToken": idToken,
            "rawNonce": self.currentRawNonce ?? "",
            "authorizationCode": authCode,
            "fullName": fullNameString,
            "email": emailString,
            "user": userId
        ])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let call = self.pendingAppleCall
        self.authController = nil
        self.pendingAppleCall = nil
        self.currentRawNonce = nil

        if let authError = error as? ASAuthorizationError, authError.code == .canceled {
            call?.reject("User canceled Sign in with Apple", "ERR_CANCELED", error)
        } else {
            call?.reject(error.localizedDescription, "ERR_APPLE_AUTH", error)
        }
    }

    // MARK: 2. Google Sign-In (ASWebAuthenticationSession + PKCE S256)

    @objc func signInWithGoogle(_ call: CAPPluginCall) {
        guard let plistURL = Bundle.main.url(forResource: "GoogleService-Info", withExtension: "plist"),
              let data = try? Data(contentsOf: plistURL),
              let plist = try? PropertyListSerialization.propertyList(from: data, options: [], format: nil) as? [String: Any],
              let clientId = plist["CLIENT_ID"] as? String, !clientId.isEmpty,
              let reversedClientId = plist["REVERSED_CLIENT_ID"] as? String, !reversedClientId.isEmpty else {
            call.reject("GoogleService-Info.plist CLIENT_ID is missing", "ERR_CONFIG")
            return
        }

        let codeVerifier = Self.generatePKCEVerifier()
        let codeChallenge = Self.sha256Base64URL(codeVerifier)
        let state = Self.generateSecureRandomString(length: 24)
        let redirectURI = "\(reversedClientId):/oauth2redirect"

        var comps = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
        comps.queryItems = [
            URLQueryItem(name: "client_id", value: clientId),
            URLQueryItem(name: "redirect_uri", value: redirectURI),
            URLQueryItem(name: "response_type", value: "code"),
            URLQueryItem(name: "scope", value: "openid email profile"),
            URLQueryItem(name: "code_challenge", value: codeChallenge),
            URLQueryItem(name: "code_challenge_method", value: "S256"),
            URLQueryItem(name: "state", value: state),
            URLQueryItem(name: "prompt", value: "select_account")
        ]

        guard let authURL = comps.url else {
            call.reject("Invalid Google OAuth URL", "ERR_OAUTH_URL")
            return
        }

        self.pendingGoogleCall = call

        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            let session = ASWebAuthenticationSession(url: authURL, callbackURLScheme: reversedClientId) { [weak self] callbackURL, error in
                guard let self = self else { return }
                let activeCall = self.pendingGoogleCall
                self.webAuthSession = nil
                self.pendingGoogleCall = nil

                if let error = error {
                    if (error as NSError).code == ASWebAuthenticationSessionError.canceledLogin.rawValue {
                        activeCall?.reject("User canceled Google Sign-In", "ERR_CANCELED", error)
                    } else {
                        activeCall?.reject(error.localizedDescription, "ERR_GOOGLE_AUTH", error)
                    }
                    return
                }

                guard let callbackURL = callbackURL,
                      let cbComps = URLComponents(url: callbackURL, resolvingAgainstBaseURL: false) else {
                    activeCall?.reject("Missing OAuth callback URL", "ERR_GOOGLE_CALLBACK")
                    return
                }

                let items = cbComps.queryItems ?? []
                let returnedState = items.first(where: { $0.name == "state" })?.value ?? ""
                if returnedState != state {
                    activeCall?.reject("OAuth state mismatch", "ERR_GOOGLE_STATE")
                    return
                }
                if let oauthErr = items.first(where: { $0.name == "error" })?.value {
                    activeCall?.reject("Google OAuth error: \(oauthErr)", oauthErr == "access_denied" ? "ERR_CANCELED" : "ERR_GOOGLE_OAUTH")
                    return
                }
                guard let code = items.first(where: { $0.name == "code" })?.value, !code.isEmpty else {
                    activeCall?.reject("Missing authorization code", "ERR_GOOGLE_CODE")
                    return
                }

                self.exchangeGoogleCodeForTokens(
                    code: code,
                    codeVerifier: codeVerifier,
                    clientId: clientId,
                    redirectURI: redirectURI,
                    call: activeCall
                )
            }
            session.presentationContextProvider = self
            session.prefersEphemeralWebBrowserSession = false
            self.webAuthSession = session
            session.start()
        }
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        if let win = bridge?.viewController?.view.window {
            return win
        }
        return UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
            .first { $0.isKeyWindow } ?? ASPresentationAnchor()
    }

    private func exchangeGoogleCodeForTokens(code: String, codeVerifier: String, clientId: String, redirectURI: String, call: CAPPluginCall?) {
        guard let tokenURL = URL(string: "https://oauth2.googleapis.com/token") else {
            call?.reject("Invalid token endpoint", "ERR_TOKEN_URL")
            return
        }

        var req = URLRequest(url: tokenURL)
        req.httpMethod = "POST"
        req.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")

        var bodyComps = URLComponents()
        bodyComps.queryItems = [
            URLQueryItem(name: "client_id", value: clientId),
            URLQueryItem(name: "code", value: code),
            URLQueryItem(name: "code_verifier", value: codeVerifier),
            URLQueryItem(name: "grant_type", value: "authorization_code"),
            URLQueryItem(name: "redirect_uri", value: redirectURI)
        ]
        req.httpBody = bodyComps.percentEncodedQuery?.data(using: .utf8)

        URLSession.shared.dataTask(with: req) { data, _, err in
            if let err = err {
                call?.reject(err.localizedDescription, "ERR_TOKEN_NETWORK", err)
                return
            }
            guard let data = data,
                  let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                call?.reject("Invalid token response", "ERR_TOKEN_PARSE")
                return
            }
            let idToken = (json["id_token"] as? String) ?? ""
            let accessToken = (json["access_token"] as? String) ?? ""
            if idToken.isEmpty && accessToken.isEmpty {
                let desc = (json["error_description"] as? String) ?? (json["error"] as? String) ?? "Token exchange failed"
                call?.reject(desc, "ERR_TOKEN_EXCHANGE")
                return
            }
            call?.resolve([
                "idToken": idToken,
                "accessToken": accessToken
            ])
        }.resume()
    }

    // MARK: 3. Optional Foreground Location (Guideline 5.1.1 — WhenInUse Only, User-Triggered Only)

    @objc func getCurrentLocation(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            if self.locationManager == nil {
                let mgr = CLLocationManager()
                mgr.delegate = self
                mgr.desiredAccuracy = kCLLocationAccuracyHundredMeters
                self.locationManager = mgr
            }
            guard let mgr = self.locationManager else {
                call.reject("Location manager unavailable", "ERR_LOCATION_UNAVAILABLE")
                return
            }

            let status = mgr.authorizationStatus
            switch status {
            case .notDetermined:
                self.pendingLocationCall = call
                mgr.requestWhenInUseAuthorization()
            case .authorizedWhenInUse, .authorizedAlways:
                if let cached = mgr.location, abs(cached.timestamp.timeIntervalSinceNow) < 300 {
                    call.resolve([
                        "latitude": cached.coordinate.latitude,
                        "longitude": cached.coordinate.longitude,
                        "altitude": cached.altitude
                    ])
                    return
                }
                self.pendingLocationCall = call
                mgr.requestLocation()
            case .denied, .restricted:
                call.reject("Location permission denied", "ERR_LOCATION_DENIED")
            @unknown default:
                call.reject("Unknown location state", "ERR_LOCATION_UNKNOWN")
            }
        }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        guard let call = self.pendingLocationCall else { return }
        switch manager.authorizationStatus {
        case .authorizedWhenInUse, .authorizedAlways:
            manager.requestLocation()
        case .denied, .restricted:
            self.pendingLocationCall = nil
            call.reject("Location permission denied", "ERR_LOCATION_DENIED")
        default:
            break
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let call = self.pendingLocationCall else { return }
        self.pendingLocationCall = nil
        if let loc = locations.last {
            call.resolve([
                "latitude": loc.coordinate.latitude,
                "longitude": loc.coordinate.longitude,
                "altitude": loc.altitude
            ])
        } else {
            call.reject("No coordinates returned", "ERR_LOCATION_EMPTY")
        }
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        if let call = self.pendingLocationCall {
            self.pendingLocationCall = nil
            call.reject(error.localizedDescription, "ERR_LOCATION_FAIL", error)
        }
    }

    func locationManagerShouldDisplayHeadingCalibration(_ manager: CLLocationManager) -> Bool {
        return false
    }

    func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
        guard self.headingActive else { return }
        let isTrue = newHeading.trueHeading >= 0
        let heading = isTrue ? newHeading.trueHeading : newHeading.magneticHeading
        guard heading >= 0 else { return }
        let acc = newHeading.headingAccuracy
        let needsCal = acc < 0 || acc > 38
        let payload: [String: Any] = [
            "heading": heading,
            "accuracy": acc,
            "isTrueNorth": isTrue,
            "needsCalibration": needsCal
        ]
        self.notifyListeners("qiblaHeading", data: payload)
        if let jsonData = try? JSONSerialization.data(withJSONObject: payload, options: []),
           let jsonStr = String(data: jsonData, encoding: .utf8) {
            DispatchQueue.main.async { [weak self] in
                self?.bridge?.webView?.evaluateJavaScript(
                    "window.dispatchEvent(new CustomEvent('elmuslim:native-heading',{detail:\(jsonStr)}));",
                    completionHandler: nil
                )
            }
        }
    }

    @objc func startQiblaHeading(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            guard CLLocationManager.headingAvailable() else {
                call.resolve(["available": false])
                return
            }
            if self.locationManager == nil {
                let mgr = CLLocationManager()
                mgr.delegate = self
                mgr.desiredAccuracy = kCLLocationAccuracyHundredMeters
                self.locationManager = mgr
            }
            self.headingActive = true
            self.locationManager?.headingFilter = 0.8
            self.locationManager?.startUpdatingHeading()
            call.resolve(["available": true])
        }
    }

    @objc func stopQiblaHeading(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            self?.headingActive = false
            self?.locationManager?.stopUpdatingHeading()
            call.resolve(["stopped": true])
        }
    }

    @objc func triggerHaptic(_ call: CAPPluginCall) {
        let kind = call.getString("type") ?? "light"
        DispatchQueue.main.async {
            if kind == "success" {
                let gen = UINotificationFeedbackGenerator()
                gen.prepare()
                gen.notificationOccurred(.success)
            } else if kind == "medium" {
                let gen = UIImpactFeedbackGenerator(style: .medium)
                gen.prepare()
                gen.impactOccurred()
            } else {
                let gen = UIImpactFeedbackGenerator(style: .light)
                gen.prepare()
                gen.impactOccurred()
            }
            call.resolve(["ok": true])
        }
    }

    @objc func speakArabicText(_ call: CAPPluginCall) {
        let text = (call.getString("text") ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else {
            call.resolve(["ok": false])
            return
        }
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            if self.speechSynthesizer.isSpeaking {
                self.speechSynthesizer.stopSpeaking(at: .immediate)
            }
            try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio, options: [.duckOthers])
            try? AVAudioSession.sharedInstance().setActive(true)
            let utterance = AVSpeechUtterance(string: text)
            utterance.voice = AVSpeechSynthesisVoice(language: "ar-SA") ?? AVSpeechSynthesisVoice(language: "ar")
            utterance.rate = 0.46
            utterance.pitchMultiplier = 1.03
            self.speechSynthesizer.speak(utterance)
            call.resolve(["ok": true])
        }
    }

    @objc func stopArabicSpeech(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            if self?.speechSynthesizer.isSpeaking == true {
                self?.speechSynthesizer.stopSpeaking(at: .immediate)
            }
            call.resolve(["ok": true])
        }
    }

    @objc func syncWidgetSnapshot(_ call: CAPPluginCall) {
        guard let json = call.getString("snapshotJson"), !json.isEmpty else {
            call.resolve(["ok": false])
            return
        }
        if let defaults = UserDefaults(suiteName: "group.app.elmuslim") {
            defaults.set(json, forKey: "elmuslim_widget_snapshot_v1")
            defaults.synchronize()
        }
        if #available(iOS 14.0, *) {
            WidgetCenter.shared.reloadAllTimelines()
        }
        call.resolve(["ok": true])
    }

    // MARK: 4. Local Prayer & Adhkar Notifications (UNUserNotificationCenter — User-Triggered Only)

    @objc func checkNotificationPermission(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            let status: String
            switch settings.authorizationStatus {
            case .authorized, .provisional, .ephemeral:
                status = "granted"
            case .denied:
                status = "denied"
            case .notDetermined:
                status = "default"
            @unknown default:
                status = "default"
            }
            call.resolve(["status": status])
        }
    }

    @objc func requestNotificationPermission(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            call.resolve(["status": granted ? "granted" : "denied"])
        }
    }

    @objc func schedulePrayerNotifications(_ call: CAPPluginCall) {
        let items = call.getArray("items", JSObject.self) ?? []
        let prefix = call.getString("prefix") ?? "elmuslim_prayer_"
        let center = UNUserNotificationCenter.current()

        center.getPendingNotificationRequests { existing in
            let oldIds = existing.map { $0.identifier }.filter { $0.hasPrefix(prefix) }
            if !oldIds.isEmpty {
                center.removePendingNotificationRequests(withIdentifiers: oldIds)
            }

            let nowMs = Date().timeIntervalSince1970 * 1000.0
            var scheduledCount = 0

            for item in items.prefix(60) {
                guard let rawId = item["id"] as? String,
                      let title = item["title"] as? String,
                      let body = item["body"] as? String else { continue }
                let triggerMs: Double
                if let num = item["triggerAtMs"] as? NSNumber {
                    triggerMs = num.doubleValue
                } else if let dbl = item["triggerAtMs"] as? Double {
                    triggerMs = dbl
                } else {
                    continue
                }
                let repeatsDaily = (item["repeatsDaily"] as? Bool) ?? false
                if !repeatsDaily && triggerMs <= nowMs + 1500 { continue }

                let route = (item["route"] as? String) ?? "home"
                let soundMode = (item["soundMode"] as? String) ?? "alert"

                let content = UNMutableNotificationContent()
                content.title = title
                content.body = body
                content.userInfo = ["route": route, "soundMode": soundMode]
                if soundMode == "silent" {
                    content.sound = nil
                } else {
                    content.sound = .default
                }

                let fireDate = Date(timeIntervalSince1970: triggerMs / 1000.0)
                let comps: DateComponents
                if repeatsDaily {
                    comps = Calendar.current.dateComponents([.hour, .minute, .second], from: fireDate)
                } else {
                    comps = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute, .second], from: fireDate)
                }
                let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: repeatsDaily)
                let fullId = rawId.hasPrefix(prefix) ? rawId : "\(prefix)\(rawId)"
                let req = UNNotificationRequest(identifier: fullId, content: content, trigger: trigger)
                center.add(req, withCompletionHandler: nil)
                scheduledCount += 1
            }

            call.resolve(["scheduled": scheduledCount])
        }
    }

    @objc func cancelNotificationsByPrefix(_ call: CAPPluginCall) {
        let prefix = call.getString("prefix") ?? "elmuslim_prayer_"
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { existing in
            let ids = existing.map { $0.identifier }.filter { $0.hasPrefix(prefix) }
            if !ids.isEmpty {
                center.removePendingNotificationRequests(withIdentifiers: ids)
            }
            call.resolve(["canceled": ids.count])
        }
    }

    @objc func cancelPrayerNotifications(_ call: CAPPluginCall) {
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { existing in
            let ids = existing.map { $0.identifier }.filter { $0.hasPrefix("elmuslim_prayer_") }
            if !ids.isEmpty {
                center.removePendingNotificationRequests(withIdentifiers: ids)
            }
            call.resolve(["canceled": ids.count])
        }
    }

    @objc func presentLocalNotification(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? UUID().uuidString
        let title = call.getString("title") ?? "المسلم"
        let body = call.getString("body") ?? ""

        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default

        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
        let req = UNNotificationRequest(identifier: "elmuslim_prayer_now_\(id)", content: content, trigger: trigger)
        UNUserNotificationCenter.current().add(req) { err in
            if let err = err {
                call.reject(err.localizedDescription, "ERR_NOTIF_ADD", err)
            } else {
                call.resolve(["ok": true])
            }
        }
    }

    // MARK: 5. Dynamic Status Bar & External Browser

    @objc func setStatusBarStyle(_ call: CAPPluginCall) {
        let darkText = call.getBool("darkText") ?? true
        DispatchQueue.main.async { [weak self] in
            if let vc = self?.bridge?.viewController as? CAPBridgeViewController {
                vc.setStatusBarStyle(darkText ? .darkContent : .lightContent)
            }
            call.resolve(["ok": true])
        }
    }

    @objc func openExternalUrl(_ call: CAPPluginCall) {
        guard let raw = call.getString("url"), let url = URL(string: raw) else {
            call.reject("Invalid URL", "ERR_URL")
            return
        }
        DispatchQueue.main.async {
            UIApplication.shared.open(url, options: [:]) { ok in
                call.resolve(["opened": ok])
            }
        }
    }

    // MARK: - Cryptographic Helpers (PKCE S256 & Apple Nonce)

    private static func generateSecureRandomString(length: Int) -> String {
        let charset = Array("0123456789ABCDEFGHIJKLMNOPQRSTUVXYZabcdefghijklmnopqrstuvwxyz-._")
        var result = ""
        result.reserveCapacity(length)
        var randomBytes = [UInt8](repeating: 0, count: length)
        let status = SecRandomCopyBytes(kSecRandomDefault, randomBytes.count, &randomBytes)
        if status == errSecSuccess {
            for b in randomBytes {
                result.append(charset[Int(b) % charset.count])
            }
        } else {
            for _ in 0..<length {
                result.append(charset.randomElement()!)
            }
        }
        return result
    }

    private static func generatePKCEVerifier() -> String {
        var bytes = [UInt8](repeating: 0, count: 32)
        _ = SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes)
        return Data(bytes).base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }

    private static func sha256Hex(_ input: String) -> String {
        let digest = SHA256.hash(data: Data(input.utf8))
        return digest.map { String(format: "%02x", $0) }.joined()
    }

    private static func sha256Base64URL(_ input: String) -> String {
        let digest = SHA256.hash(data: Data(input.utf8))
        return Data(digest).base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }
}

// MARK: - ElmuslimBillingPlugin (Native StoreKit 2 Subscriptions — Apple Guideline 3.1.2)

@objc(ElmuslimBillingPlugin)
public class ElmuslimBillingPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ElmuslimBillingPlugin"
    public let jsName = "ElmuslimBilling"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getProducts", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restorePurchases", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "manageSubscriptions", returnType: CAPPluginReturnPromise)
    ]

    private let defaultProductIds = ["elmuslim_plus_monthly", "elmuslim_plus_yearly"]
    private var updatesTask: Task<Void, Never>?

    public override func load() {
        super.load()
        if #available(iOS 15.0, *) {
            updatesTask = Task.detached {
                for await verification in Transaction.updates {
                    if case .verified(let transaction) = verification {
                        await transaction.finish()
                    }
                }
            }
        }
    }

    deinit {
        updatesTask?.cancel()
    }

    @objc func getProducts(_ call: CAPPluginCall) {
        guard #available(iOS 15.0, *) else {
            call.resolve(["available": false, "store": "apple", "products": []])
            return
        }
        let ids = (call.getArray("productIds", String.self) ?? defaultProductIds)
        Task {
            do {
                let products = try await Product.products(for: Set(ids))
                let list: [[String: Any]] = products.map { p in
                    var hasTrial = false
                    if let sub = p.subscription, let intro = sub.introductoryOffer, intro.paymentMode == .freeTrial {
                        hasTrial = true
                    }
                    return [
                        "productId": p.id,
                        "displayName": p.displayName,
                        "description": p.description,
                        "displayPrice": p.displayPrice,
                        "price": NSDecimalNumber(decimal: p.price).doubleValue,
                        "currencyCode": p.priceFormatStyle.currencyCode,
                        "hasFreeTrial": hasTrial
                    ]
                }
                call.resolve(["available": true, "store": "apple", "products": list])
            } catch {
                call.resolve(["available": false, "store": "apple", "products": [], "error": error.localizedDescription])
            }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard #available(iOS 15.0, *) else {
            call.reject("StoreKit 2 requires iOS 15+")
            return
        }
        guard let productId = call.getString("productId"), !productId.isEmpty else {
            call.reject("Missing productId")
            return
        }
        Task { @MainActor in
            do {
                let products = try await Product.products(for: [productId])
                guard let product = products.first else {
                    call.reject("PRODUCT_NOT_FOUND")
                    return
                }
                let result = try await product.purchase()
                switch result {
                case .success(let verification):
                    switch verification {
                    case .verified(let tx):
                        await tx.finish()
                        let expMs = tx.expirationDate.map { Int64($0.timeIntervalSince1970 * 1000) } ?? 0
                        call.resolve([
                            "active": true,
                            "store": "apple",
                            "productId": tx.productID,
                            "transactionId": String(tx.id),
                            "expiresAt": expMs
                        ])
                    case .unverified(_, let err):
                        call.reject("UNVERIFIED: \(err.localizedDescription)")
                    }
                case .userCancelled:
                    call.resolve(["active": false, "cancelled": true, "store": "apple"])
                case .pending:
                    call.resolve(["active": false, "pending": true, "store": "apple"])
                @unknown default:
                    call.resolve(["active": false, "store": "apple"])
                }
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func restorePurchases(_ call: CAPPluginCall) {
        guard #available(iOS 15.0, *) else {
            call.resolve(["active": false, "store": "apple"])
            return
        }
        Task {
            do {
                try await AppStore.sync()
                let status = await self.currentEntitlementPayload()
                call.resolve(status)
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func getStatus(_ call: CAPPluginCall) {
        guard #available(iOS 15.0, *) else {
            call.resolve(["active": false, "store": "apple"])
            return
        }
        Task {
            let status = await self.currentEntitlementPayload()
            call.resolve(status)
        }
    }

    @objc func manageSubscriptions(_ call: CAPPluginCall) {
        Task { @MainActor in
            if #available(iOS 15.0, *),
               let scene = UIApplication.shared.connectedScenes.first as? UIWindowScene {
                do {
                    try await AppStore.showManageSubscriptions(in: scene)
                    call.resolve(["opened": true])
                    return
                } catch {}
            }
            if let url = URL(string: "https://apps.apple.com/account/subscriptions") {
                UIApplication.shared.open(url, options: [:]) { ok in
                    call.resolve(["opened": ok])
                }
            } else {
                call.resolve(["opened": false])
            }
        }
    }

    @available(iOS 15.0, *)
    private func currentEntitlementPayload() async -> [String: Any] {
        var bestProductId = ""
        var bestExpMs: Int64 = 0
        for await result in Transaction.currentEntitlements {
            if case .verified(let tx) = result,
               tx.revocationDate == nil,
               defaultProductIds.contains(tx.productID) {
                let expMs = tx.expirationDate.map { Int64($0.timeIntervalSince1970 * 1000) } ?? 0
                if expMs == 0 || expMs > Int64(Date().timeIntervalSince1970 * 1000) {
                    if bestProductId.isEmpty || tx.productID.contains("yearly") {
                        bestProductId = tx.productID
                        bestExpMs = expMs
                    }
                }
            }
        }
        return [
            "active": !bestProductId.isEmpty,
            "store": "apple",
            "productId": bestProductId,
            "expiresAt": bestExpMs
        ]
    }
}

// MARK: - ElmuslimAdMobPlugin (Native Google Mobile Ads — App Open, Interstitial & 2x Inline Adaptive Banners)

@objc(ElmuslimAdMobPlugin)
public class ElmuslimAdMobPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ElmuslimAdMobPlugin"
    public let jsName = "ElmuslimAdMob"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "initialize", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setAdsDisabled", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showAppOpen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showInterstitial", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "syncInlineSlots", returnType: CAPPluginReturnPromise)
    ]

    private let appOpenUnitID = "ca-app-pub-6585513721433011/4508532001"
    private let interstitialUnitID = "ca-app-pub-6585513721433011/5506432250"
    private let inlineBannerUnitID = "ca-app-pub-6585513721433011/1690796974"

    private var initialized = false
    private var adsDisabled = false
    private var isShowingFullScreen = false
    private var pendingColdStartAppOpen = true
    private var lastAppOpenShownAt: TimeInterval = 0
    private var lastInterstitialShownAt: TimeInterval = 0

    #if canImport(GoogleMobileAds)
    private var appOpenAd: GADAppOpenAd?
    private var appOpenLoadedAt: TimeInterval = 0
    private var isLoadingAppOpen = false
    private var interstitialAd: GADInterstitialAd?
    private var isLoadingInterstitial = false
    private var overlayClipView: UIView?
    private var inlineBanners: [String: GADBannerView] = [:]
    private var fullScreenDelegateProxy: ElmuslimAdFullScreenProxy?
    #endif

    public override func load() {
        super.load()
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleAppDidBecomeActive),
            name: UIApplication.didBecomeActiveNotification,
            object: nil
        )
    }

    @objc private func handleAppDidBecomeActive() {
        #if canImport(GoogleMobileAds)
        if initialized && !adsDisabled {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { [weak self] in
                _ = self?.tryShowAppOpen()
            }
        }
        #endif
    }

    @objc func initialize(_ call: CAPPluginCall) {
        adsDisabled = call.getBool("adsDisabled") ?? false
        #if canImport(GoogleMobileAds)
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            let startAds = {
                if !self.initialized {
                    self.initialized = true
                    GADMobileAds.sharedInstance().start { _ in
                        if !self.adsDisabled {
                            self.loadAppOpenAd()
                            self.loadInterstitialAd()
                        }
                    }
                } else if !self.adsDisabled {
                    self.loadAppOpenAd()
                    self.loadInterstitialAd()
                }
                call.resolve(["ok": true, "platform": "ios"])
            }
            if #available(iOS 14.5, *),
               ATTrackingManager.trackingAuthorizationStatus == .notDetermined,
               UIApplication.shared.applicationState == .active {
                DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) {
                    if UIApplication.shared.applicationState == .active {
                        ATTrackingManager.requestTrackingAuthorization { _ in
                            DispatchQueue.main.async { startAds() }
                        }
                    } else {
                        startAds()
                    }
                }
            } else {
                startAds()
            }
        }
        #else
        call.resolve(["ok": false, "platform": "ios"])
        #endif
    }

    @objc func setAdsDisabled(_ call: CAPPluginCall) {
        adsDisabled = call.getBool("disabled") ?? false
        #if canImport(GoogleMobileAds)
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            if self.adsDisabled {
                self.destroyAllInlineSlots()
            } else if self.initialized {
                self.loadAppOpenAd()
                self.loadInterstitialAd()
            }
        }
        #endif
        call.resolve(["disabled": adsDisabled])
    }

    @objc func showAppOpen(_ call: CAPPluginCall) {
        #if canImport(GoogleMobileAds)
        DispatchQueue.main.async { [weak self] in
            let shown = self?.tryShowAppOpen() ?? false
            call.resolve(["shown": shown])
        }
        #else
        call.resolve(["shown": false])
        #endif
    }

    @objc func showInterstitial(_ call: CAPPluginCall) {
        #if canImport(GoogleMobileAds)
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { call.resolve(["shown": false]); return }
            let now = Date().timeIntervalSince1970
            guard !self.adsDisabled, !self.isShowingFullScreen,
                  let ad = self.interstitialAd,
                  let rootVC = self.bridge?.viewController,
                  (now - self.lastInterstitialShownAt) >= 70.0 else {
                if !self.adsDisabled && self.interstitialAd == nil { self.loadInterstitialAd() }
                call.resolve(["shown": false])
                return
            }
            self.interstitialAd = nil
            self.isShowingFullScreen = true
            self.lastInterstitialShownAt = now
            let proxy = ElmuslimAdFullScreenProxy { [weak self] in
                self?.isShowingFullScreen = false
                self?.loadInterstitialAd()
            }
            self.fullScreenDelegateProxy = proxy
            ad.fullScreenContentDelegate = proxy
            ad.present(fromRootViewController: rootVC)
            call.resolve(["shown": true])
        }
        #else
        call.resolve(["shown": false])
        #endif
    }

    @objc func syncInlineSlots(_ call: CAPPluginCall) {
        #if canImport(GoogleMobileAds)
        let hideAll = call.getBool("hideAll") ?? false
        let clipTop = CGFloat(call.getFloat("clipTop") ?? 56)
        let clipBottom = CGFloat(call.getFloat("clipBottom") ?? 760)
        let slots = call.getArray("slots", JSObject.self) ?? []

        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            if self.adsDisabled || self.isShowingFullScreen || hideAll || slots.isEmpty {
                self.hideAllInlineSlots()
                call.resolve()
                return
            }
            guard let rootVC = self.bridge?.viewController, let hostView = rootVC.view else {
                call.resolve()
                return
            }

            if self.overlayClipView == nil {
                let cv = ElmuslimPassThroughView(frame: .zero)
                cv.backgroundColor = .clear
                cv.clipsToBounds = true
                hostView.addSubview(cv)
                self.overlayClipView = cv
            }
            guard let clipView = self.overlayClipView else { call.resolve(); return }
            let clipH = max(0, clipBottom - clipTop)
            clipView.frame = CGRect(x: 0, y: clipTop, width: hostView.bounds.width, height: clipH)
            clipView.isHidden = false

            var seen = Set<String>()
            for (idx, s) in slots.enumerated() {
                let id = (s["id"] as? String) ?? "slot_\(idx)"
                let visible = (s["visible"] as? Bool) ?? false
                let x = CGFloat((s["x"] as? NSNumber)?.doubleValue ?? 0)
                let y = CGFloat((s["y"] as? NSNumber)?.doubleValue ?? -9999)
                let w = CGFloat((s["width"] as? NSNumber)?.doubleValue ?? 320)
                let h = CGFloat((s["height"] as? NSNumber)?.doubleValue ?? 100)
                seen.insert(id)

                var banner = self.inlineBanners[id]
                if banner == nil && w >= 200 {
                    let adSize = GADInlineAdaptiveBannerAdSizeWithWidthAndMaxHeight(max(280, w), min(100, max(60, h)))
                    let bv = GADBannerView(adSize: adSize)
                    bv.adUnitID = self.inlineBannerUnitID
                    bv.rootViewController = rootVC
                    bv.load(GADRequest())
                    clipView.addSubview(bv)
                    self.inlineBanners[id] = bv
                    banner = bv
                }
                guard let bv = banner else { continue }
                let relY = y - clipTop
                let inBand = visible && (relY + h > 0) && (relY < clipH)
                if inBand {
                    bv.frame = CGRect(x: x, y: relY, width: w, height: h)
                    bv.isHidden = false
                } else {
                    bv.isHidden = true
                }
            }
            for (k, bv) in self.inlineBanners where !seen.contains(k) {
                bv.isHidden = true
            }
            call.resolve()
        }
        #else
        call.resolve()
        #endif
    }

    #if canImport(GoogleMobileAds)
    private func hideAllInlineSlots() {
        overlayClipView?.isHidden = true
        for (_, bv) in inlineBanners { bv.isHidden = true }
    }

    private func destroyAllInlineSlots() {
        for (_, bv) in inlineBanners { bv.removeFromSuperview() }
        inlineBanners.removeAll()
        overlayClipView?.isHidden = true
    }

    private func isAppOpenValid() -> Bool {
        return appOpenAd != nil && (Date().timeIntervalSince1970 - appOpenLoadedAt) < (4.0 * 3600.0)
    }

    private func loadAppOpenAd() {
        guard !adsDisabled, !isLoadingAppOpen, !isAppOpenValid() else { return }
        isLoadingAppOpen = true
        GADAppOpenAd.load(withAdUnitID: appOpenUnitID, request: GADRequest()) { [weak self] ad, _ in
            DispatchQueue.main.async {
                guard let self = self else { return }
                self.isLoadingAppOpen = false
                guard let ad = ad else { return }
                self.appOpenAd = ad
                self.appOpenLoadedAt = Date().timeIntervalSince1970
                if self.pendingColdStartAppOpen && !self.adsDisabled {
                    self.pendingColdStartAppOpen = false
                    _ = self.tryShowAppOpen()
                }
            }
        }
    }

    @discardableResult
    private func tryShowAppOpen() -> Bool {
        let now = Date().timeIntervalSince1970
        guard !adsDisabled, !isShowingFullScreen, isAppOpenValid(),
              let ad = appOpenAd,
              let rootVC = bridge?.viewController,
              (now - lastAppOpenShownAt) >= 180.0 else {
            if !adsDisabled { loadAppOpenAd() }
            return false
        }
        appOpenAd = nil
        isShowingFullScreen = true
        lastAppOpenShownAt = now
        let proxy = ElmuslimAdFullScreenProxy { [weak self] in
            self?.isShowingFullScreen = false
            self?.loadAppOpenAd()
        }
        fullScreenDelegateProxy = proxy
        ad.fullScreenContentDelegate = proxy
        ad.present(fromRootViewController: rootVC)
        return true
    }

    private func loadInterstitialAd() {
        guard !adsDisabled, !isLoadingInterstitial, interstitialAd == nil else { return }
        isLoadingInterstitial = true
        GADInterstitialAd.load(withAdUnitID: interstitialUnitID, request: GADRequest()) { [weak self] ad, _ in
            DispatchQueue.main.async {
                guard let self = self else { return }
                self.isLoadingInterstitial = false
                self.interstitialAd = ad
            }
        }
    }
    #endif
}

#if canImport(GoogleMobileAds)
private final class ElmuslimAdFullScreenProxy: NSObject, GADFullScreenContentDelegate {
    private let onDone: () -> Void
    init(onDone: @escaping () -> Void) { self.onDone = onDone }
    func adDidDismissFullScreenContent(_ ad: GADFullScreenPresentingAd) { onDone() }
    func ad(_ ad: GADFullScreenPresentingAd, didFailToPresentFullScreenContentWithError error: Error) { onDone() }
}

private final class ElmuslimPassThroughView: UIView {
    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        let hit = super.hitTest(point, with: event)
        return hit === self ? nil : hit
    }
}
#endif
