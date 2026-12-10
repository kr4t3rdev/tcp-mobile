import SwiftUI

// MARK: - ViewModel

@MainActor
final class ProvidersViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Proveedor])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published private(set) var isShowingCachedData = false
    @Published private(set) var lastUpdatedAt: Date?
    @Published var searchText = ""
    @Published var deleteError: String?
    private var scope: OfflineCacheScope?
    /// Descarta respuestas obsoletas: si dos cargas se solapan, solo la
    /// más reciente puede modificar el estado visible.
    private var loadGeneration = 0

    /// La búsqueda se filtra en cliente (igual que el referencia).
    var filteredProveedores: [Proveedor] {
        guard case .loaded(let proveedores) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return proveedores }
        return proveedores.filter { proveedor in
            proveedor.nombre.lowercased().contains(term)
                || (proveedor.contacto?.lowercased().contains(term) ?? false)
                || (proveedor.telefono?.lowercased().contains(term) ?? false)
        }
    }

    func load(
        using client: APIClient,
        userId: String = "",
        tenantId: String? = nil
    ) async {
        loadGeneration += 1
        let generation = loadGeneration
        if let resolved = OfflineCacheScope.current(userId: userId, tenantId: tenantId) {
            scope = resolved
        }
        if case .loaded = state {} else {
            state = .loading
        }
        do {
            let result = try await ProvidersService(client: client).listCached(scope: scope)
            guard generation == loadGeneration else { return }
            state = .loaded(result.value)
            isShowingCachedData = result.isFromCache
            lastUpdatedAt = result.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            if Task.isCancelled { return }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los proveedores."
            )
        }
    }

    func delete(_ proveedor: Proveedor, using client: APIClient) async {
        do {
            _ = try await ProvidersService(client: client).delete(id: proveedor.vendorId)
            await load(using: client)
        } catch {
            deleteError = (error as? LocalizedError)?.errorDescription
                ?? "No se pudo eliminar el proveedor."
        }
    }
}

// MARK: - View

/// Listado de proveedores con búsqueda, alta, edición y eliminación.
struct ProvidersView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ProvidersViewModel()
    @State private var showCreate = false
    @State private var proveedorToDelete: Proveedor?

    var body: some View {
        content
            .safeAreaInset(edge: .top, spacing: 0) {
                if viewModel.isShowingCachedData {
                    OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                }
            }
            .navigationTitle("Proveedores")
            .searchable(text: $viewModel.searchText, prompt: "Buscar por nombre, contacto o teléfono")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showCreate = true
                    } label: {
                        Label("Agregar proveedor", systemImage: "plus")
                    }
                }
            }
            .navigationDestination(for: Proveedor.self) { proveedor in
                ProviderDetailView(vendorId: proveedor.vendorId)
            }
            .sheet(isPresented: $showCreate) {
                NavigationStack {
                    ProviderFormView(mode: .create) {
                        Task { await viewModel.load(using: session.client) }
                    }
                }
            }
            .confirmationDialog(
                "¿Eliminar proveedor?",
                isPresented: Binding(
                    get: { proveedorToDelete != nil },
                    set: { if !$0 { proveedorToDelete = nil } }
                ),
                titleVisibility: .visible
            ) {
                Button("Eliminar", role: .destructive) {
                    if let proveedor = proveedorToDelete {
                        Task { await viewModel.delete(proveedor, using: session.client) }
                    }
                }
                Button("Cancelar", role: .cancel) {}
            } message: {
                Text("Esta acción no se puede deshacer.")
            }
            .alert(
                "Error",
                isPresented: Binding(
                    get: { viewModel.deleteError != nil },
                    set: { if !$0 { viewModel.deleteError = nil } }
                )
            ) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(viewModel.deleteError ?? "")
            }
            .task {
                await viewModel.load(
                    using: session.client,
                    userId: session.user?.userId ?? "",
                    tenantId: session.user?.tenantId
                )
            }
            .refreshable {
                await viewModel.load(
                    using: session.client,
                    userId: session.user?.userId ?? "",
                    tenantId: session.user?.tenantId
                )
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando proveedores…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let proveedores = viewModel.filteredProveedores
            if proveedores.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin proveedores" : "Sin resultados",
                    message: viewModel.searchText.isEmpty
                        ? "Agrega tu primer proveedor con el botón +."
                        : "Ningún proveedor coincide con la búsqueda.",
                    systemImage: "truck.box"
                )
            } else {
                List(proveedores) { proveedor in
                    NavigationLink(value: proveedor) {
                        ProviderRow(proveedor: proveedor)
                    }
                    .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                        Button(role: .destructive) {
                            proveedorToDelete = proveedor
                        } label: {
                            Label("Eliminar", systemImage: "trash")
                        }
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct ProviderRow: View {
    let proveedor: Proveedor

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(proveedor.nombre)
                .font(.headline)
                .lineLimit(1)
            HStack(spacing: 12) {
                if let contacto = proveedor.contacto, !contacto.isEmpty {
                    Label(contacto, systemImage: "person.fill")
                }
                if let telefono = proveedor.telefono, !telefono.isEmpty {
                    Label(telefono, systemImage: "phone.fill")
                }
            }
            .font(.footnote)
            .foregroundStyle(.secondary)
        }
        .frame(minHeight: 44)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(proveedor.nombre)
    }
}
