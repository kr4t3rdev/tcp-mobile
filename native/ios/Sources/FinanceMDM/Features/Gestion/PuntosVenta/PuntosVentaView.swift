import SwiftUI

// MARK: - ViewModel

@MainActor
final class PuntosVentaViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([PuntoVenta])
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

    var filteredPuntos: [PuntoVenta] {
        guard case .loaded(let items) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return items }
        return items.filter {
            $0.nombre.lowercased().contains(term)
                || ($0.ubicacion ?? "").lowercased().contains(term)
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
            let result = try await PuntosVentaService(client: client).listCached(scope: scope)
            guard generation == loadGeneration else { return }
            state = .loaded(result.value)
            isShowingCachedData = result.isFromCache
            lastUpdatedAt = result.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            if Task.isCancelled { return }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los puntos de venta."
            )
        }
    }
}

// MARK: - View

/// Listado de puntos de venta. Sigue el patrón AdminListPattern.
struct PuntosVentaView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = PuntosVentaViewModel()

    var body: some View {
        content
            .safeAreaInset(edge: .top, spacing: 0) {
                if viewModel.isShowingCachedData {
                    OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                }
            }
            .navigationTitle("Puntos de venta")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por nombre o ubicación")
            .navigationDestination(for: PuntoVenta.self) { pv in
                PuntoVentaDetailView(pvId: pv.pvId)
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
            LoadingView(message: "Cargando puntos de venta…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let items = viewModel.filteredPuntos
            if items.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin puntos de venta" : "Sin resultados",
                    message: "No hay puntos de venta registrados.",
                    systemImage: "storefront"
                )
            } else {
                List(items) { pv in
                    NavigationLink(value: pv) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(pv.nombre)
                                .font(.headline)
                            HStack(spacing: 8) {
                                if let ubi = pv.ubicacion, !ubi.isEmpty {
                                    Label(ubi, systemImage: "mappin")
                                        .font(.footnote)
                                        .foregroundStyle(.secondary)
                                }
                                if let lista = pv.listaPrecioNombre, !lista.isEmpty {
                                    Text(lista)
                                        .font(.caption)
                                        .padding(.horizontal, 8)
                                        .padding(.vertical, 4)
                                        .background(.tint.opacity(0.15))
                                        .foregroundStyle(.tint)
                                        .clipShape(Capsule())
                                }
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
