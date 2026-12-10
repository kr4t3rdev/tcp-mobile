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
                    await session.restoreSession()
                }
        }
    }
}
