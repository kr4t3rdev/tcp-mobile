import SwiftUI

// MARK: - ViewModel

@MainActor
final class SaleDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Sale)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient, saleId: String) async {
        state = .loading
        do {
            let sale = try await SalesService(client: client).getById(saleId)
            state = .loaded(sale)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la venta."
            )
        }
    }
}

// MARK: - View

/// Detalle de venta: ítems, totales, edición (descuento/observaciones)
/// y anulación con motivo.
struct SaleDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = SaleDetailViewModel()
    @Environment(\.dismiss) private var dismiss

    let saleId: String

    @State private var showEdit = false
    @State private var showCancel = false

    var body: some View {
        content
            .navigationTitle("Detalle")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                if case .loaded = viewModel.state {
                    ToolbarItem(placement: .primaryAction) {
                        Button("Editar") { showEdit = true }
                    }
                }
            }
            .sheet(isPresented: $showEdit) {
                if case .loaded(let sale) = viewModel.state {
                    NavigationStack {
                        SaleEditView(sale: sale) {
                            Task { await viewModel.load(using: session.client, saleId: saleId) }
                        }
                    }
                }
            }
            .sheet(isPresented: $showCancel) {
                NavigationStack {
                    SaleCancelView(saleId: saleId) {
                        // Tras anular, volvemos al listado.
                        dismiss()
                    }
                }
            }
            .task {
                await viewModel.load(using: session.client, saleId: saleId)
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando venta…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client, saleId: saleId) }
            }
        case .loaded(let sale):
            List {
                Section {
                    VStack(alignment: .leading, spacing: 8) {
                        Text(sale.displayTitle)
                            .font(.title2)
                            .fontWeight(.bold)
                        if let createdAt = sale.createdAt {
                            Text(Formatters.shortDateTime.string(from: createdAt))
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                        }
                        if let total = sale.total {
                            Text(Formatters.currency.string(from: NSNumber(value: total)) ?? "—")
                                .font(.largeTitle)
                                .fontWeight(.bold)
                                .foregroundStyle(.tint)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.vertical, 4)
                    .accessibilityElement(children: .combine)
                }

                if let items = sale.items, !items.isEmpty {
                    Section("Ítems") {
                        ForEach(items, id: \.id) { item in
                            HStack {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(item.productoId ?? "Producto")
                                        .font(.subheadline)
                                    if let cantidad = item.cantidad, let precio = item.precioUnitario {
                                        Text("\(Formatters.decimal.string(from: NSNumber(value: cantidad)) ?? "") × \(Formatters.currency.string(from: NSNumber(value: precio)) ?? "")")
                                            .font(.footnote)
                                            .foregroundStyle(.secondary)
                                    }
                                }
                                Spacer()
                                if let total = item.computedTotal {
                                    Text(Formatters.currency.string(from: NSNumber(value: total)) ?? "—")
                                        .font(.subheadline)
                                        .fontWeight(.semibold)
                                }
                            }
                            .frame(minHeight: 44)
                        }
                    }
                }

                Section("Totales") {
                    LabeledContent("Subtotal", value: money(sale.subtotal))
                    LabeledContent("Descuento", value: money(sale.descuento))
                    LabeledContent("Total", value: money(sale.total))
                }

                Section("Datos") {
                    LabeledContent("Punto de venta", value: sale.puntoDeVentaId ?? "—")
                    LabeledContent("Cliente", value: sale.clienteId ?? "—")
                    if let observaciones = sale.observaciones, !observaciones.isEmpty {
                        LabeledContent("Observaciones", value: observaciones)
                    }
                }

                Section {
                    Button(role: .destructive) {
                        showCancel = true
                    } label: {
                        Text("Anular venta")
                            .frame(maxWidth: .infinity, minHeight: 44)
                    }
                }
            }
        }
    }

    private func money(_ value: Double?) -> String {
        value.map { Formatters.currency.string(from: NSNumber(value: $0)) ?? "—" } ?? "—"
    }
}

// MARK: - Editar (descuento y observaciones)

/// Igual que el referencia: solo se pueden editar observaciones y descuento.
struct SaleEditView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    let sale: Sale
    var onSaved: () -> Void = {}

    @State private var descuento = ""
    @State private var observaciones = ""
    @State private var isSaving = false
    @State private var errorMessage: String?

    var body: some View {
        Form {
            Section {
                TextField("Descuento", text: $descuento)
                    .keyboardType(.decimalPad)
                TextField("Observaciones", text: $observaciones, axis: .vertical)
            } footer: {
                Text("Solo se pueden editar el descuento y las observaciones.")
            }

            if let errorMessage {
                Section {
                    Text(errorMessage)
                        .foregroundStyle(.red)
                        .font(.footnote)
                }
            }
        }
        .navigationTitle("Editar venta")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .cancellationAction) {
                Button("Cancelar") { dismiss() }.disabled(isSaving)
            }
            ToolbarItem(placement: .confirmationAction) {
                Button("Guardar") { save() }.disabled(isSaving)
            }
        }
        .onAppear {
            descuento = sale.descuento.map { String($0) } ?? ""
            observaciones = sale.observaciones ?? ""
        }
        .interactiveDismissDisabled(isSaving)
    }

    private func save() {
        guard !isSaving, let ventaId = sale.ventaId else { return }
        isSaving = true
        errorMessage = nil
        Task { @MainActor in
            do {
                _ = try await SalesService(client: session.client).update(
                    id: ventaId,
                    SaleUpdateRequest(
                        observaciones: observaciones.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                            ? nil : observaciones,
                        descuento: Double(descuento.replacingOccurrences(of: ",", with: "."))
                    )
                )
                onSaved()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo guardar la venta."
            }
            isSaving = false
        }
    }
}

// MARK: - Anular con motivo

struct SaleCancelView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    let saleId: String
    var onCancelled: () -> Void = {}

    @State private var motivo = ""
    @State private var isCancelling = false
    @State private var errorMessage: String?

    var body: some View {
        Form {
            Section {
                TextField("Motivo de la anulación", text: $motivo, axis: .vertical)
            } footer: {
                Text("La anulación queda registrada con este motivo.")
            }

            if let errorMessage {
                Section {
                    Text(errorMessage)
                        .foregroundStyle(.red)
                        .font(.footnote)
                }
            }

            Section {
                Button(role: .destructive) {
                    cancel()
                } label: {
                    HStack {
                        if isCancelling { ProgressView() }
                        Text("Anular venta")
                    }
                    .frame(maxWidth: .infinity, minHeight: 44)
                }
                .disabled(isCancelling)
            }
        }
        .navigationTitle("Anular venta")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .cancellationAction) {
                Button("Cerrar") { dismiss() }.disabled(isCancelling)
            }
        }
        .interactiveDismissDisabled(isCancelling)
    }

    private func cancel() {
        guard !isCancelling else { return }
        isCancelling = true
        errorMessage = nil
        Task { @MainActor in
            do {
                _ = try await SalesService(client: session.client).cancel(
                    id: saleId,
                    motivo: motivo.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                        ? nil : motivo
                )
                onCancelled()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo anular la venta."
            }
            isCancelling = false
        }
    }
}
