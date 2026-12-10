import SwiftUI

// MARK: - ViewModel

@MainActor
final class FacturaDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Factura)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(id: String, using client: APIClient) async {
        state = .loading
        do {
            let factura = try await FacturasService(client: client).getById(id)
            state = .loaded(factura)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la factura."
            )
        }
    }
}

// MARK: - View

/// Detalle de factura. Sigue el patrón AdminDetailPattern: secciones con
/// LabeledContent, sin acciones inline (el backend mobile solo expone lectura).
struct FacturaDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = FacturaDetailViewModel()
    let facturaId: String

    var body: some View {
        content
            .navigationTitle("Factura")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(id: facturaId, using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando factura…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: facturaId, using: session.client) }
            }
        case .loaded(let factura):
            Form {
                Section("Factura") {
                    LabeledContent("Número", value: factura.numeroFactura)
                    LabeledContent("Tipo", value: factura.tipoDocumento)
                    HStack {
                        Text("Estado")
                        Spacer()
                        Text(factura.estado.capitalized)
                            .fontWeight(.semibold)
                            .foregroundStyle(factura.estadoColor.color)
                    }
                    if let fecha = factura.fechaEmision {
                        LabeledContent("Emitida", value: Formatters.shortDate.string(from: fecha))
                    }
                    if let fecha = factura.fechaVencimiento {
                        LabeledContent("Vence", value: Formatters.shortDate.string(from: fecha))
                    }
                }

                if let cliente = factura.clienteNombre, !cliente.isEmpty {
                    Section("Cliente") {
                        LabeledContent("Nombre", value: cliente)
                    }
                }

                Section("Totales") {
                    LabeledContent(
                        "Subtotal",
                        value: Formatters.currency.string(from: NSNumber(value: factura.subtotal)) ?? "—"
                    )
                    if factura.descuento > 0 {
                        LabeledContent(
                            "Descuento",
                            value: Formatters.currency.string(from: NSNumber(value: factura.descuento)) ?? "—"
                        )
                    }
                    LabeledContent(
                        "Impuestos",
                        value: Formatters.currency.string(from: NSNumber(value: factura.impuestos)) ?? "—"
                    )
                    if factura.cargoTransporte > 0 {
                        LabeledContent(
                            "Transporte",
                            value: Formatters.currency.string(from: NSNumber(value: factura.cargoTransporte)) ?? "—"
                        )
                    }
                    LabeledContent(
                        "Total",
                        value: Formatters.currency.string(from: NSNumber(value: factura.total)) ?? "—"
                    )
                    .fontWeight(.semibold)
                }

                if let observaciones = factura.observaciones, !observaciones.isEmpty {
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
