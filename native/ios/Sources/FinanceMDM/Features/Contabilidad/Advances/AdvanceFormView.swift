import SwiftUI

/// Formulario de alta y edición de anticipo.
struct AdvanceFormView: View {
    enum Mode {
        case create
        case edit(Advance)
    }

    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    let mode: Mode
    var onSaved: () -> Void = {}

    @State private var tipo: TipoAnticipo = .cobro
    @State private var contratoId = ""
    @State private var cliente: Cliente?
    @State private var proveedor: Proveedor?
    @State private var monto = ""
    @State private var moneda = "CUP"
    @State private var cuentaOrigen: BankAccount?
    @State private var tipoPagoOrigen: PaymentType?
    @State private var referenciaExterna = ""
    @State private var vigenciaHasta = Date()
    @State private var incluirVigencia = false

    // Campos de edición (PUT).
    @State private var saldoDisponible = ""
    @State private var activo = true

    @State private var showClientPicker = false
    @State private var showProviderPicker = false
    @State private var showAccountPicker = false
    @State private var showPaymentTypePicker = false
    @State private var isSaving = false
    @State private var errorMessage: String?

    private var isEdit: Bool {
        if case .edit = mode { return true }
        return false
    }

    private var title: String { isEdit ? "Editar anticipo" : "Nuevo anticipo" }

    var body: some View {
        Form {
            if isEdit, case .edit(let advance) = mode {
                editSection(advance: advance)
            } else {
                createSection
            }

            if let errorMessage {
                Section {
                    Text(errorMessage)
                        .foregroundStyle(.red)
                        .font(.footnote)
                }
            }
        }
        .navigationTitle(title)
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
        .sheet(isPresented: $showClientPicker) {
            ClientPickerSheet { cliente = $0 }
        }
        .sheet(isPresented: $showProviderPicker) {
            ProviderPickerSheet { proveedor = $0 }
        }
        .sheet(isPresented: $showAccountPicker) {
            BankAccountPickerSheet { cuentaOrigen = $0 }
        }
        .sheet(isPresented: $showPaymentTypePicker) {
            PaymentTypePickerSheet { tipoPagoOrigen = $0 }
        }
        .onAppear(perform: prefill)
        .interactiveDismissDisabled(isSaving)
    }

    // MARK: - Alta

    private var createSection: some View {
        Group {
            Section {
                Picker("Tipo", selection: $tipo) {
                    ForEach(TipoAnticipo.allCases) { tipo in
                        Text(tipo.title).tag(tipo)
                    }
                }
                .pickerStyle(.segmented)
                .onChange(of: tipo) {
                    cliente = nil
                    proveedor = nil
                }

                TextField("Contrato *", text: $contratoId)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()

                if tipo == .cobro {
                    Button {
                        showClientPicker = true
                    } label: {
                        LabeledContent("Cliente", value: cliente?.nombre ?? "Seleccionar")
                    }
                } else {
                    Button {
                        showProviderPicker = true
                    } label: {
                        LabeledContent("Proveedor", value: proveedor?.nombre ?? "Seleccionar")
                    }
                }
            }

            Section("Monto") {
                TextField("Monto *", text: $monto)
                    .keyboardType(.decimalPad)
                TextField("Moneda *", text: $moneda)
                    .textInputAutocapitalization(.characters)
                    .autocorrectionDisabled()
            }

            Section("Origen") {
                Button {
                    showAccountPicker = true
                } label: {
                    LabeledContent("Cuenta origen", value: cuentaOrigen?.displayName ?? "Seleccionar")
                }
                Button {
                    showPaymentTypePicker = true
                } label: {
                    LabeledContent("Tipo de pago", value: tipoPagoOrigen?.nombre ?? "Seleccionar")
                }
                TextField("Referencia externa", text: $referenciaExterna)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
            }

            Section {
                Toggle("Vigencia hasta", isOn: $incluirVigencia)
                if incluirVigencia {
                    DatePicker("Fecha", selection: $vigenciaHasta, displayedComponents: .date)
                }
            }
        }
    }

    // MARK: - Edición

    private func editSection(advance: Advance) -> some View {
        Group {
            Section("Estado") {
                Toggle("Activo", isOn: $activo)
                TextField("Saldo disponible", text: $saldoDisponible)
                    .keyboardType(.decimalPad)
            }

            Section {
                TextField("Referencia externa", text: $referenciaExterna)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                Toggle("Vigencia hasta", isOn: $incluirVigencia)
                if incluirVigencia {
                    DatePicker("Fecha", selection: $vigenciaHasta, displayedComponents: .date)
                }
            }
        }
    }

    // MARK: - Lógica

    private func prefill() {
        if case .edit(let advance) = mode {
            referenciaExterna = ""
            if let saldo = advance.saldoDisponible {
                saldoDisponible = String(saldo)
            }
            activo = advance.estado != .anulado
        }
    }

    private var canSave: Bool {
        if isEdit {
            return Double(saldoDisponible.replacingOccurrences(of: ",", with: ".")) != nil
        }
        return !contratoId.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && (tipo == .cobro ? cliente != nil : proveedor != nil)
            && Double(monto.replacingOccurrences(of: ",", with: ".")) != nil
            && !moneda.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    private func trimmed(_ value: String) -> String {
        value.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private func optional(_ value: String) -> String? {
        let t = trimmed(value)
        return t.isEmpty ? nil : t
    }

    private func save() {
        guard canSave, !isSaving else { return }
        isSaving = true
        errorMessage = nil
        Task { @MainActor in
            do {
                let service = AccountingAdvancesService(client: session.client)
                switch mode {
                case .create:
                    _ = try await service.create(AdvanceCreateRequest(
                        tipo: tipo,
                        contratoId: trimmed(contratoId),
                        proveedorId: tipo == .pago ? proveedor?.vendorId : nil,
                        clienteId: tipo == .cobro ? cliente?.clienteId : nil,
                        monto: Double(monto.replacingOccurrences(of: ",", with: ".")) ?? 0,
                        moneda: trimmed(moneda),
                        cuentaOrigenId: cuentaOrigen?.id.isEmpty == false ? cuentaOrigen?.id : nil,
                        tipoPagoOrigenId: tipoPagoOrigen?.id.isEmpty == false ? tipoPagoOrigen?.id : nil,
                        referenciaExterna: optional(referenciaExterna),
                        vigenciaHasta: incluirVigencia ? vigenciaHasta : nil
                    ))
                case .edit(let advance):
                    _ = try await service.update(id: advance.id, AdvanceUpdateRequest(
                        estado: activo,
                        saldoDisponible: Double(saldoDisponible.replacingOccurrences(of: ",", with: ".")),
                        vigenciaHasta: incluirVigencia ? vigenciaHasta : nil,
                        referenciaExterna: optional(referenciaExterna)
                    ))
                }
                onSaved()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo guardar el anticipo."
            }
            isSaving = false
        }
    }
}
