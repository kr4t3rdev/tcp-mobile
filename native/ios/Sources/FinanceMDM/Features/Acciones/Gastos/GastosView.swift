import SwiftUI

// MARK: - ViewModel

@MainActor
final class GastosViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Gasto])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredGastos: [Gasto] {
        guard case .loaded(let items) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return items }
        return items.filter {
            ($0.conceptoNombre ?? "").lowercased().contains(term)
                || ($0.descripcion ?? "").lowercased().contains(term)
                || $0.estado.lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let items = try await GastosService(client: client).list()
            state = .loaded(items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los gastos."
            )
        }
    }
}

// MARK: - View

/// Listado de gastos. Sigue el patrón AdminListPattern.
struct GastosView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = GastosViewModel()

    var body: some View {
        content
            .navigationTitle("Gastos")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por concepto o descripción")
            .navigationDestination(for: Gasto.self) { gasto in
                GastoDetailView(gastoId: gasto.gastoId)
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando gastos…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let items = viewModel.filteredGastos
            if items.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin gastos" : "Sin resultados",
                    message: "No hay gastos registrados.",
                    systemImage: "creditcard"
                )
            } else {
                List(items) { gasto in
                    NavigationLink(value: gasto) {
                        GastoRow(gasto: gasto)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct GastoRow: View {
    let gasto: Gasto

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(gasto.conceptoNombre ?? "Gasto")
                    .font(.headline)
                    .lineLimit(1)
                Spacer()
                Text(gasto.estado.capitalized)
                    .font(.caption)
                    .fontWeight(.semibold)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(gasto.estadoColor.opacity(0.15))
                    .foregroundStyle(gasto.estadoColor)
                    .clipShape(Capsule())
            }
            if let descripcion = gasto.descripcion, !descripcion.isEmpty {
                Text(descripcion)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .lineLimit(2)
            }
            HStack {
                Text(Formatters.currency.string(from: NSNumber(value: gasto.monto)) ?? "—")
                    .font(.footnote)
                    .fontWeight(.semibold)
                    .foregroundStyle(.red)
                if let fecha = gasto.fecha {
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
