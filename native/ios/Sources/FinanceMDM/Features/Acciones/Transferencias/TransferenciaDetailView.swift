import SwiftUI

// MARK: - ViewModel

@MainActor
final class TransferenciaDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Transferencia)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(id: String, using client: APIClient) async {
        state = .loading
        do {
            let t = try await TransferenciasService(client: client).getById(id)
            state = .loaded(t)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la transferencia."
            )
        }
    }
}

// MARK: - View

/// Detalle de transferencia. Sigue el patrón AdminDetailPattern.
struct TransferenciaDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = TransferenciaDetailViewModel()
    let transferenciaId: String

    var body: some View {
        content
            .navigationTitle("Transferencia")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(id: transferenciaId, using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando transferencia…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: transferenciaId, using: session.client) }
            }
        case .loaded(let t):
            List {
                Section("Transferencia") {
                    if let numero = t.numeroTransferencia {
                        LabeledContent("Número", value: numero)
                    }
                    HStack {
                        Text("Estado")
                        Spacer()
                        Text(t.estado.capitalized)
                            .fontWeight(.semibold)
                            .foregroundStyle(t.estadoColor)
                    }
                    if let fecha = t.createdAt {
                        LabeledContent("Creada", value: Formatters.shortDateTime.string(from: fecha))
                    }
                    if let creador = t.creadoPorNombre {
                        LabeledContent("Creada por", value: creador)
                    }
                }

                Section("Movimiento") {
                    LabeledContent("Origen", value: t.origenNombre ?? "—")
                    LabeledContent("Destino", value: t.destinoNombre ?? "—")
                    LabeledContent(
                        "Cantidad",
                        value: Formatters.decimal.string(from: NSNumber(value: t.cantidad)) ?? "—"
                    )
                }

                Section("Producto") {
                    LabeledContent("Nombre", value: t.productoNombre ?? "—")
                    if let codigo = t.productoCodigo {
                        LabeledContent("Código", value: codigo)
                    }
                    LabeledContent(
                        "Costo unitario",
                        value: Formatters.currency.string(from: NSNumber(value: t.costoUnitario)) ?? "—"
                    )
                    LabeledContent(
                        "Costo total",
                        value: Formatters.currency.string(from: NSNumber(value: t.costoTotal)) ?? "—"
                    )
                    .fontWeight(.semibold)
                }

                if let motivo = t.motivo, !motivo.isEmpty {
                    Section("Motivo") {
                        Text(motivo)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }

                if let observaciones = t.observaciones, !observaciones.isEmpty {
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
