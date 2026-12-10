import SwiftUI

// MARK: - Listado

@MainActor
final class BankTransfersViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([BankTransfer])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let response = try await AccountingBankingService(client: client).listTransfers()
            state = .loaded(response.items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las transferencias."
            )
        }
    }
}

/// Listado de transferencias bancarias con alta.
struct BankTransfersView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = BankTransfersViewModel()
    @State private var showCreate = false

    var body: some View {
        content
            .navigationTitle("Transferencias")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showCreate = true
                    } label: {
                        Label("Nueva transferencia", systemImage: "plus")
                    }
                }
            }
            .navigationDestination(for: BankTransfer.self) { transfer in
                if !transfer.id.isEmpty {
                    BankTransferDetailView(transferId: transfer.id)
                }
            }
            .sheet(isPresented: $showCreate) {
                NavigationStack {
                    BankTransferCreateView {
                        Task { await viewModel.load(using: session.client) }
                    }
                }
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando transferencias…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let transfers):
            if transfers.isEmpty {
                EmptyStateView(
                    title: "Sin transferencias",
                    message: "Crea la primera con el botón +.",
                    systemImage: "arrow.left.arrow.right"
                )
            } else {
                List(transfers) { transfer in
                    NavigationLink(value: transfer) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(transfer.motivo ?? "Transferencia")
                                .font(.headline)
                                .lineLimit(1)
                            HStack {
                                Text(money(transfer.montoOrigen, currencyCode: nil))
                                    .monospacedDigit()
                                if let tasa = transfer.tasaCambio {
                                    Text("tasa \(Formatters.decimal.string(from: NSNumber(value: tasa)) ?? "\(tasa)")")
                                        .font(.footnote)
                                        .foregroundStyle(.secondary)
                                }
                            }
                            .font(.subheadline)
                        }
                        .frame(minHeight: 44)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Detalle + comprobante

@MainActor
final class BankTransferDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(BankTransfer)
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var comprobante: Data?
    @Published var comprobanteError: String?
    @Published var isDownloading = false

    func load(using client: APIClient, transferId: String) async {
        state = .loading
        do {
            let transfer = try await AccountingBankingService(client: client).getTransfer(transferId)
            state = .loaded(transfer)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la transferencia."
            )
        }
    }

    func downloadComprobante(using client: APIClient, transferId: String) async {
        isDownloading = true
        comprobanteError = nil
        do {
            comprobante = try await AccountingBankingService(client: client).transferComprobante(transferId)
        } catch {
            comprobanteError = (error as? LocalizedError)?.errorDescription
                ?? "No se pudo descargar el comprobante."
        }
        isDownloading = false
    }
}

/// Detalle de transferencia con descarga del comprobante.
struct BankTransferDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = BankTransferDetailViewModel()

    let transferId: String

    var body: some View {
        content
            .navigationTitle("Transferencia")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(using: session.client, transferId: transferId) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando transferencia…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client, transferId: transferId) }
            }
        case .loaded(let transfer):
            List {
                Section("Transferencia") {
                    LabeledContent("Motivo", value: transfer.motivo ?? "—")
                    LabeledContent("Monto origen", value: money(transfer.montoOrigen, currencyCode: nil))
                    if let destino = transfer.montoDestino {
                        LabeledContent("Monto destino", value: money(destino, currencyCode: nil))
                    }
                    if let tasa = transfer.tasaCambio {
                        LabeledContent("Tasa de cambio", value: Formatters.decimal.string(from: NSNumber(value: tasa)) ?? "\(tasa)")
                    }
                    if let descripcion = transfer.descripcion, !descripcion.isEmpty {
                        LabeledContent("Descripción", value: descripcion)
                    }
                }

                Section("Comprobante") {
                    if let data = viewModel.comprobante {
                        ShareLink(
                            item: data,
                            preview: SharePreview(
                                "Comprobante \(transferId)",
                                image: Image(systemName: "doc")
                            )
                        ) {
                            Label("Compartir comprobante", systemImage: "square.and.arrow.up")
                                .frame(maxWidth: .infinity, minHeight: 44)
                        }
                    } else {
                        Button {
                            Task {
                                await viewModel.downloadComprobante(using: session.client, transferId: transferId)
                            }
                        } label: {
                            HStack {
                                if viewModel.isDownloading { ProgressView() }
                                Text("Descargar comprobante")
                            }
                            .frame(maxWidth: .infinity, minHeight: 44)
                        }
                        .disabled(viewModel.isDownloading)
                    }
                    if let error = viewModel.comprobanteError {
                        Text(error)
                            .foregroundStyle(.red)
                            .font(.footnote)
                    }
                }
            }
        }
    }
}

// MARK: - Alta de transferencia

/// Formulario de transferencia con validación previa (`/validate`).
struct BankTransferCreateView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    var onSaved: () -> Void = {}

    @State private var cuentaOrigen: BankAccount?
    @State private var cuentaDestino: BankAccount?
    @State private var montoOrigen = ""
    @State private var montoDestino = ""
    @State private var motivo = ""
    @State private var descripcion = ""
    @State private var tasaCambio = ""

    @State private var showOrigenPicker = false
    @State private var showDestinoPicker = false
    @State private var isValidating = false
    @State private var validationMessage: String?
    @State private var isSaving = false
    @State private var errorMessage: String?

    var body: some View {
        Form {
            Section("Cuentas") {
                Button {
                    showOrigenPicker = true
                } label: {
                    LabeledContent("Origen", value: cuentaOrigen?.displayName ?? "Seleccionar")
                }
                Button {
                    showDestinoPicker = true
                } label: {
                    LabeledContent("Destino", value: cuentaDestino?.displayName ?? "Seleccionar")
                }
            }

            Section("Montos") {
                TextField("Monto origen *", text: $montoOrigen)
                    .keyboardType(.decimalPad)
                TextField("Monto destino (opcional)", text: $montoDestino)
                    .keyboardType(.decimalPad)
                TextField("Tasa de cambio (opcional)", text: $tasaCambio)
                    .keyboardType(.decimalPad)
            }

            Section("Detalle") {
                TextField("Motivo *", text: $motivo)
                TextField("Descripción", text: $descripcion)
            }

            if let validationMessage {
                Section {
                    Text(validationMessage)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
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
        .navigationTitle("Nueva transferencia")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .cancellationAction) {
                Button("Cancelar") { dismiss() }
                    .disabled(isSaving)
            }
            ToolbarItem(placement: .confirmationAction) {
                Button("Guardar") { save() }
                    .disabled(!canSave || isSaving)
            }
        }
        .sheet(isPresented: $showOrigenPicker) {
            BankAccountPickerSheet(excludeId: cuentaDestino?.id) { cuentaOrigen = $0 }
        }
        .sheet(isPresented: $showDestinoPicker) {
            BankAccountPickerSheet(excludeId: cuentaOrigen?.id) { cuentaDestino = $0 }
        }
        .interactiveDismissDisabled(isSaving)
    }

    private var canSave: Bool {
        cuentaOrigen != nil
            && cuentaDestino != nil
            && Double(montoOrigen.replacingOccurrences(of: ",", with: ".")) != nil
            && !motivo.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    private func decimal(_ text: String) -> Double? {
        Double(text.replacingOccurrences(of: ",", with: "."))
    }

    private func save() {
        guard canSave, !isSaving,
              let origenId = cuentaOrigen?.id, !origenId.isEmpty,
              let destinoId = cuentaDestino?.id, !destinoId.isEmpty,
              let monto = decimal(montoOrigen)
        else { return }

        let motivoTrimmed = motivo.trimmingCharacters(in: .whitespacesAndNewlines)
        let validationRequest = BankTransferValidationRequest(
            cuentaOrigenId: origenId,
            cuentaDestinoId: destinoId,
            monto: monto,
            motivo: motivoTrimmed,
            descripcion: descripcion.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                ? nil
                : descripcion.trimmingCharacters(in: .whitespacesAndNewlines)
        )

        isSaving = true
        isValidating = true
        errorMessage = nil
        Task { @MainActor in
            do {
                let service = AccountingBankingService(client: session.client)
                let validation = try await service.validateTransfer(validationRequest)
                isValidating = false
                guard validation.valid else {
                    validationMessage = validation.message ?? "La transferencia no es válida."
                    isSaving = false
                    return
                }
                _ = try await service.createTransfer(BankTransferCreateRequest(
                    cuentaOrigenId: origenId,
                    cuentaDestinoId: destinoId,
                    montoOrigen: monto,
                    montoDestino: decimal(montoDestino),
                    motivo: motivoTrimmed,
                    descripcion: validationRequest.descripcion,
                    tasaCambio: decimal(tasaCambio),
                    monedaPrincipal: nil
                ))
                onSaved()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo crear la transferencia."
            }
            isSaving = false
            isValidating = false
        }
    }
}
