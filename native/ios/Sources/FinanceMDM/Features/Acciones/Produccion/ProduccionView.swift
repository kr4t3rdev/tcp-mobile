import SwiftUI

// MARK: - ViewModel

@MainActor
final class ProduccionViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([OrdenProduccion])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredOrdenes: [OrdenProduccion] {
        guard case .loaded(let items) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return items }
        return items.filter {
            ($0.productoNombre ?? "").lowercased().contains(term)
                || ($0.recetaNombre ?? "").lowercased().contains(term)
                || $0.estado.lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let items = try await ProduccionService(client: client).list()
            state = .loaded(items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las órdenes."
            )
        }
    }
}

// MARK: - View

/// Listado de órdenes de producción. Sigue el patrón AdminListPattern.
struct ProduccionView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ProduccionViewModel()

    var body: some View {
        content
            .navigationTitle("Producción")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por producto, receta o estado")
            .navigationDestination(for: OrdenProduccion.self) { orden in
                OrdenProduccionDetailView(ordenId: orden.ordenId)
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando órdenes…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let items = viewModel.filteredOrdenes
            if items.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin órdenes" : "Sin resultados",
                    message: "No hay órdenes de producción.",
                    systemImage: "gearshape.2"
                )
            } else {
                List(items) { orden in
                    NavigationLink(value: orden) {
                        OrdenProduccionRow(orden: orden)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct OrdenProduccionRow: View {
    let orden: OrdenProduccion

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(orden.productoNombre ?? orden.recetaNombre ?? "Orden")
                    .font(.headline)
                    .lineLimit(1)
                Spacer()
                Text(orden.estado.replacingOccurrences(of: "_", with: " ").capitalized)
                    .font(.caption)
                    .fontWeight(.semibold)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(orden.estadoColor.opacity(0.15))
                    .foregroundStyle(orden.estadoColor)
                    .clipShape(Capsule())
            }
            HStack {
                Text("Cant: \(orden.cantidad)")
                    .font(.footnote)
                    .fontWeight(.semibold)
                if let fecha = orden.fechaProduccion {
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
