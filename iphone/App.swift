// Træningsappen som iPhone-app. Selve appen er hjemmesiden; det her viser den og måler ruten med låst telefon.
import CoreLocation
import UIKit
import WebKit

let VAERT = "dm061004.github.io"
let SIDE = URL(string: "https://dm061004.github.io/Traenings-app/")!

/// Måler ruten og skriver hvert punkt i en fil med det samme, så intet går tabt, hvis appen bliver lukket.
final class Maaler: NSObject, CLLocationManagerDelegate {
    static let fælles = Maaler()
    private let gps = CLLocationManager()
    private var t0: Int64 = 0
    private var punkter: [[Double]] = []
    private var fil: FileHandle?
    private(set) var koerer = false
    private var fejl = ""

    private var mappe: URL { FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("ture") }
    private func sti(_ t: Int64) -> URL { mappe.appendingPathComponent("\(t).csv") }

    override init() {
        super.init()
        gps.delegate = self
        gps.desiredAccuracy = kCLLocationAccuracyBest
        gps.distanceFilter = kCLDistanceFilterNone
        gps.activityType = .fitness
        gps.pausesLocationUpdatesAutomatically = false
        gps.allowsBackgroundLocationUpdates = true
        gps.showsBackgroundLocationIndicator = true
    }

    /// Starter en ny tur eller fortsætter den, der hedder t0.
    func start(_ ny: Int64) {
        if ny != t0 { aabn(ny) }
        fejl = ""
        koerer = true
        if gps.authorizationStatus == .notDetermined { gps.requestWhenInUseAuthorization() } else { gps.startUpdatingLocation() }
    }

    func stop() {
        koerer = false
        gps.stopUpdatingLocation()
        try? fil?.synchronize()
    }

    private func aabn(_ ny: Int64) {
        try? fil?.close()
        let fm = FileManager.default
        try? fm.createDirectory(at: mappe, withIntermediateDirectories: true)
        // turen skal kunne skrives, mens telefonen er låst
        try? fm.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: mappe.path)
        let uge = Date().addingTimeInterval(-7 * 86400)
        for f in (try? fm.contentsOfDirectory(at: mappe, includingPropertiesForKeys: [.contentModificationDateKey])) ?? []
        where ((try? f.resourceValues(forKeys: [.contentModificationDateKey]))?.contentModificationDate ?? uge) < uge { try? fm.removeItem(at: f) }
        t0 = ny
        punkter = ((try? String(contentsOf: sti(ny), encoding: .utf8)) ?? "").split(separator: "\n").compactMap {
            let d = $0.split(separator: ",").compactMap { Double($0) }
            return d.count == 4 ? d : nil
        }
        if !fm.fileExists(atPath: sti(ny).path) {
            fm.createFile(atPath: sti(ny).path, contents: nil, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
        }
        fil = try? FileHandle(forWritingTo: sti(ny))
        _ = try? fil?.seekToEnd()
        // en linje kan være halvt skrevet, hvis telefonen gik ud
        try? fil?.write(contentsOf: Data("\n".utf8))
    }

    func hent(_ t: Int64, siden: Double) -> [String: Any] {
        if t != t0 && !koerer { aabn(t) }
        let s = gps.authorizationStatus
        let ud: [[Double]] = t == t0 ? Array(punkter.reversed().prefix { $0[0] > siden }.reversed()) : []
        return ["p": ud, "koerer": koerer && t == t0, "fejl": fejl,
                "lov": s == .notDetermined ? "spoerg" : (s == .authorizedAlways || s == .authorizedWhenInUse) ? "ja" : "nej",
                "praecis": gps.accuracyAuthorization == .fullAccuracy]
    }

    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) {
        if koerer && (m.authorizationStatus == .authorizedWhenInUse || m.authorizationStatus == .authorizedAlways) { m.startUpdatingLocation() }
    }

    func locationManager(_ m: CLLocationManager, didUpdateLocations nye: [CLLocation]) {
        guard koerer else { return }
        var tekst = ""
        for l in nye where l.horizontalAccuracy >= 0 {
            let ms = (l.timestamp.timeIntervalSince1970 * 1000).rounded()
            guard ms >= Double(t0) - 2000, ms > (punkter.last?[0] ?? 0) else { continue }
            let p = [ms, (l.coordinate.latitude * 1e6).rounded() / 1e6, (l.coordinate.longitude * 1e6).rounded() / 1e6, l.horizontalAccuracy.rounded()]
            punkter.append(p)
            tekst += "\(Int64(p[0])),\(p[1]),\(p[2]),\(p[3])\n"
        }
        if !tekst.isEmpty { fejl = ""; try? fil?.write(contentsOf: Data(tekst.utf8)) }
    }

    func locationManager(_ m: CLLocationManager, didFailWithError e: Error) {
        if (e as? CLError)?.code == .denied { fejl = "nej" } else { fejl = "svag" }
    }
}

final class Skaerm: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply {
    private(set) var web: WKWebView!
    private let besked = UIStackView()

    override func viewDidLoad() {
        super.viewDidLoad()
        let baggrund = UIColor(red: 0.66, green: 0.83, blue: 0.97, alpha: 1)
        view.backgroundColor = baggrund
        let c = WKWebViewConfiguration()
        c.limitsNavigationsToAppBoundDomains = true // gør, at siden kan gemmes og bruges uden net
        c.allowsInlineMediaPlayback = true
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "gps")
        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = baggrund
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        view.addSubview(web)

        let t = UILabel()
        t.text = "Appen kunne ikke hentes. Tjek, at telefonen har net."
        t.numberOfLines = 0
        t.textAlignment = .center
        t.font = .preferredFont(forTextStyle: .title3)
        t.textColor = .black
        let k = UIButton(type: .system, primaryAction: UIAction(title: "Prøv igen") { [weak self] _ in self?.hent() })
        k.titleLabel?.font = .preferredFont(forTextStyle: .title2)
        besked.axis = .vertical
        besked.spacing = 20
        besked.addArrangedSubview(t)
        besked.addArrangedSubview(k)
        besked.translatesAutoresizingMaskIntoConstraints = false
        besked.isHidden = true
        view.addSubview(besked)
        NSLayoutConstraint.activate([
            besked.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            besked.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 32),
            besked.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -32),
        ])
        hent()
    }

    private func hent() {
        besked.isHidden = true
        web.isHidden = false
        web.load(URLRequest(url: SIDE))
    }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.host == VAERT, let d = m.body as? [String: Any],
              let t = (d["t0"] as? NSNumber)?.int64Value, t > 0 else { return replyHandler(nil, "afvist") }
        switch d["k"] as? String {
        case "start": Maaler.fælles.start(t)
        case "stop": Maaler.fælles.stop()
        case "hent": break
        default: return replyHandler(nil, "afvist")
        }
        replyHandler(Maaler.fælles.hent(t, siden: (d["siden"] as? NSNumber)?.doubleValue ?? 0), nil)
    }

    // links ud af appen åbnes i Safari eller den app, de hører til
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = a.request.url, a.targetFrame?.isMainFrame != false else { return decisionHandler(.allow) }
        if u.host == VAERT && u.path.hasPrefix(SIDE.path) || u.scheme == "about" { return decisionHandler(.allow) }
        if a.navigationType == .linkActivated { UIApplication.shared.open(u) }
        decisionHandler(.cancel)
    }

    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url, u.scheme == "https" { UIApplication.shared.open(u) }
        return nil
    }

    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
        if (e as NSError).code == NSURLErrorCancelled { return }
        web.isHidden = true
        besked.isHidden = false
    }

    // iPhonen kan rydde siden fra hukommelsen, mens der måles; målingen fortsætter, og siden hentes igen
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { hent() }
}

final class Scene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ s: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let ws = s as? UIWindowScene else { return }
        let w = UIWindow(windowScene: ws)
        let skaerm = Skaerm()
        w.rootViewController = skaerm
        w.makeKeyAndVisible()
        window = w
        #if PROEVE
        Proeve.koer(skaerm)
        #endif
    }
}

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ a: UIApplication, configurationForConnecting s: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let c = UISceneConfiguration(name: nil, sessionRole: s.role)
        c.delegateClass = Scene.self
        return c
    }
}
