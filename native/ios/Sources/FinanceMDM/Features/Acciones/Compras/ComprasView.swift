import SwiftUI

// MARK: - ViewModel

@MainActor
final class ComprasViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Compra])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredCompras: [Compra] {
        guard case .loaded(let compras) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return compras }
        return compras.filter {
            ($0.numeroFactura ?? "").lowercased().contains(term)
                || ($0.proveedorNombre ?? "").lowercased().contains(term)
                || $0.estado.lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let compras = try await ComprasService(client: client).list()
            state = .loaded(compras)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las compras."
            )
        }
    }
}

// MARK: - View

/// Listado de compras de productos. Sigue el patrón AdminListPattern.
struct ComprasView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ComprasViewModel()

    var body: some View {
        content
            .navigationTitle("Compras")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por factura, proveedor o estado")
            .navigationDestination(for: Compra.self) { compra in
                CompraDetailView(compraId: compra.compraId)
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando compras…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let compras = viewModel.filteredCompras
            if compras.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin compras" : "Sin resultados",
                    message: "No hay compras para mostrar.",
                    systemImage: "basket"
                )
            } else {
                List(compras) { compra in
                    NavigationLink(value: compra) {
                        CompraRow(compra: compra)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct CompraRow: View {
    let compra: Compra

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(compra.numeroFactura ?? "Compra")
                    .font(.headline)
                    .lineLimit(1)
                Spacer()
                Text(compra.estado.capitalized)
                    .font(.caption)
                    .fontWeight(.semibold)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(compra.estadoColor.opacity(0.15))
                    .foregroundStyle(compra.estadoColor)
                    .clipShape(Capsule())
            }
            if let proveedor = compra.proveedorNombre, !proveedor.isEmpty {
                Text(proveedor)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            HStack {
                Text(Formatters.currency.string(from: NSNumber(value: compra.total)) ?? "—")
                    .font(.footnote)
                    .fontWeight(.semibold)
                if let fecha = compra.fechaCompra {
                    Text("· \(Formatters.shortDate.string(from: fecha))")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            .lineLimit(1)
        }
        .frame(minHeight: 44)
    }
}
