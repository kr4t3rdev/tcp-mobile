import SwiftUI

// MARK: - MainTabView

/// Las cinco pestañas principales (igual que el cliente de referencia).
struct MainTabView: View {
    var body: some View {
        TabView {
            DashboardView()
                .tabItem { Label("Panel", systemImage: "chart.pie.fill") }
            GestionView()
                .tabItem { Label("Gestión", systemImage: "shippingbox.fill") }
            AccionesView()
                .tabItem { Label("Acciones", systemImage: "cart.fill") }
            ContabilidadView()
                .tabItem { Label("Contabilidad", systemImage: "dollarsign.circle.fill") }
            ConfigView()
                .tabItem { Label("Config", systemImage: "gearshape.fill") }
        }
    }
}

// MARK: - Menú genérico por pestaña

struct ModuleMenuItem: Identifiable, Hashable {
    let id = UUID()
    /// Clave estable para destinos personalizados (p. ej. "productos").
    let key: String
    let title: String
    let description: String
    let systemImage: String

    init(key: String = "", title: String, description: String, systemImage: String) {
        self.key = key
        self.title = title
        self.description = description
        self.systemImage = systemImage
    }
}

struct ModuleMenuView: View {
    let title: String
    let items: [ModuleMenuItem]
    /// Destino personalizado por item; por defecto el marcador de sección.
    var destination: (ModuleMenuItem) -> AnyView = { item in
        AnyView(ModulePlaceholderView(
            title: item.title,
            description: item.description,
            systemImage: item.systemImage
        ))
    }

    var body: some View {
        List(items) { item in
            NavigationLink(value: item) {
                HStack(spacing: 12) {
                    Image(systemName: item.systemImage)
                        .foregroundStyle(.tint)
                        .frame(width: 28)
                        .accessibilityHidden(true)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(item.title)
                            .font(.headline)
                            .lineLimit(1)
                        Text(item.description)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                            .lineLimit(2)
                    }
                }
                .frame(minHeight: 44)
            }
        }
        .listStyle(.plain)
        .navigationTitle(title)
        .navigationDestination(for: ModuleMenuItem.self) { item in
            destination(item)
        }
    }
}

/// Marcador honesto: la sección existe en el mapa de navegación y se
/// portará del cliente de referencia en la siguiente iteración.
struct ModulePlaceholderView: View {
    let title: String
    let description: String
    let systemImage: String

    var body: some View {
        EmptyStateView(
            title: title,
            message: "\(description). En construcción: se portará del cliente de referencia.",
            systemImage: systemImage
        )
        .navigationTitle(title)
        .navigationBarTitleDisplayMode(.inline)
    }
}
