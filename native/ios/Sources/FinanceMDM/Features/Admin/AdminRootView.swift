import SwiftUI

/// Panel del administrador global (`role == "admin"` sin `tenantId`):
/// cinco pantallas (resumen, usuarios, empresas, licencias y solicitudes)
/// en un `TabView` nativo a pantalla completa, con barra inferior flotante
/// animada estilo Instagram como overlay.
struct AdminRootView: View {
    @State private var selection = "resumen"

    private let tabs: [AnimatedTabItem] = [
        AnimatedTabItem(
            key: "resumen",
            title: "Resumen",
            systemImage: "chart.pie",
            selectedSystemImage: "chart.pie.fill"
        ),
        AnimatedTabItem(
            key: "usuarios",
            title: "Usuarios",
            systemImage: "person.2",
            selectedSystemImage: "person.2.fill"
        ),
        AnimatedTabItem(
            key: "empresas",
            title: "Empresas",
            systemImage: "building.2",
            selectedSystemImage: "building.2.fill"
        ),
        AnimatedTabItem(
            key: "licencias",
            title: "Licencias",
            systemImage: "key",
            selectedSystemImage: "key.fill"
        ),
        AnimatedTabItem(
            key: "solicitudes",
            title: "Solicitudes",
            systemImage: "person.badge.clock",
            selectedSystemImage: "person.badge.clock.fill"
        ),
    ]

    var body: some View {
        TabView(selection: $selection) {
            ForEach(tabs) { tab in
                NavigationStack {
                    adminScreen(for: tab.key)
                        .toolbar {
                            ToolbarItem(placement: .topBarTrailing) {
                                NavigationLink {
                                    AdminSettingsView()
                                } label: {
                                    Image(systemName: "gearshape")
                                }
                                .accessibilityLabel("Configuración")
                            }
                        }
                }
                .tag(tab.key)
                .toolbar(.hidden, for: .tabBar)
                // Espacio para que el contenido no quede bajo la barra flotante.
                .safeAreaInset(edge: .bottom, spacing: 0) {
                    Color.clear.frame(height: 92)
                }
            }
        }
        .overlay(alignment: .bottom) {
            FloatingTabBar(selection: $selection, items: tabs)
        }
    }

    @ViewBuilder
    private func adminScreen(for key: String) -> some View {
        switch key {
        case "resumen":
            AdminOverviewView()
        case "usuarios":
            AdminUsersView()
        case "empresas":
            AdminTenantsView()
        case "licencias":
            AdminLicensesView()
        case "solicitudes":
            AdminMembershipsView()
        default:
            EmptyStateView(
                title: "Sección no encontrada",
                message: "La pestaña solicitada no existe.",
                systemImage: "questionmark.circle"
            )
        }
    }
}

// MARK: - Resumen

@MainActor
final class AdminOverviewViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(AdminHealth)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let health = try await AdminService(client: client).health()
            state = .loaded(health)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el resumen."
            )
        }
    }
}

/// Indicadores de la plataforma.
struct AdminOverviewView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = AdminOverviewViewModel()

    var body: some View {
        content
            .navigationTitle("Resumen")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando resumen…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let health):
            List {
                Section("Indicadores") {
                    LabeledContent("Usuarios", value: "\(Int(health.totalUsers))")
                    LabeledContent("Empresas", value: "\(Int(health.totalTenants))")
                    LabeledContent("Sesiones activas", value: "\(Int(health.activeSessions))")
                    LabeledContent("Licencias activas", value: "\(Int(health.activeLicenses)) de \(Int(health.totalLicenses))")
                    LabeledContent("Por vencer", value: "\(Int(health.expiringSoonLicenses))")
                }

                if !health.byRole.isEmpty {
                    Section("Usuarios por rol") {
                        ForEach(health.byRole, id: \.role) { item in
                            LabeledContent(item.role ?? "—", value: "\(Int(item.count ?? 0))")
                        }
                    }
                }
            }
        }
    }
}
