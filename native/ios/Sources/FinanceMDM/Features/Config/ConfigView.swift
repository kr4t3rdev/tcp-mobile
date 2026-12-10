import SwiftUI

/// Pestaña Config: empresa, cuenta, apariencia, servidor y sesión.
struct ConfigView: View {
    @EnvironmentObject private var session: SessionManager
    @AppStorage(AppTheme.storageKey) private var themeRawValue = AppTheme.sistema.rawValue
    @State private var showServerConfig = false
    @State private var showLogoutConfirm = false
    @State private var isLoggingOut = false

    var body: some View {
        NavigationStack {
            List {
                Section("Empresa") {
                    NavigationLink(value: configItem("Mi Empresa")) {
                        Label("Mi Empresa", systemImage: "building.fill")
                    }
                    NavigationLink(value: configItem("Usuarios")) {
                        Label("Usuarios", systemImage: "person.2.fill")
                    }
                    NavigationLink(value: configItem("Licencias")) {
                        Label("Licencias", systemImage: "key.fill")
                    }
                    NavigationLink(value: configItem("Planes")) {
                        Label("Planes", systemImage: "list.bullet.rectangle.fill")
                    }
                    NavigationLink(value: configItem("Referidos")) {
                        Label("Referidos", systemImage: "gift.fill")
                    }
                }

                Section("Apariencia") {
                    Picker("Tema", selection: $themeRawValue) {
                        ForEach(AppTheme.allCases) { theme in
                            Text(theme.title).tag(theme.rawValue)
                        }
                    }
                    .pickerStyle(.segmented)
                }

                Section("Servidor") {
                    Button {
                        showServerConfig = true
                    } label: {
                        LabeledContent("Dirección", value: APIConfiguration.baseURL?.absoluteString ?? "Sin configurar")
                    }
                }

                Section("Sesión") {
                    if let user = session.user {
                        LabeledContent("Usuario", value: user.name ?? user.email)
                        LabeledContent("Correo", value: user.email)
                        if let tenantId = user.tenantId {
                            LabeledContent("Empresa", value: tenantId)
                        }
                    }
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
            .navigationTitle("Config")
            .navigationDestination(for: ModuleMenuItem.self) { item in
                ModulePlaceholderView(
                    title: item.title,
                    description: item.description,
                    systemImage: item.systemImage
                )
            }
            .sheet(isPresented: $showServerConfig) {
                ServerConfigSheet()
            }
            .confirmationDialog(
                "¿Cerrar sesión?",
                isPresented: $showLogoutConfirm,
                titleVisibility: .visible
            ) {
                Button("Cerrar sesión", role: .destructive) { logout() }
                Button("Cancelar", role: .cancel) {}
            }
        }
    }

    private func configItem(_ title: String) -> ModuleMenuItem {
        ModuleMenuItem(title: title, description: title, systemImage: "gearshape.fill")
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
