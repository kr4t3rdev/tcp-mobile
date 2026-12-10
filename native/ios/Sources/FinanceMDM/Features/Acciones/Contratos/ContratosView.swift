import SwiftUI

// MARK: - ViewModel

@MainActor
final class ContratosViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Contrato])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredContratos: [Contrato] {
        guard case .loaded(let items) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return items }
        return items.filter {
            ($0.numeroContrato ?? "").lowercased().contains(term)
                || ($0.clienteNombre ?? "").lowercased().contains(term)
                || $0.estado.lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let items = try await ContratosService(client: client).list()
            state = .loaded(items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los contratos."
            )
        }
    }
}

// MARK: - View

/// Listado de contratos. Sigue el patrón AdminListPattern.
struct ContratosView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ContratosViewModel()

    var body: some View {
        content
            .navigationTitle("Contratos")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por número, cliente o estado")
            .navigationDestination(for: Contrato.self) { contrato in
                ContratoDetailView(contratoId: contrato.contratoId)
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando contratos…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let items = viewModel.filteredContratos
            if items.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin contratos" : "Sin resultados",
                    message: "No hay contratos para mostrar.",
                    systemImage: "doc.badge.gearshape"
                )
            } else {
                List(items) { contrato in
                    NavigationLink(value: contrato) {
                        ContratoRow(contrato: contrato)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct ContratoRow: View {
    let contrato: Contrato

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(contrato.numeroContrato ?? "Contrato")
                    .font(.headline)
                    .lineLimit(1)
                Spacer()
                Text(contrato.estado.capitalized)
                    .font(.caption)
                    .fontWeight(.semibold)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(contrato.estadoColor.opacity(0.15))
                    .foregroundStyle(contrato.estadoColor)
                    .clipShape(Capsule())
            }
            if let cliente = contrato.clienteNombre, !cliente.isEmpty {
                Text(cliente)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            HStack {
                Text(Formatters.currency.string(from: NSNumber(value: contrato.monto)) ?? "—")
                    .font(.footnote)
                    .fontWeight(.semibold)
                if let inicio = contrato.fechaInicio {
                    Text("· \(Formatters.shortDate.string(from: inicio))")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            .lineLimit(1)
        }
        .frame(minHeight: 44)
    }
}
