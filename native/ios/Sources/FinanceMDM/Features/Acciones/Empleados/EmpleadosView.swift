import SwiftUI

// MARK: - ViewModel

@MainActor
final class EmpleadosViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Empleado])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredEmpleados: [Empleado] {
        guard case .loaded(let items) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return items }
        return items.filter {
            $0.nombreCompleto.lowercased().contains(term)
                || $0.cargo.lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let items = try await EmpleadosService(client: client).list()
            state = .loaded(items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los empleados."
            )
        }
    }
}

// MARK: - View

/// Listado de empleados. Sigue el patrón AdminListPattern.
struct EmpleadosView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = EmpleadosViewModel()

    var body: some View {
        content
            .navigationTitle("Empleados")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por nombre o cargo")
            .navigationDestination(for: Empleado.self) { empleado in
                EmpleadoDetailView(empleadoId: empleado.empleadoId)
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando empleados…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let items = viewModel.filteredEmpleados
            if items.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin empleados" : "Sin resultados",
                    message: "No hay empleados registrados.",
                    systemImage: "person.2"
                )
            } else {
                List(items) { empleado in
                    NavigationLink(value: empleado) {
                        EmpleadoRow(empleado: empleado)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct EmpleadoRow: View {
    let empleado: Empleado

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(empleado.nombreCompleto)
                .font(.headline)
                .lineLimit(1)
            Text(empleado.cargo)
                .font(.footnote)
                .foregroundStyle(.secondary)
                .lineLimit(1)
            if let telefono = empleado.telefono, !telefono.isEmpty {
                Text(telefono)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }
        }
        .frame(minHeight: 44)
    }
}
