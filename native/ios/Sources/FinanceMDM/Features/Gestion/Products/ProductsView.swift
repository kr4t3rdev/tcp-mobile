import SwiftUI

// MARK: - ViewModel

@MainActor
final class ProductsViewModel: ObservableObject {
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
    private let cache: ProductCatalogCaching
    private var loadGeneration = 0

    init(cache: ProductCatalogCaching = FileProductCatalogCache.shared) {
        self.cache = cache
    }

    /// La búsqueda se filtra en cliente (igual que el referencia).
    var filteredProducts: [Product] {
        guard case .loaded(let products) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return products }
        return products.filter { product in
            (product.nombre?.lowercased().contains(term) ?? false)
                || product.searchableCodes.contains { $0.lowercased().contains(term) }
        }
    }

    func load(
        using client: APIClient,
        userId: String = "",
        tenantId: String? = nil
    ) async {
        loadGeneration += 1
        let generation = loadGeneration
        // Un refresco sobre contenido ya visible (pull-to-refresh) no debe
        // reemplazar la lista por el spinner: al desaparecer el contenedor,
        // SwiftUI cancela la carga en curso y se pierde el fallback a la caché.
        // "Cargando…" queda reservado para cuando aún no hay nada que mostrar.
        switch state {
        case .loaded:
            break
        case .idle, .loading, .failed:
            state = .loading
        }
        do {
            let scope = cacheScope(userId: userId, tenantId: tenantId)
            let existingCatalog = scope.flatMap { try? cache.load(for: $0) } ?? nil
            let catalog = try await synchronize(
                using: ProductsService(client: client),
                existingCatalog: existingCatalog,
                scope: scope,
                generation: generation
            )
            guard generation == loadGeneration else { return }
            state = .loaded(catalog.products)
            isShowingCachedData = false
            lastUpdatedAt = catalog.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            // Una tarea cancelada (por ejemplo, al salir de la pantalla) no es
            // un fallo del catálogo: conserva lo visible sin marcar un error.
            if Task.isCancelled { return }
            if isOfflineFallbackEligible(error),
               let scope = cacheScope(userId: userId, tenantId: tenantId),
               let catalog = try? cache.load(for: scope) {
                state = .loaded(catalog.products)
                isShowingCachedData = true
                lastUpdatedAt = catalog.fetchedAt
                return
            }
            // 401/403 ya limpian la sesión en APIClient y RootView vuelve a Bienvenida.
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los productos."
            )
        }
    }

    private func synchronize(
        using service: ProductsService,
        existingCatalog: CachedProductCatalog?,
        scope: ProductCatalogCacheScope?,
        generation: Int
    ) async throws -> CachedProductCatalog {
        var productsById: [String: Product] = [:]
        var cursor: String

        if let existingCatalog, let savedCursor = existingCatalog.changesCursor {
            productsById = Dictionary(
                uniqueKeysWithValues: existingCatalog.products.compactMap { product in
                    guard let id = product.id else { return nil }
                    return (id, product)
                }
            )
            cursor = savedCursor
        } else {
            (productsById, cursor) = try await snapshot(
                using: service,
                generation: generation
            )
        }

        var didRecoverFromInvalidCursor = false
        while true {
            let response: ProductSyncChangesResponse
            do {
                response = try await service.syncChanges(cursor: cursor)
            } catch let error as APIError {
                guard case .validationCode(_, let code) = error,
                      code == "INVALID_SYNC_CURSOR",
                      !didRecoverFromInvalidCursor
                else {
                    throw error
                }
                didRecoverFromInvalidCursor = true
                (productsById, cursor) = try await snapshot(
                    using: service,
                    generation: generation
                )
                continue
            }
            try checkLoadGeneration(generation)
            guard response.changes.isEmpty || response.cursor != cursor else {
                throw APIError.decoding
            }
            for change in response.changes {
                switch change.operation {
                case "UPSERT":
                    guard let product = change.product, product.id == change.productId else {
                        throw APIError.decoding
                    }
                    productsById[change.productId] = product.product
                case "DELETE":
                    productsById.removeValue(forKey: change.productId)
                default:
                    throw APIError.decoding
                }
            }
            cursor = response.cursor
            let catalog = CachedProductCatalog(
                products: productsById.values.sorted { ($0.id ?? "") < ($1.id ?? "") },
                fetchedAt: Date(),
                changesCursor: cursor
            )
            if let scope {
                try cache.save(catalog, for: scope)
            }
            if response.changes.isEmpty {
                return catalog
            }
        }
    }

    private func snapshot(
        using service: ProductsService,
        generation: Int
    ) async throws -> ([String: Product], String) {
        var productsById: [String: Product] = [:]
        var cursor = ""
        var pageToken: String?
        repeat {
            let page = try await service.syncSnapshot(pageToken: pageToken)
            try checkLoadGeneration(generation)
            for syncProduct in page.items {
                productsById[syncProduct.id] = syncProduct.product
            }
            cursor = page.changesCursor
            pageToken = page.nextPageToken
        } while pageToken != nil
        return (productsById, cursor)
    }

    private func checkLoadGeneration(_ generation: Int) throws {
        guard generation == loadGeneration else {
            throw CancellationError()
        }
    }

    private func isOfflineFallbackEligible(_ error: Error) -> Bool {
        (error as? APIError)?.allowsOfflineFallback ?? false
    }

    private func cacheScope(userId: String, tenantId: String?) -> ProductCatalogCacheScope? {
        guard !userId.isEmpty,
              let tenantId, !tenantId.isEmpty,
              let apiBaseURL = APIConfiguration.baseURL
        else {
            return nil
        }
        return ProductCatalogCacheScope(
            apiBaseURL: apiBaseURL,
            userId: userId,
            tenantId: tenantId
        )
    }
}

// MARK: - View

/// Listado de productos con búsqueda (filtro en cliente).
struct ProductsView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ProductsViewModel()

    var body: some View {
        content
            .navigationTitle("Productos")
            .searchable(text: $viewModel.searchText, prompt: "Buscar por nombre o código")
            .navigationDestination(for: String.self) { productId in
                ProductDetailView(productId: productId)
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
            LoadingView(message: "Cargando productos…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task {
                    await viewModel.load(
                        using: session.client,
                        userId: session.user?.userId ?? "",
                        tenantId: session.user?.tenantId
                    )
                }
            }
        case .loaded:
            let products = viewModel.filteredProducts
            VStack(spacing: 0) {
                if viewModel.isShowingCachedData {
                    OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                }
                if products.isEmpty {
                    EmptyStateView(
                        title: viewModel.searchText.isEmpty ? "Sin productos" : "Sin resultados",
                        message: viewModel.searchText.isEmpty
                            ? "No hay productos en el catálogo."
                            : "Ningún producto coincide con la búsqueda.",
                        systemImage: "shippingbox"
                    )
                } else {
                    List(products, id: \.id) { product in
                        if let id = product.id {
                            NavigationLink(value: id) {
                                ProductRow(product: product)
                            }
                        } else {
                            ProductRow(product: product)
                        }
                    }
                    .listStyle(.plain)
                }
            }
        }
    }
}

/// Informa que el catálogo visible proviene del almacenamiento local.
struct OfflineDataNotice: View {
    let lastUpdatedAt: Date?

    var body: some View {
        Label {
            if let lastUpdatedAt {
                Text(
                    "Sin conexión · datos guardados "
                        + lastUpdatedAt.formatted(date: .numeric, time: .shortened)
                )
            } else {
                Text("Sin conexión · datos guardados")
            }
        } icon: {
            Image(systemName: "wifi.slash")
        }
        .font(.footnote)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal)
        .padding(.vertical, 10)
        .background(.thinMaterial)
        .accessibilityElement(children: .combine)
    }
}

// MARK: - Row

struct ProductRow: View {
    let product: Product

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Text(product.displayName)
                    .font(.headline)
                    .lineLimit(1)
                if let codigo = product.codigo {
                    Text(codigo)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            Spacer()
            VStack(alignment: .trailing, spacing: 4) {
                if let precio = product.precio {
                    Text(Formatters.currency.string(from: NSNumber(value: precio)) ?? "—")
                        .font(.subheadline)
                        .fontWeight(.semibold)
                }
                StockBadge(product: product)
            }
        }
        .frame(minHeight: 44)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(product.displayName), \(product.stockStatus.title)")
    }
}

struct StockBadge: View {
    let product: Product

    private var color: Color {
        switch product.stockStatus {
        case .sinStock: return .red
        case .bajo: return .orange
        case .normal: return .green
        }
    }

    var body: some View {
        Text(product.stockStatus.title)
            .font(.caption)
            .fontWeight(.medium)
            .padding(.horizontal, 8)
            .padding(.vertical, 4)
            .background(color.opacity(0.15))
            .foregroundStyle(color)
            .clipShape(Capsule())
            .accessibilityHidden(true)
    }
}
