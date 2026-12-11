import SwiftUI

@main
struct FinanceMDMApp: App {
    @StateObject private var session = SessionManager()
    @AppStorage(AppTheme.storageKey) private var themeRawValue = AppTheme.sistema.rawValue

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(session)
                .preferredColorScheme(AppTheme(rawValue: themeRawValue)?.colorScheme)
                .task {
                    await restoreSessionForLaunchEnvironment()
                }
        }
    }
}

// MARK: - Entorno de arranque

private extension FinanceMDMApp {
    /// Marca que añaden las pruebas de UI (`FinanceMDMUITests`) para arrancar
    /// sin sesión, aunque el simulador haya iniciado sesión antes.
    ///
    /// Solo tiene efecto con ese argumento de lanzamiento: sin él, el
    /// comportamiento de producción es exactamente el mismo.
    static let cleanSessionLaunchArgument = "-UITestCleanSession"

    func restoreSessionForLaunchEnvironment() async {
        if Self.isCleanSessionLaunch {
            KeychainRefreshTokenStore.shared.deleteRefreshToken()
            // Hay que salir del estado "restaurando" aunque no se restaure nada,
            // o la pantalla se queda cargando para siempre.
            session.markSessionRestoreFinishedForUITests()
            return
        }
        await session.restoreSession()
    }

    static var isCleanSessionLaunch: Bool {
        ProcessInfo.processInfo.arguments.contains(cleanSessionLaunchArgument)
    }
}
