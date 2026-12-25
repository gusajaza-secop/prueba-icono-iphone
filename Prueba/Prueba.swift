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
        sleep(4)
        // a veces el primer toque cae mientras la lista se mueve: se repite hasta que salga el botón Add
        let add = safari.buttons["Add"].firstMatch
        for _ in 0..<4 where !(add.waitForExistence(timeout: 4) && add.isHittable) {
            let i = safari.descendants(matching: .any)["Add to Home Screen"].firstMatch
            if i.exists { i.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.5)).tap() }; sleep(3)
        }
        guarda("agregar", safari)
        XCTAssertTrue(toca(safari, ["Add"], 8), "sin Agregar"); sleep(4); guarda("inicio", casa)
    }
    func abrir() {
        XCUIDevice.shared.press(.home); sleep(2)
        let i = casa.icons[icono].firstMatch
        for _ in 0..<4 where !(i.exists && i.isHittable) { casa.swipeLeft(); sleep(1) }
        guarda("inicio"); if !i.exists { print("ICONOS " + casa.icons.allElementsBoundByIndex.map { $0.label }.joined(separator: ", ")) }
        XCTAssertTrue(i.waitForExistence(timeout: 5), "no está el ícono"); i.tap()
    }
    /// Solo toma fotos; el texto lo lee ocr.swift en el equipo que corre la prueba.
    func fotos(_ tiempos: [UInt32]) { for t in tiempos { sleep(t); guarda("foto\(t)-\(Int(Date().timeIntervalSince1970) % 10000)") } }
    func cierra() { XCUIDevice.shared.press(.home); sleep(3); web.terminate(); safari.terminate(); sleep(2) }
    func test2ConRed() { abrir(); fotos([15, 20, 15]); cierra() }
    func test3SinRed() { abrir(); fotos([12, 12]); cierra() }
}
