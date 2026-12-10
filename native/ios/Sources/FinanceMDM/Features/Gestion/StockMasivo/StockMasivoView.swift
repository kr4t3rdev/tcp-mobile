import SwiftUI

// MARK: - ViewModel

@MainActor
final class StockMasivoViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Product])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published private(set) var isShowingCachedData = false
    @Published private(set) var lastUpdatedAt: Date?
    @Published var searchText = ""
    @Published var includeZero = false
    private var scope: OfflineCacheScope?
    /// Descarta respuestas obsoletas: si dos cargas se solapan, solo la
    /// más reciente puede modificar el estado visible.
    private var loadGeneration = 0

    var filteredItems: [Product] {
        guard case .loaded(let items) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return items }
        return items.filter {
            ($0.nombre ?? "").lowercased().contains(term)
                || ($0.codigo ?? "").lowercased().contains(term)
        }
    }

    var totalStock: Double {
        guard case .loaded(let items) = state else { return 0 }
        return items.reduce(0) { $0 + ($1.stock ?? 0) }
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
            let result = try await ProductsService(client: client)
                .stockCached(includeZero: includeZero, scope: scope)
            guard generation == loadGeneration else { return }
            state = .loaded(result.value)
            isShowingCachedData = result.isFromCache
            lastUpdatedAt = result.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            if Task.isCancelled { return }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el stock."
            )
        }
    }
}

// MARK: - View

/// Consulta masiva de existencias por producto.
struct StockMasivoView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = StockMasivoViewModel()

    var body: some View {
        content
            .safeAreaInset(edge: .top, spacing: 0) {
                if viewModel.isShowingCachedData {
                    OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                }
            }
            .navigationTitle("Stock masivo")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por nombre o código")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        viewModel.includeZero.toggle()
                        Task { await viewModel.load(using: session.client) }
                    } label: {
                        Label(
                            viewModel.includeZero ? "Ocultar en cero" : "Mostrar en cero",
                            systemImage: viewModel.includeZero ? "eye.slash" : "eye"
                        )
                    }
                }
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
            LoadingView(message: "Cargando existencias…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let items = viewModel.filteredItems
            if items.isEmpty {
                EmptyStateView(
                    title: "Sin existencias",
                    message: "No hay productos con stock para mostrar.",
                    systemImage: "tray.full"
                )
            } else {
                List {
                    Section {
                        HStack {
                            Text("Total unidades")
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                            Spacer()
                            Text(Formatters.decimal.string(from: NSNumber(value: viewModel.totalStock)) ?? "—")
                                .font(.headline)
                        }
                    }
                    Section("Productos (\(items.count))") {
                        ForEach(items, id: \.id) { product in
                            HStack {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(product.displayName)
                                        .font(.subheadline)
                                        .lineLimit(1)
                                    if let codigo = product.codigo, !codigo.isEmpty {
                                        Text(codigo)
                                            .font(.caption)
                                            .foregroundStyle(.secondary)
                                    }
                                }
                                Spacer()
                                Text(Formatters.decimal.string(from: NSNumber(value: product.stock ?? 0)) ?? "—")
                                    .font(.subheadline)
                                    .fontWeight(.semibold)
                                    .foregroundStyle((product.stock ?? 0) <= 0 ? .red : .primary)
                            }
                            .frame(minHeight: 44)
                        }
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}
