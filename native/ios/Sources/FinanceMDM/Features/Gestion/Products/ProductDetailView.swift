import SwiftUI

// MARK: - ViewModel

@MainActor
final class ProductDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(product: Product, stockItems: [Product])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published private(set) var isShowingCachedData = false
    @Published private(set) var lastUpdatedAt: Date?

    private let cache: any ProductCatalogCaching
    /// Descarta respuestas obsoletas si la pantalla se recarga mientras la
    /// petición anterior sigue en curso.
    private var loadGeneration = 0

    init(cache: any ProductCatalogCaching = FileProductCatalogCache.shared) {
        self.cache = cache
    }

    /// Carga el detalle y el stock en paralelo: el producto es obligatorio,
    /// el stock es best-effort (igual que el referencia).
    func load(
        using client: APIClient,
        productId: String,
        userId: String = "",
        tenantId: String? = nil
    ) async {
        loadGeneration += 1
        let generation = loadGeneration
        state = .loading
        isShowingCachedData = false
        lastUpdatedAt = nil
        let service = ProductsService(client: client)
        async let productFetch: Product = service.getById(productId)
        async let stockFetch: [Product] = service.stock(includeZero: true)
        do {
            let product = try await productFetch
            let stockItems = (try? await stockFetch) ?? []
            guard generation == loadGeneration else { return }
            state = .loaded(product: product, stockItems: stockItems)
        } catch {
            // Una carga cancelada (por ejemplo, al salir de la pantalla) no es
            // un fallo: no se marca error ni se aplica el catálogo cacheado.
            if Task.isCancelled { return }
            guard generation == loadGeneration else { return }
            if let cached = cachedProduct(
                productId: productId,
                userId: userId,
                tenantId: tenantId,
                after: error
            ) {
                state = .loaded(product: cached.product, stockItems: [])
                lastUpdatedAt = cached.fetchedAt
                isShowingCachedData = true
                return
            }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el producto."
            )
        }
    }

    /// Solo los fallos de red o del servidor permiten mostrar el catálogo
    /// cacheado; 401/403 deben seguir cerrando la sesión.
    private func cachedProduct(
        productId: String,
        userId: String,
        tenantId: String?,
        after error: Error
    ) -> (product: Product, fetchedAt: Date)? {
        guard (error as? APIError)?.allowsOfflineFallback == true,
              !userId.isEmpty,
              let tenantId, !tenantId.isEmpty,
              let apiBaseURL = APIConfiguration.baseURL
        else {
            return nil
        }
        let scope = ProductCatalogCacheScope(
            apiBaseURL: apiBaseURL,
            userId: userId,
            tenantId: tenantId
        )
        guard let catalog = try? cache.load(for: scope),
              let product = catalog.products.first(where: { $0.id == productId })
        else {
            return nil
        }
        return (product, catalog.fetchedAt)
    }
}

// MARK: - View

/// Detalle de producto: datos, precios con margen, inventario y
/// stock por ubicación.
struct ProductDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ProductDetailViewModel()
    let productId: String

    var body: some View {
        content
            .navigationTitle("Detalle")
            .navigationBarTitleDisplayMode(.inline)
            .task {
                await viewModel.load(
                    using: session.client,
                    productId: productId,
                    userId: session.user?.userId ?? "",
                    tenantId: session.user?.tenantId
                )
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando producto…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client, productId: productId, userId: session.user?.userId ?? "", tenantId: session.user?.tenantId) }
            }
        case .loaded(let product, let stockItems):
            List {
                if viewModel.isShowingCachedData {
                    Section {
                        OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                    }
                    .listRowInsets(EdgeInsets())
                }
                Section("Producto") {
                    Text(product.nombre ?? "Sin nombre")
                        .font(.title3)
                        .fontWeight(.bold)
                    LabeledContent("Código", value: product.codigo ?? "Sin código")
                    // Igual que el referencia: nil cuenta como activo.
                    LabeledContent(
                        "Estado",
                        value: product.isActive != false ? "Activo" : "Inactivo"
                    )
                }

                Section("Precios") {
                    HStack(spacing: 12) {
                        priceCard(title: "Costo", value: product.costo)
                        priceCard(title: "Venta", value: product.precio)
                    }
                    if let costo = product.costo, let precio = product.precio, costo > 0 {
                        let margen = ((precio - costo) / costo) * 100
                        LabeledContent("Margen", value: "\(Int(margen.rounded()))%")
                    }
                }

                Section("Inventario") {
                    HStack {
                        LabeledContent(
                            "Stock total",
                            value: product.stock.map {
                                Formatters.decimal.string(from: NSNumber(value: $0)) ?? "—"
                            } ?? "—"
                        )
                        Spacer()
                        StockBadge(product: product)
                    }
                }

                if !stockItems.isEmpty {
                    Section("Stock por ubicación") {
                        ForEach(stockItems, id: \.id) { item in
                            HStack {
                                Text(item.nombre ?? "Ubicación")
                                Spacer()
                                Text(item.stock.map {
                                    Formatters.decimal.string(from: NSNumber(value: $0)) ?? "0"
                                } ?? "0")
                                .foregroundStyle(.secondary)
                            }
                            .frame(minHeight: 44)
                        }
                    }
                }
            }
        }
    }

    private func priceCard(title: String, value: Double?) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title)
                .font(.subheadline)
                .foregroundStyle(.secondary)
            Text(value.map { Formatters.currency.string(from: NSNumber(value: $0)) ?? "—" } ?? "—")
                .font(.title3)
                .fontWeight(.bold)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding()
        .background(.secondary.opacity(0.12))
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .accessibilityElement(children: .combine)
    }
}
