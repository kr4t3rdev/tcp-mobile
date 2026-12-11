import XCTest

/// Pruebas de humo del arranque y de la navegación de bienvenida.
///
/// Cubren lo que se puede verificar sin sesión ni servidor: la app arranca en la
/// pantalla de bienvenida, se navega a inicio de sesión y a registro, y los
/// formularios no permiten enviar hasta completar lo obligatorio (así nunca se
/// lanza una petición real desde aquí).
final class WelcomeFlowUITests: FinanceMDMUITestCase {
    @MainActor
    func testAppLaunchesToWelcome() throws {
        launchApp(waitFor: app.staticTexts[Element.welcomeTitle], "La pantalla de bienvenida no apareció al arrancar")

        waitForElement(app.staticTexts[Element.welcomeTitle], "La pantalla de bienvenida no apareció al arrancar")
        waitForElement(app.staticTexts[Element.welcomeTagline], "Falta el lema de bienvenida")
        waitForElement(app.buttons[Element.welcomeLoginButton], "Falta el botón de iniciar sesión")
        waitForElement(app.buttons[Element.welcomeRegisterButton], "Falta el botón de crear cuenta")
    }

    @MainActor
    func testWelcomeOpensLogin() throws {
        launchApp(waitFor: app.staticTexts[Element.welcomeTitle], "La pantalla de bienvenida no apareció al arrancar")

        tapWhenReady(app.buttons[Element.welcomeLoginButton], "Falta el botón de iniciar sesión")

        waitForElement(app.navigationBars["Iniciar sesión"], "No se abrió la pantalla de inicio de sesión")
        waitForElement(app.textFields[Element.loginEmail], "Falta el campo de correo")
        waitForElement(app.secureTextFields[Element.loginPassword], "Falta el campo de contraseña")
    }

    @MainActor
    func testWelcomeOpensRegisterDirectly() throws {
        launchApp(waitFor: app.staticTexts[Element.welcomeTitle], "La pantalla de bienvenida no apareció al arrancar")

        tapWhenReady(app.buttons[Element.welcomeRegisterButton], "Falta el botón de crear cuenta")

        waitForElement(app.navigationBars["Crear cuenta"], "No se abrió la pantalla de registro")
        waitForElement(app.textFields[Element.registerName], "Falta el campo de nombre")
    }

    @MainActor
    func testLoginOpensRegister() throws {
        launchApp(waitFor: app.staticTexts[Element.welcomeTitle], "La pantalla de bienvenida no apareció al arrancar")

        tapWhenReady(app.buttons[Element.welcomeLoginButton], "Falta el botón de iniciar sesión")
        tapWhenReady(app.buttons[Element.loginRegisterLink], "Falta el enlace de registro")

        waitForElement(app.navigationBars["Crear cuenta"], "No se abrió la pantalla de registro")
        waitForElement(app.textFields[Element.registerName], "Falta el campo de nombre")
    }

    @MainActor
    func testLoginSubmitStaysDisabledUntilEmailAndPasswordAreFilled() throws {
        launchApp(waitFor: app.staticTexts[Element.welcomeTitle], "La pantalla de bienvenida no apareció al arrancar")
        let submit = app.buttons[Element.loginSubmit]
        tapWhenReady(app.buttons[Element.welcomeLoginButton], "Falta el botón de iniciar sesión")
        waitForElement(submit, "Falta el botón de envío")
        XCTAssertFalse(submit.isEnabled, "El botón se habilita con los campos vacíos")

        let email = app.textFields[Element.loginEmail]
        tapWhenReady(email, "Falta el campo de correo")
        email.typeText("qa@example.test")
        let password = app.secureTextFields[Element.loginPassword]
        tapWhenReady(password, "Falta el campo de contraseña")
        password.typeText("synthetic-password")

        // typeText vuelve cuando se sintetizan los eventos, no cuando SwiftUI ya
        // reaccionó: se espera al estado habilitado en lugar de leerlo al instante.
        XCTAssertTrue(
            waitUntil(timeout: 10) { submit.isEnabled },
            "El botón sigue deshabilitado con correo y contraseña completos"
        )
    }

    @MainActor
    func testRegisterSubmitStaysDisabledUnderTheMinimumPasswordLength() throws {
        launchApp(waitFor: app.staticTexts[Element.welcomeTitle], "La pantalla de bienvenida no apareció al arrancar")
        tapWhenReady(app.buttons[Element.welcomeRegisterButton], "Falta el botón de crear cuenta")
        let submit = app.buttons[Element.registerSubmit]
        waitForElement(submit, "Falta el botón de envío")

        app.textFields[Element.registerName].tap()
        app.textFields[Element.registerName].typeText("QA Tester")
        app.textFields[Element.registerEmail].tap()
        app.textFields[Element.registerEmail].typeText("qa@example.test")
        app.secureTextFields[Element.registerPassword].tap()
        app.secureTextFields[Element.registerPassword].typeText("12345")

        XCTAssertFalse(submit.isEnabled, "Una contraseña de 5 caracteres no debería habilitar el envío")
    }

    // El estado "habilitado con credenciales completas" no se prueba aquí: la
    // última tecla del password dispara el envío real contra el servidor. Esa
    // validación vive en las pruebas unitarias de sesión; la cobertura de UI se
    // limita a la validación de campos, que no lanza peticiones.
}