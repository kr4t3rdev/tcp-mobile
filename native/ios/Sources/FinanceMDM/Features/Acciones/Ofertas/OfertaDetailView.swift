import SwiftUI

// MARK: - ViewModel

@MainActor
final class OfertaDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Oferta)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(id: String, using client: APIClient) async {
        state = .loading
        do {
            let oferta = try await OfertasService(client: client).getById(id)
            state = .loaded(oferta)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la oferta."
            )
        }
    }
}

// MARK: - View

/// Detalle de oferta. Sigue el patrón AdminDetailPattern.
struct OfertaDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = OfertaDetailViewModel()
    let ofertaId: String

    var body: some View {
        content
            .navigationTitle("Oferta")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(id: ofertaId, using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando oferta…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: ofertaId, using: session.client) }
            }
        case .loaded(let oferta):
            Form {
                Section("Oferta") {
                    LabeledContent("Número", value: oferta.numeroOferta)
                    HStack {
                        Text("Estado")
                        Spacer()
                        Text(oferta.estado.capitalized)
                            .fontWeight(.semibold)
                            .foregroundStyle(oferta.estadoColor)
                    }
                    if let fecha = oferta.fechaEmision {
                        LabeledContent("Emitida", value: Formatters.shortDate.string(from: fecha))
                    }
                    if let fecha = oferta.fechaVencimiento {
                        LabeledContent("Vence", value: Formatters.shortDate.string(from: fecha))
                    }
                }

                if let cliente = oferta.clienteNombre, !cliente.isEmpty {
                    Section("Cliente") {
                        LabeledContent("Nombre", value: cliente)
                    }
                }

                Section("Totales") {
                    LabeledContent(
                        "Subtotal",
                        value: Formatters.currency.string(from: NSNumber(value: oferta.subtotal)) ?? "—"
                    )
                    LabeledContent(
                        "Impuestos",
                        value: Formatters.currency.string(from: NSNumber(value: oferta.impuestos)) ?? "—"
                    )
                    LabeledContent(
                        "Total",
                        value: Formatters.currency.string(from: NSNumber(value: oferta.total)) ?? "—"
                    )
                    .fontWeight(.semibold)
                }

                if let observaciones = oferta.observaciones, !observaciones.isEmpty {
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
