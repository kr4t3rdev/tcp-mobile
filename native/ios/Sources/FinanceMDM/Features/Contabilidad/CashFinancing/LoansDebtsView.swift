import SwiftUI

/// Submenú de Préstamos y deudas.
struct LoansDebtsView: View {
    private let items: [ModuleMenuItem] = [
        ModuleMenuItem(
            key: "prestamos",
            title: "Préstamos",
            description: "Préstamos cash, pagos y comprobantes",
            systemImage: "hand.coins.fill"
        ),
        ModuleMenuItem(
            key: "deudas",
            title: "Deudas",
            description: "Deudas cash y pagos",
            systemImage: "creditcard.trianglebadge.exclamationmark"
        ),
    ]

    var body: some View {
        ModuleMenuView(title: "Préstamos y deudas", items: items) { item in
            switch item.key {
            case "prestamos":
                AnyView(CashLoansView())
            case "deudas":
                AnyView(CashDebtsView())
            default:
                AnyView(ModulePlaceholderView(
                    title: item.title,
                    description: item.description,
                    systemImage: item.systemImage
                ))
            }
        }
    }
}

// MARK: - Selector de tipo de pago

/// Selector de tipo de pago en hoja modal (compartido).
struct PaymentTypePickerSheet: View {
    @EnvironmentObject private var session: SessionManager
    @Environment(\.dismiss) private var dismiss

    var onSelect: (PaymentType) -> Void

    @State private var types: [PaymentType] = []
    @State private var isLoading = true
    @State private var errorMessage: String?

    var body: some View {
        NavigationStack {
            Group {
                if isLoading {
                    LoadingView(message: "Cargando tipos de pago…")
                } else if let errorMessage {
                    ErrorStateView(message: errorMessage) { Task { await load() } }
                } else if types.isEmpty {
                    EmptyStateView(
                        title: "Sin tipos de pago",
                        message: "No hay tipos de pago configurados.",
                        systemImage: "creditcard"
                    )
                } else {
                    List(types) { type in
                        Button {
                            onSelect(type)
                            dismiss()
                        } label: {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(type.nombre ?? "Tipo de pago")
                                    .font(.headline)
                                if let descripcion = type.descripcion, !descripcion.isEmpty {
                                    Text(descripcion)
                                        .font(.footnote)
                                        .foregroundStyle(.secondary)
                                }
                            }
                        }
                        .frame(minHeight: 44)
                        .opacity(type.isActive == false ? 0.5 : 1)
                    }
                    .listStyle(.plain)
                }
            }
            .navigationTitle("Tipo de pago")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") { dismiss() }
                }
            }
            .task { await load() }
        }
    }

    private func load() async {
        isLoading = true
        errorMessage = nil
        do {
            types = try await PaymentTypesService(client: session.client).list()
        } catch {
            errorMessage = (error as? LocalizedError)?.errorDescription
                ?? "No se pudieron cargar los tipos de pago."
        }
        isLoading = false
    }
}

// MARK: - Registro de pago

/// Hoja para registrar un pago sobre un préstamo o deuda cash.
struct CashPaymentSheet: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    /// Ejecuta el registro del pago contra el servicio.
    var register: (CashPaymentRequest) async throws -> Void
    var onPaid: () -> Void = {}

    @State private var monto = ""
    @State private var cuenta: BankAccount?
    @State private var tipoPago: PaymentType?
    @State private var moneda = ""
    @State private var observaciones = ""

    @State private var showAccountPicker = false
    @State private var showPaymentTypePicker = false
    @State private var isSaving = false
    @State private var errorMessage: String?

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Monto *", text: $monto)
                        .keyboardType(.decimalPad)
                    Button {
                        showAccountPicker = true
                    } label: {
                        LabeledContent("Cuenta", value: cuenta?.displayName ?? "Seleccionar")
                    }
                    Button {
                        showPaymentTypePicker = true
                    } label: {
                        LabeledContent("Tipo de pago", value: tipoPago?.nombre ?? "Seleccionar")
                    }
                }

                Section {
                    TextField("Moneda (opcional)", text: $moneda)
                        .textInputAutocapitalization(.characters)
                        .autocorrectionDisabled()
                    TextField("Observaciones", text: $observaciones)
                }

                if let errorMessage {
                    Section {
                        Text(errorMessage)
                            .foregroundStyle(.red)
                            .font(.footnote)
                    }
                }
            }
            .navigationTitle("Registrar pago")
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
            .sheet(isPresented: $showAccountPicker) {
                BankAccountPickerSheet { cuenta = $0 }
            }
            .sheet(isPresented: $showPaymentTypePicker) {
                PaymentTypePickerSheet { tipoPago = $0 }
            }
            .interactiveDismissDisabled(isSaving)
        }
    }

    private var canSave: Bool {
        Double(monto.replacingOccurrences(of: ",", with: ".")) != nil
            && cuenta != nil
            && tipoPago != nil
    }

    private func save() {
        guard canSave, !isSaving,
              let monto = Double(monto.replacingOccurrences(of: ",", with: ".")),
              let cuentaId = cuenta?.id, !cuentaId.isEmpty,
              let tipoPagoId = tipoPago?.id, !tipoPagoId.isEmpty
        else { return }

        isSaving = true
        errorMessage = nil
        Task { @MainActor in
            do {
                try await register(CashPaymentRequest(
                    monto: monto,
                    cuentaId: cuentaId,
                    tipoPagoId: tipoPagoId,
                    moneda: moneda.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                        ? nil
                        : moneda.trimmingCharacters(in: .whitespacesAndNewlines),
                    tasaCambio: nil,
                    observaciones: observaciones.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                        ? nil
                        : observaciones.trimmingCharacters(in: .whitespacesAndNewlines)
                ))
                onPaid()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo registrar el pago."
            }
            isSaving = false
        }
    }
}
