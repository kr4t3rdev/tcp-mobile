import SwiftUI

// MARK: - ViewModel

@MainActor
final class CompraDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Compra)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(id: String, using client: APIClient) async {
        state = .loading
        do {
            let compra = try await ComprasService(client: client).getById(id)
            state = .loaded(compra)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la compra."
            )
        }
    }
}

// MARK: - View

/// Detalle de compra. Sigue el patrón AdminDetailPattern.
struct CompraDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = CompraDetailViewModel()
    let compraId: String

    var body: some View {
        content
            .navigationTitle("Compra")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(id: compraId, using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando compra…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: compraId, using: session.client) }
            }
        case .loaded(let compra):
            List {
                Section("Compra") {
                    if let factura = compra.numeroFactura {
                        LabeledContent("Factura", value: factura)
                    }
                    HStack {
                        Text("Estado")
                        Spacer()
                        Text(compra.estado.capitalized)
                            .fontWeight(.semibold)
                            .foregroundStyle(compra.estadoColor)
                    }
                    if let fecha = compra.fechaCompra {
                        LabeledContent("Fecha", value: Formatters.shortDate.string(from: fecha))
                    }
                    if let tipo = compra.tipoOperacion {
                        LabeledContent("Tipo", value: tipo)
                    }
                    if let pago = compra.formaPago {
                        LabeledContent("Pago", value: pago)
                    }
                }

                if let proveedor = compra.proveedorNombre, !proveedor.isEmpty {
                    Section("Proveedor") {
                        LabeledContent("Nombre", value: proveedor)
                    }
                }

                if let items = compra.items, !items.isEmpty {
                    Section("Productos (\(items.count))") {
                        ForEach(items, id: \.productoId) { item in
                            VStack(alignment: .leading, spacing: 2) {
                                Text(item.productoNombre ?? "Producto")
                                    .font(.subheadline)
                                HStack {
                                    Text("\(Formatters.decimal.string(from: NSNumber(value: item.cantidad)) ?? "—") × \(Formatters.currency.string(from: NSNumber(value: item.precioUnitario)) ?? "—")")
                                        .font(.footnote)
                                        .foregroundStyle(.secondary)
                                    Spacer()
                                    Text(Formatters.currency.string(from: NSNumber(value: item.subtotal)) ?? "—")
                                        .font(.footnote)
                                        .fontWeight(.semibold)
                                }
                            }
                            .padding(.vertical, 2)
                        }
                    }
                }

                Section("Totales") {
                    LabeledContent(
                        "Subtotal",
                        value: Formatters.currency.string(from: NSNumber(value: compra.subtotal)) ?? "—"
                    )
                    if let descuento = compra.descuento, descuento > 0 {
                        LabeledContent(
                            "Descuento",
                            value: Formatters.currency.string(from: NSNumber(value: descuento)) ?? "—"
                        )
                    }
                    LabeledContent(
                        "Impuestos",
                        value: Formatters.currency.string(from: NSNumber(value: compra.impuestos)) ?? "—"
                    )
                    LabeledContent(
                        "Total",
                        value: Formatters.currency.string(from: NSNumber(value: compra.total)) ?? "—"
                    )
                    .fontWeight(.semibold)
                }

                if let observaciones = compra.observaciones, !observaciones.isEmpty {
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
