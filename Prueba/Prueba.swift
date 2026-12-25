import XCTest

/// Tres pasos, cada uno en su propia corrida: agregar el ícono, abrirlo con red y abrirlo sin red.
final class Prueba: XCTestCase {
    let casa = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    let web = XCUIApplication(bundleIdentifier: "com.apple.webapp")
    var env: [String: String] { ProcessInfo.processInfo.environment }
    var icono: String { env["ICONO"] ?? "PRUEBA MAQ" }
    var paso: String { env["PASO"] ?? "paso" }
    var carpeta: String { env["SALIDA"] ?? "/tmp/salida" }

    override func setUp() { continueAfterFailure = false }

    func guarda(_ nombre: String, _ app: XCUIApplication? = nil) {
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "\(carpeta)/\(paso)-\(nombre).png"))
        if let a = app { try? a.debugDescription.write(toFile: "\(carpeta)/\(paso)-\(nombre).txt", atomically: true, encoding: .utf8) }
    }
    /// Toca el primer elemento visible cuyo nombre o identificador sea uno de estos.
    @discardableResult func toca(_ app: XCUIApplication, _ nombres: [String], _ t: TimeInterval = 8) -> Bool {
        let p = NSPredicate(format: "label IN %@ OR identifier IN %@", nombres, nombres)
        let q = app.descendants(matching: .any).matching(p)
        guard q.firstMatch.waitForExistence(timeout: t) else { return false }
        for e in q.allElementsBoundByIndex where e.isHittable { e.tap(); return true }
        return false
    }
    func test1Agregar() {
        safari.activate(); sleep(6); guarda("safari", safari)
        for _ in 0..<3 where toca(safari, ["Continue", "Not Now", "Close"], 1) {}
        if !toca(safari, ["ShareButton", "Share"], 3) {
            XCTAssertTrue(toca(safari, ["MoreMenuButton", "More", "PageMenuButton", "Page Menu"], 6), "sin menú"); sleep(2); guarda("menu", safari)
            XCTAssertTrue(toca(safari, ["Share", "ShareButton"], 6), "sin Compartir")
        }
        sleep(3); guarda("compartir", safari)
        if !toca(safari, ["Add to Home Screen"], 3) {
            toca(safari, ["View More", "More"], 3); sleep(2)
            for _ in 0..<4 { if safari.descendants(matching: .any)["Add to Home Screen"].firstMatch.isHittable { break }; safari.swipeUp() }
            guarda("lista", safari); XCTAssertTrue(toca(safari, ["Add to Home Screen"], 5), "sin Agregar a inicio")
        }
        sleep(4); guarda("agregar", safari)
        XCTAssertTrue(toca(safari, ["Add"], 8), "sin Agregar"); sleep(4); guarda("inicio", casa)
    }
    func abrir() {
        XCUIDevice.shared.press(.home); sleep(2)
        let i = casa.icons[icono].firstMatch
        for _ in 0..<4 where !(i.exists && i.isHittable) { casa.swipeLeft(); sleep(1) }
        XCTAssertTrue(i.waitForExistence(timeout: 5), "no está el ícono"); i.tap()
    }
    /// Lo que se ve: la entrada del programa o la página de error de iOS.
    func mira(_ espera: TimeInterval) -> String {
        let fin = Date().addingTimeInterval(espera); var r = "NADA"
        while Date() < fin {
            for a in [web, safari] where a.state == .runningForeground {
                let t = a.staticTexts.allElementsBoundByIndex.prefix(80).map { $0.label }.joined(separator: " | ")
                if t.contains("annot open the page") || t.contains("annot Open Page") || t.contains("an’t open the page") || t.contains("an't open the page") || t.contains("an’t Open") { return "ERROR DE RED | " + t }
                if t.contains("Listo para trabajar") { return "ABRE Y LISTO | " + t }
                if t.contains("CONTROL MAQUINARIA") || t.contains("sin internet") { r = "ABRE | " + t }
            }
            sleep(2)
        }
        return r
    }
    func test2ConRed() {
        abrir(); let r = mira(90); guarda("vista", web); print("RESULTADO \(paso): \(r)")
        try? r.write(toFile: "\(carpeta)/\(paso)-resultado.txt", atomically: true, encoding: .utf8)
        XCTAssertTrue(r.hasPrefix("ABRE Y LISTO"), r)
        sleep(5); XCUIDevice.shared.press(.home); sleep(3); web.terminate(); safari.terminate()
    }
    func test3SinRed() {
        abrir(); let r = mira(25); guarda("vista", web); print("RESULTADO \(paso): \(r)")
        // aquí no se exige que abra: se anota lo que pasó
        try? r.write(toFile: "\(carpeta)/\(paso)-resultado.txt", atomically: true, encoding: .utf8)
        web.terminate(); safari.terminate()
    }
}
