import SwiftUI

// MARK: - ViewModel

@MainActor
final class CategoriasViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Categoria])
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

    var filteredCategorias: [Categoria] {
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
        // Un refresco sobre contenido visible no debe sustituirlo por el spinner:
        // al desaparecer la lista, SwiftUI cancela la carga y se pierde el fallback.
        if case .loaded = state {} else {
            state = .loading
        }
        do {
            let result = try await CategoriasService(client: client).listCached(scope: scope)
            guard generation == loadGeneration else { return }
            state = .loaded(result.value)
            isShowingCachedData = result.isFromCache
            lastUpdatedAt = result.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            if Task.isCancelled { return }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las categorías."
            )
        }
    }
}

// MARK: - View

/// Listado de categorías. Sigue el patrón AdminListPattern.
struct CategoriasView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = CategoriasViewModel()

    var body: some View {
        content
            .safeAreaInset(edge: .top, spacing: 0) {
                if viewModel.isShowingCachedData {
                    OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                }
            }
            .navigationTitle("Categorías")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar categorías")
            .navigationDestination(for: Categoria.self) { categoria in
                CategoriaDetailView(categoriaId: categoria.categoryId)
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
            LoadingView(message: "Cargando categorías…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let items = viewModel.filteredCategorias
            if items.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin categorías" : "Sin resultados",
                    message: "No hay categorías registradas.",
                    systemImage: "tag"
                )
            } else {
                List(items) { categoria in
                    NavigationLink(value: categoria) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(categoria.nombre)
                                .font(.headline)
                            if let desc = categoria.descripcion, !desc.isEmpty {
                                Text(desc)
                                    .font(.footnote)
                                    .foregroundStyle(.secondary)
                                    .lineLimit(2)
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
