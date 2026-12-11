import SwiftUI

// MARK: - ViewModel

@MainActor
final class ContratoDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Contrato)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(id: String, using client: APIClient) async {
        state = .loading
        do {
            let contrato = try await ContratosService(client: client).getById(id)
            state = .loaded(contrato)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el contrato."
            )
        }
    }
}

// MARK: - View

/// Detalle de contrato. Sigue el patrón AdminDetailPattern.
struct ContratoDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ContratoDetailViewModel()
    let contratoId: String

    var body: some View {
        content
            .navigationTitle("Contrato")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(id: contratoId, using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando contrato…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: contratoId, using: session.client) }
            }
        case .loaded(let contrato):
            List {
                Section("Contrato") {
                    if let numero = contrato.numeroContrato {
                        LabeledContent("Número", value: numero)
                    }
                    HStack {
                        Text("Estado")
                        Spacer()
                        Text(contrato.estado.capitalized)
                            .fontWeight(.semibold)
                            .foregroundStyle(contrato.estadoColor)
                    }
                    if let inicio = contrato.fechaInicio {
                        LabeledContent("Inicio", value: Formatters.shortDate.string(from: inicio))
                    }
                    if let fin = contrato.fechaFin {
                        LabeledContent("Fin", value: Formatters.shortDate.string(from: fin))
                    }
                }

                if let cliente = contrato.clienteNombre, !cliente.isEmpty {
                    Section("Cliente") {
                        LabeledContent("Nombre", value: cliente)
                    }
                }

                Section("Monto") {
                    LabeledContent(
                        "Monto",
                        value: Formatters.currency.string(from: NSNumber(value: contrato.monto)) ?? "—"
                    )
                    .fontWeight(.semibold)
                }

                if let observaciones = contrato.observaciones, !observaciones.isEmpty {
                    Section("Observaciones") {
                        Text(observaciones)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }
            }
        }
    }
}
