import SwiftUI

/// Submenú de Bancos: cuentas, transferencias y ajustes.
struct BankingView: View {
    private let items: [ModuleMenuItem] = [
        ModuleMenuItem(
            key: "cuentas",
            title: "Cuentas bancarias",
            description: "Saldos y movimientos por cuenta",
            systemImage: "creditcard.fill"
        ),
        ModuleMenuItem(
            key: "transferencias",
            title: "Transferencias",
            description: "Crear y consultar transferencias",
            systemImage: "arrow.left.arrow.right"
        ),
        ModuleMenuItem(
            key: "ajustes",
            title: "Ajustes",
            description: "Ingresos y egresos manuales",
            systemImage: "slider.horizontal.3"
        ),
    ]

    var body: some View {
        ModuleMenuView(title: "Bancos", items: items) { item in
            switch item.key {
            case "cuentas":
                AnyView(BankAccountsView())
            case "transferencias":
                AnyView(BankTransfersView())
            case "ajustes":
                AnyView(BankAdjustmentsView())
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

/// Formatea un monto con el código de moneda de la cuenta (CUP por defecto).
func money(_ amount: Double?, currencyCode: String?) -> String {
    guard let amount else { return "—" }
    let formatter = Formatters.decimal
    let code = (currencyCode?.isEmpty == false) ? currencyCode! : "CUP"
    return "\(formatter.string(from: NSNumber(value: amount)) ?? "\(amount)") \(code)"
}

/// Selector de cuenta bancaria en hoja modal.
struct BankAccountPickerSheet: View {
    @EnvironmentObject private var session: SessionManager
    @Environment(\.dismiss) private var dismiss

    /// IDs a excluir (p. ej. la cuenta origen en una transferencia).
    var excludeId: String?
    var onSelect: (BankAccount) -> Void

    @State private var accounts: [BankAccount] = []
    @State private var isLoading = true
    @State private var errorMessage: String?

    var body: some View {
        NavigationStack {
            Group {
                if isLoading {
                    LoadingView(message: "Cargando cuentas…")
                } else if let errorMessage {
                    ErrorStateView(message: errorMessage) { Task { await load() } }
                } else if accounts.isEmpty {
                    EmptyStateView(
                        title: "Sin cuentas",
                        message: "No hay cuentas bancarias registradas.",
                        systemImage: "creditcard"
                    )
                } else {
                    List(accounts) { account in
                        Button {
                            onSelect(account)
                            dismiss()
                        } label: {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(account.displayName)
                                    .font(.headline)
                                if let numero = account.numeroCuenta, !numero.isEmpty {
                                    Text(numero)
                                        .font(.footnote)
                                        .foregroundStyle(.secondary)
                                }
                            }
                        }
                        .frame(minHeight: 44)
                    }
                    .listStyle(.plain)
                }
            }
            .navigationTitle("Seleccionar cuenta")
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
            let all = try await AccountingBankingService(client: session.client).listAccounts()
            accounts = all.filter { $0.id != excludeId }
        } catch {
            errorMessage = (error as? LocalizedError)?.errorDescription
                ?? "No se pudieron cargar las cuentas."
        }
        isLoading = false
    }
}
