import SwiftUI

// MARK: - ViewModel

@MainActor
final class WarehousesViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Almacen])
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
    var filteredAlmacenes: [Almacen] {
        guard case .loaded(let almacenes) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return almacenes }
        return almacenes.filter { $0.nombre.lowercased().contains(term) }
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
            let result = try await WarehousesService(client: client).listCached(scope: scope)
            guard generation == loadGeneration else { return }
            state = .loaded(result.value)
            isShowingCachedData = result.isFromCache
            lastUpdatedAt = result.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            if Task.isCancelled { return }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los almacenes."
            )
        }
    }

    func delete(_ almacen: Almacen, using client: APIClient) async {
        do {
            _ = try await WarehousesService(client: client).delete(id: almacen.almacenId)
            await load(using: client)
        } catch {
            deleteError = (error as? LocalizedError)?.errorDescription
                ?? "No se pudo eliminar el almacén."
        }
    }
}

// MARK: - View

/// Listado de almacenes con búsqueda, alta, edición y eliminación.
struct WarehousesView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = WarehousesViewModel()
    @State private var showCreate = false
    @State private var almacenToDelete: Almacen?

    var body: some View {
        content
            .safeAreaInset(edge: .top, spacing: 0) {
                if viewModel.isShowingCachedData {
                    OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                }
            }
            .navigationTitle("Almacenes")
            .searchable(text: $viewModel.searchText, prompt: "Buscar por nombre")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showCreate = true
                    } label: {
                        Label("Agregar almacén", systemImage: "plus")
                    }
                }
            }
            .navigationDestination(for: Almacen.self) { almacen in
                WarehouseDetailView(almacenId: almacen.almacenId)
            }
            .sheet(isPresented: $showCreate) {
                NavigationStack {
                    WarehouseFormView(mode: .create) {
                        Task { await viewModel.load(using: session.client) }
                    }
                }
            }
            .confirmationDialog(
                "¿Eliminar almacén?",
                isPresented: Binding(
                    get: { almacenToDelete != nil },
                    set: { if !$0 { almacenToDelete = nil } }
                ),
                titleVisibility: .visible
            ) {
                Button("Eliminar", role: .destructive) {
                    if let almacen = almacenToDelete {
                        Task { await viewModel.delete(almacen, using: session.client) }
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
            LoadingView(message: "Cargando almacenes…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let almacenes = viewModel.filteredAlmacenes
            if almacenes.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin almacenes" : "Sin resultados",
                    message: viewModel.searchText.isEmpty
                        ? "Agrega tu primer almacén con el botón +."
                        : "Ningún almacén coincide con la búsqueda.",
                    systemImage: "building.2"
                )
            } else {
                List(almacenes) { almacen in
                    NavigationLink(value: almacen) {
                        Text(almacen.nombre)
                            .font(.headline)
                            .lineLimit(1)
                            .frame(minHeight: 44)
                    }
                    .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                        Button(role: .destructive) {
                            almacenToDelete = almacen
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
