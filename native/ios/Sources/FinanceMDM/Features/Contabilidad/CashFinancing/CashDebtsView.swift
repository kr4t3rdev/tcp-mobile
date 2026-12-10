import SwiftUI

// MARK: - Listado

@MainActor
final class CashDebtsViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(CashFinancingStats, [CashDebt])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let service = AccountingCashFinancingService(client: client)
            async let stats = service.debtsStats()
            async let list = service.listDebts()
            let (s, l) = try await (stats, list)
            state = .loaded(s, l.items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las deudas."
            )
        }
    }
}

/// Deudas cash: métricas y listado.
struct CashDebtsView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = CashDebtsViewModel()

    var body: some View {
        content
            .navigationTitle("Deudas")
            .navigationBarTitleDisplayMode(.inline)
            .navigationDestination(for: CashDebt.self) { debt in
                if !debt.identifier.isEmpty {
                    CashDebtDetailView(debtId: debt.identifier)
                }
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando deudas…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let stats, let debts):
            List {
                Section("Métricas") {
                    LabeledContent("Total", value: money(stats.total, currencyCode: nil))
                    LabeledContent("Pendiente", value: money(stats.pendiente, currencyCode: nil))
                    LabeledContent("Pagado", value: money(stats.pagado, currencyCode: nil))
                    LabeledContent("Vencido", value: money(stats.vencido, currencyCode: nil))
                }

                Section("Deudas (\(debts.count))") {
                    if debts.isEmpty {
                        Text("Sin deudas registradas.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(debts, id: \.identifier) { debt in
                            NavigationLink(value: debt) {
                                cashOperationRow(
                                    title: debt.estado ?? "Deuda",
                                    monto: debt.montoCapital,
                                    moneda: debt.moneda,
                                    vencimiento: debt.fechaVencimiento
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

// MARK: - Detalle

@MainActor
final class CashDebtDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(CashDebt)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient, debtId: String) async {
        state = .loading
        do {
            let debt = try await AccountingCashFinancingService(client: client).getDebt(debtId)
            state = .loaded(debt)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la deuda."
            )
        }
    }
}

/// Detalle de deuda con registro de pagos.
struct CashDebtDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = CashDebtDetailViewModel()

    let debtId: String
    @State private var showPaymentSheet = false

    var body: some View {
        content
            .navigationTitle("Deuda")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                if case .loaded = viewModel.state {
                    ToolbarItem(placement: .primaryAction) {
                        Button("Registrar pago") { showPaymentSheet = true }
                    }
                }
            }
            .sheet(isPresented: $showPaymentSheet) {
                CashPaymentSheet(register: { request in
                    _ = try await AccountingCashFinancingService(client: session.client)
                        .registerDebtPayment(id: debtId, request)
                }, onPaid: {
                    Task { await viewModel.load(using: session.client, debtId: debtId) }
                })
            }
            .task { await viewModel.load(using: session.client, debtId: debtId) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando deuda…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client, debtId: debtId) }
            }
        case .loaded(let debt):
            List {
                Section("Deuda") {
                    LabeledContent("Capital", value: money(debt.montoCapital, currencyCode: debt.moneda))
                    if let estado = debt.estado, !estado.isEmpty {
                        LabeledContent("Estado", value: estado)
                    }
                    if let interes = debt.tasaInteres {
                        LabeledContent(
                            "Tasa de interés",
                            value: "\(Formatters.decimal.string(from: NSNumber(value: interes)) ?? "\(interes)") %"
                        )
                    }
                    if let vencimiento = debt.fechaVencimiento, !vencimiento.isEmpty {
                        LabeledContent("Vencimiento", value: vencimiento)
                    }
                    LabeledContent("Moneda", value: debt.moneda ?? "—")
                }
            }
        }
    }
}
