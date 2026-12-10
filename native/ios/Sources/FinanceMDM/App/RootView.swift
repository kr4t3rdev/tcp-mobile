import SwiftUI

/// Decide qué mostrar según el estado de la sesión:
/// Bienvenida (sin sesión), pestañas principales o panel de admin global.
struct RootView: View {
    @EnvironmentObject private var session: SessionManager
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        Group {
            if session.isRestoring {
                LoadingView(message: "Restaurando sesión…")
            } else if session.isAuthenticated {
                if session.isGlobalAdmin {
                    AdminRootView()
                } else {
                    MainTabView()
                }
            } else {
                WelcomeView()
            }
        }
        .animation(reduceMotion ? nil : .default, value: session.isAuthenticated)
        .alert(
            "No se pudo limpiar la caché",
            isPresented: Binding(
                get: { session.cacheCleanupWarning != nil },
                set: { isPresented in
                    if !isPresented { session.dismissCacheCleanupWarning() }
                }
            )
        ) {
            Button("Aceptar") { session.dismissCacheCleanupWarning() }
        } message: {
            Text(
                session.cacheCleanupWarning
                    ?? "Puede que queden datos de la sesión anterior en este dispositivo."
            )
        }
    }
}
