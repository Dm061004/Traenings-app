// Kun til den automatiske prøve i en simuleret iPhone; er ikke med i den rigtige app.
#if PROEVE
import UIKit
import WebKit
enum Proeve {
    static func skriv(_ s: String) {
        let f = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("proeve.txt")
        if !FileManager.default.fileExists(atPath: f.path) { FileManager.default.createFile(atPath: f.path, contents: nil) }
        if let h = try? FileHandle(forWritingTo: f) { _ = try? h.seekToEnd(); try? h.write(contentsOf: Data((s + "\n").utf8)); try? h.close() }
    }
    static func koer(_ s: Skaerm) {
        skriv("--- åbnet")
        Timer.scheduledTimer(withTimeInterval: 5, repeats: true) { _ in
            let js = """
            const P = window.webkit.messageHandlers.gps; let t = +localStorage.proeve;
            if (!t) { if (!window.APP) return 'siden er ikke klar'; t = Date.now(); localStorage.proeve = t; await P.postMessage({k:'start', t0:t}); }
            else if (!window.__i) await P.postMessage({k:'start', t0:t});
            window.__i = 1; const r = await P.postMessage({k:'hent', t0:t, siden:0}), p = r.p;
            let sw = ''; try { sw = (await navigator.serviceWorker.getRegistration())?.active ? 'ja' : 'nej' } catch (e) { sw = e.message }
            return JSON.stringify({skjult: document.hidden, punkter: p.length, spand: p.length ? Math.round((p[p.length-1][0]-p[0][0])/1000) : 0, sidste: p[p.length-1], lov: r.lov, koerer: r.koerer, fejl: r.fejl, uden_net: sw, afvist: await P.postMessage({k:'x', t0:t}).then(()=>'nej',()=>'ja')});
            """
            let stat = "\(UIApplication.shared.applicationState.rawValue)"
            s.web.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { r in
                switch r { case .success(let v): skriv("tilstand \(stat) \(v ?? "")"); case .failure(let e): skriv("tilstand \(stat) fejl \(e)") }
            }
        }
    }
}
#endif
