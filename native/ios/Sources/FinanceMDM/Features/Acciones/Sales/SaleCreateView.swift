import SwiftUI

// MARK: - Draft

/// Ítem en edición antes de enviar la venta.
struct SaleItemDraft: Identifiable {
    let id = UUID()
    let productId: String
    let productName: String
    var cantidadText: String = "1"
    var precioText: String = ""

    var cantidad: Double {
        Double(cantidadText.replacingOccurrences(of: ",", with: ".")) ?? 0
    }
    var precio: Double {
        Double(precioText.replacingOccurrences(of: ",", with: ".")) ?? 0
    }
    var total: Double { cantidad * precio }
    var isValid: Bool { cantidad > 0 && precio >= 0 }
}

// MARK: - View

/// Alta de venta: punto de venta, ítems (con selector de productos),
/// cliente opcional, descuento, observaciones y vencimiento.
struct SaleCreateView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager
    var onSaved: () -> Void = {}

    @State private var puntoDeVentaId = ""
    @State private var clienteId = ""
    @State private var items: [SaleItemDraft] = []
    @State private var descuentoText = ""
    @State private var observaciones = ""
    @State private var tipoVencimiento: TipoVencimiento?
    @State private var fechaVencimiento = Date()

    @State private var showProductPicker = false
    @State private var isSaving = false
    @State private var errorMessage: String?

    private var subtotal: Double {
        items.reduce(0) { $0 + $1.total }
    }
    private var descuento: Double {
        Double(descuentoText.replacingOccurrences(of: ",", with: ".")) ?? 0
    }
    private var total: Double {
        max(0, subtotal - descuento)
    }
    private var canSave: Bool {
        !puntoDeVentaId.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && !items.isEmpty
            && items.allSatisfy(\.isValid)
    }

    var body: some View {
        Form {
            Section("Venta") {
                TextField("Punto de venta *", text: $puntoDeVentaId)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                TextField("Cliente (opcional, ID)", text: $clienteId)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
            }

            Section("Ítems") {
                ForEach($items) { $draft in
                    SaleItemDraftRow(draft: $draft) {
                        items.removeAll { $0.id == draft.id }
                    }
                }
                Button {
                    showProductPicker = true
                } label: {
                    Label("Agregar producto", systemImage: "plus.circle.fill")
                }
            }

            if !items.isEmpty {
                Section("Totales") {
                    LabeledContent("Subtotal", value: money(subtotal))
                    HStack {
                        Text("Descuento")
                        Spacer()
                        TextField("0", text: $descuentoText)
                            .keyboardType(.decimalPad)
                            .multilineTextAlignment(.trailing)
                            .frame(width: 120)
                    }
                    LabeledContent("Total", value: money(total))
                        .fontWeight(.semibold)
                }
            }

            Section("Opcional") {
                TextField("Observaciones", text: $observaciones, axis: .vertical)
                Picker("Vencimiento", selection: $tipoVencimiento) {
                    Text("Sin vencimiento").tag(TipoVencimiento?.none)
                    ForEach(TipoVencimiento.allCases) { tipo in
                        Text(tipo.title).tag(TipoVencimiento?.some(tipo))
                    }
                }
                if tipoVencimiento == .fecha {
                    DatePicker("Fecha de vencimiento", selection: $fechaVencimiento, displayedComponents: .date)
                }
            }

            if let errorMessage {
                Section {
                    Text(errorMessage)
                        .foregroundStyle(.red)
                        .font(.footnote)
                }
            }
        }
        .navigationTitle("Nueva venta")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .cancellationAction) {
                Button("Cancelar") { dismiss() }.disabled(isSaving)
            }
            ToolbarItem(placement: .confirmationAction) {
                Button("Guardar") { save() }.disabled(!canSave || isSaving)
            }
        }
        .sheet(isPresented: $showProductPicker) {
            ProductPickerSheet { product in
                guard let productId = product.id else { return }
                // Evita duplicados: si ya está, no lo agrega de nuevo.
                guard !items.contains(where: { $0.productId == productId }) else { return }
                items.append(SaleItemDraft(
                    productId: productId,
                    productName: product.displayName,
                    precioText: product.precio.map { String($0) } ?? ""
                ))
            }
        }
        .interactiveDismissDisabled(isSaving)
    }

    private func money(_ value: Double) -> String {
        Formatters.currency.string(from: NSNumber(value: value)) ?? "—"
    }

    private func save() {
        guard canSave, !isSaving else { return }
        isSaving = true
        errorMessage = nil
        Task { @MainActor in
            do {
                let request = SaleCreateRequest(
                    puntoDeVentaId: puntoDeVentaId.trimmingCharacters(in: .whitespacesAndNewlines),
                    clienteId: optional(clienteId),
                    empleadoId: nil,
                    descuento: descuento > 0 ? descuento : nil,
                    observaciones: optional(observaciones),
                    items: items.map {
                        SaleItemRequest(productoId: $0.productId, cantidad: $0.cantidad, precioUnitario: $0.precio)
                    },
                    turnoId: nil,
                    metodoPago: nil,
                    montoEfectivo: nil,
                    montoTarjeta: nil,
                    montoTransferencia: nil,
                    montoCredito: nil,
                    tipoVencimiento: tipoVencimiento,
                    fechaVencimiento: tipoVencimiento == .fecha ? isoDate(fechaVencimiento) : nil,
                    cuentaBancariaId: nil
                )
                _ = try await SalesService(client: session.client).create(request)
                onSaved()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo crear la venta."
            }
            isSaving = false
        }
    }

    private func optional(_ value: String) -> String? {
        let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }

    private func isoDate(_ date: Date) -> String {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter.string(from: date)
    }
}

// MARK: - Fila de ítem en edición

struct SaleItemDraftRow: View {
    @Binding var draft: SaleItemDraft
    var onDelete: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(draft.productName)
                    .font(.subheadline)
                    .fontWeight(.medium)
                Spacer()
                Button(role: .destructive) {
                    onDelete()
                } label: {
                    Label("Quitar", systemImage: "trash")
                        .labelStyle(.iconOnly)
                }
                .frame(minWidth: 44, minHeight: 44)
            }
            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Cantidad")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    TextField("1", text: $draft.cantidadText)
                        .keyboardType(.decimalPad)
                        .textFieldStyle(.roundedBorder)
                }
                VStack(alignment: .leading, spacing: 2) {
                    Text("Precio")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    TextField("0", text: $draft.precioText)
                        .keyboardType(.decimalPad)
                        .textFieldStyle(.roundedBorder)
                }
                VStack(alignment: .trailing, spacing: 2) {
                    Text("Total")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    Text(Formatters.currency.string(from: NSNumber(value: draft.total)) ?? "—")
                        .font(.subheadline)
                        .fontWeight(.semibold)
                }
                .frame(minWidth: 80, alignment: .trailing)
            }
        }
        .padding(.vertical, 4)
        .accessibilityElement(children: .combine)
    }
}

// MARK: - Selector de productos

/// Reutiliza el módulo de productos para elegir ítems de la venta.
struct ProductPickerSheet: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager
    let onSelect: (Product) -> Void

    @StateObject private var viewModel = ProductsViewModel()

    var body: some View {
        NavigationStack {
            Group {
                switch viewModel.state {
                case .idle, .loading:
                    LoadingView(message: "Cargando productos…")
                case .failed(let message):
                    ErrorStateView(message: message) {
                        Task { await viewModel.load(using: session.client) }
                    }
                case .loaded:
                    let products = viewModel.filteredProducts
                    if products.isEmpty {
                        EmptyStateView(
                            title: "Sin productos",
                            message: "No hay productos para elegir.",
                            systemImage: "shippingbox"
                        )
                    } else {
                        List(products, id: \.id) { product in
                            Button {
                                onSelect(product)
                                dismiss()
                            } label: {
                                ProductRow(product: product)
                            }
                            .buttonStyle(.plain)
                        }
                        .listStyle(.plain)
                    }
                }
            }
            .navigationTitle("Elegir producto")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar producto")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cerrar") { dismiss() }
                }
            }
            .task {
                await viewModel.load(using: session.client)
            }
        }
    }
}
