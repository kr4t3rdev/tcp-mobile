import SwiftUI

/// Configuración del administrador global: datos de la cuenta,
/// servidor y cierre de sesión. Se abre con el engranaje de la
/// barra de navegación; el botón de regreso lo pone el NavigationStack.
struct AdminSettingsView: View {
    @EnvironmentObject private var session: SessionManager
    @State private var showLogoutConfirm = false
    @State private var isLoggingOut = false

    var body: some View {
        List {
            Section("Cuenta") {
                if let user = session.user {
                    LabeledContent("Nombre", value: user.name ?? "—")
                    LabeledContent("Correo", value: user.email)
                    LabeledContent("Rol", value: user.role ?? "admin")
                }
            }

            Section("Servidor") {
                LabeledContent(
                    "Dirección",
                    value: APIConfiguration.baseURL?.absoluteString ?? "Sin configurar"
                )
            }

            Section("Sesión") {
                Button(role: .destructive) {
                    showLogoutConfirm = true
                } label: {
                    if isLoggingOut {
                        HStack {
                            ProgressView()
                            Text("Cerrando sesión…")
                        }
                    } else {
                        Text("Cerrar sesión")
                    }
                }
                .disabled(isLoggingOut)
            }

            Section {
                LabeledContent("Versión", value: Bundle.main.appVersion)
            }
        }
        .navigationTitle("Configuración")
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog(
            "¿Cerrar sesión?",
            isPresented: $showLogoutConfirm,
            titleVisibility: .visible
        ) {
            Button("Cerrar sesión", role: .destructive) { logout() }
            Button("Cancelar", role: .cancel) {}
        }
    }

    private func logout() {
        isLoggingOut = true
        Task { @MainActor in
            await session.logout()
            isLoggingOut = false
            // RootView reacciona a isAuthenticated y vuelve a Bienvenida.
        }
    }
}
