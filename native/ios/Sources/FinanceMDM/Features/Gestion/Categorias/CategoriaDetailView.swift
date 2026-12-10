import SwiftUI

// MARK: - ViewModel

@MainActor
final class CategoriaDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Categoria)
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published private(set) var isShowingCachedData = false
    @Published private(set) var lastUpdatedAt: Date?
    private var scope: OfflineCacheScope?
    /// Descarta respuestas obsoletas si la pantalla se recarga mientras la
    /// petición anterior sigue en curso.
    private var loadGeneration = 0

    func load(
        id: String,
        using client: APIClient,
        userId: String = "",
        tenantId: String? = nil
    ) async {
        loadGeneration += 1
        let generation = loadGeneration
        if let resolved = OfflineCacheScope.current(userId: userId, tenantId: tenantId) {
            scope = resolved
        }
        state = .loading
        do {
            let result = try await CategoriasService(client: client).getCached(id, scope: scope)
            guard generation == loadGeneration else { return }
            state = .loaded(result.value)
            isShowingCachedData = result.isFromCache
            lastUpdatedAt = result.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            if Task.isCancelled { return }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la categoría."
            )
        }
    }
}

// MARK: - View

/// Detalle de categoría. Sigue el patrón AdminDetailPattern.
struct CategoriaDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = CategoriaDetailViewModel()
    let categoriaId: String

    var body: some View {
        content
            .safeAreaInset(edge: .top, spacing: 0) {
                if viewModel.isShowingCachedData {
                    OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                }
            }
            .navigationTitle("Categoría")
            .navigationBarTitleDisplayMode(.inline)
            .task {
                await viewModel.load(
                    id: categoriaId,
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
            LoadingView(message: "Cargando categoría…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: categoriaId, using: session.client) }
            }
        case .loaded(let categoria):
            List {
                Section("Categoría") {
                    LabeledContent("Nombre", value: categoria.nombre)
                    if let desc = categoria.descripcion, !desc.isEmpty {
                        LabeledContent("Descripción", value: desc)
                    }
                    if let fecha = categoria.createdAt {
                        LabeledContent("Creada", value: Formatters.shortDate.string(from: fecha))
                    }
                }
            }
        }
    }
}
