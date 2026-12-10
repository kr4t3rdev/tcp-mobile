import SwiftUI

// MARK: - ViewModel

@MainActor
final class FacturasViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Factura])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredFacturas: [Factura] {
        guard case .loaded(let facturas) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return facturas }
        return facturas.filter {
            $0.numeroFactura.lowercased().contains(term)
                || ($0.clienteNombre ?? "").lowercased().contains(term)
                || $0.estado.lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let facturas = try await FacturasService(client: client).list()
            state = .loaded(facturas)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las facturas."
            )
        }
    }
}

// MARK: - View

/// Listado de facturas. Sigue el patrón AdminListPattern.
struct FacturasView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = FacturasViewModel()

    var body: some View {
        content
            .navigationTitle("Facturación")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por número, cliente o estado")
            .navigationDestination(for: Factura.self) { factura in
                FacturaDetailView(facturaId: factura.idFactura)
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando facturas…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let facturas = viewModel.filteredFacturas
            if facturas.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin facturas" : "Sin resultados",
                    message: "No hay facturas para mostrar.",
                    systemImage: "doc.text"
                )
            } else {
                List(facturas) { factura in
                    NavigationLink(value: factura) {
                        FacturaRow(factura: factura)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct FacturaRow: View {
    let factura: Factura

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text("Factura \(factura.numeroFactura)")
                    .font(.headline)
                    .lineLimit(1)
                Spacer()
                Text(factura.estado.capitalized)
                    .font(.caption)
                    .fontWeight(.semibold)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(factura.estadoColor.color.opacity(0.15))
                    .foregroundStyle(factura.estadoColor.color)
                    .clipShape(Capsule())
            }
            if let cliente = factura.clienteNombre, !cliente.isEmpty {
                Text(cliente)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            HStack {
                Text(Formatters.currency.string(from: NSNumber(value: factura.total)) ?? "—")
                    .font(.footnote)
                    .fontWeight(.semibold)
                if let fecha = factura.fechaEmision {
                    Text("· \(Formatters.shortDate.string(from: fecha))")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
                Text("· \(factura.tipoDocumento)")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }
            .lineLimit(1)
        }
        .frame(minHeight: 44)
    }
}
