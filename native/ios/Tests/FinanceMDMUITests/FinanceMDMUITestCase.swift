import XCTest

/// Base de las pruebas de UI: arranque determinista y esperas explícitas.
///
/// Las pruebas de UI nunca deben depender del estado previo del simulador, así
/// que cada lanzamiento borra el refresh token guardado mediante el argumento
/// `-UITestCleanSession` (ver `FinanceMDMApp.restoreSessionForLaunchEnvironment`).
///
/// El nombre del argumento se duplica aquí a propósito: un target de UI-testing
/// no puede importar símbolos de la app con `@testable`, así que el contrato se
/// mantiene como cadena literal compartida y documentada en ambos lados.
class FinanceMDMUITestCase: XCTestCase {
    /// Argumento que hace que la app arranque sin sesión (borra el refresh token).
    static let cleanSessionLaunchArgument = "-UITestCleanSession"
    /// Elementos de la app consultados por identificador.
    enum Element {
        static let welcomeTitle = "welcome.title"
        static let welcomeTagline = "welcome.tagline"
        static let welcomeLoginButton = "welcome.loginButton"
        static let welcomeRegisterButton = "welcome.registerButton"
        static let loginEmail = "login.emailField"
        static let loginPassword = "login.passwordField"
        static let loginSubmit = "login.submitButton"
        static let loginRegisterLink = "login.registerLink"
        static let registerName = "register.nameField"
        static let registerEmail = "register.emailField"
        static let registerPassword = "register.passwordField"
        static let registerSubmit = "register.submitButton"
    }

    private(set) var app: XCUIApplication!

    override func setUpWithError() throws {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launchArguments += [
            FinanceMDMUITestCase.cleanSessionLaunchArgument,
        ]
    }

    /// Lanza la app con el argumento de sesión limpia y espera a la primera
    /// pantalla usando el elemento que reciba.
    func launchApp(
        waitFor element: XCUIElement,
        timeout: TimeInterval = 10,
        _ message: @autoclosure () -> String = ""
    ) {
        app.launch()
        waitForElement(element, timeout: timeout, message())
    }

    /// Reemplaza la instancia de app vigente (lo usan las pruebas que relanzan
    /// con argumentos distintos, como las de Dynamic Type).
    func replaceApplication(_ application: XCUIApplication) {
        app = application
    }

    override func tearDown() {
        app.terminate()
        app.terminate()
        app = nil
    }

    // MARK: - Esperas

    /// Espera a que un elemento exista y lo devuelve.
    @discardableResult
    func waitForElement(
        _ element: XCUIElement,
        timeout: TimeInterval = 10,
        _ message: @autoclosure () -> String = "",
        file: StaticString = #filePath,
        line: UInt = #line
    ) -> XCUIElement {
        let exists = element.waitForExistence(timeout: timeout)
        XCTAssertTrue(exists, message(), file: file, line: line)
        return element
    }

    /// Toca un elemento esperando antes a que exista: `tap()` no espera.
    @discardableResult
    func tapWhenReady(
        _ element: XCUIElement,
        timeout: TimeInterval = 10,
        _ message: @autoclosure () -> String = "",
        file: StaticString = #filePath,
        line: UInt = #line
    ) -> XCUIElement {
        waitForElement(element, timeout: timeout, message(), file: file, line: line)
        element.tap()
        return element
    }

    /// Espera activa a que se cumpla una condición del elemento.
    ///
    /// `XCTWaiter` con un `XCTNSPredicateExpectation` sobre elementos que aún se
    /// están animando ha llegado a detener el runner, así que se sondea.
    func waitUntil(
        timeout: TimeInterval,
        file: StaticString = #filePath,
        line: UInt = #line,
        _ condition: @escaping () -> Bool
    ) -> Bool {
        let deadline = Date().addingTimeInterval(timeout)
        var fulfilled = condition()
        while !fulfilled && Date() < deadline {
            RunLoop.current.run(until: Date().addingTimeInterval(0.25))
            fulfilled = condition()
        }
        return fulfilled
    }

    // MARK: - Teclado

    /// Cierra el teclado cuando estorba.
    ///
    /// La app declara `scrollDismissesKeyboard(.interactively)`, así que un
    /// desplazamiento hacia abajo es el gesto previsto; se tolera que no baste
    /// (devolvemos si sigue abierto) porque el objetivo real es poder alcanzar
    /// el control, no el estado del teclado.
    func dismissKeyboardIfNeeded(_ app: XCUIApplication, timeout: TimeInterval = 3) {
        guard app.keyboards.count > 0 else { return }
        _ = waitUntil(timeout: timeout) {
            app.swipeDown()
            return app.keyboards.count == 0
        }
    }

    // MARK: - Geometría

    /// El control cabe entero en la pantalla (sin recorte en ningún eje).
    func assertFullyOnScreen(
        _ frame: CGRect,
        screen: CGRect,
        _ context: String,
        file: StaticString = #filePath,
        line: UInt = #line
    ) {
        XCTAssertGreaterThan(frame.width, 0, "\(context): sin ancho visible", file: file, line: line)
        XCTAssertGreaterThan(frame.height, 0, "\(context): sin alto visible", file: file, line: line)
        XCTAssertGreaterThanOrEqual(
            frame.minX,
            screen.minX,
            "\(context): el control se sale por la izquierda",
            file: file,
            line: line
        )
        XCTAssertLessThanOrEqual(
            frame.maxX,
            screen.maxX,
            "\(context): el control se sale por la derecha",
            file: file,
            line: line
        )
        XCTAssertGreaterThanOrEqual(
            frame.minY,
            screen.minY,
            "\(context): el control se sale por arriba",
            file: file,
            line: line
        )
        XCTAssertLessThanOrEqual(
            frame.maxY,
            screen.maxY,
            "\(context): el control se sale por abajo",
            file: file,
            line: line
        )
    }

    /// El control es visible y alcanzable; se usa para contenido desplazable,
    /// donde el control puede requerir scroll previo.
    func assertIsReachableOnScreen(
        _ element: XCUIElement,
        _ context: String,
        file: StaticString = #filePath,
        line: UInt = #line
    ) {
        XCTAssertTrue(
            waitUntil(timeout: 5) { element.isHittable },
            "\(context): el control no es alcanzable",
            file: file,
            line: line
        )
    }
}