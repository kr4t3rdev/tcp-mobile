import XCTest

final class WelcomeFlowTests: XCTestCase {
    override func setUpWithError() throws {
        continueAfterFailure = false
    }

    func testWelcomeNavigatesToLoginWithoutServerConfiguration() {
        let app = launchApp()

        XCTAssertTrue(app.staticTexts["FinanceMDM"].waitForExistence(timeout: 5))

        let signInButton = app.buttons["Iniciar sesión"]
        XCTAssertTrue(signInButton.exists)
        signInButton.tap()

        XCTAssertTrue(app.navigationBars["Iniciar sesión"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.textFields["tucorreo@empresa.com"].exists)
        XCTAssertTrue(app.secureTextFields["Tu contraseña"].exists)
        XCTAssertTrue(app.buttons["Configurar"].exists)
    }

    func testWelcomeActionsRemainReachableWithAccessibilityTextSize() {
        let app = launchApp(contentSizeCategory: "UICTContentSizeCategoryAccessibilityXXXL")

        XCTAssertTrue(app.staticTexts["FinanceMDM"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Iniciar sesión"].isHittable)
        XCTAssertTrue(app.buttons["Crear cuenta"].isHittable)
        XCTAssertTrue(app.buttons["Configurar servidor"].isHittable)
    }

    func testLoginRequiresBothCredentialsAtAccessibilityTextSize() {
        let app = launchApp(contentSizeCategory: "UICTContentSizeCategoryAccessibilityXXXL")
        app.buttons["Iniciar sesión"].tap()

        let emailField = app.textFields["tucorreo@empresa.com"]
        let passwordField = app.secureTextFields["Tu contraseña"]
        let signInButton = app.buttons["Iniciar sesión"]

        XCTAssertTrue(emailField.waitForExistence(timeout: 5))
        XCTAssertTrue(passwordField.exists)
        XCTAssertFalse(signInButton.isEnabled)

        emailField.tap()
        emailField.typeText("ana@example.com")
        passwordField.tap()
        passwordField.typeText("clave-de-prueba")

        XCTAssertTrue(signInButton.isEnabled)
    }

    private func launchApp(contentSizeCategory: String? = nil) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments += ["-financemdm.apiBaseURL", ""]
        if let contentSizeCategory {
            app.launchArguments += [
                "-UIPreferredContentSizeCategoryName",
                contentSizeCategory,
            ]
        }
        app.launch()
        return app
    }
}
