import SwiftUI

// MARK: - ViewModel

@MainActor
final class ServiciosViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Servicio])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredServicios: [Servicio] {
        guard case .loaded(let items) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return items }
        return items.filter {
            $0.nombre.lowercased().contains(term)
                || $0.descripcion.lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let items = try await ServiciosService(client: client).list()
            state = .loaded(items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los servicios."
            )
        }
    }
}

// MARK: - View

/// Catálogo de servicios. Sigue el patrón AdminListPattern.
struct ServiciosView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ServiciosViewModel()

    var body: some View {
        content
            .navigationTitle("Servicios")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar servicios")
            .navigationDestination(for: Servicio.self) { servicio in
                ServicioDetailView(servicioId: servicio.servicioId)
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando servicios…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let items = viewModel.filteredServicios
            if items.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin servicios" : "Sin resultados",
                    message: "No hay servicios en el catálogo.",
                    systemImage: "wrench"
                )
            } else {
                List(items) { servicio in
                    NavigationLink(value: servicio) {
                        ServicioRow(servicio: servicio)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct ServicioRow: View {
    let servicio: Servicio

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(servicio.nombre)
                .font(.headline)
                .lineLimit(1)
            if !servicio.descripcion.isEmpty {
                Text(servicio.descripcion)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .lineLimit(2)
            }
            Text(Formatters.currency.string(from: NSNumber(value: servicio.precio)) ?? "—")
                .font(.footnote)
                .fontWeight(.semibold)
                .foregroundStyle(.tint)
        }
        .frame(minHeight: 44)
    }
}
