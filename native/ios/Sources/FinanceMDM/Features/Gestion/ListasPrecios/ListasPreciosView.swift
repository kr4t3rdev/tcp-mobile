import SwiftUI

// MARK: - ViewModel

@MainActor
final class ListasPreciosViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([ListaPrecio])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published private(set) var isShowingCachedData = false
    @Published private(set) var lastUpdatedAt: Date?
    @Published var searchText = ""
    private var scope: OfflineCacheScope?
    /// Descarta respuestas obsoletas: si dos cargas se solapan, solo la
    /// más reciente puede modificar el estado visible.
    private var loadGeneration = 0

    var filteredListas: [ListaPrecio] {
        guard case .loaded(let items) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return items }
        return items.filter { $0.nombre.lowercased().contains(term) }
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
            let result = try await ListasPreciosService(client: client).listCached(scope: scope)
            guard generation == loadGeneration else { return }
            state = .loaded(result.value)
            isShowingCachedData = result.isFromCache
            lastUpdatedAt = result.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            if Task.isCancelled { return }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las listas de precios."
            )
        }
    }
}

// MARK: - View

/// Listado de listas de precios. Sigue el patrón AdminListPattern.
struct ListasPreciosView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ListasPreciosViewModel()

    var body: some View {
        content
            .safeAreaInset(edge: .top, spacing: 0) {
                if viewModel.isShowingCachedData {
                    OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                }
            }
            .navigationTitle("Listas de precio")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar listas")
            .navigationDestination(for: ListaPrecio.self) { lista in
                ListaPrecioDetailView(listaId: lista.listaId)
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
            LoadingView(message: "Cargando listas…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let items = viewModel.filteredListas
            if items.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin listas" : "Sin resultados",
                    message: "No hay listas de precios registradas.",
                    systemImage: "list.bullet.rectangle"
                )
            } else {
                List(items) { lista in
                    NavigationLink(value: lista) {
                        HStack {
                            VStack(alignment: .leading, spacing: 4) {
                                Text(lista.nombre)
                                    .font(.headline)
                                if let desc = lista.descripcion, !desc.isEmpty {
                                    Text(desc)
                                        .font(.footnote)
                                        .foregroundStyle(.secondary)
                                        .lineLimit(1)
                                }
                            }
                            Spacer()
                            if lista.esDefault {
                                Text("Por defecto")
                                    .font(.caption)
                                    .fontWeight(.semibold)
                                    .padding(.horizontal, 8)
                                    .padding(.vertical, 4)
                                    .background(.tint.opacity(0.15))
                                    .foregroundStyle(.tint)
                                    .clipShape(Capsule())
                            }
                        }
                        .frame(minHeight: 44)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}
