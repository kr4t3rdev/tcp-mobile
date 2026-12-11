import SwiftUI

// MARK: - ViewModel

@MainActor
final class ListaPrecioDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(ListaPrecio)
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
            let result = try await ListasPreciosService(client: client).getCached(id, scope: scope)
            guard generation == loadGeneration else { return }
            state = .loaded(result.value)
            isShowingCachedData = result.isFromCache
            lastUpdatedAt = result.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            if Task.isCancelled { return }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la lista de precios."
            )
        }
    }
}

// MARK: - View

/// Detalle de lista de precios con sus precios por producto.
struct ListaPrecioDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ListaPrecioDetailViewModel()
    let listaId: String

    var body: some View {
        content
            .safeAreaInset(edge: .top, spacing: 0) {
                if viewModel.isShowingCachedData {
                    OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                }
            }
            .navigationTitle("Lista de precio")
            .navigationBarTitleDisplayMode(.inline)
            .task {
                await viewModel.load(
                    id: listaId,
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
            LoadingView(message: "Cargando lista…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: listaId, using: session.client) }
            }
        case .loaded(let lista):
            List {
                Section("Lista") {
                    LabeledContent("Nombre", value: lista.nombre)
                    if let desc = lista.descripcion, !desc.isEmpty {
                        LabeledContent("Descripción", value: desc)
                    }
                    LabeledContent("Por defecto", value: lista.esDefault ? "Sí" : "No")
                }

                if let precios = lista.precios, !precios.isEmpty {
                    Section("Precios (\(precios.count))") {
                        ForEach(Array(precios.enumerated()), id: \.offset) { _, item in
                            HStack {
                                Text(item.productoNombre ?? "Producto")
                                    .font(.subheadline)
                                    .lineLimit(1)
                                Spacer()
                                Text(Formatters.currency.string(from: NSNumber(value: item.precio)) ?? "—")
                                    .font(.footnote)
                                    .fontWeight(.semibold)
                            }
                        }
                    }
                } else if viewModel.isShowingCachedData {
                    Section {
                        Text("Los precios de esta lista se actualizarán al recuperar la conexión.")
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }
            }
        }
    }
}
