import SwiftUI

// MARK: - ViewModel

@MainActor
final class ReparacionesViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([OrdenReparacion])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredOrdenes: [OrdenReparacion] {
        guard case .loaded(let items) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return items }
        return items.filter {
            ($0.clienteNombre ?? "").lowercased().contains(term)
                || $0.marca.lowercased().contains(term)
                || ($0.modelo ?? "").lowercased().contains(term)
                || $0.problemaReportado.lowercased().contains(term)
                || $0.estado.lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let items = try await ReparacionesService(client: client).list()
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

/// Listado de órdenes de reparación. Sigue el patrón AdminListPattern.
struct ReparacionesView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ReparacionesViewModel()

    var body: some View {
        content
            .navigationTitle("Reparaciones")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por cliente, equipo o estado")
            .navigationDestination(for: OrdenReparacion.self) { orden in
                OrdenReparacionDetailView(ordenId: orden.ordenId)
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
                    message: "No hay órdenes de reparación.",
                    systemImage: "hammer"
                )
            } else {
                List(items) { orden in
                    NavigationLink(value: orden) {
                        OrdenReparacionRow(orden: orden)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct OrdenReparacionRow: View {
    let orden: OrdenReparacion

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text("#\(orden.numeroOrden) · \(orden.marca)")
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
            if let cliente = orden.clienteNombre {
                Text(cliente)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            Text(orden.problemaReportado)
                .font(.footnote)
                .foregroundStyle(.secondary)
                .lineLimit(2)
        }
        .frame(minHeight: 44)
    }
}
