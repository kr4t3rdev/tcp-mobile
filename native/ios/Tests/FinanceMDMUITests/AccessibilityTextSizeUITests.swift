import XCTest

/// Pruebas de Dynamic Type: la bienvenida y el inicio de sesión se mantienen
/// legibles y operativos en los tamaños de texto más grandes.
///
/// XCUITest no cambia el tamaño del contenido: se lanza la app con la categoría
/// elegida mediante `-UIPreferredContentSizeCategoryName`.
///
/// Destino esperado: iPhone (pantalla alta, p. ej. `iPhone 18 Pro`). En pantallas
/// pequeñas los botones de la bienvenida pueden caer fuera de cuadro a los
/// tamaños de accesibilidad, igual que en producción.
final class AccessibilityTextSizeUITests: FinanceMDMUITestCase {
    /// Categorías exigidas por el plan: grande y las dos de accesibilidad.
    private let categories = [
        "UICTContentSizeCategoryLarge",
        "UICTContentSizeCategoryXXXL",
        "UICTContentSizeCategoryAccessibilityXXXL",
    ]

    @MainActor
    func testWelcomeStaysLegibleAtLargeTextSizes() throws {
        for category in categories {
            let app = launch(with: category)

            let title = waitForElement(
                app.staticTexts[Element.welcomeTitle],
                "Sin título de bienvenida con \(category)"
            )
            let login = waitForElement(
                app.buttons[Element.welcomeLoginButton],
                "Sin botón de inicio de sesión con \(category)"
            )

            assertIsReachableOnScreen(login, "Inicio de sesión con \(category)")
            assertFullyOnScreen(title.frame, screen: app.frame, "Título con \(category)")
            assertFullyOnScreen(login.frame, screen: app.frame, "Botón de inicio de sesión con \(category)")
        }
    }

    @MainActor
    func testLoginStaysLegibleAtLargeTextSizes() throws {
        for category in categories {
            let app = launch(with: category)
            let loginButton = waitForElement(
                app.buttons[Element.welcomeLoginButton],
                "Sin botón de inicio de sesión con \(category)"
            )
            loginButton.tap()

            let email = waitForElement(app.textFields[Element.loginEmail], "Sin campo de correo con \(category)")
            waitForElement(app.secureTextFields[Element.loginPassword], "Sin campo de contraseña con \(category)")

            let submit = app.buttons[Element.loginSubmit]
            dismissKeyboardIfNeeded(app)
            if !submit.isHittable {
                app.swipeUp()
                if !submit.isHittable {
                    app.swipeUp()
                }
            }

            assertIsReachableOnScreen(submit, "Botón de envío con \(category)")
            XCTAssertGreaterThan(email.frame.height, 0, "El campo de correo queda sin altura con \(category)")
        }
    }

    // MARK: - Soporte

    @discardableResult
    private func launch(with category: String) -> XCUIApplication {
        // Cada categoría se lanza en una instancia nueva: se termina la anterior
        // para que el argumento surta efecto.
        app.terminate()
        let application = XCUIApplication()
        application.launchArguments += [
            FinanceMDMUITestCase.cleanSessionLaunchArgument,
            "-UIPreferredContentSizeCategoryName", category,
        ]
        replaceApplication(application)
        application.launch()
        return application
    }

}