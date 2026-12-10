import SwiftUI

// MARK: - ViewModel

@MainActor
final class PuntoVentaDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(PuntoVenta)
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
            let result = try await PuntosVentaService(client: client).getCached(id, scope: scope)
            guard generation == loadGeneration else { return }
            state = .loaded(result.value)
            isShowingCachedData = result.isFromCache
            lastUpdatedAt = result.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            if Task.isCancelled { return }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el punto de venta."
            )
        }
    }
}

// MARK: - View

/// Detalle de punto de venta. Sigue el patrón AdminDetailPattern.
struct PuntoVentaDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = PuntoVentaDetailViewModel()
    let pvId: String

    var body: some View {
        content
            .safeAreaInset(edge: .top, spacing: 0) {
                if viewModel.isShowingCachedData {
                    OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                }
            }
            .navigationTitle("Punto de venta")
            .navigationBarTitleDisplayMode(.inline)
            .task {
                await viewModel.load(
                    id: pvId,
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
            LoadingView(message: "Cargando punto de venta…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: pvId, using: session.client) }
            }
        case .loaded(let pv):
            List {
                Section("Punto de venta") {
                    LabeledContent("Nombre", value: pv.nombre)
                    if let ubi = pv.ubicacion, !ubi.isEmpty {
                        LabeledContent("Ubicación", value: ubi)
                    }
                    if let tipo = pv.tipoCaja, !tipo.isEmpty {
                        LabeledContent("Tipo de caja", value: tipo)
                    }
                }
                if let lista = pv.listaPrecioNombre, !lista.isEmpty {
                    Section("Lista de precios") {
                        LabeledContent("Nombre", value: lista)
                    }
                }
            }
        }
    }
}
